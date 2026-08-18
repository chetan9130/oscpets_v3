import React, { useState } from 'react';
import { View, StyleSheet, Text, FlatList, TextInput, Image, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { appointmentService } from '../../services/appointment.service';
import { Colors, Spacing } from '../../constants/theme';
import { useColorScheme } from 'react-native';
import { Card } from '../../components/ui/Card';
import Ionicons from '@expo/vector-icons/Ionicons';

export default function VetsScreen() {
  const router = useRouter();
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  const [searchQuery, setSearchQuery] = useState('');

  // Fetch Vets
  const { data: vets, isLoading, refetch } = useQuery({
    queryKey: ['vetsList'],
    queryFn: appointmentService.getVets,
  });

  const filteredVets = vets?.filter((v) =>
    v.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const renderVetItem = ({ item }: { item: any }) => (
    <Card style={[styles.vetCard, { borderColor: colors.border }]}>
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={() => router.push(`/vets/${item._id}`)}
        style={styles.vetCardContent}
      >
        {item.photo ? (
          <Image source={{ uri: item.photo }} style={styles.vetPhoto} />
        ) : (
          <View style={[styles.photoPlaceholder, { backgroundColor: colors.backgroundSelected }]}>
            <Ionicons name="person" size={32} color={colors.textSecondary} />
          </View>
        )}

        <View style={styles.vetInfo}>
          <View style={styles.nameRow}>
            <Text style={[styles.vetName, { color: colors.text }]}>Dr. {item.name}</Text>
            <View style={[styles.verifiedBadge, { backgroundColor: `${colors.success}15` }]}>
              <Ionicons name="checkmark-circle" size={14} color={colors.success} />
              <Text style={[styles.verifiedText, { color: colors.success }]}>Certified</Text>
            </View>
          </View>
          <Text style={[styles.vetDetail, { color: colors.textSecondary }]}>
            Experience: {item.experience} years
          </Text>
          <Text style={[styles.vetDetail, { color: colors.textSecondary }]}>
            Lic No: {item.license || 'N/A'}
          </Text>
          <Text style={[styles.vetFee, { color: colors.primary }]}>
            Consultation Fee: ₹{item.fee || 500}
          </Text>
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
        <Text style={[styles.headerTitle, { color: colors.text }]}>Certified Vets</Text>
        <View style={{ width: 24 }} />
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <View style={[styles.searchBar, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
          <Ionicons name="search" size={20} color={colors.textSecondary} style={{ marginRight: Spacing.two }} />
          <TextInput
            placeholder="Search veterinarians..."
            placeholderTextColor={colors.textSecondary}
            value={searchQuery}
            onChangeText={setSearchQuery}
            style={[styles.searchInput, { color: colors.text }]}
          />
        </View>
      </View>

      {isLoading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : filteredVets && filteredVets.length > 0 ? (
        <FlatList
          data={filteredVets}
          renderItem={renderVetItem}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.listContent}
          onRefresh={refetch}
          refreshing={isLoading}
        />
      ) : (
        <View style={styles.centerContainer}>
          <Ionicons name="people-outline" size={60} color={colors.textSecondary} style={{ marginBottom: Spacing.two }} />
          <Text style={[styles.emptyText, { color: colors.text }]}>No vets found</Text>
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
  searchContainer: {
    padding: Spacing.four,
  },
  searchBar: {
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
  listContent: {
    paddingHorizontal: Spacing.four,
    gap: Spacing.three,
    paddingBottom: Spacing.six,
  },
  vetCard: {
    padding: Spacing.three,
    borderWidth: 1,
  },
  vetCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  vetPhoto: {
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
  vetInfo: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  vetName: {
    fontSize: 16,
    fontWeight: '700',
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 6,
    gap: 2,
  },
  verifiedText: {
    fontSize: 10,
    fontWeight: '700',
  },
  vetDetail: {
    fontSize: 12,
    marginBottom: 2,
  },
  vetFee: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 4,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.five,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '600',
  },
});
