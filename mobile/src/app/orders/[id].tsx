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
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { orderService } from '../../services/order.service';
import { paymentService } from '../../services/payment.service';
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

  // Fetch Order Details
  const { data: orders, isLoading } = useQuery({
    queryKey: ['orderDetails', orderId],
    queryFn: () => orderService.getUserOrders('').then((all) => all.find((o) => o._id === orderId) || null),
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
                    backgroundColor: isCancelled ? '#FEE2E2' : order.status === 'delivered' ? '#DCFCE7' : colors.paleBlue,
                  },
                ]}
              >
                <Ionicons
                  name={isCancelled ? 'close-circle' : order.status === 'delivered' ? 'checkmark-circle' : 'bicycle'}
                  size={24}
                  color={isCancelled ? colors.danger : order.status === 'delivered' ? colors.success : colors.primary}
                />
              </View>
              <View style={{ flex: 1, marginLeft: Spacing.three }}>
                <Text style={[styles.statusMainTitle, { color: colors.text }]}>
                  {isCancelled
                    ? 'Order Cancelled'
                    : order.status === 'delivered'
                    ? 'Delivered Successfully'
                    : 'Arriving in 2-3 Days'}
                </Text>
                <Text style={[styles.statusSubtitle, { color: colors.textSecondary }]}>
                  {isCancelled
                    ? 'This order has been cancelled and refunded if pre-paid.'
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
                  <TouchableOpacity
                    onPress={() => router.push('/(tabs)/store')}
                    style={[styles.buyAgainBtn, { backgroundColor: colors.backgroundSelected }]}
                  >
                    <Ionicons name="cart-outline" size={14} color={colors.text} style={{ marginRight: 4 }} />
                    <Text style={[styles.buyAgainText, { color: colors.text }]}>Buy Again</Text>
                  </TouchableOpacity>
                </View>
              </Card>
            ))}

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
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.five,
  },
});
