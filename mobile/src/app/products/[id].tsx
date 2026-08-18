import React, { useState } from 'react';
import { View, StyleSheet, Text, ScrollView, Image, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { productService } from '../../services/product.service';
import { useCartStore } from '../../store/cart.store';
import { useAuthStore } from '../../store/auth.store';
import { Colors, Spacing } from '../../constants/theme';
import { useColorScheme } from 'react-native';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import Ionicons from '@expo/vector-icons/Ionicons';

export default function ProductDetailsScreen() {
  const router = useRouter();
  const searchParams = useLocalSearchParams();
  const productId = (searchParams.id as string) || '';
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];
  
  const user = useAuthStore((state) => state.user);
  const addItem = useCartStore((state) => state.addItem);
  const queryClient = useQueryClient();

  const [quantity, setQuantity] = useState(1);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [isReviewLoading, setIsReviewLoading] = useState(false);

  // Fetch Product details
  const { data: product, isLoading, refetch } = useQuery({
    queryKey: ['productDetails', productId],
    queryFn: () => productService.getProductById(productId),
    enabled: !!productId,
  });

  const handleAddToCart = () => {
    if (!product) return;
    if (product.stock <= 0) {
      Alert.alert('Out of Stock', 'This product is currently out of stock.');
      return;
    }

    addItem(product, quantity);
    Alert.alert('Cart Updated', `${product.name} added to cart!`, [
      { text: 'Continue Shopping' },
      { text: 'Go to Cart', onPress: () => router.push('/products/cart') },
    ]);
  };

  const handleAddReview = async () => {
    if (!user) {
      Alert.alert('Login Required', 'You must log in to submit a review.');
      return;
    }
    if (!reviewComment.trim()) {
      Alert.alert('Required Fields', 'Please enter a review comment.');
      return;
    }

    setIsReviewLoading(true);
    try {
      await productService.addProductReview(productId, {
        userId: user._id,
        userName: `${user.firstName} ${user.lastName}`,
        rating: reviewRating,
        comment: reviewComment,
      });

      Alert.alert('Review Submitted', 'Thank you for your feedback!');
      setReviewComment('');
      setReviewRating(5);
      queryClient.invalidateQueries({ queryKey: ['productDetails', productId] });
    } catch (error: any) {
      console.error('Review Error:', error);
      Alert.alert('Error', error.userFriendlyMessage || 'Failed to submit review.');
    } finally {
      setIsReviewLoading(false);
    }
  };

  if (isLoading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!product) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={{ color: colors.text, fontSize: 16 }}>Product not found.</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.headerBar, { borderBottomColor: colors.border, backgroundColor: colors.backgroundElement }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]} numberOfLines={1}>Product Details</Text>
        <TouchableOpacity onPress={() => router.push('/products/cart')} style={styles.cartBtn}>
          <Ionicons name="cart-outline" size={24} color={colors.text} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Product Image */}
        <View style={[styles.imageContainer, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
          {product.imageUrl ? (
            <Image source={{ uri: product.imageUrl }} style={styles.productImage} resizeMode="contain" />
          ) : (
            <Ionicons name="image-outline" size={80} color={colors.textSecondary} />
          )}
        </View>

        {/* Product Details */}
        <View style={styles.detailsContainer}>
          <Text style={[styles.productCategory, { color: colors.primary }]}>{product.category}</Text>
          <Text style={[styles.productName, { color: colors.text }]}>{product.name}</Text>

          <View style={styles.priceRow}>
            <Text style={[styles.productPrice, { color: colors.text }]}>₹{product.price}</Text>
            {product.stock > 0 ? (
              <View style={[styles.stockBadge, { backgroundColor: `${colors.success}15` }]}>
                <Text style={{ color: colors.success, fontSize: 12, fontWeight: '700' }}>
                  In Stock ({product.stock})
                </Text>
              </View>
            ) : (
              <View style={[styles.stockBadge, { backgroundColor: `${colors.danger}15` }]}>
                <Text style={{ color: colors.danger, fontSize: 12, fontWeight: '700' }}>Out of Stock</Text>
              </View>
            )}
          </View>

          <Text style={[styles.sectionTitle, { color: colors.text, marginTop: Spacing.four }]}>Description</Text>
          <Text style={[styles.descriptionText, { color: colors.textSecondary }]}>
            {product.description || 'No description available for this product.'}
          </Text>

          {/* Quantity selector */}
          {product.stock > 0 && (
            <View style={styles.quantitySection}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Quantity</Text>
              <View style={styles.quantityControls}>
                <TouchableOpacity
                  onPress={() => setQuantity(Math.max(1, quantity - 1))}
                  style={[styles.qtyBtn, { backgroundColor: colors.backgroundSelected }]}
                >
                  <Ionicons name="remove" size={18} color={colors.text} />
                </TouchableOpacity>
                <Text style={[styles.qtyText, { color: colors.text }]}>{quantity}</Text>
                <TouchableOpacity
                  onPress={() => setQuantity(Math.min(product.stock, quantity + 1))}
                  style={[styles.qtyBtn, { backgroundColor: colors.backgroundSelected }]}
                >
                  <Ionicons name="add" size={18} color={colors.text} />
                </TouchableOpacity>
              </View>
            </View>
          )}

          <Button
            title="Add to Cart"
            onPress={handleAddToCart}
            disabled={product.stock <= 0}
            style={styles.cartActionBtn}
          />

          {/* Review Section */}
          <Text style={[styles.sectionTitle, { color: colors.text, marginTop: Spacing.five }]}>
            Customer Reviews ({product.reviews?.length || 0})
          </Text>

          {/* List reviews */}
          {product.reviews && product.reviews.length > 0 ? (
            product.reviews.map((rev) => (
              <Card key={rev._id} style={[styles.reviewItem, { borderColor: colors.border }]}>
                <View style={styles.reviewHeader}>
                  <Text style={[styles.reviewUser, { color: colors.text }]}>{rev.userName}</Text>
                  <View style={styles.starsRow}>
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Ionicons
                        key={s}
                        name={s <= rev.rating ? 'star' : 'star-outline'}
                        size={14}
                        color="#FBBF24"
                      />
                    ))}
                  </View>
                </View>
                <Text style={[styles.reviewComment, { color: colors.textSecondary }]}>
                  {rev.comment}
                </Text>
              </Card>
            ))
          ) : (
            <Text style={[styles.emptyReviews, { color: colors.textSecondary }]}>
              No reviews yet. Be the first to review this product!
            </Text>
          )}

          {/* Write a review form */}
          {user && (
            <View style={[styles.writeReviewSection, { borderTopColor: colors.border }]}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Write a Review</Text>
              
              <View style={styles.starRatingInput}>
                {[1, 2, 3, 4, 5].map((s) => (
                  <TouchableOpacity key={s} onPress={() => setReviewRating(s)}>
                    <Ionicons
                      name={s <= reviewRating ? 'star' : 'star-outline'}
                      size={28}
                      color="#FBBF24"
                      style={{ marginRight: Spacing.one }}
                    />
                  </TouchableOpacity>
                ))}
              </View>

              <Input
                label="Your Comments"
                placeholder="Share your thoughts about this product..."
                value={reviewComment}
                onChangeText={setReviewComment}
              />

              <Button title="Submit Review" onPress={handleAddReview} isLoading={isReviewLoading} />
            </View>
          )}
        </View>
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
    flex: 1,
    textAlign: 'center',
  },
  backBtn: {
    padding: Spacing.one,
  },
  cartBtn: {
    padding: Spacing.one,
  },
  scrollContent: {
    paddingBottom: Spacing.six,
  },
  imageContainer: {
    width: '100%',
    height: 300,
    justifyContent: 'center',
    alignItems: 'center',
    borderBottomWidth: 1,
  },
  productImage: {
    width: '90%',
    height: '90%',
  },
  detailsContainer: {
    padding: Spacing.four,
  },
  productCategory: {
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: Spacing.one,
  },
  productName: {
    fontSize: 22,
    fontWeight: '700',
    lineHeight: 28,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.three,
  },
  productPrice: {
    fontSize: 24,
    fontWeight: '800',
  },
  stockBadge: {
    paddingVertical: Spacing.one,
    paddingHorizontal: Spacing.three,
    borderRadius: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: Spacing.two,
  },
  descriptionText: {
    fontSize: 14,
    lineHeight: 22,
  },
  quantitySection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.four,
    marginBottom: Spacing.four,
  },
  quantityControls: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  qtyBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  qtyText: {
    fontSize: 16,
    fontWeight: '700',
    marginHorizontal: Spacing.three,
  },
  cartActionBtn: {
    marginVertical: Spacing.two,
  },
  reviewItem: {
    padding: Spacing.three,
    marginBottom: Spacing.two,
    borderWidth: 1,
  },
  reviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.one,
  },
  reviewUser: {
    fontSize: 14,
    fontWeight: '700',
  },
  starsRow: {
    flexDirection: 'row',
  },
  reviewComment: {
    fontSize: 13,
    lineHeight: 18,
  },
  emptyReviews: {
    fontSize: 13,
    textAlign: 'center',
    marginVertical: Spacing.three,
  },
  writeReviewSection: {
    borderTopWidth: 1,
    marginTop: Spacing.five,
    paddingTop: Spacing.four,
  },
  starRatingInput: {
    flexDirection: 'row',
    marginVertical: Spacing.two,
  },
});
