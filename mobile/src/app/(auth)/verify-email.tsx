import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Text, TouchableOpacity, ScrollView, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { authService } from '../../services/auth.service';
import { useAuthStore } from '../../store/auth.store';
import { Colors, Spacing } from '../../constants/theme';
import { useColorScheme } from 'react-native';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';

export default function VerifyEmailScreen() {
  const router = useRouter();
  const searchParams = useLocalSearchParams();
  const email = (searchParams.email as string) || '';
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  const setAuth = useAuthStore((state) => state.setAuth);

  const [otp, setOtp] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    if (cooldown > 0) {
      const timer = setTimeout(() => setCooldown(cooldown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [cooldown]);

  const handleVerify = async () => {
    if (!otp || otp.length !== 6) {
      setError('Please enter a valid 6-digit OTP code.');
      return;
    }

    setError('');
    setIsLoading(true);

    try {
      const response = await authService.verifyEmail(email, otp);
      if (response.success && response.token) {
        Alert.alert('Verification Successful', response.message || 'Your email has been verified!');
        await setAuth(response.token, response.user);
        // Will automatically route to tabs layout
      } else {
        setError(response.message || 'Verification failed.');
      }
    } catch (err: any) {
      console.error('Verify Email Error:', err);
      setError(err.userFriendlyMessage || 'Invalid OTP code.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (cooldown > 0) return;
    setError('');

    try {
      const response = await authService.resendOtp(email);
      if (response.success) {
        Alert.alert('OTP Sent', 'A new verification OTP code has been sent to your email.');
        setCooldown(60); // 60 seconds cooldown
      }
    } catch (err: any) {
      console.error('Resend OTP Error:', err);
      setError(err.userFriendlyMessage || 'Could not resend OTP. Try again later.');
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Text style={{ color: colors.primary, fontSize: 16, fontWeight: '600' }}>← Back</Text>
          </TouchableOpacity>
          <Text style={[styles.brandText, { color: colors.primary }]}>OSCPETS</Text>
        </View>

        <View style={[styles.formCard, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
          <Text style={[styles.title, { color: colors.text }]}>Verify Email</Text>
          <Text style={[styles.description, { color: colors.textSecondary }]}>
            Enter the 6-digit verification code sent to your email address: {email}
          </Text>

          {error ? <Text style={[styles.errorBox, { color: colors.danger }]}>{error}</Text> : null}

          <Input
            label="One-Time Password (OTP)"
            placeholder="Enter 6-digit OTP code"
            value={otp}
            onChangeText={setOtp}
            keyboardType="numeric"
            autoCapitalize="none"
          />

          <Button title="Verify" onPress={handleVerify} isLoading={isLoading} style={styles.verifyBtn} />

          <View style={styles.resendContainer}>
            {cooldown > 0 ? (
              <Text style={{ color: colors.textSecondary, fontWeight: '500' }}>
                Resend code in {cooldown}s
              </Text>
            ) : (
              <TouchableOpacity onPress={handleResendOtp}>
                <Text style={[styles.resendText, { color: colors.primary }]}>Resend Code</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: Spacing.four,
  },
  header: {
    alignItems: 'center',
    marginBottom: Spacing.four,
    position: 'relative',
  },
  backButton: {
    position: 'absolute',
    left: 0,
    top: 6,
    padding: Spacing.one,
  },
  brandText: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  formCard: {
    borderRadius: 24,
    padding: Spacing.four,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.04,
    shadowRadius: 20,
    elevation: 4,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: Spacing.two,
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: Spacing.four,
  },
  errorBox: {
    fontSize: 14,
    fontWeight: '500',
    backgroundColor: '#FEE2E2',
    padding: Spacing.three,
    borderRadius: 12,
    marginBottom: Spacing.three,
  },
  verifyBtn: {
    marginTop: Spacing.two,
  },
  resendContainer: {
    alignItems: 'center',
    marginTop: Spacing.four,
  },
  resendText: {
    fontSize: 15,
    fontWeight: '700',
  },
});
