import React, { useState } from 'react';
import { View, StyleSheet, Text, TouchableOpacity, ScrollView, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { authService } from '../../services/auth.service';
import { Colors, Spacing } from '../../constants/theme';
import { useColorScheme } from 'react-native';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';

export default function ResetPasswordScreen() {
  const router = useRouter();
  const searchParams = useLocalSearchParams();
  const email = (searchParams.email as string) || '';
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleResetPassword = async () => {
    if (!otp || otp.length !== 6) {
      setError('Please enter the 6-digit OTP code.');
      return;
    }
    if (!newPassword || newPassword.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    setError('');
    setIsLoading(true);

    try {
      const response = await authService.resetPassword({
        email,
        otp,
        newPassword,
      });

      if (response.success) {
        Alert.alert(
          'Password Reset Successful',
          'You can now log in with your new password.',
          [
            {
              text: 'Log In Now',
              onPress: () => router.replace('/(auth)/login'),
            },
          ]
        );
      } else {
        setError(response.message || 'Reset password failed.');
      }
    } catch (err: any) {
      console.error('Reset Password Error:', err);
      setError(err.userFriendlyMessage || 'Invalid OTP code or password constraints.');
    } finally {
      setIsLoading(false);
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
          <Text style={[styles.title, { color: colors.text }]}>Reset Password</Text>
          <Text style={[styles.description, { color: colors.textSecondary }]}>
            Enter the 6-digit code sent to your email: {email} along with your new password.
          </Text>

          {error ? <Text style={[styles.errorBox, { color: colors.danger }]}>{error}</Text> : null}

          <Input
            label="Verification Code (OTP)"
            placeholder="Enter 6-digit code"
            value={otp}
            onChangeText={setOtp}
            keyboardType="numeric"
          />

          <Input
            label="New Password"
            placeholder="At least 6 characters"
            value={newPassword}
            onChangeText={setNewPassword}
            secureTextEntry
          />

          <Button
            title="Reset Password"
            onPress={handleResetPassword}
            isLoading={isLoading}
            style={styles.actionBtn}
          />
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
  actionBtn: {
    marginTop: Spacing.two,
  },
});
