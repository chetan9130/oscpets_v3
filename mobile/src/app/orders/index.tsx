import React from 'react';
import {
  View,
  StyleSheet,
  Text,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  SafeAreaView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '../../store/auth.store';
import { orderService } from '../../services/order.service';
import { Colors, Spacing, BorderRadius, Shadows } from '../../constants/theme';
import { Card } from '../../components/ui/Card';
import Ionicons from '@expo/vector-icons/Ionicons';

export default function OrdersScreen() {
  const router = useRouter();
  const colors = Colors.light;
  const user = useAuthStore((state) => state.user);

  // Fetch Orders
  const { data: orders, isLoading, refetch } = useQuery({
    queryKey: ['userOrders', user?._id],
    queryFn: () => (user?._id ? orderService.getUserOrders(user._id) : Promise.resolve([])),
    enabled: !!user?._id,
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'returned':
      case 'return_successful':
        return { color: colors.success, bg: '#DCFCE7', label: 'Return Successful', icon: 'return-down-back' as const };
      case 'delivered':
        return { color: colors.success, bg: '#DCFCE7', label: 'Delivered', icon: 'checkmark-circle' as const };
      case 'shipped':
      case 'ready_to_pick':
        return { color: '#8B5CF6', bg: '#EDE9FE', label: 'Shipped', icon: 'cube' as const };
      case 'out_for_delivery':
        return { color: '#06B6D4', bg: '#CFFAFE', label: 'Out for Delivery', icon: 'bicycle' as const };
      case 'cancelled':
        return { color: colors.danger, bg: '#FEE2E2', label: 'Cancelled', icon: 'close-circle' as const };
      case 'pending':
        return { color: colors.warning, bg: '#FEF3C7', label: 'Pending', icon: 'time' as const };
      case 'confirmed':
      default:
        return { color: colors.primary, bg: colors.paleBlue, label: 'Confirmed', icon: 'checkmark-circle-outline' as const };
    }
  };

  const renderOrderItem = ({ item }: { item: any }) => {
    const badge = getStatusBadge(item.status);
    const firstItem = item.items && item.items[0];
    const totalItems = item.items ? item.items.reduce((sum: number, i: any) => sum + (i.qty || 1), 0) : 1;

    return (
      <Card
        style={[
          styles.orderCard,
          { borderColor: colors.border, backgroundColor: '#FFFFFF' },
          Shadows.sm,
        ]}
      >
        <TouchableOpacity
          activeOpacity={0.88}
          onPress={() => router.push(`/orders/${item._id}` as any)}
        >
          {/* Order Header Summary Bar */}
          <View style={styles.orderHeader}>
            <View>
              <Text style={[styles.orderNumber, { color: colors.text }]}>
                Order #{item._id.slice(-8).toUpperCase()}
              </Text>
              <Text style={[styles.orderDate, { color: colors.textSecondary }]}>
                Placed on {new Date(item.createdAt || '').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
              </Text>
            </View>

            <View style={[styles.statusBadge, { backgroundColor: badge.bg }]}>
              <Ionicons name={badge.icon} size={13} color={badge.color} style={{ marginRight: 4 }} />
              <Text style={[styles.statusText, { color: badge.color }]}>{badge.label}</Text>
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          {/* Product Items Details (Flipkart/Amazon style) */}
          <View style={styles.productRow}>
            {firstItem?.image ? (
              <Image source={{ uri: firstItem.image }} style={styles.productImage} />
            ) : (
              <View style={[styles.productImagePlaceholder, { backgroundColor: colors.paleBlue }]}>
                <Ionicons name="cube-outline" size={28} color={colors.primary} />
              </View>
            )}

            <View style={styles.productDetails}>
              <Text style={[styles.productName, { color: colors.text }]} numberOfLines={2}>
                {firstItem?.name || 'Pet Care Product'}
              </Text>
              {item.items.length > 1 && (
                <Text style={[styles.moreItemsText, { color: colors.textSecondary }]}>
                  +{item.items.length - 1} more items ({totalItems} total)
                </Text>
              )}

              <View style={styles.priceContainer}>
                <Text style={[styles.orderPrice, { color: colors.primary }]}>
                  ₹{item.totalAmount ? item.totalAmount.toLocaleString() : 0}
                </Text>
                <Text style={[styles.deliveryNotice, { color: item.status === 'delivered' ? colors.success : colors.textSecondary }]}>
                  {item.status === 'delivered' ? '✓ Delivered' : '⚡ Delivery in 2-3 Days'}
                </Text>
              </View>
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          {/* Card Actions Footer */}
          <View style={styles.orderFooter}>
            <View style={styles.viewDetailsRow}>
              <Text style={[styles.viewDetailsText, { color: colors.primary }]}>View Order & Track Package</Text>
              <Ionicons name="chevron-forward" size={14} color={colors.primary} />
            </View>
            <Text style={[styles.itemCountText, { color: colors.textSecondary }]}>
              {totalItems} item{totalItems > 1 ? 's' : ''}
            </Text>
          </View>
        </TouchableOpacity>
      </Card>
    );
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: '#FFFFFF' }]}>
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        {/* Top Header */}
        <View
          style={[
            styles.headerBar,
            { borderBottomColor: colors.border, backgroundColor: '#FFFFFF' },
          ]}
        >
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color={colors.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.text }]}>Your Orders</Text>
          <TouchableOpacity onPress={() => refetch()} style={styles.refreshBtn}>
            <Ionicons name="refresh" size={20} color={colors.primary} />
          </TouchableOpacity>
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
            <View style={[styles.emptyIconCircle, { backgroundColor: colors.paleBlue }]}>
              <Ionicons name="bag-outline" size={48} color={colors.primary} />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.text }]}>No Orders Found</Text>
            <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
              You haven't placed any orders yet. Discover high quality pet food, toys, and supplies.
            </Text>
            <TouchableOpacity
              onPress={() => router.push('/(tabs)/store' as any)}
              style={[styles.shopNowBtn, { backgroundColor: colors.primary }, Shadows.md]}
            >
              <Text style={styles.shopNowBtnText}>Browse Pet Store</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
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
  refreshBtn: {
    padding: Spacing.one,
  },
  listContent: {
    padding: Spacing.four,
    gap: Spacing.three,
  },
  orderCard: {
    borderRadius: BorderRadius.lg, // 24px
    padding: Spacing.four,
    borderWidth: 1,
    marginBottom: Spacing.two,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  orderNumber: {
    fontSize: 15,
    fontWeight: '800',
  },
  orderDate: {
    fontSize: 12,
    marginTop: 2,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '800',
  },
  divider: {
    height: 1,
    marginVertical: Spacing.three,
  },
  productRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  productImage: {
    width: 68,
    height: 68,
    borderRadius: BorderRadius.md,
  },
  productImagePlaceholder: {
    width: 68,
    height: 68,
    borderRadius: BorderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  productDetails: {
    flex: 1,
  },
  productName: {
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 18,
  },
  moreItemsText: {
    fontSize: 11,
    marginTop: 2,
    fontWeight: '600',
  },
  priceContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Spacing.one,
  },
  orderPrice: {
    fontSize: 16,
    fontWeight: '800',
  },
  deliveryNotice: {
    fontSize: 11,
    fontWeight: '700',
  },
  orderFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  viewDetailsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  viewDetailsText: {
    fontSize: 13,
    fontWeight: '700',
  },
  itemCountText: {
    fontSize: 12,
    fontWeight: '500',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.five,
  },
  emptyIconCircle: {
    width: 90,
    height: 90,
    borderRadius: 45,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.three,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '800',
    marginBottom: Spacing.one,
  },
  emptySubtitle: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: Spacing.four,
    paddingHorizontal: Spacing.four,
  },
  shopNowBtn: {
    paddingHorizontal: Spacing.six,
    paddingVertical: Spacing.three,
    borderRadius: BorderRadius.full,
  },
  shopNowBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
