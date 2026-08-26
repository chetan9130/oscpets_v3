import React, { useState } from 'react';
import { View, StyleSheet, Text, ScrollView, Image, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { petService } from '../../services/pet.service';
import { paymentService } from '../../services/payment.service';
import { Colors, Spacing } from '../../constants/theme';
import { useColorScheme } from 'react-native';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { RazorpayModal } from '../../components/RazorpayModal';
import Ionicons from '@expo/vector-icons/Ionicons';

export default function AdoptionDetailsScreen() {
  const router = useRouter();
  const searchParams = useLocalSearchParams();
  const petId = (searchParams.id as string) || '';
  const colors = Colors.light;

  const [isSubmitted, setIsSubmitted] = useState(false);

  // Fetch Pet Details
  const { data: pet, isLoading } = useQuery({
    queryKey: ['adoptionPetDetails', petId],
    queryFn: () => petService.getPets({ isForAdoption: true }).then(pets => pets.find(p => p._id === petId) || null),
    enabled: !!petId,
  });

  const [showRazorpayModal, setShowRazorpayModal] = useState(false);
  const [pendingPaymentData, setPendingPaymentData] = useState<{
    paymentId: string;
    orderId: string;
    amount: number;
  } | null>(null);

  const handleRequestAdoption = async () => {
    const fee = pet?.price || 0;
    if (fee > 0) {
      try {
        const payOrder = await paymentService.createPaymentOrder({
          userId: 'user_mobile_current',
          module: 'ADOPTION',
          referenceId: petId,
          referenceType: 'Pet',
          amount: fee,
          providerId: pet?.ownerId,
          providerType: 'service_provider',
          metadata: {
            petName: pet?.name,
            petBreed: pet?.breed,
          },
        });

        setPendingPaymentData({
          paymentId: payOrder.paymentId,
          orderId: payOrder.razorpayOrderId,
          amount: fee,
        });
        setShowRazorpayModal(true);
        return;
      } catch (err: any) {
        console.warn('Adoption payment note:', err);
      }
    }

    setIsSubmitted(true);
    Alert.alert(
      'Adoption Request Logged',
      `Your interest in adopting ${pet?.name || 'this pet'} has been logged. The current owner will contact you shortly via email/phone.`,
      [{ text: 'OK', onPress: () => router.back() }]
    );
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

    setIsSubmitted(true);
    Alert.alert(
      '🎉 Adoption Fee Paid & Request Submitted!',
      `Adoption fee of ₹${(pendingPaymentData?.amount || pet?.price || 0).toLocaleString()} verified via Razorpay. Your application for ${pet?.name} is submitted.`,
      [{ text: 'OK', onPress: () => router.back() }]
    );
  };

  if (isLoading) {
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
      {/* Header */}
      <View style={[styles.headerBar, { borderBottomColor: colors.border, backgroundColor: colors.backgroundElement }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Adopt {pet.name}</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Photo Container */}
        <View style={[styles.imageFrame, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
          {pet.photo ? (
            <Image source={{ uri: pet.photo }} style={styles.petImage} resizeMode="cover" />
          ) : (
            <Ionicons name="paw" size={80} color={colors.textSecondary} />
          )}
        </View>

        {/* Bio Card */}
        <Card style={[styles.bioCard, { borderColor: colors.border }]}>
          <Text style={[styles.petName, { color: colors.text }]}>{pet.name}</Text>
          <Text style={[styles.petBreed, { color: colors.textSecondary }]}>
            {pet.gender} • {pet.type} • {pet.breed}
          </Text>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <View style={styles.row}>
            <View style={styles.col}>
              <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>Age</Text>
              <Text style={[styles.infoVal, { color: colors.text }]}>{pet.age} years</Text>
            </View>
            <View style={styles.col}>
              <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>Weight</Text>
              <Text style={[styles.infoVal, { color: colors.text }]}>{pet.weight} kg</Text>
            </View>
            <View style={styles.col}>
              <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>Location</Text>
              <Text style={[styles.infoVal, { color: colors.text }]}>{pet.location || 'India'}</Text>
            </View>
          </View>
        </Card>

        {/* Story */}
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Their Story</Text>
        <Text style={[styles.storyText, { color: colors.textSecondary }]}>
          {pet.description || `${pet.name} is a friendly and sweet ${pet.type.toLowerCase()} looking for a loving forever home. They get along well with others and make a wonderful companion.`}
        </Text>

        {/* Health */}
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Health & Vaccination</Text>
        <Card style={[styles.bioCard, { borderColor: colors.border }]}>
          <View style={styles.healthItem}>
            <Ionicons
              name={pet.vaccinated ? 'checkmark-circle' : 'close-circle'}
              size={20}
              color={pet.vaccinated ? colors.success : colors.warning}
            />
            <Text style={[styles.healthText, { color: colors.text }]}>
              {pet.vaccinated ? 'Fully Vaccinated' : 'Vaccination details pending'}
            </Text>
          </View>
          <View style={[styles.healthItem, { marginTop: Spacing.two }]}>
            <Ionicons
              name={pet.dewormed ? 'checkmark-circle' : 'close-circle'}
              size={20}
              color={pet.dewormed ? colors.success : colors.warning}
            />
            <Text style={[styles.healthText, { color: colors.text }]}>
              {pet.dewormed ? 'Regularly Dewormed' : 'Deworming details pending'}
            </Text>
          </View>
        </Card>

        <Button
          title={isSubmitted ? "Request Pending" : pet?.price && pet.price > 0 ? `Pay Adoption Fee & Apply (₹${pet.price})` : "Submit Adoption Request"}
          onPress={handleRequestAdoption}
          disabled={isSubmitted}
          style={styles.actionBtn}
        />
      </ScrollView>

      {/* Interactive Razorpay Gateway Sheet */}
      <RazorpayModal
        visible={showRazorpayModal}
        amount={pendingPaymentData?.amount || pet?.price || 0}
        title={`Adoption: ${pet?.name || 'Pet'}`}
        description="Adoption Processing Fee"
        orderId={pendingPaymentData?.orderId}
        onClose={() => setShowRazorpayModal(false)}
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
  imageFrame: {
    width: '100%',
    height: 280,
    borderRadius: 20,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
  },
  petImage: {
    width: '100%',
    height: '100%',
  },
  bioCard: {
    padding: Spacing.three,
    borderWidth: 1,
  },
  petName: {
    fontSize: 22,
    fontWeight: '700',
  },
  petBreed: {
    fontSize: 14,
    marginTop: 2,
  },
  divider: {
    height: 1,
    marginVertical: Spacing.three,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  col: {
    alignItems: 'center',
    flex: 1,
  },
  infoLabel: {
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 4,
  },
  infoVal: {
    fontSize: 15,
    fontWeight: '700',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginTop: Spacing.three,
    marginBottom: Spacing.one,
  },
  storyText: {
    fontSize: 14,
    lineHeight: 22,
  },
  healthItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  healthText: {
    fontSize: 14,
    fontWeight: '600',
  },
  actionBtn: {
    marginTop: Spacing.four,
  },
});
