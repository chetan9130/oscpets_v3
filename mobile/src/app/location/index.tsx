import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Dimensions,
  ScrollView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import { LocationIllustration } from '../../components/ui/LocationIllustration';
import { locationService } from '../../services/location.service';
import { useLocationStore } from '../../store/location.store';

const { width, height } = Dimensions.get('window');

export default function EnableLocationScreen() {
  const router = useRouter();
  const setLocation = useLocationStore((state) => state.setLocation);
  const [isLoading, setIsLoading] = useState(false);

  const handleUseCurrentLocation = async () => {
    setIsLoading(true);
    try {
      // 1. Request real OS location permission
      const permResult = await locationService.requestLocationPermission();

      if (!permResult.granted) {
        setIsLoading(false);
        Alert.alert(
          'Location Permission Needed',
          'OSCPETS needs your location to recommend nearby verified vets, pet stores, and provide accurate home deliveries. You can also search your address manually.',
          [
            { text: 'Set From Map', onPress: () => router.push('/location/search' as any) },
            { text: 'OK', style: 'cancel' },
          ]
        );
        return;
      }

      // 2. Fetch current coordinates and reverse geocode
      const locationData = await locationService.getCurrentLocation();

      // 3. Save to store
      await setLocation(locationData);

      // 4. Navigate to Location Information screen
      router.push({
        pathname: '/location/info' as any,
        params: {
          lat: locationData.latitude.toString(),
          lng: locationData.longitude.toString(),
          address: locationData.formattedAddress,
          city: locationData.city || '',
          state: locationData.state || '',
          country: locationData.country || 'India',
          postalCode: locationData.postalCode || '',
          name: locationData.name || '',
          accuracy: locationData.accuracy || 'precise',
        },
      });
    } catch (error: any) {
      console.error('Error fetching current location:', error);
      const msg = error.message || 'Unable to retrieve your current location. Please try searching for your address.';
      Alert.alert('Location Error', msg, [
        { text: 'Search Address', onPress: () => router.push('/location/search' as any) },
        { text: 'Cancel', style: 'cancel' },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSetFromMap = () => {
    router.push('/location/search' as any);
  };

  return (
    <View style={styles.backgroundGradient}>
      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          bounces={false}
          showsVerticalScrollIndicator={false}
        >
          {/* Top White Card */}
          <View style={styles.card}>
            <Text style={styles.title}>Enable Location</Text>
            <Text style={styles.subtitle}>
              Please enable location for better delivery experience
            </Text>

            {/* Centered 3D Illustration */}
            <LocationIllustration />
          </View>

          {/* Bottom Action Buttons */}
          <View style={styles.buttonContainer}>
            {/* Primary Blue Button: Use Current Location */}
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={handleUseCurrentLocation}
              disabled={isLoading}
              activeOpacity={0.85}
            >
              {isLoading ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <View style={styles.buttonContentRow}>
                  <MaterialIcons name="my-location" size={22} color="#FFFFFF" style={styles.buttonIcon} />
                  <Text style={styles.primaryButtonText}>Use Current Location</Text>
                </View>
              )}
            </TouchableOpacity>

            {/* Secondary Outlined Button: Set From Map */}
            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={handleSetFromMap}
              disabled={isLoading}
              activeOpacity={0.85}
            >
              <View style={styles.buttonContentRow}>
                <Ionicons name="map" size={22} color="#2167F3" style={styles.buttonIcon} />
                <Text style={styles.secondaryButtonText}>Set From Map</Text>
              </View>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  backgroundGradient: {
    flex: 1,
    backgroundColor: '#60A5FA', // Fallback & Base gradient tone
  },
  safeArea: {
    flex: 1,
    backgroundColor: '#3B82F6', // Vibrant top blue
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 24,
    backgroundColor: '#6DB1FF', // Soft gradient transition
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 32,
    paddingHorizontal: 20,
    paddingTop: 32,
    paddingBottom: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.12,
    shadowRadius: 24,
    elevation: 8,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: '#0F172A',
    textAlign: 'center',
    marginBottom: 8,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 15,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 12,
    marginBottom: 8,
    fontWeight: '500',
  },
  buttonContainer: {
    marginTop: 24,
    gap: 14,
  },
  primaryButton: {
    backgroundColor: '#2167F3',
    height: 58,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#2167F3',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 5,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
  },
  secondaryButton: {
    backgroundColor: '#FFFFFF',
    height: 58,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#1D65E8',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  secondaryButtonText: {
    color: '#2167F3',
    fontSize: 17,
    fontWeight: '700',
  },
  buttonContentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonIcon: {
    marginRight: 10,
  },
});
