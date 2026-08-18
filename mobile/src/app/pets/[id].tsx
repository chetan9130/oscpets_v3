import React, { useState } from 'react';
import { View, StyleSheet, Text, ScrollView, Image, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { petService } from '../../services/pet.service';
import { appointmentService } from '../../services/appointment.service';
import { useAuthStore } from '../../store/auth.store';
import { Colors, Spacing } from '../../constants/theme';
import { useColorScheme } from 'react-native';
import { Card } from '../../components/ui/Card';
import Ionicons from '@expo/vector-icons/Ionicons';

export default function PetDetailsScreen() {
  const router = useRouter();
  const searchParams = useLocalSearchParams();
  const petId = (searchParams.id as string) || '';
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];
  const user = useAuthStore((state) => state.user);

  const [activeTab, setActiveTab] = useState<'info' | 'health' | 'prescriptions'>('info');

  // Fetch Pet Details
  const { data: pet, isLoading: isPetLoading } = useQuery({
    queryKey: ['petDetails', petId],
    queryFn: () => petService.getPets({ ownerId: undefined }).then(pets => pets.find(p => p._id === petId) || null),
    enabled: !!petId,
  });

  // Fetch user appointments to extract prescriptions for this pet
  const { data: appointments, isLoading: isApptsLoading } = useQuery({
    queryKey: ['userAppointments', user?._id],
    queryFn: () => (user?._id ? appointmentService.getUserAppointments(user._id) : Promise.resolve([])),
    enabled: !!user?._id,
  });

  const petAppointments = appointments?.filter(
    (appt) => appt.petName?.toLowerCase() === pet?.name?.toLowerCase() && appt.status === 'completed'
  );

  if (isPetLoading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!pet) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={{ color: colors.text, fontSize: 16 }}>Pet profile not found.</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Custom Header Bar */}
      <View style={[styles.headerBar, { borderBottomColor: colors.border, backgroundColor: colors.backgroundElement }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>{pet.name}'s Passport</Text>
        <TouchableOpacity onPress={() => router.push(`/pets/edit?id=${pet._id}`)} style={styles.editBtn}>
          <Ionicons name="create-outline" size={22} color={colors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Profile Card Header */}
        <Card style={styles.profileHeaderCard}>
          {pet.photo ? (
            <Image source={{ uri: pet.photo }} style={styles.avatarImage} />
          ) : (
            <View style={[styles.avatarPlaceholder, { backgroundColor: colors.backgroundSelected }]}>
              <Ionicons name="paw" size={48} color={colors.textSecondary} />
            </View>
          )}
          <Text style={[styles.petNameText, { color: colors.text }]}>{pet.name}</Text>
          <Text style={[styles.petBreedText, { color: colors.textSecondary }]}>
            {pet.gender} • {pet.type} • {pet.breed}
          </Text>

          {/* Quick Metrics */}
          <View style={styles.metricsRow}>
            <View style={[styles.metricBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
              <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>Age</Text>
              <Text style={[styles.metricValue, { color: colors.text }]}>{pet.age} yrs</Text>
            </View>
            <View style={[styles.metricBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
              <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>Weight</Text>
              <Text style={[styles.metricValue, { color: colors.text }]}>{pet.weight} kg</Text>
            </View>
            <View style={[styles.metricBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
              <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>Location</Text>
              <Text style={[styles.metricValue, { color: colors.text }]} numberOfLines={1}>
                {pet.location || 'India'}
              </Text>
            </View>
          </View>
        </Card>

        {/* Tab Navigation */}
        <View style={[styles.tabBar, { borderBottomColor: colors.border }]}>
          {(['info', 'health', 'prescriptions'] as const).map((tab) => (
            <TouchableOpacity
              key={tab}
              onPress={() => setActiveTab(tab)}
              style={[
                styles.tabButton,
                activeTab === tab && { borderBottomColor: colors.primary, borderBottomWidth: 2 },
              ]}
            >
              <Text
                style={[
                  styles.tabText,
                  {
                    color: activeTab === tab ? colors.primary : colors.textSecondary,
                    fontWeight: activeTab === tab ? '700' : '500',
                  },
                ]}
              >
                {tab === 'info' ? 'About' : tab === 'health' ? 'Health Info' : 'Prescriptions'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Tab Content */}
        <View style={styles.tabContentContainer}>
          {activeTab === 'info' && (
            <View style={styles.tabPane}>
              <Text style={[styles.detailTitle, { color: colors.text }]}>Description</Text>
              <Text style={[styles.detailText, { color: colors.textSecondary }]}>
                {pet.description || 'No description provided for this pet yet.'}
              </Text>

              {pet.medicalNotes && (
                <>
                  <Text style={[styles.detailTitle, { color: colors.text, marginTop: Spacing.four }]}>
                    Important Medical Notes
                  </Text>
                  <Text style={[styles.detailText, { color: colors.textSecondary }]}>{pet.medicalNotes}</Text>
                </>
              )}
            </View>
          )}

          {activeTab === 'health' && (
            <View style={styles.tabPane}>
              {/* Vaccination Card */}
              <Card style={[styles.healthCard, { borderColor: colors.border }]}>
                <View style={styles.healthHeader}>
                  <Ionicons
                    name={pet.vaccinated ? 'checkmark-circle' : 'alert-circle'}
                    size={24}
                    color={pet.vaccinated ? colors.success : colors.warning}
                  />
                  <Text style={[styles.healthTitle, { color: colors.text }]}>Vaccination Status</Text>
                </View>
                <Text style={{ color: colors.textSecondary, fontSize: 13, marginTop: Spacing.one }}>
                  {pet.vaccinated
                    ? `${pet.name} is fully vaccinated and protected from major diseases.`
                    : `${pet.name} is missing vaccinations. We advise scheduling a vet checkup immediately.`}
                </Text>
              </Card>

              {/* Deworming Card */}
              <Card style={[styles.healthCard, { borderColor: colors.border, marginTop: Spacing.three }]}>
                <View style={styles.healthHeader}>
                  <Ionicons
                    name={pet.dewormed ? 'checkmark-circle' : 'alert-circle'}
                    size={24}
                    color={pet.dewormed ? colors.success : colors.warning}
                  />
                  <Text style={[styles.healthTitle, { color: colors.text }]}>Deworming Status</Text>
                </View>
                <Text style={{ color: colors.textSecondary, fontSize: 13, marginTop: Spacing.one }}>
                  {pet.dewormed
                    ? `${pet.name} has been dewormed recently.`
                    : `${pet.name} has not been dewormed recently.`}
                </Text>
              </Card>
            </View>
          )}

          {activeTab === 'prescriptions' && (
            <View style={styles.tabPane}>
              {isApptsLoading ? (
                <ActivityIndicator color={colors.primary} />
              ) : petAppointments && petAppointments.length > 0 ? (
                petAppointments.map((appt) => (
                  <Card key={appt._id} style={[styles.prescriptionCard, { borderColor: colors.border }]}>
                    <View style={styles.prescriptionHeader}>
                      <Text style={[styles.prescDoctor, { color: colors.text }]}>
                        Dr. {appt.vetId && typeof appt.vetId === 'object' && appt.vetId.name ? appt.vetId.name : 'Veterinarian'}
                      </Text>
                      <Text style={[styles.prescDate, { color: colors.textSecondary }]}>
                        {new Date(appt.date).toLocaleDateString()}
                      </Text>
                    </View>
                    <Text style={[styles.prescLabel, { color: colors.textSecondary }]}>Prescription:</Text>
                    <Text style={[styles.prescText, { color: colors.text }]}>{appt.prescription || 'N/A'}</Text>
                    
                    {appt.notes ? (
                      <>
                        <Text style={[styles.prescLabel, { color: colors.textSecondary, marginTop: Spacing.two }]}>
                          Notes:
                        </Text>
                        <Text style={[styles.prescText, { color: colors.text }]}>{appt.notes}</Text>
                      </>
                    ) : null}
                  </Card>
                ))
              ) : (
                <View style={styles.emptyCenter}>
                  <Ionicons name="medical" size={48} color={colors.textSecondary} style={{ marginBottom: Spacing.two }} />
                  <Text style={{ color: colors.text, fontWeight: '600' }}>No prescriptions found</Text>
                  <Text style={{ color: colors.textSecondary, textAlign: 'center', fontSize: 13, paddingHorizontal: Spacing.four, marginTop: Spacing.one }}>
                    Prescriptions written by veterinarians during online video consultations will automatically appear here.
                  </Text>
                </View>
              )}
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
  },
  backBtn: {
    padding: Spacing.one,
  },
  editBtn: {
    padding: Spacing.one,
  },
  scrollContent: {
    padding: Spacing.four,
    paddingBottom: Spacing.six,
  },
  profileHeaderCard: {
    alignItems: 'center',
    paddingVertical: Spacing.four,
    marginBottom: Spacing.four,
  },
  avatarImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
    marginBottom: Spacing.three,
  },
  avatarPlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.three,
  },
  petNameText: {
    fontSize: 20,
    fontWeight: '700',
  },
  petBreedText: {
    fontSize: 14,
    marginTop: Spacing.one,
  },
  metricsRow: {
    flexDirection: 'row',
    marginTop: Spacing.four,
    gap: Spacing.two,
    alignSelf: 'stretch',
  },
  metricBox: {
    flex: 1,
    paddingVertical: Spacing.two,
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
  },
  metricLabel: {
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 4,
  },
  metricValue: {
    fontSize: 14,
    fontWeight: '700',
  },
  tabBar: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    marginBottom: Spacing.four,
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
  },
  tabText: {
    fontSize: 14,
  },
  tabContentContainer: {
    minHeight: 180,
  },
  tabPane: {
    paddingHorizontal: Spacing.one,
  },
  detailTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: Spacing.two,
  },
  detailText: {
    fontSize: 14,
    lineHeight: 22,
  },
  healthCard: {
    padding: Spacing.three,
    borderRadius: 14,
    borderWidth: 1,
  },
  healthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  healthTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  prescriptionCard: {
    padding: Spacing.three,
    marginBottom: Spacing.three,
    borderWidth: 1,
  },
  prescriptionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    paddingBottom: Spacing.two,
    marginBottom: Spacing.two,
  },
  prescDoctor: {
    fontSize: 15,
    fontWeight: '700',
  },
  prescDate: {
    fontSize: 12,
  },
  prescLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 2,
  },
  prescText: {
    fontSize: 14,
    lineHeight: 20,
  },
  emptyCenter: {
    alignItems: 'center',
    paddingVertical: Spacing.five,
  },
});
