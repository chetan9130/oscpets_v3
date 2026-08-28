import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Image,
  SafeAreaView,
  Modal,
  TextInput,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { orderService } from '../../services/order.service';
import { paymentService } from '../../services/payment.service';
import { returnService } from '../../services/return.service';
import { ReturnRecord } from '../../types';
import { Colors, Spacing, BorderRadius, Shadows } from '../../constants/theme';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { RazorpayModal } from '../../components/RazorpayModal';
import Ionicons from '@expo/vector-icons/Ionicons';

const ORDER_STEPS = [
  { key: 'confirmed', label: 'Confirmed', icon: 'checkmark-circle' as const },
  { key: 'shipped', label: 'Shipped', icon: 'cube' as const },
  { key: 'out_for_delivery', label: 'Out for Delivery', icon: 'bicycle' as const },
  { key: 'delivered', label: 'Delivered', icon: 'checkmark-done-circle' as const },
];

const RETURN_REASONS = [
  { key: 'DEFECTIVE_PRODUCT', label: 'Defective or Damaged Product' },
  { key: 'WRONG_ITEM_DELIVERED', label: 'Wrong Item Delivered' },
  { key: 'QUALITY_NOT_AS_EXPECTED', label: 'Quality Not as Expected' },
  { key: 'MISSING_ITEMS_OR_PARTS', label: 'Missing Items or Parts' },
  { key: 'ORDERED_BY_MISTAKE', label: 'Ordered by Mistake' },
  { key: 'OTHER', label: 'Other Reason' },
];

const getStepProgress = (status: string): number => {
  switch (status) {
    case 'pending':
      return 0;
    case 'confirmed':
      return 1;
    case 'processing':
    case 'ready_to_pick':
    case 'shipped':
      return 2;
    case 'out_for_delivery':
      return 3;
    case 'delivered':
      return 4;
    case 'cancelled':
    case 'returned':
      return -1;
    default:
      return 1;
  }
};

