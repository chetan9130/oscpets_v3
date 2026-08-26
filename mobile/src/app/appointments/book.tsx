import React, { useState } from 'react';
import { View, StyleSheet, Text, ScrollView, TouchableOpacity, Alert, KeyboardAvoidingView, Platform, FlatList } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '../../store/auth.store';
import { petService } from '../../services/pet.service';
import { appointmentService } from '../../services/appointment.service';
import { paymentService } from '../../services/payment.service';
import { Colors, Spacing } from '../../constants/theme';
import { useColorScheme } from 'react-native';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { RazorpayModal } from '../../components/RazorpayModal';
import Ionicons from '@expo/vector-icons/Ionicons';

export default function BookAppointmentScreen() {
  const router = useRouter();
  const searchParams = useLocalSearchParams();
  const colors = Colors.light;
  const queryClient = useQueryClient();

  const user = useAuthStore((state) => state.user);

  // Retrieve params from vet profile
  const vetId = (searchParams.vetId as string) || '';
  const date = (searchParams.date as string) || '';
  const time = (searchParams.time as string) || '';
  const fee = Number(searchParams.fee || 500);
  const vetName = (searchParams.vetName as string) || '';

  const [phone, setPhone] = useState(user?.phone || '');
  const [petName, setPetName] = useState('');
  const [petType, setPetType] = useState('');
  const [reason, setReason] = useState('');
  const [selectedPetId, setSelectedPetId] = useState<string | null>(null);

  // Fetch User's Pets for Selection dropdown
  const { data: pets } = useQuery({
    queryKey: ['userPets', user?._id],
    queryFn: () => (user?._id ? petService.getUserPets(user._id) : Promise.resolve([])),
    enabled: !!user?._id,
  });

  const handleSelectPet = (pet: any) => {
    setSelectedPetId(pet._id);
    setPetName(pet.name);
    setPetType(pet.type);
  };

  const [showRazorpayModal, setShowRazorpayModal] = useState(false);
  const [pendingPaymentData, setPendingPaymentData] = useState<{
    paymentId: string;
    orderId: string;
    amount: number;
    apptId: string;
  } | null>(null);

  const bookingMutation = useMutation({
    mutationFn: (data: any) => appointmentService.bookAppointment(data),
    onSuccess: async (data: any) => {
      const appt = data?.appointment || data;
      if (fee > 0 && appt?._id) {
        try {
          const payOrder = await paymentService.createPaymentOrder({
            userId: user?._id || '',
            module: 'VIDEO_CONSULTATION',
            referenceId: appt._id,
            referenceType: 'Appointment',
            amount: fee,
            providerId: vetId,
            providerType: 'vet',
          });

          setPendingPaymentData({
            paymentId: payOrder.paymentId,
            orderId: payOrder.razorpayOrderId,
            amount: fee,
            apptId: appt._id,
          });
          setShowRazorpayModal(true);
          return;
        } catch (payErr) {
          console.warn('Mobile consultation payment note:', payErr);
        }
      }

      queryClient.invalidateQueries({ queryKey: ['userAppointments', user?._id] });
      queryClient.invalidateQueries({ queryKey: ['vetSlots', vetId, date] });

      Alert.alert(
        '🩺 Consultation Booked & Confirmed!',
        `Your video consultation with Dr. ${vetName} is confirmed for ${new Date(date).toLocaleDateString()} at ${time}.`,
        [
          {
            text: 'View Appointments',
            onPress: () => router.replace('/(tabs)/appointments'),
          },
        ]
      );
    },
    onError: (err: any) => {
      Alert.alert('Booking Failed', err.userFriendlyMessage || 'Failed to book slot. Please try again.');
    },
  });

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

    queryClient.invalidateQueries({ queryKey: ['userAppointments', user?._id] });
    queryClient.invalidateQueries({ queryKey: ['vetSlots', vetId, date] });

    Alert.alert(
      '🩺 Consultation Booked & Paid!',
      `Your video consultation with Dr. ${vetName} is confirmed for ${new Date(date).toLocaleDateString()} at ${time} (Fee: ₹${fee}).`,
      [
        {
          text: 'View Appointments',
          onPress: () => router.replace('/(tabs)/appointments'),
        },
      ]
    );
  };

  const handleBook = () => {
    if (!phone.trim() || !petName.trim() || !petType.trim() || !reason.trim()) {
      Alert.alert('Required Fields', 'Please fill in phone number, pet name, species, and reason.');
      return;
    }

    bookingMutation.mutate({
      vetId,
      userId: user?._id || '',
      phone,
      petName,
      petType,
      ownerName: user ? `${user.firstName} ${user.lastName}` : 'Pet Owner',
      appointmentType: 'Video Consultation',
      date: new Date(date).toISOString(),
      time,
      intakeForm: {
        reason,
      },
      amount: fee,
    });
  };

  const renderPetSelect = ({ item }: { item: any }) => {
    const isSelected = selectedPetId === item._id;
    return (
      <TouchableOpacity
        onPress={() => handleSelectPet(item)}
        style={[
          styles.petChip,
          {
            backgroundColor: isSelected ? colors.primary : colors.backgroundElement,
            borderColor: isSelected ? colors.primary : colors.border,
          },
        ]}
      >
        <Ionicons name="paw" size={14} color={isSelected ? '#FFFFFF' : colors.textSecondary} />
        <Text style={[styles.petChipText, { color: isSelected ? '#FFFFFF' : colors.text, fontWeight: isSelected ? '700' : '500' }]}>
          {item.name}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      {/* Header */}
      <View style={[styles.headerBar, { borderBottomColor: colors.border, backgroundColor: colors.backgroundElement }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Intake Form</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        {/* Vet Booking Details */}
        <Card style={[styles.detailsCard, { borderColor: colors.border }]}>
          <Text style={[styles.vetTitle, { color: colors.text }]}>Dr. {vetName}</Text>
          <Text style={[styles.scheduleText, { color: colors.textSecondary }]}>
            📅 {new Date(date).toLocaleDateString()} at {time}
          </Text>
          <Text style={[styles.feeText, { color: colors.primary }]}>Fee: ₹{fee}</Text>
        </Card>

        {/* Pet Selection Dropdown/Chips */}
        {pets && pets.length > 0 && (
          <View style={styles.petSelectContainer}>
            <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>Or Select Registered Pet</Text>
            <FlatList
              data={pets}
              renderItem={renderPetSelect}
              keyExtractor={(item) => item._id || ''}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.petSelectContent}
            />
          </View>
        )}

        <Text style={[styles.sectionTitle, { color: colors.text }]}>Patient Information</Text>
        <Card style={[styles.formCard, { borderColor: colors.border }]}>
          <Input label="Contact Mobile Number" placeholder="Your mobile number" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
          <Input label="Pet's Name" placeholder="Buddy" value={petName} onChangeText={(t) => { setPetName(t); setSelectedPetId(null); }} />
          <Input label="Pet Type (Species)" placeholder="Dog" value={petType} onChangeText={(t) => { setPetType(t); setSelectedPetId(null); }} />
          <Input label="Reason for Consultation" placeholder="Symptom details, scratching, coughing..." value={reason} onChangeText={setReason} style={{ marginBottom: 0 }} />
        </Card>

        {/* Payment Mode Notice */}
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Payment Method</Text>
        <Card style={[styles.formCard, { borderColor: colors.border, backgroundColor: colors.paleBlue }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Ionicons name="card-outline" size={20} color={colors.primary} />
            <View style={{ marginLeft: Spacing.two, flex: 1 }}>
              <Text style={{ fontSize: 13, fontWeight: '800', color: colors.text }}>100% Online Prepaid Consultation</Text>
              <Text style={{ fontSize: 11, color: colors.textSecondary, marginTop: 2 }}>
                Secured via Razorpay (UPI, GPay, PhonePe, Cards, NetBanking). Slot is locked immediately upon payment.
              </Text>
            </View>
            <Text style={{ fontSize: 14, fontWeight: '800', color: colors.primary }}>₹{fee}</Text>
          </View>
        </Card>

        <Button
          title={fee > 0 ? `Pay ₹${fee} & Confirm Video Consultation` : "Confirm & Book Slot"}
          onPress={handleBook}
          isLoading={bookingMutation.isPending}
          style={styles.actionBtn}
        />
      </ScrollView>

      {/* Interactive Razorpay Gateway Sheet */}
      <RazorpayModal
        visible={showRazorpayModal}
        amount={pendingPaymentData?.amount || fee}
        title={`Dr. ${vetName}`}
        description={`Telehealth Consultation (${time})`}
        orderId={pendingPaymentData?.orderId}
        onClose={() => setShowRazorpayModal(false)}
        onSuccess={handleRazorpaySuccess}
      />
    </KeyboardAvoidingView>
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
  },
  detailsCard: {
    padding: Spacing.three,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: Spacing.four,
  },
  vetTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  scheduleText: {
    fontSize: 13,
    marginTop: 4,
  },
  feeText: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: 6,
  },
  petSelectContainer: {
    marginBottom: Spacing.four,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '500',
    marginBottom: Spacing.two,
  },
  petSelectContent: {
    gap: Spacing.two,
  },
  petChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    gap: 6,
  },
  petChipText: {
    fontSize: 13,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: Spacing.two,
  },
  formCard: {
    padding: Spacing.three,
    borderRadius: 16,
    borderWidth: 1,
  },
  actionBtn: {
    marginTop: Spacing.four,
  },
});
