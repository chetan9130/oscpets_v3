import React from 'react';
import { View, StyleSheet, Text, ScrollView, TouchableOpacity, FlatList, Image, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '../../store/auth.store';
import { petService } from '../../services/pet.service';
import { productService } from '../../services/product.service';
import { Colors, Spacing } from '../../constants/theme';
import { useColorScheme } from 'react-native';
import { Card } from '../../components/ui/Card';
import Ionicons from '@expo/vector-icons/Ionicons';

const SERVICES = [
  { id: 'vets', label: 'Veterinary', icon: 'stethoscope', color: '#10B981', path: '/vets' },
  { id: 'store', label: 'Pet Store', icon: 'cart', color: '#208AEF', path: '/(tabs)/store' },
  { id: 'adoption', label: 'Adoption', icon: 'heart', color: '#EC4899', path: '/adoption' },
  { id: 'breeding', label: 'Breeding', icon: 'git-branch', color: '#8B5CF6', path: '/breeding' },
  { id: 'ai', label: 'PetAI', icon: 'logo-android', color: '#F59E0B', path: '/ai' },
];

export default function HomeDashboard() {
  const router = useRouter();
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];
  const user = useAuthStore((state) => state.user);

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
      activeOpacity={0.8}
      onPress={() => router.push(`/pets/${item._id}`)}
      style={[styles.petCard, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}
    >
      {item.photo ? (
        <Image source={{ uri: item.photo }} style={styles.petImage} />
      ) : (
        <View style={[styles.petImagePlaceholder, { backgroundColor: colors.backgroundSelected }]}>
          <Ionicons name="paw" size={32} color={colors.textSecondary} />
        </View>
      )}
      <Text style={[styles.petName, { color: colors.text }]} numberOfLines={1}>{item.name}</Text>
      <Text style={[styles.petBreed, { color: colors.textSecondary }]} numberOfLines={1}>{item.breed}</Text>
    </TouchableOpacity>
  );

  const renderProductCard = ({ item }: { item: any }) => (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={() => router.push(`/products/${item._id}`)}
      style={[styles.productCard, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}
    >
      {item.imageUrl ? (
        <Image source={{ uri: item.imageUrl }} style={styles.productImage} />
      ) : (
        <View style={[styles.productImagePlaceholder, { backgroundColor: colors.backgroundSelected }]}>
          <Ionicons name="image" size={32} color={colors.textSecondary} />
        </View>
      )}
      <View style={styles.productInfo}>
        <Text style={[styles.productName, { color: colors.text }]} numberOfLines={1}>{item.name}</Text>
        <Text style={[styles.productPrice, { color: colors.primary }]}>₹{item.price}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} showsVerticalScrollIndicator={false}>
      {/* Greeting Header */}
      <View style={styles.headerSection}>
        <View>
          <Text style={[styles.greetingLabel, { color: colors.textSecondary }]}>Welcome Back,</Text>
          <Text style={[styles.userNameText, { color: colors.text }]}>
            {user ? `${user.firstName} ${user.lastName}` : 'Pet Lover'} 👋
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => router.push('/(tabs)/profile')}
          style={[styles.profileAvatar, { backgroundColor: colors.backgroundSelected }]}
        >
          <Ionicons name="person" size={20} color={colors.textSecondary} />
        </TouchableOpacity>
      </View>

      {/* Services Grid */}
      <View style={styles.sectionContainer}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Our Services</Text>
        <View style={styles.servicesGrid}>
          {SERVICES.map((s) => (
            <TouchableOpacity
              key={s.id}
              activeOpacity={0.7}
              onPress={() => router.push(s.path as any)}
              style={styles.serviceItem}
            >
              <View style={[styles.serviceIconContainer, { backgroundColor: `${s.color}15` }]}>
                <Ionicons name={s.icon as any} size={28} color={s.color} />
              </View>
              <Text style={[styles.serviceLabel, { color: colors.text }]}>{s.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* AI Assistant Quick Card */}
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={() => router.push('/ai')}
        style={styles.aiCardContainer}
      >
        <Card style={[styles.aiCard, { backgroundColor: `${colors.primary}10`, borderColor: `${colors.primary}30` }]}>
          <View style={styles.aiCardContent}>
            <View style={styles.aiTextContainer}>
              <Text style={[styles.aiCardTitle, { color: colors.text }]}>Ask PetAI Assistant</Text>
              <Text style={[styles.aiCardDesc, { color: colors.textSecondary }]}>
                Check medical symptoms, training tips, and get advice for your pets instantly.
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
          <TouchableOpacity onPress={() => router.push('/pets/create')}>
            <Text style={[styles.seeAllLink, { color: colors.primary }]}>+ Add Pet</Text>
          </TouchableOpacity>
        </View>

        {isPetsLoading ? (
          <ActivityIndicator color={colors.primary} style={styles.loader} />
        ) : pets && pets.length > 0 ? (
          <FlatList
            data={pets}
            renderItem={renderPetCard}
            keyExtractor={(item) => item._id || ''}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalListContent}
          />
        ) : (
          <TouchableOpacity onPress={() => router.push('/pets/create')} activeOpacity={0.8}>
            <Card style={[styles.emptyPetsCard, { borderColor: colors.border }]}>
              <Ionicons name="paw" size={40} color={colors.textSecondary} style={{ marginBottom: Spacing.two }} />
              <Text style={[styles.emptyPetsTitle, { color: colors.text }]}>No pets registered yet</Text>
              <Text style={[styles.emptyPetsDesc, { color: colors.textSecondary }]}>
                Tap here to register your pet's health passport profile.
              </Text>
            </Card>
          </TouchableOpacity>
        )}
      </View>

      {/* Featured Products */}
      <View style={[styles.sectionContainer, { marginBottom: Spacing.five }]}>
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
          <Card style={[styles.emptyPetsCard, { borderColor: colors.border }]}>
            <Text style={[styles.emptyPetsTitle, { color: colors.text }]}>No products found</Text>
          </Card>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.four,
    paddingBottom: Spacing.two,
  },
  greetingLabel: {
    fontSize: 14,
    fontWeight: '500',
  },
  userNameText: {
    fontSize: 22,
    fontWeight: '700',
  },
  profileAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sectionContainer: {
    marginTop: Spacing.four,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.four,
    marginBottom: Spacing.three,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    paddingHorizontal: Spacing.four,
    marginBottom: Spacing.two,
  },
  seeAllLink: {
    fontSize: 14,
    fontWeight: '600',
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
    marginVertical: Spacing.one,
  },
  serviceIconContainer: {
    width: 52,
    height: 52,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.one,
  },
  serviceLabel: {
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
  },
  aiCardContainer: {
    paddingHorizontal: Spacing.four,
    marginTop: Spacing.four,
  },
  aiCard: {
    borderRadius: 20,
    borderWidth: 1.5,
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
  aiCardTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: Spacing.half,
  },
  aiCardDesc: {
    fontSize: 13,
    lineHeight: 18,
  },
  aiBotIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  horizontalListContent: {
    paddingLeft: Spacing.four,
    paddingRight: Spacing.four,
    gap: Spacing.three,
  },
  petCard: {
    width: 130,
    borderRadius: 18,
    padding: Spacing.two,
    alignItems: 'center',
    borderWidth: 1,
  },
  petImage: {
    width: 100,
    height: 100,
    borderRadius: 14,
    marginBottom: Spacing.two,
  },
  petImagePlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 14,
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
  },
  productCard: {
    width: 140,
    borderRadius: 18,
    padding: Spacing.two,
    borderWidth: 1,
  },
  productImage: {
    width: '100%',
    height: 110,
    borderRadius: 12,
  },
  productImagePlaceholder: {
    width: '100%',
    height: 110,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  productInfo: {
    marginTop: Spacing.two,
  },
  productName: {
    fontSize: 13,
    fontWeight: '600',
  },
  productPrice: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: Spacing.half,
  },
  loader: {
    marginVertical: Spacing.three,
  },
  emptyPetsCard: {
    alignItems: 'center',
    paddingVertical: Spacing.four,
    marginHorizontal: Spacing.four,
    borderStyle: 'dashed',
    borderWidth: 1.5,
  },
  emptyPetsTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: Spacing.one,
  },
  emptyPetsDesc: {
    fontSize: 13,
    textAlign: 'center',
    paddingHorizontal: Spacing.five,
  },
});
