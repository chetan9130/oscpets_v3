import React, { useState } from 'react';
import { View, StyleSheet, Text, FlatList, TextInput, TouchableOpacity, Image, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { productService } from '../../services/product.service';
import { useCartStore } from '../../store/cart.store';
import { Colors, Spacing } from '../../constants/theme';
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
    queryFn: () => productService.getProducts({ category: selectedCategory }),
  });

  const filteredProducts = products?.filter((prod) =>
    prod.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const renderProductItem = ({ item }: { item: any }) => (
    <TouchableOpacity
      activeOpacity={0.9}
      onPress={() => router.push(`/products/${item._id}`)}
      style={styles.gridItemContainer}
    >
      <Card style={[styles.productItemCard, { borderColor: colors.border }]}>
        {item.imageUrl ? (
          <Image source={{ uri: item.imageUrl }} style={styles.productImage} resizeMode="cover" />
        ) : (
          <View style={[styles.productImagePlaceholder, { backgroundColor: colors.backgroundSelected }]}>
            <Ionicons name="image-outline" size={36} color={colors.textSecondary} />
          </View>
        )}
        <View style={styles.productDetails}>
          <Text style={[styles.productCategory, { color: colors.primary }]}>{item.category}</Text>
          <Text style={[styles.productName, { color: colors.text }]} numberOfLines={2}>
            {item.name}
          </Text>
          <View style={styles.priceRow}>
            <Text style={[styles.productPrice, { color: colors.text }]}>₹{item.price}</Text>
            {item.stock > 0 ? (
              <Text style={[styles.inStock, { color: colors.success }]}>In stock</Text>
            ) : (
              <Text style={[styles.outOfStock, { color: colors.danger }]}>Out of stock</Text>
            )}
          </View>
        </View>
      </Card>
    </TouchableOpacity>
  );

  const renderCategoryChip = ({ item }: { item: string }) => (
    <TouchableOpacity
      onPress={() => setSelectedCategory(item)}
      style={[
        styles.chip,
        {
          backgroundColor: selectedCategory === item ? colors.primary : colors.backgroundElement,
          borderColor: selectedCategory === item ? colors.primary : colors.border,
        },
      ]}
    >
      <Text
        style={[
          styles.chipText,
          {
            color: selectedCategory === item ? '#FFFFFF' : colors.text,
            fontWeight: selectedCategory === item ? '700' : '500',
          },
        ]}
      >
        {item}
      </Text>
    </TouchableOpacity>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Search Header */}
      <View style={[styles.headerContainer, { backgroundColor: colors.backgroundElement, borderBottomColor: colors.border }]}>
        <View style={[styles.searchBar, { backgroundColor: colors.background, borderColor: colors.border }]}>
          <Ionicons name="search" size={20} color={colors.textSecondary} style={{ marginRight: Spacing.two }} />
          <TextInput
            placeholder="Search products..."
            placeholderTextColor={colors.textSecondary}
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
          onPress={() => router.push('/products/cart')}
          style={styles.cartButton}
        >
          <Ionicons name="cart" size={28} color={colors.text} />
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
    height: 46,
    borderRadius: 12,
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
    padding: Spacing.one,
  },
  cartBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 3,
  },
  cartBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  categoryContainer: {
    paddingVertical: Spacing.three,
  },
  chipsContent: {
    paddingHorizontal: Spacing.four,
    gap: Spacing.two,
  },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 13,
  },
  gridContent: {
    paddingHorizontal: Spacing.two,
    paddingBottom: Spacing.five,
  },
  gridItemContainer: {
    width: '50%',
    padding: Spacing.two,
  },
  productItemCard: {
    padding: 0,
    overflow: 'hidden',
    borderRadius: 16,
    height: 250,
  },
  productImage: {
    width: '100%',
    height: 140,
  },
  productImagePlaceholder: {
    width: '100%',
    height: 140,
    justifyContent: 'center',
    alignItems: 'center',
  },
  productDetails: {
    padding: Spacing.two,
    justifyContent: 'space-between',
    flex: 1,
  },
  productCategory: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  productName: {
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
    marginVertical: 2,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  productPrice: {
    fontSize: 15,
    fontWeight: '700',
  },
  inStock: {
    fontSize: 11,
    fontWeight: '600',
  },
  outOfStock: {
    fontSize: 11,
    fontWeight: '600',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.five,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '700',
  },
  emptySubtext: {
    fontSize: 13,
    marginTop: Spacing.one,
  },
});
