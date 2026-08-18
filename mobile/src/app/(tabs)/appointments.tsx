import React from 'react';
import {
  View,
  StyleSheet,
  Text,
  FlatList,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '../../store/auth.store';
import { appointmentService } from '../../services/appointment.service';
import { Colors, Spacing, BorderRadius, Shadows } from '../../constants/theme';
import { useColorScheme } from 'react-native';
import { Card } from '../../components/ui/Card';
import Ionicons from '@expo/vector-icons/Ionicons';

export default function AppointmentsScreen() {
  const router = useRouter();
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];
  const user = useAuthStore((state) => state.user);
  const queryClient = useQueryClient();

  // Fetch Appointments
  const { data: appointments, isLoading, refetch } = useQuery({
    queryKey: ['userAppointments', user?._id],
    queryFn: () => (user?._id ? appointmentService.getUserAppointments(user._id) : Promise.resolve([])),
    enabled: !!user?._id,
  });

  const cancelAppointmentMutation = useMutation({
    mutationFn: (id: string) => appointmentService.cancelAppointment(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['userAppointments', user?._id] });
      Alert.alert('Success', 'Appointment cancelled successfully.');
    },
    onError: (err: any) => {
      Alert.alert('Error', err.userFriendlyMessage || 'Could not cancel appointment.');
    },
  });

  const handleCancelAppointment = (id: string) => {
    Alert.alert(
      'Cancel Appointment',
      'Are you sure you want to cancel this veterinary consultation slot?',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes, Cancel',
          style: 'destructive',
          onPress: () => cancelAppointmentMutation.mutate(id),
        },
      ]
    );
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'scheduled':
        return { color: colors.primary, bg: colors.paleBlue, label: 'SCHEDULED' };
      case 'in-progress':
        return { color: '#8B5CF6', bg: '#EDE9FE', label: 'IN PROGRESS' };
      case 'completed':
        return { color: colors.success, bg: '#DCFCE7', label: 'COMPLETED' };
      case 'cancelled':
        return { color: colors.danger, bg: '#FEE2E2', label: 'CANCELLED' };
      default:
        return { color: colors.textSecondary, bg: colors.backgroundSelected, label: status.toUpperCase() };
    }
  };

  const renderAppointmentItem = ({ item }: { item: any }) => {
    const badge = getStatusBadge(item.status);

    return (
      <Card
        style={[
          styles.apptCard,
          { borderColor: colors.border, backgroundColor: colors.backgroundElement },
          Shadows.sm,
        ]}
      >
        <View style={styles.cardHeader}>
          <View style={{ flex: 1, paddingRight: Spacing.two }}>
            <Text style={[styles.vetName, { color: colors.text }]}>
              Dr. {item.vetId && typeof item.vetId === 'object' && item.vetId.name ? item.vetId.name : 'Veterinarian'}
            </Text>
            <Text style={[styles.apptType, { color: colors.textSecondary }]}>
              🩺 {item.appointmentType || 'General Consultation'} • {item.petName} ({item.petType})
            </Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: badge.bg }]}>
            <Text style={[styles.statusText, { color: badge.color }]}>{badge.label}</Text>
          </View>
        </View>

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <View style={styles.timeRow}>
          <View style={styles.timeBlock}>
            <Ionicons name="calendar-outline" size={16} color={colors.primary} style={{ marginRight: 6 }} />
            <Text style={[styles.timeText, { color: colors.text }]}>
              {new Date(item.date).toLocaleDateString()}
            </Text>
          </View>
          <View style={styles.timeBlock}>
            <Ionicons name="time-outline" size={16} color={colors.primary} style={{ marginRight: 6 }} />
            <Text style={[styles.timeText, { color: colors.text }]}>{item.time}</Text>
          </View>
        </View>

        {item.status === 'scheduled' && (
          <View style={styles.actionButtons}>
            <TouchableOpacity
              onPress={() => router.push(`/appointments/${item._id}` as any)}
              style={[styles.joinBtn, { backgroundColor: colors.primary }, Shadows.sm]}
            >
              <Ionicons name="videocam" size={18} color="#FFFFFF" style={{ marginRight: 6 }} />
              <Text style={styles.joinBtnText}>Join Consultation</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => handleCancelAppointment(item._id)}
              style={[styles.cancelBtn, { borderColor: colors.border, backgroundColor: colors.background }]}
            >
              <Text style={[styles.cancelBtnText, { color: colors.danger }]}>Cancel</Text>
            </TouchableOpacity>
          </View>
        )}
      </Card>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.topBanner,
          { backgroundColor: colors.backgroundElement, borderBottomColor: colors.border },
        ]}
      >
        <View>
          <Text style={[styles.bannerTitle, { color: colors.text }]}>Veterinary Consultations</Text>
          <Text style={[styles.bannerSubtitle, { color: colors.textSecondary }]}>
            Book & join video consultations with licensed pet doctors
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => router.push('/vets' as any)}
          style={[styles.bookNewBtn, { backgroundColor: colors.primary }, Shadows.sm]}
        >
          <Text style={styles.bookNewBtnText}>+ Book Vet</Text>
        </TouchableOpacity>
      </View>

      {isLoading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : appointments && appointments.length > 0 ? (
        <FlatList
          data={appointments}
          renderItem={renderAppointmentItem}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.listContent}
          onRefresh={refetch}
          refreshing={isLoading}
        />
      ) : (
        <View style={styles.centerContainer}>
          <Ionicons
            name="calendar-outline"
            size={64}
            color={colors.textSecondary}
            style={{ marginBottom: Spacing.two }}
          />
          <Text style={[styles.emptyTitle, { color: colors.text }]}>No Appointments Booked</Text>
          <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
            Need a health checkup or vaccination for your pet? Book a video consultation today.
          </Text>
          <TouchableOpacity
            onPress={() => router.push('/vets' as any)}
            style={[styles.emptyActionBtn, { backgroundColor: colors.primary }, Shadows.md]}
          >
            <Text style={styles.emptyActionBtnText}>Browse Available Veterinarians</Text>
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
  bookNewBtn: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: BorderRadius.full,
  },
  bookNewBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  listContent: {
    padding: Spacing.four,
    gap: Spacing.three,
  },
  apptCard: {
    borderRadius: BorderRadius.lg, // 24px
    padding: Spacing.four,
    borderWidth: 1,
    marginBottom: Spacing.two,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  vetName: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: Spacing.half,
  },
  apptType: {
    fontSize: 13,
  },
  statusBadge: {
    paddingHorizontal: Spacing.two,
    paddingVertical: 3,
    borderRadius: BorderRadius.full,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  divider: {
    height: 1,
    marginVertical: Spacing.three,
  },
  timeRow: {
    flexDirection: 'row',
    gap: Spacing.four,
  },
  timeBlock: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  timeText: {
    fontSize: 14,
    fontWeight: '600',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: Spacing.two,
    marginTop: Spacing.three,
  },
  joinBtn: {
    flex: 2,
    height: 44,
    borderRadius: BorderRadius.full,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  joinBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  cancelBtn: {
    flex: 1,
    height: 44,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelBtnText: {
    fontSize: 13,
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
