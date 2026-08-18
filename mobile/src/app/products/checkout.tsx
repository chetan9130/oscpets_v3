import React, { useState } from 'react';
import { View, StyleSheet, Text, ScrollView, TouchableOpacity, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCartStore } from '../../store/cart.store';
import { useAuthStore } from '../../store/auth.store';
import { orderService } from '../../services/order.service';
import { Colors, Spacing } from '../../constants/theme';
import { useColorScheme } from 'react-native';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import Ionicons from '@expo/vector-icons/Ionicons';

export default function CheckoutScreen() {
  const router = useRouter();
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];
  const queryClient = useQueryClient();

  const user = useAuthStore((state) => state.user);
  const { items, clearCart, getTotalAmount } = useCartStore();

  const [name, setName] = useState(user ? `${user.firstName} ${user.lastName}` : '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [address, setAddress] = useState('');

  const checkoutMutation = useMutation({
    mutationFn: (data: any) => orderService.checkout(data),
    onSuccess: (data) => {
      clearCart();
      queryClient.invalidateQueries({ queryKey: ['userOrders', user?._id] });
      
      Alert.alert(
        'Order Placed!',
        'Your order has been placed successfully and sent to vendor(s) for packaging.',
        [
          {
            text: 'View Orders',
            onPress: () => router.replace('/orders'),
          },
          {
            text: 'Go to Home',
            onPress: () => router.replace('/(tabs)'),
          },
        ]
      );
    },
    onError: (err: any) => {
      Alert.alert('Checkout Error', err.userFriendlyMessage || 'Could not place order. Please try again.');
    },
  });

  const handlePlaceOrder = () => {
    if (!name.trim() || !phone.trim() || !address.trim()) {
      Alert.alert('Required Fields', 'Please complete delivery name, phone, and address.');
      return;
    }
    if (!user?._id) {
      Alert.alert('Authentication Error', 'Log in to place orders.');
      return;
    }

    const formattedCart = items.map((item) => ({
      _id: item.product._id,
      vendorId: item.product.vendorId,
      name: item.product.name,
      price: item.product.price,
      qty: item.quantity,
    }));

    checkoutMutation.mutate({
      cart: formattedCart,
      customer: {
        name,
        phone,
        address,
      },
      userId: user._id,
    });
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      {/* Header */}
      <View style={[styles.headerBar, { borderBottomColor: colors.border, backgroundColor: colors.backgroundElement }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Checkout</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        {/* Delivery Address Form */}
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Delivery Address</Text>
        <Card style={[styles.formCard, { borderColor: colors.border }]}>
          <Input label="Recipient Name" placeholder="Recipient's Name" value={name} onChangeText={setName} />
          <Input label="Phone Number" placeholder="10-digit mobile number" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
          <Input label="Delivery Address" placeholder="Flat, Street, Area, Pincode" value={address} onChangeText={setAddress} style={{ marginBottom: 0 }} />
        </Card>

        {/* Order Items Summary */}
        <Text style={[styles.sectionTitle, { color: colors.text, marginTop: Spacing.four }]}>Order Summary</Text>
        <Card style={[styles.formCard, { borderColor: colors.border }]}>
          {items.map((item) => (
            <View key={item.product._id} style={styles.itemRow}>
              <Text style={[styles.itemName, { color: colors.text }]} numberOfLines={1}>
                {item.product.name} <Text style={{ fontWeight: '400', color: colors.textSecondary }}>x{item.quantity}</Text>
              </Text>
              <Text style={[styles.itemPrice, { color: colors.text }]}>
                ₹{item.product.price * item.quantity}
              </Text>
            </View>
          ))}

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <View style={styles.summaryRow}>
            <Text style={{ color: colors.textSecondary, fontWeight: '500' }}>Items Total</Text>
            <Text style={{ color: colors.text, fontWeight: '600' }}>₹{getTotalAmount()}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={{ color: colors.textSecondary, fontWeight: '500' }}>Delivery</Text>
            <Text style={{ color: colors.success, fontWeight: '700' }}>FREE</Text>
          </View>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <View style={styles.summaryRow}>
            <Text style={{ color: colors.text, fontWeight: '700', fontSize: 16 }}>Order Total</Text>
            <Text style={{ color: colors.primary, fontWeight: '800', fontSize: 18 }}>₹{getTotalAmount()}</Text>
          </View>
        </Card>

        {/* Action Button */}
        <Button
          title="Place Order"
          onPress={handlePlaceOrder}
          isLoading={checkoutMutation.isPending}
          style={styles.actionButton}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.four,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  backBtn: {
    padding: Spacing.one,
  },
  scrollContent: {
    padding: Spacing.four,
    paddingBottom: Spacing.six,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: Spacing.two,
  },
  formCard: {
    borderWidth: 1,
    padding: Spacing.three,
    borderRadius: 16,
    marginBottom: Spacing.two,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 4,
  },
  itemName: {
    fontSize: 14,
    fontWeight: '600',
    flex: 1,
    paddingRight: Spacing.three,
  },
  itemPrice: {
    fontSize: 14,
    fontWeight: '700',
  },
  divider: {
    height: 1,
    marginVertical: Spacing.two,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 2,
  },
  actionButton: {
    marginTop: Spacing.four,
  },
});
