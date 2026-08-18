import React, { useState } from 'react';
import { View, StyleSheet, Text, FlatList, TouchableOpacity, Image, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { petService } from '../../services/pet.service';
import { Colors, Spacing } from '../../constants/theme';
import { useColorScheme } from 'react-native';
import { Card } from '../../components/ui/Card';
import Ionicons from '@expo/vector-icons/Ionicons';

export default function BreedingScreen() {
  const router = useRouter();
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  const [filterType, setFilterType] = useState('All');

  // Fetch all pets and filter locally for breeding
  const { data: pets, isLoading, refetch } = useQuery({
    queryKey: ['breedingPets'],
    queryFn: () => petService.getPets({}),
  });

  const breedingPets = pets?.filter((p) => p.postedForBreeding === true);

  const filteredPets = breedingPets?.filter((p) =>
    filterType === 'All' ? true : p.type.toLowerCase() === filterType.toLowerCase()
  );

  const renderPetItem = ({ item }: { item: any }) => (
    <Card style={[styles.petCard, { borderColor: colors.border }]}>
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={() => router.push(`/breeding/${item._id}`)}
        style={styles.petContent}
      >
        {item.photo ? (
          <Image source={{ uri: item.photo }} style={styles.petImage} />
        ) : (
          <View style={[styles.photoPlaceholder, { backgroundColor: colors.backgroundSelected }]}>
            <Ionicons name="paw" size={32} color={colors.textSecondary} />
          </View>
        )}

        <View style={styles.petInfo}>
          <Text style={[styles.petName, { color: colors.text }]}>{item.name}</Text>
          <Text style={[styles.petDetails, { color: colors.textSecondary }]}>
            {item.gender} • {item.breed}
          </Text>
          <Text style={[styles.petDetails, { color: colors.textSecondary }]}>
            Age: {item.age} years • Location: {item.location || 'India'}
          </Text>
          
          <View style={styles.badgeRow}>
            {item.vaccinated && (
              <View style={[styles.badge, { backgroundColor: `${colors.success}15` }]}>
                <Text style={[styles.badgeText, { color: colors.success }]}>Vaccinated</Text>
              </View>
            )}
            <View style={[styles.badge, { backgroundColor: `${colors.primary}15` }]}>
              <Text style={[styles.badgeText, { color: colors.primary }]}>Breeding Match</Text>
            </View>
          </View>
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
        <Text style={[styles.headerTitle, { color: colors.text }]}>Breeding Match</Text>
        <View style={{ width: 24 }} />
      </View>

      {/* Filter Tabs */}
      <View style={styles.filtersContainer}>
        {['All', 'Dog', 'Cat'].map((t) => (
          <TouchableOpacity
            key={t}
            onPress={() => setFilterType(t)}
            style={[
              styles.filterTab,
              {
                backgroundColor: filterType === t ? colors.primary : colors.backgroundElement,
                borderColor: filterType === t ? colors.primary : colors.border,
              },
            ]}
          >
            <Text
              style={[
                styles.filterText,
                {
                  color: filterType === t ? '#FFFFFF' : colors.text,
                  fontWeight: filterType === t ? '700' : '500',
                },
              ]}
            >
              {t}s
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {isLoading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : filteredPets && filteredPets.length > 0 ? (
        <FlatList
          data={filteredPets}
          renderItem={renderPetItem}
          keyExtractor={(item) => item._id || ''}
          contentContainerStyle={styles.listContent}
          onRefresh={refetch}
          refreshing={isLoading}
        />
      ) : (
        <View style={styles.centerContainer}>
          <Ionicons name="git-branch" size={70} color={colors.textSecondary} style={{ marginBottom: Spacing.three }} />
          <Text style={[styles.emptyTitle, { color: colors.text }]}>No compatible pets listed</Text>
          <Text style={[styles.emptyDesc, { color: colors.textSecondary }]}>
            Check back later for newly added breeding listings.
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
  filtersContainer: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    gap: Spacing.two,
  },
  filterTab: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1,
  },
  filterText: {
    fontSize: 13,
  },
  listContent: {
    paddingHorizontal: Spacing.four,
    gap: Spacing.three,
    paddingBottom: Spacing.six,
  },
  petCard: {
    padding: Spacing.three,
    borderWidth: 1,
  },
  petContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  petImage: {
    width: 80,
    height: 80,
    borderRadius: 12,
    marginRight: Spacing.three,
  },
  photoPlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 12,
    marginRight: Spacing.three,
    justifyContent: 'center',
    alignItems: 'center',
  },
  petInfo: {
    flex: 1,
  },
  petName: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  petDetails: {
    fontSize: 12,
    marginBottom: 2,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: Spacing.one,
    marginTop: Spacing.one,
  },
  badge: {
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 6,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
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
