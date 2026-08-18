import React, { useState } from 'react';
import { View, StyleSheet, Text, ScrollView, Image, TouchableOpacity, ActivityIndicator, FlatList } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { appointmentService } from '../../services/appointment.service';
import { Colors, Spacing } from '../../constants/theme';
import { useColorScheme } from 'react-native';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import Ionicons from '@expo/vector-icons/Ionicons';

// Generate next 7 days for the slot calendar strip
const getNextSevenDays = () => {
  const dates = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date();
    d.setDate(d.getDate() + i);
    dates.push(d);
  }
  return dates;
};

const DEFAULT_SLOTS = [
  '09:00 AM', '10:00 AM', '11:00 AM', '12:00 PM',
  '02:00 PM', '03:00 PM', '04:00 PM', '05:00 PM'
];

export default function VetProfileScreen() {
  const router = useRouter();
  const searchParams = useLocalSearchParams();
  const vetId = (searchParams.id as string) || '';
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  const daysList = getNextSevenDays();
  const [selectedDate, setSelectedDate] = useState(daysList[0]);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);

  const formattedDate = selectedDate.toISOString().split('T')[0];

  // Fetch Vet Details
  const { data: vet, isLoading: isVetLoading } = useQuery({
    queryKey: ['vetDetails', vetId],
    queryFn: () => appointmentService.getVetById(vetId),
    enabled: !!vetId,
  });

  // Fetch Slots
  const { data: slotData, isLoading: isSlotsLoading, error: slotError } = useQuery({
    queryKey: ['vetSlots', vetId, formattedDate],
    queryFn: () => appointmentService.getVetSlots(vetId, formattedDate),
    enabled: !!vetId && !!formattedDate,
    retry: false, // Don't retry on 404
  });

  // If slotData is available, use it. Otherwise, populate default slots as all available
  const slotsMap = slotData?.slots || {};
  const is404 = (slotError as any)?.response?.status === 404;

  const handleNext = () => {
    if (!selectedTime) return;
    router.push({
      pathname: '/appointments/book',
      params: {
        vetId,
        date: formattedDate,
        time: selectedTime,
        fee: vet?.fee || 500,
        vetName: vet?.name || '',
      },
    });
  };

  const renderDayItem = ({ item }: { item: Date }) => {
    const isSelected = item.toDateString() === selectedDate.toDateString();
    const dayName = item.toLocaleDateString('en-US', { weekday: 'short' });
    const dayDate = item.getDate();
    const monthName = item.toLocaleDateString('en-US', { month: 'short' });

    return (
      <TouchableOpacity
        onPress={() => {
          setSelectedDate(item);
          setSelectedTime(null);
        }}
        style={[
          styles.dayChip,
          {
            backgroundColor: isSelected ? colors.primary : colors.backgroundElement,
            borderColor: isSelected ? colors.primary : colors.border,
          },
        ]}
      >
        <Text style={[styles.dayNameText, { color: isSelected ? '#FFFFFF' : colors.textSecondary }]}>
          {dayName}
        </Text>
        <Text style={[styles.dayDateText, { color: isSelected ? '#FFFFFF' : colors.text }]}>
          {dayDate}
        </Text>
        <Text style={[styles.dayMonthText, { color: isSelected ? '#FFFFFF' : colors.textSecondary }]}>
          {monthName}
        </Text>
      </TouchableOpacity>
    );
  };

  if (isVetLoading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!vet) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={{ color: colors.text, fontSize: 16 }}>Vet not found.</Text>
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
        <Text style={[styles.headerTitle, { color: colors.text }]}>Doctor Profile</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Profile Card */}
        <Card style={[styles.vetProfileCard, { borderColor: colors.border }]}>
          {vet.photo ? (
            <Image source={{ uri: vet.photo }} style={styles.vetPhoto} />
          ) : (
            <View style={[styles.photoPlaceholder, { backgroundColor: colors.backgroundSelected }]}>
              <Ionicons name="person" size={50} color={colors.textSecondary} />
            </View>
          )}
          <Text style={[styles.vetName, { color: colors.text }]}>Dr. {vet.name}</Text>
          <Text style={[styles.vetSpecs, { color: colors.textSecondary }]}>
            Certified Veterinarian • {vet.experience} Years Experience
          </Text>

          <View style={styles.detailsRow}>
            <View style={styles.detailItem}>
              <Ionicons name="medical" size={18} color={colors.primary} />
              <Text style={[styles.detailItemText, { color: colors.text }]}>Online Video Consult</Text>
            </View>
            <View style={styles.detailItem}>
              <Ionicons name="cash" size={18} color={colors.success} />
              <Text style={[styles.detailItemText, { color: colors.text }]}>₹{vet.fee || 500} per consult</Text>
            </View>
          </View>
        </Card>

        {/* Calendar Strip Title */}
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Select Consultation Date</Text>
        
        {/* Calendar Strip */}
        <View style={styles.calendarStripContainer}>
          <FlatList
            data={daysList}
            renderItem={renderDayItem}
            keyExtractor={(item) => item.toISOString()}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.calendarStripContent}
          />
        </View>

        {/* Slots selection */}
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Select Time Slot</Text>

        {isSlotsLoading ? (
          <ActivityIndicator color={colors.primary} />
        ) : (
          <View style={styles.slotsGrid}>
            {DEFAULT_SLOTS.map((time) => {
              // A slot is booked if its value in slotsMap is true. If slotsMap is empty (404), they are all available (false).
              const isBooked = !!slotsMap[time];
              const isSelected = selectedTime === time;

              return (
                <TouchableOpacity
                  key={time}
                  disabled={isBooked}
                  onPress={() => setSelectedTime(time)}
                  style={[
                    styles.slotButton,
                    {
                      backgroundColor: isSelected
                        ? colors.primary
                        : isBooked
                        ? colors.backgroundSelected
                        : colors.backgroundElement,
                      borderColor: isSelected
                        ? colors.primary
                        : isBooked
                        ? colors.border
                        : colors.border,
                      opacity: isBooked ? 0.4 : 1,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.slotText,
                      {
                        color: isSelected
                          ? '#FFFFFF'
                          : isBooked
                          ? colors.textSecondary
                          : colors.text,
                        fontWeight: isSelected ? '700' : '500',
                      },
                    ]}
                  >
                    {time}
                  </Text>
                  {isBooked && (
                    <Text style={{ fontSize: 9, color: colors.danger, fontWeight: '700', marginTop: 2 }}>
                      BOOKED
                    </Text>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        <Button
          title="Continue to Intake Form"
          onPress={handleNext}
          disabled={!selectedTime}
          style={styles.actionBtn}
        />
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
  scrollContent: {
    padding: Spacing.four,
    paddingBottom: Spacing.six,
  },
  vetProfileCard: {
    alignItems: 'center',
    paddingVertical: Spacing.four,
    marginBottom: Spacing.four,
    borderWidth: 1,
  },
  vetPhoto: {
    width: 100,
    height: 100,
    borderRadius: 50,
    marginBottom: Spacing.three,
  },
  photoPlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.three,
  },
  vetName: {
    fontSize: 20,
    fontWeight: '700',
  },
  vetSpecs: {
    fontSize: 14,
    marginTop: 4,
    fontWeight: '500',
  },
  detailsRow: {
    flexDirection: 'row',
    marginTop: Spacing.four,
    gap: Spacing.four,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  detailItemText: {
    fontSize: 13,
    fontWeight: '600',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginTop: Spacing.three,
    marginBottom: Spacing.two,
  },
  calendarStripContainer: {
    marginBottom: Spacing.three,
  },
  calendarStripContent: {
    gap: Spacing.two,
  },
  dayChip: {
    width: 68,
    height: 86,
    borderRadius: 14,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dayNameText: {
    fontSize: 11,
    fontWeight: '600',
  },
  dayDateText: {
    fontSize: 20,
    fontWeight: '700',
    marginVertical: 2,
  },
  dayMonthText: {
    fontSize: 11,
    fontWeight: '600',
  },
  slotsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
    marginBottom: Spacing.four,
  },
  slotButton: {
    width: '23%',
    height: 52,
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  slotText: {
    fontSize: 12,
  },
  actionBtn: {
    marginTop: Spacing.three,
  },
});
