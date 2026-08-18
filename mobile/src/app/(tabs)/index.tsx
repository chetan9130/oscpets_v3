import React from 'react';
import {
  View,
  StyleSheet,
  Text,
  ScrollView,
  TouchableOpacity,
  FlatList,
  Image,
  ActivityIndicator,
  SafeAreaView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '../../store/auth.store';
import { useLocationStore } from '../../store/location.store';
import { petService } from '../../services/pet.service';
import { productService } from '../../services/product.service';
import { Colors, Spacing, BorderRadius, Shadows } from '../../constants/theme';
import { Card } from '../../components/ui/Card';
import Ionicons from '@expo/vector-icons/Ionicons';

const SERVICES = [
  { id: 'vets', label: 'Veterinary', icon: 'medkit', color: '#10B981', bg: '#D1FAE5', path: '/vets' },
  { id: 'store', label: 'Pet Store', icon: 'cart', color: '#3B82F6', bg: '#E0F2FE', path: '/(tabs)/store' },
  { id: 'adoption', label: 'Adoption', icon: 'heart', color: '#EC4899', bg: '#FCE7F3', path: '/adoption' },
  { id: 'breeding', label: 'Breeding', icon: 'git-branch', color: '#8B5CF6', bg: '#EDE9FE', path: '/breeding' },
  { id: 'ai', label: 'PetAI', icon: 'sparkles', color: '#06B6D4', bg: '#CFFAFE', path: '/ai' },
];

export default function HomeDashboard() {
  const router = useRouter();
  const colors = Colors.light; // Enforce signature OSCPETS crisp SaaS palette
  const user = useAuthStore((state) => state.user);
  const location = useLocationStore((state) => state.location);

  // Fetch User's Pets
  const { data: pets, isLoading: isPetsLoading } = useQuery({
    queryKey: ['userPets', user?._id],
    queryFn: () => (user?._id ? petService.getUserPets(user._id) : Promise.resolve([])),
    enabled: !!user?._id,
  });

  // Fetch Recommended Products
  const { data: products, isLoading: isProductsLoading } = useQuery({
    queryKey: ['featuredProducts'],
    queryFn: () => productService.getProducts({ page: 1, limit: 6 }),
  });

  const renderPetCard = ({ item }: { item: any }) => (
    <TouchableOpacity
      activeOpacity={0.88}
      onPress={() => router.push(`/pets/${item._id}` as any)}
      style={[styles.petCard, { backgroundColor: '#FFFFFF', borderColor: colors.border }, Shadows.sm]}
    >
      {item.photo ? (
        <Image source={{ uri: item.photo }} style={styles.petImage} />
      ) : (
        <View style={[styles.petImagePlaceholder, { backgroundColor: colors.paleBlue }]}>
          <Ionicons name="paw" size={32} color={colors.primary} />
        </View>
      )}
      <Text style={[styles.petName, { color: colors.text }]} numberOfLines={1}>
        {item.name}
      </Text>
      <Text style={[styles.petBreed, { color: colors.textSecondary }]} numberOfLines={1}>
        {item.breed || 'Pet'}
      </Text>
    </TouchableOpacity>
  );

  const renderProductCard = ({ item }: { item: any }) => (
    <TouchableOpacity
      activeOpacity={0.88}
      onPress={() => router.push(`/products/${item._id}` as any)}
      style={[styles.productCard, { backgroundColor: '#FFFFFF', borderColor: colors.border }, Shadows.sm]}
    >
      {item.imageUrl || (item.images && item.images[0]?.url) ? (
        <Image source={{ uri: item.imageUrl || item.images[0]?.url }} style={styles.productImage} />
      ) : (
        <View style={[styles.productImagePlaceholder, { backgroundColor: colors.paleBlue }]}>
          <Ionicons name="image" size={32} color={colors.textSecondary} />
        </View>
      )}
      <View style={styles.productInfo}>
        <Text style={[styles.productName, { color: colors.text }]} numberOfLines={1}>
          {item.name}
        </Text>
        <Text style={[styles.productPrice, { color: colors.primary }]}>₹{item.price}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: '#FFFFFF' }]}>
      <ScrollView
        style={[styles.container, { backgroundColor: colors.background }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Navbar with Location Selector */}
        <View style={[styles.topNavbar, { backgroundColor: '#FFFFFF', borderBottomColor: colors.border }]}>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => router.push('/location' as any)}
            style={styles.locationSelector}
          >
            <View style={[styles.locIconWrap, { backgroundColor: colors.paleBlue }]}>
              <Ionicons name="location" size={18} color={colors.primary} />
            </View>
            <View style={styles.locTextWrap}>
              <View style={styles.locHeaderRow}>
                <Text style={[styles.locCityText, { color: colors.text }]}>
                  {location?.city || location?.state || 'Delivery Location'}
                </Text>
                <Ionicons name="chevron-down" size={14} color={colors.textSecondary} style={{ marginLeft: 3 }} />
              </View>
              <Text style={[styles.locAddressText, { color: colors.textSecondary }]} numberOfLines={1}>
                {location?.formattedAddress || 'Tap to select delivery location'}
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => router.push('/(tabs)/profile')}
            style={[styles.profileAvatar, { backgroundColor: colors.paleBlue, borderColor: colors.border }]}
          >
            <Ionicons name="person" size={20} color={colors.primary} />
          </TouchableOpacity>
        </View>

        {/* SaaS Greeting Hero Banner */}
        <View style={[styles.headerSection, { backgroundColor: '#FFFFFF', borderBottomColor: colors.border }]}>
          <View style={styles.headerTextGroup}>
            <View style={[styles.badge, { backgroundColor: colors.paleBlue }]}>
              <Text style={[styles.badgeText, { color: colors.primary }]}>OSCPETS PLATFORM</Text>
            </View>
            <Text style={[styles.greetingLabel, { color: colors.textSecondary }]}>Welcome Back,</Text>
            <Text style={[styles.userNameText, { color: colors.text }]}>
              {user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'Pet Lover' : 'Pet Lover'} 👋
            </Text>
          </View>
        </View>

        {/* Services Grid (Frontend feature-card styling) */}
        <View style={styles.sectionContainer}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Explore Services</Text>
          <View style={styles.servicesGrid}>
            {SERVICES.map((s) => (
              <TouchableOpacity
                key={s.id}
                activeOpacity={0.75}
                onPress={() => router.push(s.path as any)}
                style={[styles.serviceItem, { backgroundColor: '#FFFFFF', borderColor: colors.border }, Shadows.sm]}
              >
                <View style={[styles.serviceIconContainer, { backgroundColor: s.bg }]}>
                  <Ionicons name={s.icon as any} size={24} color={s.color} />
                </View>
                <Text style={[styles.serviceLabel, { color: colors.text }]} numberOfLines={1}>
                  {s.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* AI Assistant Quick Card (Matching Frontend Ask PetAI Glass Design) */}
        <TouchableOpacity
          activeOpacity={0.88}
          onPress={() => router.push('/ai' as any)}
          style={styles.aiCardContainer}
        >
          <Card
            style={[
              styles.aiCard,
              {
                backgroundColor: colors.paleBlue,
                borderColor: `${colors.primary}40`,
              },
              Shadows.md,
            ]}
          >
            <View style={styles.aiCardContent}>
              <View style={styles.aiTextContainer}>
                <View style={[styles.aiPillBadge, { backgroundColor: colors.primary }]}>
                  <Text style={styles.aiPillText}>AI POWERED</Text>
                </View>
                <Text style={[styles.aiCardTitle, { color: colors.slate }]}>Ask PetAI Assistant</Text>
                <Text style={[styles.aiCardDesc, { color: colors.textSecondary }]}>
                  Check medical symptoms, nutrition tips, and expert pet advice instantly.
                </Text>
              </View>
              <View style={[styles.aiBotIcon, { backgroundColor: colors.primary }]}>
                <Ionicons name="sparkles" size={24} color="#FFFFFF" />
              </View>
            </View>
          </Card>
        </TouchableOpacity>

        {/* My Pets Horizontal List */}
        <View style={styles.sectionContainer}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>My Pets</Text>
            <TouchableOpacity onPress={() => router.push('/pets/create' as any)}>
              <Text style={[styles.seeAllLink, { color: colors.primary }]}>+ Add Pet</Text>
            </TouchableOpacity>
          </View>

          {isPetsLoading ? (
            <ActivityIndicator color={colors.primary} style={styles.loader} />
          ) : pets && pets.length > 0 ? (
            <FlatList
              data={pets}
              renderItem={renderPetCard}
              keyExtractor={(item) => item._id || Math.random().toString()}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalListContent}
            />
          ) : (
            <TouchableOpacity onPress={() => router.push('/pets/create' as any)} activeOpacity={0.8}>
              <Card style={[styles.emptyPetsCard, { borderColor: colors.border, backgroundColor: '#FFFFFF' }]}>
                <Ionicons name="paw" size={38} color={colors.primary} style={{ marginBottom: Spacing.two }} />
                <Text style={[styles.emptyPetsTitle, { color: colors.text }]}>No pets registered yet</Text>
                <Text style={[styles.emptyPetsDesc, { color: colors.textSecondary }]}>
                  Tap here to create your pet's digital health passport profile.
                </Text>
              </Card>
            </TouchableOpacity>
          )}
        </View>

        {/* Featured Products */}
        <View style={[styles.sectionContainer, { marginBottom: Spacing.six }]}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Marketplace Highlights</Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/store')}>
              <Text style={[styles.seeAllLink, { color: colors.primary }]}>Shop All</Text>
            </TouchableOpacity>
          </View>

          {isProductsLoading ? (
            <ActivityIndicator color={colors.primary} style={styles.loader} />
          ) : products && products.length > 0 ? (
            <FlatList
              data={products}
              renderItem={renderProductCard}
              keyExtractor={(item) => item._id}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalListContent}
            />
          ) : (
            <Card style={[styles.emptyPetsCard, { borderColor: colors.border, backgroundColor: '#FFFFFF' }]}>
              <Text style={[styles.emptyPetsTitle, { color: colors.text }]}>No products found</Text>
            </Card>
          )}
        </View>
      </ScrollView>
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
  topNavbar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    borderBottomWidth: 1,
  },
  locationSelector: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: Spacing.three,
  },
  locIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.two,
  },
  locTextWrap: {
    flex: 1,
  },
  locHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  locCityText: {
    fontSize: 14,
    fontWeight: '800',
  },
  locAddressText: {
    fontSize: 11,
    marginTop: 1,
  },
  profileAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
  },
  headerSection: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.four,
    borderBottomWidth: 1,
  },
  headerTextGroup: {
    flex: 1,
  },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.half,
    borderRadius: BorderRadius.full,
    marginBottom: Spacing.one,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  greetingLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  userNameText: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  sectionContainer: {
    marginTop: Spacing.four,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.four,
    marginBottom: Spacing.two,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    paddingHorizontal: Spacing.four,
    marginBottom: Spacing.two,
    letterSpacing: -0.2,
  },
  seeAllLink: {
    fontSize: 14,
    fontWeight: '700',
  },
  servicesGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.four,
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  serviceItem: {
    width: '18%',
    alignItems: 'center',
    paddingVertical: Spacing.two,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  serviceIconContainer: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.one,
  },
  serviceLabel: {
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'center',
  },
  aiCardContainer: {
    paddingHorizontal: Spacing.four,
    marginTop: Spacing.four,
  },
  aiCard: {
    borderRadius: BorderRadius.lg, // 24px (Frontend SaaS standard)
    borderWidth: 1.5,
    padding: Spacing.four,
  },
  aiCardContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  aiTextContainer: {
    flex: 1,
    paddingRight: Spacing.three,
  },
  aiPillBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: Spacing.two,
    paddingVertical: 2,
    borderRadius: BorderRadius.full,
    marginBottom: Spacing.one,
  },
  aiPillText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  aiCardTitle: {
    fontSize: 17,
    fontWeight: '800',
    marginBottom: Spacing.half,
  },
  aiCardDesc: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500',
  },
  aiBotIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
  },
  horizontalListContent: {
    paddingLeft: Spacing.four,
    paddingRight: Spacing.four,
    gap: Spacing.three,
  },
  petCard: {
    width: 140,
    borderRadius: BorderRadius.lg, // 24px
    padding: Spacing.two,
    alignItems: 'center',
    borderWidth: 1,
  },
  petImage: {
    width: 110,
    height: 110,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.two,
  },
  petImagePlaceholder: {
    width: 110,
    height: 110,
    borderRadius: BorderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.two,
  },
  petName: {
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },
  petBreed: {
    fontSize: 12,
    textAlign: 'center',
    fontWeight: '500',
  },
  productCard: {
    width: 150,
    borderRadius: BorderRadius.lg, // 24px
    padding: Spacing.two,
    borderWidth: 1,
  },
  productImage: {
    width: '100%',
    height: 115,
    borderRadius: BorderRadius.md,
  },
  productImagePlaceholder: {
    width: '100%',
    height: 115,
    borderRadius: BorderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  productInfo: {
    marginTop: Spacing.two,
    paddingHorizontal: Spacing.one,
  },
  productName: {
    fontSize: 13,
    fontWeight: '700',
  },
  productPrice: {
    fontSize: 15,
    fontWeight: '800',
    marginTop: Spacing.half,
  },
  loader: {
    marginVertical: Spacing.three,
  },
  emptyPetsCard: {
    alignItems: 'center',
    paddingVertical: Spacing.five,
    marginHorizontal: Spacing.four,
    borderStyle: 'dashed',
    borderWidth: 1.5,
    borderRadius: BorderRadius.lg,
  },
  emptyPetsTitle: {
    fontSize: 15,
    fontWeight: '800',
    marginBottom: Spacing.one,
  },
  emptyPetsDesc: {
    fontSize: 13,
    textAlign: 'center',
    paddingHorizontal: Spacing.five,
  },
});
