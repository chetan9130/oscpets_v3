import React from 'react';
import { View, StyleSheet, Text, FlatList, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '../../store/auth.store';
import { appointmentService } from '../../services/appointment.service';
import { Colors, Spacing } from '../../constants/theme';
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

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'scheduled': return colors.primary;
      case 'in-progress': return '#8B5CF6'; // purple
      case 'completed': return colors.success;
      case 'cancelled': return colors.danger;
      default: return colors.textSecondary;
    }
  };

  const renderAppointmentItem = ({ item }: { item: any }) => (
    <Card style={[styles.apptCard, { borderColor: colors.border }]}>
      <View style={styles.cardHeader}>
        <View>
          <Text style={[styles.vetName, { color: colors.text }]}>
            Dr. {typeof item.vetId === 'object' ? item.vetId.name : 'Veterinarian'}
          </Text>
          <Text style={[styles.apptType, { color: colors.textSecondary }]}>
            🩺 {item.appointmentType || 'General Consultation'} • {item.petName} ({item.petType})
          </Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: `${getStatusColor(item.status)}15` }]}>
          <Text style={[styles.statusText, { color: getStatusColor(item.status) }]}>
            {item.status.toUpperCase()}
          </Text>
        </View>
      </View>

      <View style={[styles.divider, { backgroundColor: colors.border }]} />

      <View style={styles.timeRow}>
        <View style={styles.timeBlock}>
          <Ionicons name="calendar-outline" size={16} color={colors.textSecondary} style={{ marginRight: 6 }} />
          <Text style={[styles.timeText, { color: colors.text }]}>
            {new Date(item.date).toLocaleDateString()}
          </Text>
        </View>
        <View style={styles.timeBlock}>
          <Ionicons name="time-outline" size={16} color={colors.textSecondary} style={{ marginRight: 6 }} />
          <Text style={[styles.timeText, { color: colors.text }]}>{item.time}</Text>
        </View>
      </View>

      {item.status === 'scheduled' && (
        <View style={styles.actionButtons}>
          <TouchableOpacity
            onPress={() => router.push(`/appointments/${item._id}`)}
            style={[styles.joinBtn, { backgroundColor: colors.primary }]}
          >
            <Ionicons name="videocam" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
            <Text style={styles.joinBtnText}>Join Consultation</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => handleCancelAppointment(item._id)}
            style={[styles.cancelBtn, { borderColor: colors.danger }]}
          >
            <Text style={[styles.cancelBtnText, { color: colors.danger }]}>Cancel</Text>
          </TouchableOpacity>
        </View>
      )}

      {item.status === 'completed' && (
        <TouchableOpacity
          onPress={() => router.push(`/appointments/${item._id}`)}
          style={[styles.viewReportBtn, { backgroundColor: colors.backgroundSelected }]}
        >
          <Ionicons name="document-text-outline" size={16} color={colors.text} style={{ marginRight: 6 }} />
          <Text style={[styles.viewReportText, { color: colors.text }]}>View Prescription & Notes</Text>
        </TouchableOpacity>
      )}
    </Card>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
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
          <Ionicons name="calendar-outline" size={80} color={colors.textSecondary} style={{ marginBottom: Spacing.three }} />
          <Text style={[styles.emptyTitle, { color: colors.text }]}>No bookings found</Text>
          <Text style={[styles.emptyDesc, { color: colors.textSecondary }]}>
            You haven't scheduled any online video consultations with our certified veterinarians yet.
          </Text>
          <TouchableOpacity
            style={[styles.addBtn, { backgroundColor: colors.primary }]}
            onPress={() => router.push('/vets')}
          >
            <Text style={styles.addBtnText}>Find Certified Vets</Text>
          </TouchableOpacity>
        </View>
      )}

      {appointments && appointments.length > 0 && (
        <TouchableOpacity
          activeOpacity={0.8}
          style={[styles.fab, { backgroundColor: colors.primary }]}
          onPress={() => router.push('/vets')}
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
  apptCard: {
    padding: Spacing.three,
    borderWidth: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  vetName: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  apptType: {
    fontSize: 13,
  },
  statusBadge: {
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 6,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '700',
  },
  divider: {
    height: 1,
    marginVertical: Spacing.two,
  },
  timeRow: {
    flexDirection: 'row',
    gap: Spacing.four,
    marginBottom: Spacing.two,
  },
  timeBlock: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  timeText: {
    fontSize: 13,
    fontWeight: '600',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: Spacing.two,
    marginTop: Spacing.two,
  },
  joinBtn: {
    flex: 2,
    height: 40,
    borderRadius: 8,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  joinBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  cancelBtn: {
    flex: 1,
    height: 40,
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelBtnText: {
    fontWeight: '700',
    fontSize: 13,
  },
  viewReportBtn: {
    height: 40,
    borderRadius: 8,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: Spacing.two,
  },
  viewReportText: {
    fontWeight: '700',
    fontSize: 13,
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
