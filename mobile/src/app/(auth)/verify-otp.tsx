import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
  Image,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BrandHeader } from '../../components/ui/BrandHeader';
import { OTPInput } from '../../components/ui/OTPInput';
import { authService } from '../../services/auth.service';
import { useAuthStore } from '../../store/auth.store';

export default function VerifyOTPScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ phone?: string }>();
  const phone = params.phone || '';

  const setAuth = useAuthStore((state) => state.setAuth);

  const [otp, setOtp] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Resend Countdown Timer (starts at 29s as shown in reference)
  const [countdown, setCountdown] = useState(29);
  const [canResend, setCanResend] = useState(false);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | null = null;

    if (countdown > 0) {
      interval = setInterval(() => {
        setCountdown((prev) => prev - 1);
      }, 1000);
    } else {
      setCanResend(true);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [countdown]);

  const handleVerify = async (otpToVerify = otp) => {
    if (otpToVerify.length !== 5) {
      setError('Please enter all 5 digits of your OTP.');
      return;
    }

    setError(null);
    setIsLoading(true);

    try {
      const response = await authService.verifyPhoneOtp(phone, otpToVerify);

      if (response.success && response.token) {
        // Store JWT securely & update auth state
        await setAuth(response.token, response.user);

        // Root layout listener will route to /(tabs)
        router.replace('/(tabs)');
      } else {
        setError(response.message || 'Incorrect OTP. Please check and try again.');
      }
    } catch (err: any) {
      console.error('Verify OTP Error:', err);
      const msg =
        err.response?.data?.error ||
        err.userFriendlyMessage ||
        'Incorrect OTP. Please check and try again.';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendOTP = async () => {
    if (!canResend) return;

    setError(null);
    try {
      await authService.sendPhoneOtp(phone);
      setCountdown(29);
      setCanResend(false);
      setOtp('');
      Alert.alert('OTP Sent', `A fresh 5-digit verification code has been sent to +91${phone}`);
    } catch (err: any) {
      console.error('Resend OTP Error:', err);
      const msg =
        err.response?.data?.error ||
        err.userFriendlyMessage ||
        'Unable to resend OTP. Please try again shortly.';
      setError(msg);
    }
  };

  const handleEditPhone = () => {
    router.back();
  };

  const isSubmitDisabled = isLoading || otp.length !== 5;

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
                source={require('../../../assets/images/Good doggy-rafiki.png')}
                style={styles.artworkImage}
                resizeMode="contain"
              />
            </View>

            {/* White Verification Card */}
            <View style={styles.card}>
              <Text style={styles.headerText}>
                You Will Receive OTP on{' '}
                <Text style={styles.phoneNumberHighlight}>+91{phone}</Text>
              </Text>

              {/* Edit Phone Number Link */}
              <TouchableOpacity
                onPress={handleEditPhone}
                style={styles.editPhoneButton}
                activeOpacity={0.7}
              >
                <Text style={styles.editPhoneText}>Edit phone number</Text>
              </TouchableOpacity>

              {error ? <Text style={styles.errorText}>{error}</Text> : null}

              {/* 5-Digit OTP Input Boxes */}
              <OTPInput
                length={5}
                value={otp}
                onChange={(val) => {
                  setOtp(val);
                  if (error) setError(null);
                }}
                onComplete={(completedOtp) => {
                  handleVerify(completedOtp);
                }}
                disabled={isLoading}
                hasError={Boolean(error)}
              />

              {/* Submit Button */}
              <TouchableOpacity
                style={[styles.submitButton, isSubmitDisabled && styles.submitButtonDisabled]}
                onPress={() => handleVerify()}
                disabled={isSubmitDisabled}
                activeOpacity={0.85}
              >
                {isLoading ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text style={styles.submitButtonText}>Submit</Text>
                )}
              </TouchableOpacity>

              {/* Resend Countdown / Action */}
              <View style={styles.resendContainer}>
                {canResend ? (
                  <TouchableOpacity onPress={handleResendOTP} activeOpacity={0.7}>
                    <Text style={styles.resendActiveText}>Resend OTP</Text>
                  </TouchableOpacity>
                ) : (
                  <Text style={styles.resendCountdownText}>
                    Resend OTP in {countdown}sec
                  </Text>
                )}
              </View>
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
  headerText: {
    fontSize: 16,
    color: '#334155',
    textAlign: 'center',
    fontWeight: '500',
    lineHeight: 22,
  },
  phoneNumberHighlight: {
    fontWeight: '800',
    color: '#0F172A',
  },
  editPhoneButton: {
    marginTop: 6,
    marginBottom: 8,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  editPhoneText: {
    fontSize: 14,
    color: '#475569',
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  errorText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#EF4444',
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
    marginTop: 10,
    textAlign: 'center',
    width: '100%',
  },
  submitButton: {
    backgroundColor: '#2167F3',
    width: '100%',
    height: 52,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#2167F3',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 4,
    marginTop: 6,
    marginBottom: 16,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
  },
  resendContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 24,
  },
  resendCountdownText: {
    fontSize: 14,
    color: '#64748B',
    fontWeight: '500',
  },
  resendActiveText: {
    fontSize: 14,
    color: '#2167F3',
    fontWeight: '700',
    textDecorationLine: 'underline',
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
