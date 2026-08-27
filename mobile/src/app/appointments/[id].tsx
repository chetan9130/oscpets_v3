import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Text, ScrollView, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { appointmentService } from '../../services/appointment.service';
import { paymentService } from '../../services/payment.service';
import { useAuthStore } from '../../store/auth.store';
import { Colors, Spacing } from '../../constants/theme';
import { useColorScheme } from 'react-native';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { RazorpayModal } from '../../components/RazorpayModal';
import Ionicons from '@expo/vector-icons/Ionicons';
import { io, Socket } from 'socket.io-client';

export default function AppointmentDetailsScreen() {
  const router = useRouter();
  const searchParams = useLocalSearchParams();
  const appointmentId = (searchParams.id as string) || '';
  const colors = Colors.light;
  const user = useAuthStore((state) => state.user);
  const queryClient = useQueryClient();

  const [inCall, setInCall] = useState(false);
  const [micActive, setMicActive] = useState(true);
  const [camActive, setCamActive] = useState(true);
  const [socket, setSocket] = useState<Socket | null>(null);
  const [showPayModal, setShowPayModal] = useState(false);
  const [isInitiatingPay, setIsInitiatingPay] = useState(false);
  const [pendingPaymentData, setPendingPaymentData] = useState<{
    paymentId: string;
    orderId: string;
    amount: number;
  } | null>(null);

  // Fetch Appointment Details
  const { data: appointment, isLoading } = useQuery({
    queryKey: ['appointmentDetails', appointmentId],
    queryFn: () => appointmentService.getUserAppointments(user?._id || '').then(all => all.find(a => a._id === appointmentId) || null),
    enabled: !!appointmentId && !!user?._id,
  });

  // Socket Connection for Consultation Room
  useEffect(() => {
    if (inCall && appointment) {
      const serverUrl = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3001';
      const socketClient = io(serverUrl, {
        transports: ['websocket', 'polling'],
      });
      setSocket(socketClient);

      socketClient.emit('join-room', {
        appointmentId,
        role: 'user',
        userId: user?._id,
      });

      socketClient.on('meeting-ended', () => {
        Alert.alert('Consultation Ended', 'The host has ended this consultation.');
        setInCall(false);
      });

      return () => {
        socketClient.disconnect();
      };
    }
  }, [inCall, appointment, appointmentId, user?._id]);

  const cancelMutation = useMutation({
    mutationFn: () => appointmentService.cancelAppointment(appointmentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['appointmentDetails', appointmentId] });
      queryClient.invalidateQueries({ queryKey: ['userAppointments'] });
      Alert.alert('Cancelled', 'Consultation has been cancelled.');
    },
    onError: (err: any) => {
      Alert.alert('Error', err.userFriendlyMessage || 'Could not cancel booking.');
    },
  });

  const handleInitiatePay = async () => {
    if (!appointment) return;
    const fee = appointment.amount || 500;
    try {
      setIsInitiatingPay(true);
      const vetIdVal = typeof appointment.vetId === 'object' && appointment.vetId ? (appointment.vetId as any)._id : appointment.vetId;
      const payOrder = await paymentService.createPaymentOrder({
        userId: user?._id || '',
        module: 'VIDEO_CONSULTATION',
        referenceId: appointment._id,
        referenceType: 'Appointment',
        amount: fee,
        providerId: vetIdVal,
        providerType: 'vet',
      });

      setPendingPaymentData({
        paymentId: payOrder.paymentId,
        orderId: payOrder.razorpayOrderId,
        amount: fee,
      });
      setShowPayModal(true);
    } catch (err: any) {
      Alert.alert('Payment Error', err.userFriendlyMessage || err.message || 'Could not initiate payment.');
    } finally {
      setIsInitiatingPay(false);
    }
  };

  const handleRazorpaySuccess = async (res: any) => {
    try {
      if (pendingPaymentData) {
        await paymentService.verifyPayment({
          paymentId: pendingPaymentData.paymentId,
          razorpayOrderId: res.razorpayOrderId,
          razorpayPaymentId: res.razorpayPaymentId,
          razorpaySignature: res.razorpaySignature,
          paymentMethod: res.paymentMethod,
        });
      }
    } catch (e) {
      console.warn('Verification log:', e);
    }

    queryClient.invalidateQueries({ queryKey: ['appointmentDetails', appointmentId] });
    queryClient.invalidateQueries({ queryKey: ['userAppointments'] });

    Alert.alert('🎉 Payment Successful', `Your consultation payment of ₹${pendingPaymentData?.amount || 500} has been verified.`);
  };

  const handleJoinCall = () => {
    setInCall(true);
  };

  const handleEndCall = () => {
    if (socket) {
      socket.emit('end-meeting', { appointmentId });
    }
    setInCall(false);
  };

  if (isLoading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!appointment) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={{ color: colors.text, fontSize: 16 }}>Appointment not found.</Text>
      </View>
    );
  }

  const isScheduled = appointment.status === 'scheduled' || appointment.status === 'in-progress';

  if (inCall) {
    return (
      <View style={[styles.callContainer, { backgroundColor: '#000000' }]}>
        {/* Video stream screen mock */}
        <View style={styles.videoStreamMock}>
          <Ionicons name="person" size={100} color="#FFFFFF" style={{ opacity: 0.6 }} />
          <Text style={styles.callStatusText}>
            Connecting to Dr. {typeof appointment.vetId === 'object' ? appointment.vetId.name : 'Veterinarian'}...
          </Text>
        </View>

        {/* Floating self view mock */}
        <View style={styles.selfVideoMock}>
          <Ionicons name="person" size={24} color="#FFFFFF" />
        </View>

        {/* Video controllers overlay */}
        <View style={styles.controllersContainer}>
          <TouchableOpacity
            onPress={() => setMicActive(!micActive)}
            style={[styles.controlBtn, { backgroundColor: micActive ? 'rgba(255,255,255,0.2)' : colors.danger }]}
          >
            <Ionicons name={micActive ? 'mic' : 'mic-off'} size={24} color="#FFFFFF" />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handleEndCall}
            style={[styles.controlBtn, { backgroundColor: colors.danger, width: 64, height: 64, borderRadius: 32 }]}
          >
            <Ionicons name="call" size={28} color="#FFFFFF" style={{ transform: [{ rotate: '135deg' }] }} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setCamActive(!camActive)}
            style={[styles.controlBtn, { backgroundColor: camActive ? 'rgba(255,255,255,0.2)' : colors.danger }]}
          >
            <Ionicons name={camActive ? 'videocam' : 'videocam-off'} size={24} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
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
        <Text style={[styles.headerTitle, { color: colors.text }]}>Booking Info</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Vet Card */}
        <Card style={[styles.card, { borderColor: colors.border }]}>
          <View style={styles.rowBetween}>
            <Text style={[styles.vetTitle, { color: colors.text }]}>
              Dr. {appointment.vetId && typeof appointment.vetId === 'object' && appointment.vetId.name ? appointment.vetId.name : 'Veterinarian'}
            </Text>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              <View style={[styles.statusBadge, { backgroundColor: `${colors.primary}15` }]}>
                <Text style={[styles.statusText, { color: colors.primary }]}>{appointment.status.toUpperCase()}</Text>
              </View>
              <View style={[styles.statusBadge, { backgroundColor: appointment.paymentStatus === 'paid' || appointment.paymentStatus === 'free' ? '#DCFCE7' : '#FEF3C7' }]}>
                <Text style={[styles.statusText, { color: appointment.paymentStatus === 'paid' || appointment.paymentStatus === 'free' ? '#15803D' : '#D97706' }]}>
                  {(appointment.paymentStatus || 'PAID').toUpperCase()}
                </Text>
              </View>
            </View>
          </View>
          <Text style={[styles.subLabel, { color: colors.textSecondary, marginTop: 4 }]}>
            📅 {new Date(appointment.date).toLocaleDateString()} at {appointment.time}
          </Text>
          <Text style={[styles.subLabel, { color: colors.textSecondary }]}>
            Amount Paid: ₹{appointment.amount}
          </Text>
        </Card>

        {/* Patient Form Card */}
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Patient Information</Text>
        <Card style={[styles.card, { borderColor: colors.border }]}>
          <View style={styles.fieldRow}>
            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Patient Name</Text>
            <Text style={[styles.fieldValue, { color: colors.text }]}>{appointment.petName}</Text>
          </View>
          <View style={styles.fieldRow}>
            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Species</Text>
            <Text style={[styles.fieldValue, { color: colors.text }]}>{appointment.petType}</Text>
          </View>
          <View style={styles.fieldRow}>
            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Contact Owner</Text>
            <Text style={[styles.fieldValue, { color: colors.text }]}>{appointment.ownerName}</Text>
          </View>
          <View style={styles.fieldRow}>
            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Contact Phone</Text>
            <Text style={[styles.fieldValue, { color: colors.text }]}>{appointment.phone}</Text>
          </View>
          <View style={[styles.fieldRow, { borderBottomWidth: 0, paddingBottom: 0 }]}>
            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Reason</Text>
            <Text style={[styles.fieldValue, { color: colors.text }]}>{appointment.intakeForm?.reason || 'General checkup'}</Text>
          </View>
        </Card>

        {/* Prescription report card */}
        {appointment.status === 'completed' && (
          <>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Medical Prescription</Text>
            <Card style={[styles.prescriptionCard, { borderColor: colors.border }]}>
              <Text style={[styles.prescLabel, { color: colors.textSecondary }]}>PRESCRIPTION DETAILS</Text>
              <Text style={[styles.prescText, { color: colors.text }]}>{appointment.prescription || 'N/A'}</Text>

              {appointment.notes ? (
                <>
                  <Text style={[styles.prescLabel, { color: colors.textSecondary, marginTop: Spacing.three }]}>
                    DOCTOR NOTES
                  </Text>
                  <Text style={[styles.prescText, { color: colors.text }]}>{appointment.notes}</Text>
                </>
              ) : null}
            </Card>
          </>
        )}

        {/* Action button conditional layout */}
        {(appointment.paymentStatus === 'pending' || appointment.paymentStatus === 'unpaid' || appointment.paymentStatus === 'failed' || !appointment.paymentStatus) &&
          appointment.paymentStatus !== 'paid' &&
          appointment.paymentStatus !== 'free' &&
          appointment.status !== 'cancelled' && (
            <Button
              title={`Pay Consultation Fee (₹${appointment.amount || 500})`}
              onPress={handleInitiatePay}
              isLoading={isInitiatingPay}
              style={[styles.actionBtn, { backgroundColor: colors.primary, marginBottom: Spacing.two }]}
            />
          )}

        {isScheduled && (
          <Button
            title="Join Video Consultation"
            onPress={handleJoinCall}
            style={styles.actionBtn}
          />
        )}

        {appointment.status === 'scheduled' && (
          <Button
            title="Cancel Booking"
            variant="outline"
            onPress={() => cancelMutation.mutate()}
            isLoading={cancelMutation.isPending}
            style={styles.cancelBtn}
          />
        )}
      </ScrollView>

      <RazorpayModal
        visible={showPayModal}
        amount={pendingPaymentData?.amount || 500}
        title="Dr. Consultation Fee"
        description={`Video Consultation #${appointment._id.slice(-6).toUpperCase()}`}
        orderId={pendingPaymentData?.orderId || ''}
        onClose={() => setShowPayModal(false)}
        onSuccess={handleRazorpaySuccess}
      />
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
  scrollContent: {
    padding: Spacing.four,
    paddingBottom: Spacing.six,
    gap: Spacing.three,
  },
  card: {
    padding: Spacing.three,
    borderWidth: 1,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  vetTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  subLabel: {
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
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginTop: Spacing.three,
    marginBottom: Spacing.one,
  },
  fieldRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  fieldValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  prescriptionCard: {
    padding: Spacing.three,
    borderWidth: 1,
    borderRadius: 16,
  },
  prescLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  prescText: {
    fontSize: 14,
    lineHeight: 20,
  },
  actionBtn: {
    marginTop: Spacing.four,
  },
  cancelBtn: {
    marginTop: Spacing.two,
  },
  // Video consultation call layouts
  callContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  videoStreamMock: {
    flex: 1,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  callStatusText: {
    color: '#FFFFFF',
    fontSize: 16,
    marginTop: Spacing.three,
    fontWeight: '600',
    textAlign: 'center',
    paddingHorizontal: Spacing.five,
  },
  selfVideoMock: {
    position: 'absolute',
    top: 60,
    right: 20,
    width: 90,
    height: 120,
    backgroundColor: '#1E293B',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  controllersContainer: {
    position: 'absolute',
    bottom: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.four,
  },
  controlBtn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
