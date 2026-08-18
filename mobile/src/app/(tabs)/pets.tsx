import React from 'react';
import {
  View,
  StyleSheet,
  Text,
  FlatList,
  Image,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '../../store/auth.store';
import { petService } from '../../services/pet.service';
import { Colors, Spacing, BorderRadius, Shadows } from '../../constants/theme';
import { useColorScheme } from 'react-native';
import { Card } from '../../components/ui/Card';
import Ionicons from '@expo/vector-icons/Ionicons';

export default function PetsScreen() {
  const router = useRouter();
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];
  const user = useAuthStore((state) => state.user);
  const queryClient = useQueryClient();

  // Fetch User's Pets
  const { data: pets, isLoading, refetch } = useQuery({
    queryKey: ['userPets', user?._id],
    queryFn: () => (user?._id ? petService.getUserPets(user._id) : Promise.resolve([])),
    enabled: !!user?._id,
  });

  // Delete Mutation
  const deletePetMutation = useMutation({
    mutationFn: (petId: string) => petService.deletePet(petId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['userPets', user?._id] });
      Alert.alert('Success', 'Pet profile deleted successfully.');
    },
    onError: (error: any) => {
      Alert.alert('Error', error.userFriendlyMessage || 'Failed to delete pet.');
    },
  });

  const handleDeleteConfirm = (petId: string, name: string) => {
    Alert.alert(
      'Delete Pet Profile',
      `Are you sure you want to delete ${name}'s health passport? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => deletePetMutation.mutate(petId),
        },
      ]
    );
  };

  const renderPetItem = ({ item }: { item: any }) => (
    <Card
      style={[
        styles.petCard,
        { borderColor: colors.border, backgroundColor: colors.backgroundElement },
        Shadows.sm,
      ]}
    >
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => router.push(`/pets/${item._id}` as any)}
        style={styles.petContent}
      >
        {item.photo ? (
          <Image source={{ uri: item.photo }} style={styles.petImage} />
        ) : (
          <View style={[styles.petImagePlaceholder, { backgroundColor: colors.paleBlue }]}>
            <Ionicons name="paw" size={36} color={colors.primary} />
          </View>
        )}
        <View style={styles.petInfo}>
          <Text style={[styles.petName, { color: colors.text }]}>{item.name}</Text>
          <Text style={[styles.petDetail, { color: colors.textSecondary }]}>
            {item.type || 'Pet'} • {item.breed || 'Breed'}
          </Text>
          <Text style={[styles.petDetail, { color: colors.textSecondary }]}>
            Age: {item.age || 0} yrs • Weight: {item.weight || 0} kg
          </Text>

          <View style={styles.badgeRow}>
            {item.vaccinated && (
              <View style={[styles.badge, { backgroundColor: '#DCFCE7' }]}>
                <Text style={[styles.badgeText, { color: '#166534' }]}>Vaccinated</Text>
              </View>
            )}
            {item.dewormed && (
              <View style={[styles.badge, { backgroundColor: colors.paleBlue }]}>
                <Text style={[styles.badgeText, { color: colors.primary }]}>Dewormed</Text>
              </View>
            )}
          </View>
        </View>
      </TouchableOpacity>

      <View style={styles.actionsColumn}>
        <TouchableOpacity
          onPress={() => router.push(`/pets/edit?id=${item._id}` as any)}
          style={[styles.actionButton, { backgroundColor: colors.paleBlue }]}
        >
          <Ionicons name="pencil" size={16} color={colors.primary} />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => handleDeleteConfirm(item._id, item.name)}
          style={[styles.actionButton, { backgroundColor: '#FEE2E2' }]}
        >
          <Ionicons name="trash-outline" size={16} color={colors.danger} />
        </TouchableOpacity>
      </View>
    </Card>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.topBanner,
          { backgroundColor: colors.backgroundElement, borderBottomColor: colors.border },
        ]}
      >
        <View>
          <Text style={[styles.bannerTitle, { color: colors.text }]}>My Pet Passports</Text>
          <Text style={[styles.bannerSubtitle, { color: colors.textSecondary }]}>
            Track medical records, vaccines, and diet logs
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => router.push('/pets/create' as any)}
          style={[styles.addPetBtn, { backgroundColor: colors.primary }, Shadows.sm]}
        >
          <Text style={styles.addPetBtnText}>+ Add Pet</Text>
        </TouchableOpacity>
      </View>

      {isLoading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : pets && pets.length > 0 ? (
        <FlatList
          data={pets}
          renderItem={renderPetItem}
          keyExtractor={(item) => item._id || Math.random().toString()}
          contentContainerStyle={styles.listContent}
          onRefresh={refetch}
          refreshing={isLoading}
        />
      ) : (
        <View style={styles.centerContainer}>
          <Ionicons name="paw" size={64} color={colors.textSecondary} style={{ marginBottom: Spacing.two }} />
          <Text style={[styles.emptyTitle, { color: colors.text }]}>No Pets Added Yet</Text>
          <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
            Add your pets to store their digital health passport, vaccines, and medical history.
          </Text>
          <TouchableOpacity
            onPress={() => router.push('/pets/create' as any)}
            style={[styles.emptyActionBtn, { backgroundColor: colors.primary }, Shadows.md]}
          >
            <Text style={styles.emptyActionBtnText}>Create Pet Passport</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    borderBottomWidth: 1,
  },
  bannerTitle: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  bannerSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  addPetBtn: {
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two,
    borderRadius: BorderRadius.full,
  },
  addPetBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  listContent: {
    padding: Spacing.four,
    gap: Spacing.three,
  },
  petCard: {
    borderRadius: BorderRadius.lg, // 24px
    padding: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    marginBottom: Spacing.two,
  },
  petContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  petImage: {
    width: 76,
    height: 76,
    borderRadius: BorderRadius.md,
  },
  petImagePlaceholder: {
    width: 76,
    height: 76,
    borderRadius: BorderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  petInfo: {
    flex: 1,
    marginLeft: Spacing.three,
  },
  petName: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 2,
  },
  petDetail: {
    fontSize: 12,
    marginTop: 2,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: Spacing.one,
    marginTop: Spacing.one,
  },
  badge: {
    paddingHorizontal: Spacing.two,
    paddingVertical: 2,
    borderRadius: BorderRadius.full,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  actionsColumn: {
    gap: Spacing.two,
    marginLeft: Spacing.two,
  },
  actionButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.five,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: Spacing.one,
  },
  emptySubtitle: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: Spacing.four,
  },
  emptyActionBtn: {
    paddingHorizontal: Spacing.five,
    paddingVertical: Spacing.three,
    borderRadius: BorderRadius.full,
  },
  emptyActionBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
