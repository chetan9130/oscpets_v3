import React from 'react';
import {
  View,
  StyleSheet,
  Text,
  FlatList,
  Image,
  TouchableOpacity,
  SafeAreaView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useCartStore } from '../../store/cart.store';
import { Colors, Spacing, BorderRadius, Shadows } from '../../constants/theme';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import Ionicons from '@expo/vector-icons/Ionicons';

export default function CartScreen() {
  const router = useRouter();
  const colors = Colors.light;

  const { items, updateQuantity, removeItem, getTotalAmount, clearCart } = useCartStore();

  const renderCartItem = ({ item }: { item: any }) => (
    <Card
      style={[
        styles.cartItemCard,
        { borderColor: colors.border, backgroundColor: '#FFFFFF' },
        Shadows.sm,
      ]}
    >
      {item.product.imageUrl || (item.product.images && item.product.images[0]?.url) ? (
        <Image
          source={{ uri: item.product.imageUrl || item.product.images[0]?.url }}
          style={styles.productImage}
        />
      ) : (
        <View style={[styles.imagePlaceholder, { backgroundColor: colors.paleBlue }]}>
          <Ionicons name="cube-outline" size={32} color={colors.primary} />
        </View>
      )}

      <View style={styles.itemInfo}>
        <Text style={[styles.productName, { color: colors.text }]} numberOfLines={1}>
          {item.product.name}
        </Text>
        <Text style={[styles.productCategory, { color: colors.textSecondary }]}>
          {item.product.category || 'Pet Product'}
        </Text>
        <Text style={[styles.productPrice, { color: colors.primary }]}>
          ₹{item.product.price}
        </Text>

        {/* Quantity Controls */}
        <View style={styles.quantityControls}>
          <TouchableOpacity
            onPress={() => updateQuantity(item.product._id, item.quantity - 1)}
            style={[styles.qtyBtn, { backgroundColor: colors.backgroundSelected, borderColor: colors.border }]}
          >
            <Ionicons name="remove" size={16} color={colors.text} />
          </TouchableOpacity>
          <Text style={[styles.qtyText, { color: colors.text }]}>{item.quantity}</Text>
          <TouchableOpacity
            onPress={() => updateQuantity(item.product._id, item.quantity + 1)}
            style={[styles.qtyBtn, { backgroundColor: colors.backgroundSelected, borderColor: colors.border }]}
          >
            <Ionicons name="add" size={16} color={colors.text} />
          </TouchableOpacity>
        </View>
      </View>

      <TouchableOpacity
        onPress={() => removeItem(item.product._id)}
        style={[styles.removeButton, { backgroundColor: '#FEE2E2' }]}
      >
        <Ionicons name="trash-outline" size={18} color={colors.danger} />
      </TouchableOpacity>
    </Card>
  );

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: '#FFFFFF' }]}>
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        {/* Header */}
        <View style={[styles.headerBar, { borderBottomColor: colors.border, backgroundColor: '#FFFFFF' }]}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color={colors.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.text }]}>Shopping Cart</Text>
          {items.length > 0 ? (
            <TouchableOpacity onPress={clearCart} style={styles.clearBtn}>
              <Text style={[styles.clearText, { color: colors.danger }]}>Clear</Text>
            </TouchableOpacity>
          ) : (
            <View style={{ width: 40 }} />
          )}
        </View>

        {items.length > 0 ? (
          <>
            <FlatList
              data={items}
              renderItem={renderCartItem}
              keyExtractor={(item) => item.product._id}
              contentContainerStyle={styles.listContent}
            />

            {/* Pricing Summary (Amazon & Flipkart Style) */}
            <View
              style={[
                styles.summaryContainer,
                { backgroundColor: '#FFFFFF', borderTopColor: colors.border },
                Shadows.md,
              ]}
            >
              <View style={styles.summaryRow}>
                <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>
                  Items Subtotal ({items.reduce((s, i) => s + i.quantity, 0)} items)
                </Text>
                <Text style={[styles.summaryValue, { color: colors.text }]}>
                  ₹{getTotalAmount().toLocaleString()}
                </Text>
              </View>

              <View style={styles.summaryRow}>
                <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Delivery Fee</Text>
                <Text style={[styles.summaryValue, { color: colors.success, fontWeight: '700' }]}>FREE</Text>
              </View>

              <View style={[styles.divider, { backgroundColor: colors.border }]} />

              <View style={styles.totalRow}>
                <View>
                  <Text style={[styles.totalLabel, { color: colors.textSecondary }]}>Total Payable</Text>
                  <Text style={[styles.totalValue, { color: colors.primary }]}>
                    ₹{getTotalAmount().toLocaleString()}
                  </Text>
                </View>

                <Button
                  title="Proceed to Checkout"
                  onPress={() => router.push('/products/checkout')}
                  style={styles.checkoutBtn}
                />
              </View>
            </View>
          </>
        ) : (
          <View style={styles.emptyContainer}>
            <View style={[styles.emptyIconWrap, { backgroundColor: colors.paleBlue }]}>
              <Ionicons name="cart-outline" size={48} color={colors.primary} />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.text }]}>Your Cart is Empty</Text>
            <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
              Explore our pet store for nutritious food, treats, toys, and healthcare supplies.
            </Text>
            <TouchableOpacity
              onPress={() => router.push('/(tabs)/store')}
              style={[styles.startShoppingBtn, { backgroundColor: colors.primary }, Shadows.md]}
            >
              <Text style={styles.startShoppingText}>Explore Pet Store</Text>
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
  clearBtn: {
    padding: Spacing.one,
  },
  clearText: {
    fontSize: 13,
    fontWeight: '700',
  },
  listContent: {
    padding: Spacing.four,
    gap: Spacing.three,
  },
  cartItemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.three,
    borderRadius: BorderRadius.lg, // 24px
    borderWidth: 1,
    gap: Spacing.three,
  },
  productImage: {
    width: 76,
    height: 76,
    borderRadius: BorderRadius.md,
  },
  imagePlaceholder: {
    width: 76,
    height: 76,
    borderRadius: BorderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  itemInfo: {
    flex: 1,
  },
  productName: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 2,
  },
  productCategory: {
    fontSize: 11,
    fontWeight: '500',
    marginBottom: 4,
  },
  productPrice: {
    fontSize: 15,
    fontWeight: '800',
    marginBottom: Spacing.two,
  },
  quantityControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  qtyBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
  },
  qtyText: {
    fontSize: 14,
    fontWeight: '800',
    paddingHorizontal: Spacing.one,
  },
  removeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  summaryContainer: {
    padding: Spacing.four,
    borderTopWidth: 1,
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
  divider: {
    height: 1,
    marginVertical: Spacing.two,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Spacing.one,
  },
  totalLabel: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  totalValue: {
    fontSize: 20,
    fontWeight: '800',
  },
  checkoutBtn: {
    minWidth: 180,
    borderRadius: BorderRadius.full,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.five,
  },
  emptyIconWrap: {
    width: 88,
    height: 88,
    borderRadius: 44,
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
  startShoppingBtn: {
    paddingHorizontal: Spacing.six,
    paddingVertical: Spacing.three,
    borderRadius: BorderRadius.full,
  },
  startShoppingText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
