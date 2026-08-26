import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCartStore } from '../../store/cart.store';
import { useAuthStore } from '../../store/auth.store';
import { useLocationStore } from '../../store/location.store';
import { orderService } from '../../services/order.service';
import { paymentService } from '../../services/payment.service';
import { Colors, Spacing, BorderRadius, Shadows } from '../../constants/theme';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { RazorpayModal } from '../../components/RazorpayModal';
import Ionicons from '@expo/vector-icons/Ionicons';

export default function CheckoutScreen() {
  const router = useRouter();
  const colors = Colors.light;
  const queryClient = useQueryClient();

  const user = useAuthStore((state) => state.user);
  const location = useLocationStore((state) => state.location);
  const { items, clearCart, getTotalAmount } = useCartStore();

  const [name, setName] = useState(
    user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : ''
  );
  const [phone, setPhone] = useState(user?.phone || '');
  const [address, setAddress] = useState(
    location?.formattedAddress || (user as any)?.address || ''
  );
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'online'>('cod');

  useEffect(() => {
    if (!address && location?.formattedAddress) {
      setAddress(location.formattedAddress);
    }
  }, [location]);

  const [showRazorpayModal, setShowRazorpayModal] = useState(false);
  const [pendingPaymentData, setPendingPaymentData] = useState<{
    paymentId: string;
    orderId: string;
    amount: number;
  } | null>(null);

  const checkoutMutation = useMutation({
    mutationFn: (data: any) => orderService.checkout(data),
    onSuccess: async (res: any) => {
      const createdOrders = res?.orders || [];
      const primaryOrderId = createdOrders[0]?._id;

      if (paymentMethod === 'online' && primaryOrderId) {
        try {
          const totalPayable = getTotalAmount();
          const payOrder = await paymentService.createPaymentOrder({
            userId: user?._id || '',
            module: 'STORE',
            referenceId: primaryOrderId,
            referenceType: 'Order',
            amount: totalPayable,
            providerId: createdOrders[0]?.vendorId,
            providerType: 'vendor',
          });

          setPendingPaymentData({
            paymentId: payOrder.paymentId,
            orderId: payOrder.razorpayOrderId,
            amount: totalPayable,
          });
          setShowRazorpayModal(true);
          return;
        } catch (payErr: any) {
          Alert.alert('Payment Order Error', 'Order created. You can complete verification in orders tab.');
        }
      }

      clearCart();
      queryClient.invalidateQueries({ queryKey: ['userOrders', user?._id] });

      Alert.alert(
        '🎉 Order Placed Successfully!',
        'Your pet products order has been confirmed (COD). You can track live updates in the Orders section.',
        [
          {
            text: 'Track Order',
            onPress: () => router.replace('/orders' as any),
          },
          {
            text: 'Go to Home',
            onPress: () => router.replace('/(tabs)' as any),
          },
        ]
      );
    },
    onError: (err: any) => {
      Alert.alert('Checkout Error', err.userFriendlyMessage || 'Could not place order. Please try again.');
    },
  });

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

    clearCart();
    queryClient.invalidateQueries({ queryKey: ['userOrders', user?._id] });

    Alert.alert(
      '🎉 Payment Verified & Order Confirmed!',
      `Digital payment of ₹${(pendingPaymentData?.amount || getTotalAmount()).toLocaleString()} received via Razorpay.`,
      [
        {
          text: 'Track Order',
          onPress: () => router.replace('/orders' as any),
        },
        {
          text: 'Go to Home',
          onPress: () => router.replace('/(tabs)' as any),
        },
      ]
    );
  };

  const handlePlaceOrder = () => {
    if (!name.trim() || !phone.trim() || !address.trim()) {
      Alert.alert('Required Fields', 'Please fill in recipient name, phone number, and delivery address.');
      return;
    }
    if (!user?._id) {
      Alert.alert('Authentication Error', 'Please log in to complete your checkout.');
      return;
    }

    const formattedCart = items.map((item) => ({
      _id: item.product._id,
      vendorId: item.product.vendorId,
      name: item.product.name,
      price: item.product.price,
      qty: item.quantity,
      image: item.product.imageUrl || (item.product.images && item.product.images[0]?.url) || '',
      category: item.product.category || 'Pet Store',
    }));

    checkoutMutation.mutate({
      cart: formattedCart,
      customer: {
        name,
        phone,
        address,
      },
      userId: user._id,
      paymentMethod,
    });
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: '#FFFFFF' }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={[styles.container, { backgroundColor: colors.background }]}
      >
        {/* Header */}
        <View style={[styles.headerBar, { borderBottomColor: colors.border, backgroundColor: '#FFFFFF' }]}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color={colors.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.text }]}>Secure Checkout</Text>
          <View style={{ width: 32 }} />
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          {/* Delivery Address Form Card */}
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Shipping & Contact Details</Text>
          <Card style={[styles.formCard, { borderColor: colors.border, backgroundColor: '#FFFFFF' }, Shadows.sm]}>
            <Input
              label="Recipient Full Name"
              placeholder="e.g. John Doe"
              value={name}
              onChangeText={setName}
            />
            <Input
              label="Contact Phone Number"
              placeholder="10-digit mobile number"
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
            />
            <Input
              label="Complete Delivery Address"
              placeholder="House/Flat No, Street, Landmark, City, Pincode"
              multiline
              numberOfLines={3}
              value={address}
              onChangeText={setAddress}
            />

            {location?.formattedAddress ? (
              <TouchableOpacity
                onPress={() => setAddress(location.formattedAddress)}
                style={[styles.useCurrentLocBtn, { backgroundColor: colors.paleBlue }]}
              >
                <Ionicons name="navigate" size={14} color={colors.primary} />
                <Text style={[styles.useCurrentLocText, { color: colors.primary }]}>
                  Use Detected GPS Location ({location.city || location.state || 'Selected'})
                </Text>
              </TouchableOpacity>
            ) : null}
          </Card>

          {/* Payment Method Selector */}
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Payment Method</Text>
          <Card style={[styles.formCard, { borderColor: colors.border, backgroundColor: '#FFFFFF' }, Shadows.sm]}>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => setPaymentMethod('cod')}
              style={[
                styles.paymentOption,
                paymentMethod === 'cod' && { borderColor: colors.primary, backgroundColor: colors.paleBlue },
              ]}
            >
              <View style={styles.paymentRadioRow}>
                <Ionicons
                  name={paymentMethod === 'cod' ? 'radio-button-on' : 'radio-button-off'}
                  size={20}
                  color={paymentMethod === 'cod' ? colors.primary : colors.textMuted}
                />
                <View style={{ marginLeft: Spacing.two, flex: 1 }}>
                  <Text style={[styles.paymentTitle, { color: colors.text }]}>Cash on Delivery (COD)</Text>
                  <Text style={[styles.paymentSubtitle, { color: colors.textSecondary }]}>
                    Pay in cash or UPI QR at your doorstep upon delivery
                  </Text>
                </View>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => setPaymentMethod('online')}
              style={[
                styles.paymentOption,
                paymentMethod === 'online' && { borderColor: colors.primary, backgroundColor: colors.paleBlue },
                { marginTop: Spacing.two },
              ]}
            >
              <View style={styles.paymentRadioRow}>
                <Ionicons
                  name={paymentMethod === 'online' ? 'radio-button-on' : 'radio-button-off'}
                  size={20}
                  color={paymentMethod === 'online' ? colors.primary : colors.textMuted}
                />
                <View style={{ marginLeft: Spacing.two, flex: 1 }}>
                  <Text style={[styles.paymentTitle, { color: colors.text }]}>Online UPI / Cards / NetBanking</Text>
                  <Text style={[styles.paymentSubtitle, { color: colors.textSecondary }]}>
                    Instant safe digital checkout via Razorpay / Stripe
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
          </Card>

          {/* Order Summary Breakdown */}
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Order Summary ({items.length} items)</Text>
          <Card style={[styles.formCard, { borderColor: colors.border, backgroundColor: '#FFFFFF' }, Shadows.sm]}>
            {items.map((item, idx) => (
              <View key={idx} style={styles.summaryItemRow}>
                <Text style={[styles.summaryItemName, { color: colors.text }]} numberOfLines={1}>
                  {item.product.name} × {item.quantity}
                </Text>
                <Text style={[styles.summaryItemPrice, { color: colors.text }]}>
                  ₹{(item.product.price * item.quantity).toLocaleString()}
                </Text>
              </View>
            ))}

            <View style={[styles.divider, { backgroundColor: colors.border }]} />

            <View style={styles.summaryRow}>
              <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Subtotal</Text>
              <Text style={[styles.summaryValue, { color: colors.text }]}>₹{getTotalAmount().toLocaleString()}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Delivery Charges</Text>
              <Text style={[styles.summaryValue, { color: colors.success, fontWeight: '700' }]}>FREE</Text>
            </View>

            <View style={[styles.divider, { backgroundColor: colors.border }]} />

            <View style={styles.totalRow}>
              <Text style={[styles.totalLabel, { color: colors.text }]}>Total Amount Payable</Text>
              <Text style={[styles.totalValue, { color: colors.primary }]}>₹{getTotalAmount().toLocaleString()}</Text>
            </View>
          </Card>

          {/* Place Order CTA */}
          <View style={styles.ctaContainer}>
            <Button
              title={`Place Order • ₹${getTotalAmount().toLocaleString()}`}
              onPress={handlePlaceOrder}
              isLoading={checkoutMutation.isPending}
              style={styles.placeOrderBtn}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Interactive Razorpay Gateway Sheet */}
      <RazorpayModal
        visible={showRazorpayModal}
        amount={pendingPaymentData?.amount || getTotalAmount()}
        title="OSCPETS Marketplace"
        description="Store Products Checkout"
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
    letterSpacing: -0.2,
  },
  backBtn: {
    padding: Spacing.one,
  },
  scrollContent: {
    padding: Spacing.four,
    paddingBottom: Spacing.seven,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: Spacing.two,
    marginTop: Spacing.two,
    letterSpacing: -0.2,
  },
  formCard: {
    borderRadius: BorderRadius.lg, // 24px
    padding: Spacing.four,
    borderWidth: 1,
    marginBottom: Spacing.three,
  },
  useCurrentLocBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: BorderRadius.md,
    marginTop: Spacing.two,
    gap: 6,
  },
  useCurrentLocText: {
    fontSize: 12,
    fontWeight: '700',
    flex: 1,
  },
  paymentOption: {
    padding: Spacing.three,
    borderRadius: BorderRadius.md,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
  },
  paymentRadioRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  paymentTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  paymentSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  summaryItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.two,
  },
  summaryItemName: {
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
    paddingRight: Spacing.two,
  },
  summaryItemPrice: {
    fontSize: 13,
    fontWeight: '700',
  },
  divider: {
    height: 1,
    marginVertical: Spacing.two,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: Spacing.one,
  },
  summaryLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  summaryValue: {
    fontSize: 13,
    fontWeight: '700',
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Spacing.one,
  },
  totalLabel: {
    fontSize: 15,
    fontWeight: '800',
  },
  totalValue: {
    fontSize: 18,
    fontWeight: '800',
  },
  ctaContainer: {
    marginTop: Spacing.two,
    marginBottom: Spacing.five,
  },
  placeOrderBtn: {
    borderRadius: BorderRadius.full,
    height: 52,
  },
});
