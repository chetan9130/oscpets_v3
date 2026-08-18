import React from 'react';
import { View, StyleSheet, Text, FlatList, Image, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { useCartStore } from '../../store/cart.store';
import { Colors, Spacing } from '../../constants/theme';
import { useColorScheme } from 'react-native';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import Ionicons from '@expo/vector-icons/Ionicons';

export default function CartScreen() {
  const router = useRouter();
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  const { items, updateQuantity, removeItem, getTotalAmount } = useCartStore();

  const renderCartItem = ({ item }: { item: any }) => (
    <Card style={[styles.cartItemCard, { borderColor: colors.border }]}>
      {item.product.imageUrl ? (
        <Image source={{ uri: item.product.imageUrl }} style={styles.productImage} />
      ) : (
        <View style={[styles.imagePlaceholder, { backgroundColor: colors.backgroundSelected }]}>
          <Ionicons name="image" size={32} color={colors.textSecondary} />
        </View>
      )}

      <View style={styles.itemInfo}>
        <Text style={[styles.productName, { color: colors.text }]} numberOfLines={1}>
          {item.product.name}
        </Text>
        <Text style={[styles.productPrice, { color: colors.primary }]}>₹{item.product.price}</Text>

        {/* Quantity control */}
        <View style={styles.quantityControls}>
          <TouchableOpacity
            onPress={() => updateQuantity(item.product._id, item.quantity - 1)}
            style={[styles.qtyBtn, { backgroundColor: colors.backgroundSelected }]}
          >
            <Ionicons name="remove" size={16} color={colors.text} />
          </TouchableOpacity>
          <Text style={[styles.qtyText, { color: colors.text }]}>{item.quantity}</Text>
          <TouchableOpacity
            onPress={() => updateQuantity(item.product._id, item.quantity + 1)}
            style={[styles.qtyBtn, { backgroundColor: colors.backgroundSelected }]}
          >
            <Ionicons name="add" size={16} color={colors.text} />
          </TouchableOpacity>
        </View>
      </View>

      <TouchableOpacity
        onPress={() => removeItem(item.product._id)}
        style={[styles.removeButton, { backgroundColor: '#FEE2E2' }]}
      >
        <Ionicons name="trash" size={18} color={colors.danger} />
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
        <Text style={[styles.headerTitle, { color: colors.text }]}>Shopping Cart</Text>
        <View style={{ width: 24 }} />
      </View>

      {items.length > 0 ? (
        <>
          <FlatList
            data={items}
            renderItem={renderCartItem}
            keyExtractor={(item) => item.product._id}
            contentContainerStyle={styles.listContent}
          />

          {/* Pricing Summary */}
          <View style={[styles.summaryContainer, { backgroundColor: colors.backgroundElement, borderTopColor: colors.border }]}>
            <View style={styles.summaryRow}>
              <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Subtotal</Text>
              <Text style={[styles.summaryValue, { color: colors.text }]}>₹{getTotalAmount()}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Delivery Fee</Text>
              <Text style={[styles.summaryValue, { color: colors.success }]}>FREE</Text>
            </View>
            <View style={[styles.summaryRow, { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: Spacing.three, marginTop: Spacing.two }]}>
              <Text style={[styles.totalLabel, { color: colors.text }]}>Total Amount</Text>
              <Text style={[styles.totalValue, { color: colors.primary }]}>₹{getTotalAmount()}</Text>
            </View>

            <Button
              title="Proceed to Checkout"
              onPress={() => router.push('/products/checkout')}
              style={styles.checkoutBtn}
            />
          </View>
        </>
      ) : (
        <View style={styles.emptyContainer}>
          <Ionicons name="cart-outline" size={80} color={colors.textSecondary} style={{ marginBottom: Spacing.three }} />
          <Text style={[styles.emptyTitle, { color: colors.text }]}>Your cart is empty</Text>
          <Text style={[styles.emptyDesc, { color: colors.textSecondary }]}>
            Browse our store to find premium products, foods, and toys for your pet.
          </Text>
          <Button
            title="Browse Pet Store"
            onPress={() => router.replace('/(tabs)/store')}
            style={{ width: '60%', marginTop: Spacing.four }}
          />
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
  cartItemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.three,
  },
  productImage: {
    width: 70,
    height: 70,
    borderRadius: 10,
    marginRight: Spacing.three,
  },
  imagePlaceholder: {
    width: 70,
    height: 70,
    borderRadius: 10,
    marginRight: Spacing.three,
    justifyContent: 'center',
    alignItems: 'center',
  },
  itemInfo: {
    flex: 1,
  },
  productName: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 4,
  },
  productPrice: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 8,
  },
  quantityControls: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  qtyBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  qtyText: {
    fontSize: 14,
    fontWeight: '700',
    marginHorizontal: Spacing.two,
  },
  removeButton: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: Spacing.three,
  },
  summaryContainer: {
    padding: Spacing.four,
    borderTopWidth: 1,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 4,
  },
  summaryLabel: {
    fontSize: 14,
    fontWeight: '500',
  },
  summaryValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: '700',
  },
  totalValue: {
    fontSize: 20,
    fontWeight: '800',
  },
  checkoutBtn: {
    marginTop: Spacing.four,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.five,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: Spacing.two,
  },
  emptyDesc: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: Spacing.four,
  },
});
