import React from 'react';
import { View, StyleSheet, Text, ScrollView, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { orderService } from '../../services/order.service';
import { Colors, Spacing } from '../../constants/theme';
import { useColorScheme } from 'react-native';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import Ionicons from '@expo/vector-icons/Ionicons';

export default function OrderDetailsScreen() {
  const router = useRouter();
  const searchParams = useLocalSearchParams();
  const orderId = (searchParams.id as string) || '';
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];
  const queryClient = useQueryClient();

  // Fetch Order Details
  const { data: orders, isLoading } = useQuery({
    queryKey: ['orderDetails', orderId],
    queryFn: () => orderService.getUserOrders('').then(all => all.find(o => o._id === orderId) || null),
    enabled: !!orderId,
  });

  const order = orders;

  const cancelOrderMutation = useMutation({
    mutationFn: (id: string) => orderService.updateOrderStatus(id, 'cancelled'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orderDetails', orderId] });
      queryClient.invalidateQueries({ queryKey: ['userOrders'] });
      Alert.alert('Success', 'Order cancelled successfully.');
    },
    onError: (err: any) => {
      Alert.alert('Error', err.userFriendlyMessage || 'Could not cancel order.');
    },
  });

  const handleCancelOrder = () => {
    Alert.alert(
      'Cancel Order',
      'Are you sure you want to cancel this order?',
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

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return colors.warning;
      case 'confirmed':
      case 'processing': return colors.primary;
      case 'ready_to_pick':
      case 'shipped': return '#8B5CF6';
      case 'delivered': return colors.success;
      case 'cancelled': return colors.danger;
      default: return colors.textSecondary;
    }
  };

  const formatStatus = (status: string) => {
    return status.replace(/_/g, ' ').toUpperCase();
  };

  if (isLoading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!order) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={{ color: colors.text, fontSize: 16 }}>Order details not found.</Text>
      </View>
    );
  }

  // Determine if order is cancellable
  const isCancellable = ['pending', 'confirmed', 'ready_to_pick'].includes(order.status);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.headerBar, { borderBottomColor: colors.border, backgroundColor: colors.backgroundElement }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Order Details</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Info Card */}
        <Card style={[styles.card, { borderColor: colors.border }]}>
          <View style={styles.rowBetween}>
            <Text style={[styles.orderLabel, { color: colors.text }]}>Order ID</Text>
            <Text style={[styles.orderValue, { color: colors.textSecondary }]}>#{order._id.toUpperCase()}</Text>
          </View>
          <View style={styles.rowBetween}>
            <Text style={[styles.orderLabel, { color: colors.text }]}>Date</Text>
            <Text style={[styles.orderValue, { color: colors.textSecondary }]}>
              {new Date(order.createdAt || '').toLocaleString()}
            </Text>
          </View>
          <View style={styles.rowBetween}>
            <Text style={[styles.orderLabel, { color: colors.text }]}>Status</Text>
            <View style={[styles.statusBadge, { backgroundColor: `${getStatusColor(order.status)}15` }]}>
              <Text style={[styles.statusText, { color: getStatusColor(order.status) }]}>
                {formatStatus(order.status)}
              </Text>
            </View>
          </View>
        </Card>

        {/* Shipping details */}
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Delivery Address</Text>
        <Card style={[styles.card, { borderColor: colors.border }]}>
          <Text style={[styles.customerName, { color: colors.text }]}>{order.customer.name}</Text>
          <Text style={[styles.customerDetail, { color: colors.textSecondary }]}>Phone: {order.customer.phone}</Text>
          <Text style={[styles.customerDetail, { color: colors.textSecondary, marginTop: 4 }]}>
            Address: {order.customer.address}
          </Text>
        </Card>

        {/* Items details */}
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Items Purchased</Text>
        <Card style={[styles.card, { borderColor: colors.border }]}>
          {order.items.map((item, idx) => (
            <View key={idx} style={styles.itemRow}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.itemName, { color: colors.text }]}>{item.name}</Text>
                <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
                  ₹{item.price} x {item.qty}
                </Text>
              </View>
              <Text style={[styles.itemSubtotal, { color: colors.text }]}>₹{item.price * item.qty}</Text>
            </View>
          ))}

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <View style={styles.rowBetween}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: colors.text }}>Total Amount</Text>
            <Text style={{ fontSize: 18, fontWeight: '800', color: colors.primary }}>₹{order.totalAmount}</Text>
          </View>
        </Card>

        {/* Actions */}
        {isCancellable && (
          <Button
            title="Cancel Order"
            variant="danger"
            onPress={handleCancelOrder}
            isLoading={cancelOrderMutation.isPending}
            style={styles.cancelBtn}
          />
        )}
      </ScrollView>
    </View>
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
    gap: Spacing.three,
  },
  card: {
    padding: Spacing.three,
    borderWidth: 1,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 4,
  },
  orderLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  orderValue: {
    fontSize: 13,
  },
  statusBadge: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginTop: Spacing.three,
    marginBottom: Spacing.one,
  },
  customerName: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 4,
  },
  customerDetail: {
    fontSize: 13,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 6,
  },
  itemName: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  itemSubtotal: {
    fontSize: 14,
    fontWeight: '700',
  },
  divider: {
    height: 1,
    marginVertical: Spacing.two,
  },
  cancelBtn: {
    marginTop: Spacing.four,
  },
});
