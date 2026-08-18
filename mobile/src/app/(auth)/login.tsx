import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BrandHeader } from '../../components/ui/BrandHeader';
import { authService } from '../../services/auth.service';

export default function LoginWithOTPScreen() {
  const router = useRouter();
  const [phoneNumber, setPhoneNumber] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePhoneChange = (text: string) => {
    // Only accept numeric digits, max 10
    const clean = text.replace(/[^0-9]/g, '').slice(0, 10);
    setPhoneNumber(clean);
    if (error) setError(null);
  };

  const handleReceiveOTP = async () => {
    if (!phoneNumber || phoneNumber.length !== 10 || !/^[6-9]\d{9}$/.test(phoneNumber)) {
      setError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }

    setError(null);
    setIsLoading(true);

    try {
      // Call backend sendPhoneOtp API
      const res = await authService.sendPhoneOtp(phoneNumber);

      // Navigate to OTP verification screen with phone number parameter
      router.push({
        pathname: '/(auth)/verify-otp' as any,
        params: { phone: phoneNumber },
      });
    } catch (err: any) {
      console.error('Send OTP Error:', err);
      const msg =
        err.response?.data?.error ||
        err.userFriendlyMessage ||
        'Unable to send OTP. Please check your internet connection.';

      // Handle cooldown (429) gracefully
      if (err.response?.status === 429) {
        // Still allow user to proceed to verification screen if OTP was already recently sent
        Alert.alert(
          'OTP Already Sent',
          msg,
          [
            {
              text: 'Enter Existing OTP',
              onPress: () =>
                router.push({
                  pathname: '/(auth)/verify-otp' as any,
                  params: { phone: phoneNumber },
                }),
            },
            { text: 'OK', style: 'cancel' },
          ]
        );
      } else {
        setError(msg);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const isButtonDisabled = isLoading || phoneNumber.length !== 10;

  return (
    <View style={styles.background}>
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.keyboardContainer}
        >
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* Top OSCPETS Branding Header */}
            <BrandHeader size="medium" />

            {/* Hero Artwork from assets/images */}
            <View style={styles.artworkWrap}>
              <Image
                source={require('../../../assets/images/Good doggy-amico.png')}
                style={styles.artworkImage}
                resizeMode="contain"
              />
            </View>

            {/* White Form Card */}
            <View style={styles.card}>
              <Text style={styles.title}>Login With OTP</Text>

              {error ? <Text style={styles.errorText}>{error}</Text> : null}

              {/* Phone Input with Flag & Country Code */}
              <View style={styles.inputContainer}>
                <View style={styles.flagBox}>
                  <Text style={styles.flagEmoji}>🇮🇳</Text>
                </View>

                <View style={styles.phoneBox}>
                  <Text style={styles.countryCode}>+91</Text>
                  <TextInput
                    style={styles.phoneInput}
                    placeholder="Phone Number"
                    placeholderTextColor="#94A3B8"
                    value={phoneNumber}
                    onChangeText={handlePhoneChange}
                    keyboardType="number-pad"
                    maxLength={10}
                    autoFocus
                  />
                </View>
              </View>

              {/* Receive OTP Button */}
              <TouchableOpacity
                style={[styles.receiveButton, isButtonDisabled && styles.receiveButtonDisabled]}
                onPress={handleReceiveOTP}
                disabled={isButtonDisabled}
                activeOpacity={0.85}
              >
                {isLoading ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text style={styles.receiveButtonText}>Receive OTP</Text>
                )}
              </TouchableOpacity>

              {/* Location indicator */}
              <TouchableOpacity
                style={styles.changeLocationButton}
                onPress={() => router.push('/location' as any)}
              >
                <Text style={styles.changeLocationText}>📍 Change delivery location</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
    backgroundColor: '#387CF6',
  },
  safeArea: {
    flex: 1,
  },
  keyboardContainer: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 24,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 32,
    paddingHorizontal: 24,
    paddingTop: 32,
    paddingBottom: 28,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 8,
    marginTop: 10,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 24,
    textAlign: 'center',
    letterSpacing: -0.5,
  },
  errorText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#EF4444',
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
    marginBottom: 16,
    textAlign: 'center',
    width: '100%',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    height: 56,
    borderRadius: 12,
    borderWidth: 1.2,
    borderColor: '#374151',
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
    marginBottom: 20,
  },
  flagBox: {
    width: 60,
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    borderRightWidth: 1.2,
    borderRightColor: '#374151',
    backgroundColor: '#FFFFFF',
  },
  flagEmoji: {
    fontSize: 24,
  },
  phoneBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    height: '100%',
  },
  countryCode: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginRight: 10,
  },
  phoneInput: {
    flex: 1,
    fontSize: 18,
    color: '#111827',
    fontWeight: '600',
    height: '100%',
  },
  receiveButton: {
    backgroundColor: '#2167F3',
    width: '100%',
    height: 54,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#2167F3',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 4,
    marginBottom: 16,
  },
  receiveButtonDisabled: {
    opacity: 0.6,
  },
  receiveButtonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
  },
  changeLocationButton: {
    paddingVertical: 6,
  },
  changeLocationText: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '600',
  },
  artworkWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  artworkImage: {
    width: 170,
    height: 140,
  },
});