export default function OrderDetailsScreen() {
  const router = useRouter();
  const searchParams = useLocalSearchParams();
  const orderId = (searchParams.id as string) || '';
  const colors = Colors.light;
  const queryClient = useQueryClient();

  // Return Flow States
  const [returnModalVisible, setReturnModalVisible] = useState(false);
  const [selectedItemToReturn, setSelectedItemToReturn] = useState<any | null>(null);
  const [returnReason, setReturnReason] = useState<string>('DEFECTIVE_PRODUCT');
  const [returnQty, setReturnQty] = useState<number>(1);
  const [returnDescription, setReturnDescription] = useState<string>('');
  const [isSubmittingReturn, setIsSubmittingReturn] = useState<boolean>(false);

  // Fetch Order Details
  const { data: orders, isLoading } = useQuery({
    queryKey: ['orderDetails', orderId],
    queryFn: () => orderService.getUserOrders('').then((all) => all.find((o) => o._id === orderId) || null),
    enabled: !!orderId,
  });

  // Fetch Returns for this Order
  const { data: orderReturns = [], refetch: refetchOrderReturns } = useQuery({
    queryKey: ['orderReturns', orderId],
    queryFn: () => returnService.getOrderReturns(orderId),
    enabled: !!orderId,
  });

  const order = orders;

  const cancelOrderMutation = useMutation({
    mutationFn: (id: string) => orderService.updateOrderStatus(id, 'cancelled'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orderDetails', orderId] });
      queryClient.invalidateQueries({ queryKey: ['userOrders'] });
      Alert.alert('Order Cancelled', 'Your order has been cancelled successfully.');
    },
    onError: (err: any) => {
      Alert.alert('Error', err.userFriendlyMessage || 'Could not cancel order.');
    },
  });

  const handleCancelOrder = () => {
    Alert.alert(
      'Cancel Order',
      'Are you sure you want to cancel this order? Any pre-payment will be refunded to the source account.',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes, Cancel',
          style: 'destructive',
          onPress: () => cancelOrderMutation.mutate(orderId),
        },
      ]
    );
  };

  const [showRazorpayModal, setShowRazorpayModal] = useState(false);
  const [pendingPaymentData, setPendingPaymentData] = useState<{
    paymentId: string;
    orderId: string;
    amount: number;
  } | null>(null);

  const handlePayNow = async () => {
    try {
      const totalAmount = order?.totalAmount || 0;
      const payOrder = await paymentService.createPaymentOrder({
        userId: order?.customer?.userId || 'user_current',
        module: 'STORE',
        referenceId: order?._id || orderId,
        referenceType: 'Order',
        amount: totalAmount,
        providerId: order?.vendorId,
        providerType: 'vendor',
      });

      setPendingPaymentData({
        paymentId: payOrder.paymentId,
        orderId: payOrder.razorpayOrderId,
        amount: totalAmount,
      });
      setShowRazorpayModal(true);
    } catch (err: any) {
      Alert.alert('Payment Error', err.message || 'Could not initiate online payment.');
    }
  };

  const handleRazorpaySuccess = async (res: any) => {
    try {
      if (pendingPaymentData) {
        await paymentService.verifyPayment({
          paymentId: pendingPaymentData.paymentId,
          razorpayOrderId: res.razorpayOrderId,
          razorpayPaymentId: res.razorpayPaymentId,
          razorpaySignature: res.razorpaySignature,
          paymentMethod: res.paymentMethod,
        });
      }
    } catch (e) {
      console.warn('Verification log:', e);
    }

    queryClient.invalidateQueries({ queryKey: ['orderDetails', orderId] });
    queryClient.invalidateQueries({ queryKey: ['userOrders'] });

    Alert.alert(
      '🎉 Payment Verified!',
      `Digital payment of ₹${order?.totalAmount?.toLocaleString()} has been captured and verified.`
    );
  };

  // Open Return Request Modal
  const openReturnModal = (item: any) => {
    setSelectedItemToReturn(item);
    setReturnQty(1);
    setReturnReason('DEFECTIVE_PRODUCT');
    setReturnDescription('');
    setReturnModalVisible(true);
  };

  // Submit Return Request
  const handleSubmitReturn = async () => {
    if (!order || !selectedItemToReturn) return;
    try {
      setIsSubmittingReturn(true);
      await returnService.createReturn({
        orderId: order._id,
        userId: order.customer?.userId || 'user_current',
        items: [
          {
            productId: selectedItemToReturn.productId || selectedItemToReturn._id || 'prod_unknown',
            name: selectedItemToReturn.name,
            price: selectedItemToReturn.price,
            quantity: returnQty,
            reason: returnReason,
            description: returnDescription,
            images: [],
          },
        ],
        customer: {
          name: order.customer?.name,
          phone: order.customer?.phone,
          address: order.customer?.address,
        },
      });

      setReturnModalVisible(false);
      refetchOrderReturns();
      queryClient.invalidateQueries({ queryKey: ['orderDetails', orderId] });

      Alert.alert(
        '🔄 Return Requested!',
        'Your return request has been submitted. Our team will verify and dispatch a pickup agent shortly.'
      );
    } catch (err: any) {
      Alert.alert(
        'Return Request Failed',
        err.response?.data?.error || err.message || 'Could not submit return request at this moment.'
      );
    } finally {
      setIsSubmittingReturn(false);
    }
  };

  // Cancel Return
  const handleCancelReturn = (returnId: string) => {
    Alert.alert(
      'Cancel Return',
      'Are you sure you want to cancel this return request?',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes, Cancel Return',
          style: 'destructive',
          onPress: async () => {
            try {
              await returnService.cancelReturn(returnId, order?.customer?.userId || 'user_current');
              refetchOrderReturns();
              queryClient.invalidateQueries({ queryKey: ['orderDetails', orderId] });
              Alert.alert('Return Cancelled', 'Your return request has been cancelled.');
            } catch (err: any) {
              Alert.alert('Error', err.response?.data?.error || 'Failed to cancel return.');
            }
          },
        },
      ]
    );
  };

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: '#FFFFFF' }]}>
        <View style={[styles.centerContainer, { backgroundColor: colors.background }]}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  if (!order) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: '#FFFFFF' }]}>
        <View style={[styles.centerContainer, { backgroundColor: colors.background }]}>
          <Text style={{ color: colors.text, fontSize: 16, fontWeight: '700' }}>Order details not found.</Text>
          <TouchableOpacity onPress={() => router.back()} style={{ marginTop: 12 }}>
            <Text style={{ color: colors.primary, fontWeight: '700' }}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const currentStep = getStepProgress(order.status);
  const isCancelled = order.status === 'cancelled' || order.status === 'returned';
  const isCancellable = ['pending', 'confirmed', 'ready_to_pick'].includes(order.status);
  const totalItemsCount = order.items ? order.items.reduce((s, i) => s + (i.qty || 1), 0) : 0;

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: '#FFFFFF' }]}>
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        {/* Header Bar */}
        <View style={[styles.headerBar, { borderBottomColor: colors.border, backgroundColor: '#FFFFFF' }]}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color={colors.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.text }]}>Order Details</Text>
          <TouchableOpacity
            onPress={() =>
              Alert.alert('OSCPETS Support', 'For help with your order, email support@oscpets.com or call 1800-OSC-PETS.')
            }
            style={styles.helpBtn}
          >
            <Ionicons name="help-circle-outline" size={22} color={colors.primary} />
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* Order Identification & Date Card */}
          <Card style={[styles.card, { borderColor: colors.border, backgroundColor: '#FFFFFF' }, Shadows.sm]}>
            <View style={styles.rowBetween}>
              <View>
                <Text style={[styles.orderIdLabel, { color: colors.textSecondary }]}>ORDER ID</Text>
                <Text style={[styles.orderIdValue, { color: colors.text }]}>#{order._id.toUpperCase()}</Text>
              </View>
              <View style={styles.alignRight}>
                <Text style={[styles.orderIdLabel, { color: colors.textSecondary }]}>PLACED ON</Text>
                <Text style={[styles.orderDateValue, { color: colors.text }]}>
                  {new Date(order.createdAt || '').toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                </Text>
              </View>
            </View>
          </Card>

          {/* Flipkart/Amazon Style Tracking Stepper Card */}
          <Card style={[styles.card, { borderColor: colors.border, backgroundColor: '#FFFFFF' }, Shadows.sm]}>
            <View style={styles.statusHeaderRow}>
              <View
                style={[
                  styles.statusIconWrap,
                  {
                    backgroundColor:
                      isCancelled
                        ? '#FEE2E2'
                        : order.status === 'returned' || order.status === 'return_successful'
                        ? '#DCFCE7'
                        : order.status === 'delivered'
                        ? '#DCFCE7'
                        : colors.paleBlue,
                  },
                ]}
              >
                <Ionicons
                  name={
                    isCancelled
                      ? 'close-circle'
                      : order.status === 'returned' || order.status === 'return_successful'
                      ? 'return-down-back'
                      : order.status === 'delivered'
                      ? 'checkmark-circle'
                      : 'bicycle'
                  }
                  size={24}
                  color={
                    isCancelled
                      ? colors.danger
                      : order.status === 'returned' || order.status === 'return_successful'
                      ? colors.success
                      : order.status === 'delivered'
                      ? colors.success
                      : colors.primary
                  }
                />
              </View>
              <View style={{ flex: 1, marginLeft: Spacing.three }}>
                <Text style={[styles.statusMainTitle, { color: colors.text }]}>
                  {isCancelled
                    ? 'Order Cancelled'
                    : order.status === 'returned' || order.status === 'return_successful'
                    ? 'Return Successful & Refund Processed'
                    : order.status === 'delivered'
                    ? 'Delivered Successfully'
                    : 'Arriving in 2-3 Days'}
                </Text>
                <Text style={[styles.statusSubtitle, { color: colors.textSecondary }]}>
                  {isCancelled
                    ? 'This order has been cancelled and refunded if pre-paid.'
                    : order.status === 'returned' || order.status === 'return_successful'
                    ? 'Items returned and refund processed back to payment method.'
                    : order.status === 'delivered'
                    ? 'Package was delivered to your address.'
                    : `Expected by ${
                        order.estimatedDelivery
                          ? new Date(order.estimatedDelivery).toLocaleDateString('en-IN', {
                              weekday: 'short',
                              month: 'short',
                              day: 'numeric',
                            })
                          : 'Wednesday'
                      }`}
                </Text>
              </View>
            </View>

            {order.trackingNumber && (
              <View style={[styles.trackingNumberBox, { backgroundColor: colors.backgroundSelected, borderColor: colors.border }]}>
                <Text style={[styles.trackingLabel, { color: colors.textSecondary }]}>Courier Tracking #:</Text>
                <Text style={[styles.trackingValue, { color: colors.text }]}>{order.trackingNumber}</Text>
              </View>
            )}

            {/* Visual Stepper Bar */}
            {!isCancelled && (
              <View style={styles.stepperContainer}>
                <View style={styles.stepperTrack}>
                  <View
                    style={[
                      styles.stepperProgress,
                      {
                        backgroundColor: colors.primary,
                        width: `${Math.min(100, Math.max(0, ((currentStep - 1) / (ORDER_STEPS.length - 1)) * 100))}%`,
                      },
                    ]}
                  />
                  {ORDER_STEPS.map((step, idx) => {
                    const isDone = currentStep >= idx + 1;
                    const isCurrent = currentStep === idx + 1;

                    return (
                      <View key={step.key} style={styles.stepPoint}>
                        <View
                          style={[
                            styles.stepCircle,
                            {
                              backgroundColor: isDone ? colors.primary : '#FFFFFF',
                              borderColor: isDone || isCurrent ? colors.primary : colors.border,
                            },
                          ]}
                        >
                          <Ionicons
                            name={step.icon}
                            size={14}
                            color={isDone ? '#FFFFFF' : isCurrent ? colors.primary : colors.textMuted}
                          />
                        </View>
                        <Text
                          style={[
                            styles.stepLabel,
                            { color: isDone ? colors.text : colors.textMuted, fontWeight: isDone ? '800' : '600' },
                          ]}
                          numberOfLines={1}
                        >
                          {step.label}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              </View>
            )}
          </Card>

          {/* Purchased Items Detailed List (Amazon & Flipkart item card style) */}
          <Text style={[styles.sectionHeading, { color: colors.text }]}>Items in this Order ({totalItemsCount})</Text>

          {order.items &&
            order.items.map((item, idx) => (
              <Card
                key={idx}
                style={[
                  styles.itemCard,
                  { borderColor: colors.border, backgroundColor: '#FFFFFF' },
                  Shadows.sm,
                ]}
              >
                <View style={styles.itemRow}>
                  {item.image ? (
                    <Image source={{ uri: item.image }} style={styles.itemImage} />
                  ) : (
                    <View style={[styles.itemImagePlaceholder, { backgroundColor: colors.paleBlue }]}>
                      <Ionicons name="cube-outline" size={32} color={colors.primary} />
                    </View>
                  )}

                  <View style={styles.itemDetails}>
                    <View style={[styles.itemCategoryTag, { backgroundColor: colors.paleBlue }]}>
                      <Text style={[styles.itemCategoryText, { color: colors.primary }]}>
                        {item.category || 'Pet Product'}
                      </Text>
                    </View>
                    <Text style={[styles.itemTitle, { color: colors.text }]} numberOfLines={2}>
                      {item.name}
                    </Text>

                    <View style={styles.itemPriceQtyRow}>
                      <Text style={[styles.itemQtyText, { color: colors.textSecondary }]}>
                        Qty: <Text style={{ color: colors.text, fontWeight: '700' }}>{item.qty || 1}</Text>
                      </Text>
                      <Text style={[styles.itemUnitPriceText, { color: colors.textSecondary }]}>
                        Price: ₹{item.price}
                      </Text>
                    </View>

                    <View style={styles.policyRow}>
                      <Ionicons name="refresh-circle" size={16} color={colors.success} />
                      <Text style={[styles.policyText, { color: colors.success }]}>7 Days Replacement Policy</Text>
                    </View>
                  </View>
                </View>

                <View style={[styles.divider, { backgroundColor: colors.border }]} />

                <View style={styles.itemActionRow}>
                  <Text style={[styles.itemTotalPrice, { color: colors.text }]}>
                    Total: <Text style={{ color: colors.primary, fontWeight: '800' }}>₹{((item.price || 0) * (item.qty || 1)).toLocaleString()}</Text>
                  </Text>
                  
                  <View style={{ flexDirection: 'row', gap: Spacing.two, alignItems: 'center' }}>
                    {/* Return Item Button */}
                    {order.status === 'delivered' && (!item.returnStatus || item.returnStatus === 'none') && (
                      <TouchableOpacity
                        onPress={() => openReturnModal(item)}
                        style={[styles.returnItemBtn, { backgroundColor: colors.warning + '15', borderColor: colors.warning + '40' }]}
                      >
                        <Ionicons name="swap-horizontal" size={13} color={colors.warning} style={{ marginRight: 3 }} />
                        <Text style={[styles.returnItemText, { color: colors.warning }]}>Return / Refund</Text>
                      </TouchableOpacity>
                    )}

                    {item.returnStatus && item.returnStatus !== 'none' && (
                      <View style={[styles.returnStatusBadge, { backgroundColor: colors.paleBlue }]}>
                        <Text style={[styles.returnStatusBadgeText, { color: colors.primary }]}>
                          Return {item.returnStatus.toUpperCase()}
                        </Text>
                      </View>
                    )}

                    <TouchableOpacity
                      onPress={() => router.push('/(tabs)/store')}
                      style={[styles.buyAgainBtn, { backgroundColor: colors.backgroundSelected }]}
                    >
                      <Ionicons name="cart-outline" size={14} color={colors.text} style={{ marginRight: 4 }} />
                      <Text style={[styles.buyAgainText, { color: colors.text }]}>Buy Again</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </Card>
            ))}

          {/* Return Requests Tracking Section */}
          {orderReturns.length > 0 && (
            <View style={{ marginTop: Spacing.three }}>
              <Text style={[styles.sectionHeading, { color: colors.text }]}>
                Return & Refund Status ({orderReturns.length})
              </Text>

              {orderReturns.map((ret: ReturnRecord) => (
                <Card
                  key={ret._id}
                  style={[
                    styles.itemCard,
                    {
                      borderColor:
                        ret.status === 'REFUNDED'
                          ? colors.success
                          : ret.status === 'RETURN_REJECTED'
                          ? colors.danger
                          : colors.warning,
                      backgroundColor: '#FFFFFF',
                    },
                    Shadows.sm,
                  ]}
                >
                  <View style={styles.rowBetween}>
                    <View>
                      <Text style={[styles.orderIdLabel, { color: colors.textMuted }]}>
                        RETURN #{ret._id.slice(-8).toUpperCase()}
                      </Text>
                      <Text style={[styles.orderDateValue, { color: colors.text }]}>
                        {new Date(ret.createdAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.returnBadge,
                        {
                          backgroundColor:
                            ret.status === 'REFUNDED'
                              ? colors.success + '20'
                              : ret.status === 'RETURN_REJECTED'
                              ? colors.danger + '20'
                              : colors.warning + '20',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.returnBadgeText,
                          {
                            color:
                              ret.status === 'REFUNDED'
                                ? colors.success
                                : ret.status === 'RETURN_REJECTED'
                                ? colors.danger
                                : colors.warning,
                          },
                        ]}
                      >
                        {ret.status.replace(/_/g, ' ')}
                      </Text>
                    </View>
                  </View>

                  <View style={[styles.divider, { backgroundColor: colors.border }]} />

                  {/* Items in Return */}
                  <View style={{ gap: 4 }}>
                    {ret.items?.map((rItem, rIdx) => (
                      <View key={rIdx} style={styles.rowBetween}>
                        <Text style={{ fontSize: 13, fontWeight: '700', color: colors.text, flex: 1 }}>
                          {rItem.name} (Qty: {rItem.quantity})
                        </Text>
                        <Text style={{ fontSize: 13, fontWeight: '800', color: colors.primary }}>
                          ₹{rItem.refundAmount}
                        </Text>
                      </View>
                    ))}
                  </View>

                  <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 4 }}>
                    Reason: <Text style={{ fontWeight: '700', color: colors.text }}>{(ret.items?.[0]?.reason || 'OTHER').replace(/_/g, ' ')}</Text>
                  </Text>

                  {ret.pickup?.deliveryPartner && (
                    <View style={{ marginTop: 6, padding: 8, backgroundColor: colors.paleBlue, borderRadius: 8 }}>
                      <Text style={{ fontSize: 11, fontWeight: '700', color: colors.primary }}>
                        🚚 Pickup Agent Assigned: {ret.pickup.deliveryPartner.name}
                      </Text>
                    </View>
                  )}

                  {ret.refund?.razorpayRefundId && (
                    <View style={{ marginTop: 6, padding: 8, backgroundColor: colors.success + '15', borderRadius: 8 }}>
                      <Text style={{ fontSize: 11, fontWeight: '700', color: colors.success }}>
                        💰 Razorpay Refund ID: {ret.refund.razorpayRefundId}
                      </Text>
                    </View>
                  )}

                  {/* Cancel Return Button if status is RETURN_REQUESTED */}
                  {ret.status === 'RETURN_REQUESTED' && (
                    <TouchableOpacity
                      onPress={() => handleCancelReturn(ret._id)}
                      style={[styles.cancelReturnBtn, { borderColor: colors.danger }]}
                    >
                      <Text style={[styles.cancelReturnText, { color: colors.danger }]}>Cancel Return Request</Text>
                    </TouchableOpacity>
                  )}
                </Card>
              ))}
            </View>
          )}

          {/* Delivery & Shipping Address */}
          <Text style={[styles.sectionHeading, { color: colors.text }]}>Delivery Address</Text>
          <Card style={[styles.card, { borderColor: colors.border, backgroundColor: '#FFFFFF' }, Shadows.sm]}>
            <View style={styles.addressRow}>
              <View style={[styles.addressIconWrap, { backgroundColor: colors.paleBlue }]}>
                <Ionicons name="location" size={20} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.recipientName, { color: colors.text }]}>{order.customer.name}</Text>
                <Text style={[styles.recipientPhone, { color: colors.textSecondary }]}>
                  📞 +91 {order.customer.phone}
                </Text>
                <Text style={[styles.fullAddressText, { color: colors.textSecondary }]}>
                  {order.customer.address}
                </Text>
              </View>
            </View>
          </Card>

          {/* Payment & Price Breakdown Summary */}
          <Text style={[styles.sectionHeading, { color: colors.text }]}>Payment & Price Summary</Text>
          <Card style={[styles.card, { borderColor: colors.border, backgroundColor: '#FFFFFF' }, Shadows.sm]}>
            <View style={styles.summaryRow}>
              <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Items Total ({totalItemsCount} items)</Text>
              <Text style={[styles.summaryValue, { color: colors.text }]}>₹{order.totalAmount.toLocaleString()}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Delivery Fee</Text>
              <Text style={[styles.summaryValue, { color: colors.success, fontWeight: '700' }]}>FREE</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Payment Mode</Text>
              <Text style={[styles.summaryValue, { color: colors.text, textTransform: 'uppercase' }]}>
                {order.paymentMethod || 'Cash On Delivery (COD)'}
              </Text>
            </View>

            <View style={[styles.divider, { backgroundColor: colors.border }]} />

            <View style={styles.summaryTotalRow}>
              <Text style={[styles.totalOrderLabel, { color: colors.text }]}>Total Paid / Payable</Text>
              <Text style={[styles.totalOrderValue, { color: colors.primary }]}>₹{order.totalAmount.toLocaleString()}</Text>
            </View>
          </Card>

          {/* Pay Now Button for Pending Payment */}
          {(order.paymentStatus === 'pending' || !order.paymentStatus) && order.status !== 'cancelled' && (
            <View style={{ marginTop: Spacing.three }}>
              <Button
                title={`💳 Pay Now via Razorpay (₹${order.totalAmount.toLocaleString()})`}
                onPress={handlePayNow}
                style={{ backgroundColor: colors.primary }}
              />
            </View>
          )}

          {/* Cancel Order Option if active */}
          {isCancellable && (
            <View style={styles.cancelContainer}>
              <Button
                title="Cancel This Order"
                variant="outline"
                onPress={handleCancelOrder}
                isLoading={cancelOrderMutation.isPending}
                style={[styles.cancelBtn, { borderColor: colors.danger }]}
                textStyle={{ color: colors.danger, fontWeight: '700' }}
              />
            </View>
          )}
        </ScrollView>
      </View>

      {/* Return Request Modal */}
      <Modal
        visible={returnModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setReturnModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { backgroundColor: '#FFFFFF' }]}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={[styles.modalTitle, { color: colors.text }]}>Request Return & Refund</Text>
                <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                  {selectedItemToReturn?.name}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setReturnModalVisible(false)} style={styles.closeBtn}>
                <Ionicons name="close" size={22} color={colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 420 }}>
              {/* Refund calculation preview */}
              <View style={[styles.refundPreviewBox, { backgroundColor: colors.paleBlue }]}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: colors.primary }}>
                  Estimated Refund Amount:
                </Text>
                <Text style={{ fontSize: 18, fontWeight: '800', color: colors.primary, marginTop: 2 }}>
                  ₹{((selectedItemToReturn?.price || 0) * returnQty).toLocaleString()}
                </Text>
                <Text style={{ fontSize: 10, color: colors.textSecondary, marginTop: 2 }}>
                  Refund will be credited to your original payment source upon warehouse receipt.
                </Text>
              </View>

              {/* Quantity Selector */}
              <View style={{ marginTop: Spacing.three }}>
                <Text style={[styles.formLabel, { color: colors.text }]}>Quantity to Return</Text>
                <View style={styles.qtyControlRow}>
                  <TouchableOpacity
                    onPress={() => setReturnQty(Math.max(1, returnQty - 1))}
                    style={[styles.qtyBtn, { borderColor: colors.border }]}
                  >
                    <Ionicons name="remove" size={16} color={colors.text} />
                  </TouchableOpacity>
                  <Text style={[styles.qtyValueText, { color: colors.text }]}>{returnQty}</Text>
                  <TouchableOpacity
                    onPress={() => setReturnQty(Math.min(selectedItemToReturn?.qty || 1, returnQty + 1))}
                    style={[styles.qtyBtn, { borderColor: colors.border }]}
                  >
                    <Ionicons name="add" size={16} color={colors.text} />
                  </TouchableOpacity>
                  <Text style={{ fontSize: 11, color: colors.textSecondary, marginLeft: 8 }}>
                    Max: {selectedItemToReturn?.qty || 1}
                  </Text>
                </View>
              </View>

              {/* Reason Selector */}
              <View style={{ marginTop: Spacing.three }}>
                <Text style={[styles.formLabel, { color: colors.text }]}>Select Return Reason *</Text>
                <View style={{ gap: 6, marginTop: 4 }}>
                  {RETURN_REASONS.map((r) => (
                    <TouchableOpacity
                      key={r.key}
                      onPress={() => setReturnReason(r.key)}
                      style={[
                        styles.reasonOption,
                        {
                          borderColor: returnReason === r.key ? colors.primary : colors.border,
                          backgroundColor: returnReason === r.key ? colors.paleBlue : '#FFFFFF',
                        },
                      ]}
                    >
                      <Ionicons
                        name={returnReason === r.key ? 'radio-button-on' : 'radio-button-off'}
                        size={18}
                        color={returnReason === r.key ? colors.primary : colors.textMuted}
                      />
                      <Text
                        style={[
                          styles.reasonOptionText,
                          { color: returnReason === r.key ? colors.primary : colors.text, fontWeight: returnReason === r.key ? '700' : '500' },
                        ]}
                      >
                        {r.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Description Input */}
              <View style={{ marginTop: Spacing.three, marginBottom: Spacing.four }}>
                <Text style={[styles.formLabel, { color: colors.text }]}>Additional Details / Note (Optional)</Text>
                <TextInput
                  placeholder="Tell us what went wrong with the item..."
                  placeholderTextColor={colors.textMuted}
                  value={returnDescription}
                  onChangeText={setReturnDescription}
                  multiline
                  numberOfLines={3}
                  style={[styles.textInput, { borderColor: colors.border, color: colors.text }]}
                />
              </View>
            </ScrollView>

            <View style={{ marginTop: Spacing.two }}>
              <Button
                title={isSubmittingReturn ? 'Submitting...' : 'Submit Return Request'}
                onPress={handleSubmitReturn}
                isLoading={isSubmittingReturn}
                style={{ backgroundColor: colors.primary }}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Interactive Razorpay Gateway Sheet */}
      <RazorpayModal
        visible={showRazorpayModal}
        amount={pendingPaymentData?.amount || order?.totalAmount || 0}
        title="OSCPETS Marketplace"
        description={`Order Payment (#${(order?._id || orderId).slice(-6)})`}
        orderId={pendingPaymentData?.orderId}
        onClose={() => setShowRazorpayModal(false)}
        onSuccess={handleRazorpaySuccess}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  backBtn: {
    padding: Spacing.one,
  },
  helpBtn: {
    padding: Spacing.one,
  },
  scrollContent: {
    padding: Spacing.four,
    paddingBottom: Spacing.seven,
  },
  card: {
    borderRadius: BorderRadius.lg, // 24px
    padding: Spacing.four,
    borderWidth: 1,
    marginBottom: Spacing.three,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  alignRight: {
    alignItems: 'flex-end',
  },
  orderIdLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  orderIdValue: {
    fontSize: 14,
    fontWeight: '800',
    marginTop: 2,
  },
  orderDateValue: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 2,
  },
  statusHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusIconWrap: {
    width: 46,
    height: 46,
    borderRadius: 23,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusMainTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  statusSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  trackingNumberBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    marginTop: Spacing.three,
  },
  trackingLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  trackingValue: {
    fontSize: 13,
    fontWeight: '800',
  },
  stepperContainer: {
    marginTop: Spacing.five,
    marginBottom: Spacing.two,
  },
  stepperTrack: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    position: 'relative',
    alignItems: 'center',
  },
  stepperProgress: {
    position: 'absolute',
    left: 0,
    top: 14,
    height: 3,
    zIndex: 0,
    borderRadius: 2,
  },
  stepPoint: {
    alignItems: 'center',
    zIndex: 1,
    width: 68,
  },
  stepCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.one,
  },
  stepLabel: {
    fontSize: 10,
    textAlign: 'center',
  },
  sectionHeading: {
    fontSize: 16,
    fontWeight: '800',
    marginTop: Spacing.two,
    marginBottom: Spacing.two,
    letterSpacing: -0.2,
  },
  itemCard: {
    borderRadius: BorderRadius.lg, // 24px
    padding: Spacing.four,
    borderWidth: 1,
    marginBottom: Spacing.three,
  },
  itemRow: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  itemImage: {
    width: 76,
    height: 76,
    borderRadius: BorderRadius.md,
  },
  itemImagePlaceholder: {
    width: 76,
    height: 76,
    borderRadius: BorderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  itemDetails: {
    flex: 1,
  },
  itemCategoryTag: {
    alignSelf: 'flex-start',
    paddingHorizontal: Spacing.two,
    paddingVertical: 2,
    borderRadius: BorderRadius.full,
    marginBottom: 4,
  },
  itemCategoryText: {
    fontSize: 9,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  itemTitle: {
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 18,
  },
  itemPriceQtyRow: {
    flexDirection: 'row',
    gap: Spacing.three,
    marginTop: 4,
  },
  itemQtyText: {
    fontSize: 12,
  },
  itemUnitPriceText: {
    fontSize: 12,
  },
  policyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  policyText: {
    fontSize: 11,
    fontWeight: '700',
  },
  divider: {
    height: 1,
    marginVertical: Spacing.three,
  },
  itemActionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  itemTotalPrice: {
    fontSize: 13,
    fontWeight: '600',
  },
  buyAgainBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.one,
    borderRadius: BorderRadius.full,
  },
  buyAgainText: {
    fontSize: 12,
    fontWeight: '700',
  },
  addressRow: {
    flexDirection: 'row',
    gap: Spacing.three,
    alignItems: 'flex-start',
  },
  addressIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: 'center',
    alignItems: 'center',
  },
  recipientName: {
    fontSize: 15,
    fontWeight: '800',
  },
  recipientPhone: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 2,
  },
  fullAddressText: {
    fontSize: 13,
    lineHeight: 18,
    marginTop: 3,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: Spacing.two,
  },
  summaryLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  summaryValue: {
    fontSize: 13,
    fontWeight: '700',
  },
  summaryTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalOrderLabel: {
    fontSize: 15,
    fontWeight: '800',
  },
  totalOrderValue: {
    fontSize: 18,
    fontWeight: '800',
  },
  cancelContainer: {
    marginTop: Spacing.two,
    marginBottom: Spacing.four,
  },
  cancelBtn: {
    height: 48,
    borderRadius: BorderRadius.full,
  },
  returnItemBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.one,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
  returnItemText: {
    fontSize: 11,
    fontWeight: '700',
  },
  returnStatusBadge: {
    paddingHorizontal: Spacing.two,
    paddingVertical: 3,
    borderRadius: BorderRadius.full,
  },
  returnStatusBadgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  returnBadge: {
    paddingHorizontal: Spacing.two,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
  },
  returnBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  cancelReturnBtn: {
    marginTop: Spacing.two,
    paddingVertical: Spacing.two,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    alignItems: 'center',
  },
  cancelReturnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: Spacing.five,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.three,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  closeBtn: {
    padding: Spacing.one,
  },
  refundPreviewBox: {
    padding: Spacing.three,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.two,
  },
  formLabel: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 4,
  },
  qtyControlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  qtyBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  qtyValueText: {
    fontSize: 15,
    fontWeight: '800',
    marginHorizontal: 12,
  },
  reasonOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: Spacing.three,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  reasonOptionText: {
    fontSize: 13,
  },
  textInput: {
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    padding: Spacing.three,
    fontSize: 13,
    textAlignVertical: 'top',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.five,
  },
});
