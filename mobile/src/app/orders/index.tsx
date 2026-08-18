import React from 'react';
import { View, StyleSheet, Text, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '../../store/auth.store';
import { orderService } from '../../services/order.service';
import { Colors, Spacing } from '../../constants/theme';
import { useColorScheme } from 'react-native';
import { Card } from '../../components/ui/Card';
import Ionicons from '@expo/vector-icons/Ionicons';

export default function OrdersScreen() {
  const router = useRouter();
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];
  const user = useAuthStore((state) => state.user);

  // Fetch Orders
  const { data: orders, isLoading, refetch } = useQuery({
    queryKey: ['userOrders', user?._id],
    queryFn: () => (user?._id ? orderService.getUserOrders(user._id) : Promise.resolve([])),
    enabled: !!user?._id,
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return colors.warning;
      case 'confirmed':
      case 'processing': return colors.primary;
      case 'ready_to_pick':
      case 'shipped': return '#8B5CF6'; // purple
      case 'delivered': return colors.success;
      case 'cancelled': return colors.danger;
      default: return colors.textSecondary;
    }
  };

  const formatStatus = (status: string) => {
    return status.replace(/_/g, ' ').toUpperCase();
  };

  const renderOrderItem = ({ item }: { item: any }) => (
    <Card style={[styles.orderCard, { borderColor: colors.border }]}>
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={() => router.push(`/orders/${item._id}`)}
      >
        <View style={styles.orderHeader}>
          <Text style={[styles.orderNumber, { color: colors.text }]}>Order #{item._id.slice(-6).toUpperCase()}</Text>
          <Text style={[styles.orderDate, { color: colors.textSecondary }]}>
            {new Date(item.createdAt).toLocaleDateString()}
          </Text>
        </View>

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        {/* Preview first item name */}
        <Text style={[styles.productPreview, { color: colors.text }]} numberOfLines={1}>
          {item.items[0]?.name || 'Pet Product'}
          {item.items.length > 1 ? ` + ${item.items.length - 1} more items` : ''}
        </Text>

        <View style={styles.orderFooter}>
          <View style={[styles.statusBadge, { backgroundColor: `${getStatusColor(item.status)}15` }]}>
            <Text style={[styles.statusText, { color: getStatusColor(item.status) }]}>
              {formatStatus(item.status)}
            </Text>
          </View>
          <Text style={[styles.orderPrice, { color: colors.primary }]}>₹{item.totalAmount}</Text>
        </View>
      </TouchableOpacity>
    </Card>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.headerBar, { borderBottomColor: colors.border, backgroundColor: colors.backgroundElement }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>My Orders</Text>
        <View style={{ width: 24 }} />
      </View>

      {isLoading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : orders && orders.length > 0 ? (
        <FlatList
          data={orders}
          renderItem={renderOrderItem}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.listContent}
          onRefresh={refetch}
          refreshing={isLoading}
        />
      ) : (
        <View style={styles.centerContainer}>
          <Ionicons name="cube-outline" size={70} color={colors.textSecondary} style={{ marginBottom: Spacing.three }} />
          <Text style={[styles.emptyTitle, { color: colors.text }]}>No orders placed yet</Text>
          <Text style={[styles.emptyDesc, { color: colors.textSecondary }]}>
            Your order history from the Pet Store will show up here.
          </Text>
        </View>
      )}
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
  listContent: {
    padding: Spacing.four,
    gap: Spacing.three,
  },
  orderCard: {
    padding: Spacing.three,
    borderWidth: 1,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orderNumber: {
    fontSize: 15,
    fontWeight: '700',
  },
  orderDate: {
    fontSize: 12,
  },
  divider: {
    height: 1,
    marginVertical: Spacing.two,
  },
  productPreview: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: Spacing.two,
  },
  orderFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Spacing.one,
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
  orderPrice: {
    fontSize: 16,
    fontWeight: '800',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.five,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: Spacing.two,
  },
  emptyDesc: {
    fontSize: 14,
    textAlign: 'center',
  },
});
