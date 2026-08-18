import React from 'react';
import { View, StyleSheet, Text, FlatList, Image, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '../../store/auth.store';
import { petService } from '../../services/pet.service';
import { Colors, Spacing } from '../../constants/theme';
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
    <Card style={[styles.petCard, { borderColor: colors.border }]}>
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={() => router.push(`/pets/${item._id}`)}
        style={styles.petContent}
      >
        {item.photo ? (
          <Image source={{ uri: item.photo }} style={styles.petImage} />
        ) : (
          <View style={[styles.petImagePlaceholder, { backgroundColor: colors.backgroundSelected }]}>
            <Ionicons name="paw" size={40} color={colors.textSecondary} />
          </View>
        )}
        <View style={styles.petInfo}>
          <Text style={[styles.petName, { color: colors.text }]}>{item.name}</Text>
          <Text style={[styles.petDetail, { color: colors.textSecondary }]}>
            {item.type} • {item.breed}
          </Text>
          <Text style={[styles.petDetail, { color: colors.textSecondary }]}>
            Age: {item.age} years • Weight: {item.weight} kg
          </Text>
          
          <View style={styles.badgeRow}>
            {item.vaccinated && (
              <View style={[styles.badge, { backgroundColor: `${colors.success}15` }]}>
                <Text style={[styles.badgeText, { color: colors.success }]}>Vaccinated</Text>
              </View>
            )}
            {item.dewormed && (
              <View style={[styles.badge, { backgroundColor: `${colors.primary}15` }]}>
                <Text style={[styles.badgeText, { color: colors.primary }]}>Dewormed</Text>
              </View>
            )}
          </View>
        </View>
      </TouchableOpacity>

      <View style={styles.actionsColumn}>
        <TouchableOpacity
          onPress={() => router.push(`/pets/edit?id=${item._id}`)}
          style={[styles.actionButton, { backgroundColor: colors.backgroundSelected }]}
        >
          <Ionicons name="pencil" size={16} color={colors.text} />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => handleDeleteConfirm(item._id, item.name)}
          style={[styles.actionButton, { backgroundColor: '#FEE2E2' }]}
        >
          <Ionicons name="trash" size={16} color={colors.danger} />
        </TouchableOpacity>
      </View>
    </Card>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {isLoading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : pets && pets.length > 0 ? (
        <FlatList
          data={pets}
          renderItem={renderPetItem}
          keyExtractor={(item) => item._id || ''}
          contentContainerStyle={styles.listContent}
          onRefresh={refetch}
          refreshing={isLoading}
        />
      ) : (
        <View style={styles.centerContainer}>
          <Ionicons name="paw" size={80} color={colors.textSecondary} style={{ marginBottom: Spacing.three }} />
          <Text style={[styles.emptyTitle, { color: colors.text }]}>No pets registered yet</Text>
          <Text style={[styles.emptyDesc, { color: colors.textSecondary }]}>
            Add your pets to keep track of their vaccination schedules, medical history, and book vet appointments easily.
          </Text>
          <TouchableOpacity
            style={[styles.addBtn, { backgroundColor: colors.primary }]}
            onPress={() => router.push('/pets/create')}
          >
            <Text style={styles.addBtnText}>+ Register Your Pet</Text>
          </TouchableOpacity>
        </View>
      )}

      {pets && pets.length > 0 && (
        <TouchableOpacity
          activeOpacity={0.8}
          style={[styles.fab, { backgroundColor: colors.primary }]}
          onPress={() => router.push('/pets/create')}
        >
          <Ionicons name="add" size={28} color="#FFFFFF" />
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.five,
  },
  listContent: {
    padding: Spacing.four,
    gap: Spacing.three,
    paddingBottom: Spacing.six,
  },
  petCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.three,
  },
  petContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  petImage: {
    width: 80,
    height: 80,
    borderRadius: 12,
    marginRight: Spacing.three,
  },
  petImagePlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 12,
    marginRight: Spacing.three,
    justifyContent: 'center',
    alignItems: 'center',
  },
  petInfo: {
    flex: 1,
    paddingRight: Spacing.two,
  },
  petName: {
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 4,
  },
  petDetail: {
    fontSize: 13,
    marginBottom: 2,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.one,
    marginTop: Spacing.one,
  },
  badge: {
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 6,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  actionsColumn: {
    justifyContent: 'center',
    gap: Spacing.two,
  },
  actionButton: {
    width: 34,
    height: 34,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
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
    marginBottom: Spacing.five,
  },
  addBtn: {
    paddingVertical: 14,
    paddingHorizontal: Spacing.five,
    borderRadius: 12,
  },
  addBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
  fab: {
    position: 'absolute',
    bottom: Spacing.four,
    right: Spacing.four,
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 6,
  },
});
