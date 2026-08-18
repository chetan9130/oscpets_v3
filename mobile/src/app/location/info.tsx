import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { MapPreview } from '../../components/ui/MapPreview';
import { useLocationStore } from '../../store/location.store';
import { useAuthStore } from '../../store/auth.store';
import { LocationData } from '../../services/location.service';

export default function LocationInformationScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    lat?: string;
    lng?: string;
    address?: string;
    city?: string;
    state?: string;
    country?: string;
    postalCode?: string;
    name?: string;
    accuracy?: string;
  }>();

  const setStoredLocation = useLocationStore((state) => state.setLocation);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  const [isLoading, setIsLoading] = useState(false);

  // Parse location parameters
  const latitude = params.lat ? parseFloat(params.lat) : 20.9042;
  const longitude = params.lng ? parseFloat(params.lng) : 74.7749;
  const city = params.city || params.name || 'Dhule';
  const formattedAddress = params.address || '7/8/9, Pratap Chouk 424311 Dhule, India';
  const state = params.state || '';
  const postalCode = params.postalCode || '';
  const country = params.country || 'India';
  const name = params.name || city;

  const handleConfirmAndContinue = async () => {
    setIsLoading(true);
    try {
      const locationData: LocationData = {
        latitude,
        longitude,
        formattedAddress,
        name,
        city,
        state,
        postalCode,
        country,
        accuracy: (params.accuracy as any) || 'precise',
      };

      // 1. Save to location store (persisted in SecureStore)
      await setStoredLocation(locationData);

      // 2. Navigate appropriately based on auth status
      if (isAuthenticated) {
        // If already logged in, proceed to home tabs
        router.replace('/(tabs)');
      } else {
        // Proceed to OTP Login
        router.replace('/(auth)/login');
      }
    } catch (err) {
      console.error('Error saving location:', err);
      Alert.alert('Error', 'Unable to save selected location. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* Header Bar */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <Ionicons name="chevron-back" size={26} color="#0F172A" />
          </TouchableOpacity>

          <Text style={styles.headerTitle}>Location Information</Text>
          <View style={{ width: 40 }} />
        </View>

        <View style={styles.headerDivider} />

        {/* Content */}
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Map Preview Component */}
          <MapPreview
            latitude={latitude}
            longitude={longitude}
            height={380}
            onRecenter={() => {}}
          />

          {/* Location Details Card */}
          <View style={styles.card}>
            <Text style={styles.cityName}>{city}</Text>
            <Text style={styles.fullAddress}>{formattedAddress}</Text>

            {/* Confirm & Continue Button */}
            <TouchableOpacity
              style={styles.confirmButton}
              onPress={handleConfirmAndContinue}
              disabled={isLoading}
              activeOpacity={0.85}
            >
              {isLoading ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Text style={styles.confirmButtonText}>Confirm & Continue</Text>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.3,
  },
  headerDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
  },
  scrollContent: {
    padding: 20,
    gap: 20,
  },
  card: {
    backgroundColor: '#F1F5F9',
    borderRadius: 24,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  cityName: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 8,
  },
  fullAddress: {
    fontSize: 15,
    color: '#64748B',
    lineHeight: 22,
    marginBottom: 24,
    fontWeight: '500',
  },
  confirmButton: {
    backgroundColor: '#2167F3',
    height: 56,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#2167F3',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 4,
  },
  confirmButtonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
  },
});
