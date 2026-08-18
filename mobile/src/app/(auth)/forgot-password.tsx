import React, { useState } from 'react';
import { View, StyleSheet, Text, TouchableOpacity, ScrollView, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { authService } from '../../services/auth.service';
import { Colors, Spacing } from '../../constants/theme';
import { useColorScheme } from 'react-native';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSendCode = async () => {
    if (!email) {
      setError('Please enter your email address.');
      return;
    }

    setError('');
    setIsLoading(true);

    try {
      const response = await authService.forgotPassword(email);
      if (response.success) {
        Alert.alert(
          'Code Sent',
          'A password reset code has been sent to your email.',
          [
            {
              text: 'OK',
              onPress: () => router.push({ pathname: '/(auth)/reset-password', params: { email } }),
            },
          ]
        );
      } else {
        setError(response.message || 'Could not initiate password reset.');
      }
    } catch (err: any) {
      console.error('Forgot Password Error:', err);
      setError(err.userFriendlyMessage || 'Account not found with this email.');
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
          <Text style={[styles.title, { color: colors.text }]}>Forgot Password</Text>
          <Text style={[styles.description, { color: colors.textSecondary }]}>
            Enter your registered email address and we will send you a 6-digit code to reset your password.
          </Text>

          {error ? <Text style={[styles.errorBox, { color: colors.danger }]}>{error}</Text> : null}

          <Input
            label="Email Address"
            placeholder="Enter email address"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
          />

          <Button
            title="Send Reset Code"
            onPress={handleSendCode}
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
