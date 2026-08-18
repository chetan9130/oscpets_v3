import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  Image,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { productService } from '../../services/product.service';
import { useCartStore } from '../../store/cart.store';
import { Colors, Spacing, BorderRadius, Shadows } from '../../constants/theme';
import { useColorScheme } from 'react-native';
import { Card } from '../../components/ui/Card';
import Ionicons from '@expo/vector-icons/Ionicons';

const CATEGORIES = ['All', 'Food', 'Toys', 'Accessories', 'Medicine', 'Grooming'];

export default function StoreScreen() {
  const router = useRouter();
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  const cartItems = useCartStore((state) => state.items);
  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  // Query Products
  const { data: products, isLoading, refetch } = useQuery({
    queryKey: ['products', selectedCategory],
    queryFn: () => productService.getProducts({ category: selectedCategory === 'All' ? undefined : selectedCategory }),
  });

  const filteredProducts = products?.filter((prod) =>
    prod.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const renderProductItem = ({ item }: { item: any }) => (
    <TouchableOpacity
      activeOpacity={0.88}
      onPress={() => router.push(`/products/${item._id}` as any)}
      style={styles.gridItemContainer}
    >
      <Card style={[styles.productItemCard, { borderColor: colors.border, backgroundColor: colors.backgroundElement }, Shadows.sm]}>
        {item.imageUrl || (item.images && item.images[0]?.url) ? (
          <Image source={{ uri: item.imageUrl || item.images[0]?.url }} style={styles.productImage} resizeMode="cover" />
        ) : (
          <View style={[styles.productImagePlaceholder, { backgroundColor: colors.paleBlue }]}>
            <Ionicons name="image-outline" size={36} color={colors.textSecondary} />
          </View>
        )}
        <View style={styles.productDetails}>
          <View style={[styles.categoryTag, { backgroundColor: colors.paleBlue }]}>
            <Text style={[styles.productCategory, { color: colors.primary }]}>{item.category || 'General'}</Text>
          </View>
          <Text style={[styles.productName, { color: colors.text }]} numberOfLines={2}>
            {item.name}
          </Text>
          <View style={styles.priceRow}>
            <Text style={[styles.productPrice, { color: colors.primary }]}>₹{item.price}</Text>
            {item.stock > 0 ? (
              <View style={[styles.stockBadge, { backgroundColor: '#DCFCE7' }]}>
                <Text style={[styles.inStock, { color: '#166534' }]}>In stock</Text>
              </View>
            ) : (
              <View style={[styles.stockBadge, { backgroundColor: '#FEE2E2' }]}>
                <Text style={[styles.outOfStock, { color: '#991B1B' }]}>Out of stock</Text>
              </View>
            )}
          </View>
        </View>
      </Card>
    </TouchableOpacity>
  );

  const renderCategoryChip = ({ item }: { item: string }) => {
    const isSelected = selectedCategory === item;
    return (
      <TouchableOpacity
        onPress={() => setSelectedCategory(item)}
        activeOpacity={0.8}
        style={[
          styles.chip,
          {
            backgroundColor: isSelected ? colors.primary : colors.backgroundElement,
            borderColor: isSelected ? colors.primary : colors.border,
          },
          isSelected && Shadows.sm,
        ]}
      >
        <Text
          style={[
            styles.chipText,
            {
              color: isSelected ? '#FFFFFF' : colors.textSecondary,
              fontWeight: isSelected ? '700' : '600',
            },
          ]}
        >
          {item}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Search Header */}
      <View
        style={[
          styles.headerContainer,
          { backgroundColor: colors.backgroundElement, borderBottomColor: colors.border },
        ]}
      >
        <View style={[styles.searchBar, { backgroundColor: colors.background, borderColor: colors.border }]}>
          <Ionicons name="search" size={20} color={colors.textSecondary} style={{ marginRight: Spacing.two }} />
          <TextInput
            placeholder="Search products, brands..."
            placeholderTextColor={colors.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
            style={[styles.searchInput, { color: colors.text }]}
          />
          {searchQuery ? (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color={colors.textSecondary} />
            </TouchableOpacity>
          ) : null}
        </View>
        <TouchableOpacity
          onPress={() => router.push('/products/cart' as any)}
          style={[styles.cartButton, { backgroundColor: colors.paleBlue }]}
        >
          <Ionicons name="cart" size={24} color={colors.primary} />
          {cartCount > 0 ? (
            <View style={[styles.cartBadge, { backgroundColor: colors.primary }]}>
              <Text style={styles.cartBadgeText}>{cartCount}</Text>
            </View>
          ) : null}
        </TouchableOpacity>
      </View>

      {/* Categories chips horizontal list */}
      <View style={styles.categoryContainer}>
        <FlatList
          data={CATEGORIES}
          renderItem={renderCategoryChip}
          keyExtractor={(item) => item}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsContent}
        />
      </View>

      {/* Products Grid */}
      {isLoading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : filteredProducts && filteredProducts.length > 0 ? (
        <FlatList
          data={filteredProducts}
          renderItem={renderProductItem}
          keyExtractor={(item) => item._id}
          numColumns={2}
          contentContainerStyle={styles.gridContent}
          onRefresh={refetch}
          refreshing={isLoading}
        />
      ) : (
        <View style={styles.centerContainer}>
          <Ionicons name="cube-outline" size={60} color={colors.textSecondary} style={{ marginBottom: Spacing.two }} />
          <Text style={[styles.emptyText, { color: colors.text }]}>No products found</Text>
          <Text style={[styles.emptySubtext, { color: colors.textSecondary }]}>
            Try changing the category or search keywords.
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
  headerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    borderBottomWidth: 1,
  },
  searchBar: {
    flex: 1,
    height: 48,
    borderRadius: BorderRadius.md, // 16px
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
  },
  cartButton: {
    marginLeft: Spacing.three,
    position: 'relative',
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cartBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  cartBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  categoryContainer: {
    paddingVertical: Spacing.three,
  },
  chipsContent: {
    paddingHorizontal: Spacing.four,
    gap: Spacing.two,
  },
  chip: {
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  chipText: {
    fontSize: 13,
    letterSpacing: 0.2,
  },
  gridContent: {
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.six,
  },
  gridItemContainer: {
    flex: 1,
    margin: Spacing.two,
  },
  productItemCard: {
    borderRadius: BorderRadius.lg, // 24px (Frontend standard)
    overflow: 'hidden',
    padding: Spacing.two,
    borderWidth: 1,
  },
  productImage: {
    width: '100%',
    height: 130,
    borderRadius: BorderRadius.md,
  },
  productImagePlaceholder: {
    width: '100%',
    height: 130,
    borderRadius: BorderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  productDetails: {
    paddingTop: Spacing.two,
  },
  categoryTag: {
    alignSelf: 'flex-start',
    paddingHorizontal: Spacing.two,
    paddingVertical: 2,
    borderRadius: BorderRadius.full,
    marginBottom: Spacing.half,
  },
  productCategory: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  productName: {
    fontSize: 14,
    fontWeight: '700',
    height: 38,
    lineHeight: 19,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Spacing.one,
  },
  productPrice: {
    fontSize: 16,
    fontWeight: '800',
  },
  stockBadge: {
    paddingHorizontal: Spacing.two,
    paddingVertical: 2,
    borderRadius: BorderRadius.full,
  },
  inStock: {
    fontSize: 10,
    fontWeight: '700',
  },
  outOfStock: {
    fontSize: 10,
    fontWeight: '700',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.five,
  },
  emptyText: {
    fontSize: 17,
    fontWeight: '700',
    marginBottom: Spacing.one,
  },
  emptySubtext: {
    fontSize: 13,
    textAlign: 'center',
  },
});
