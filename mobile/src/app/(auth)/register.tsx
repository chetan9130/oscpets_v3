import React, { useState } from 'react';
import { View, StyleSheet, Text, TouchableOpacity, ScrollView, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { authService } from '../../services/auth.service';
import { Colors, Spacing } from '../../constants/theme';
import { useColorScheme } from 'react-native';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';

export default function RegisterScreen() {
  const router = useRouter();
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('user'); // Default to standard user
  
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleRegister = async () => {
    if (!firstName || !lastName || !email || !phone || !password) {
      setError('All fields are required.');
      return;
    }

    setError('');
    setIsLoading(true);

    try {
      const response = await authService.register({
        firstName,
        lastName,
        email,
        phone,
        password,
        role,
      });

      if (response.success) {
        Alert.alert(
          'Registration Success',
          'Please verify your email with the 6-digit OTP code sent to you.',
          [
            {
              text: 'OK',
              onPress: () => router.push({ pathname: '/(auth)/verify-email', params: { email } }),
            },
          ]
        );
      } else {
        setError(response.message || 'Registration failed.');
      }
    } catch (err: any) {
      console.error('Registration error:', err);
      setError(err.userFriendlyMessage || 'Server error during registration.');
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
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Text style={{ color: colors.primary, fontSize: 16, fontWeight: '600' }}>← Back</Text>
          </TouchableOpacity>
          <Text style={[styles.brandText, { color: colors.primary }]}>OSCPETS</Text>
        </View>

        {/* Form Card */}
        <View style={[styles.formCard, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
          <Text style={[styles.title, { color: colors.text }]}>Sign Up</Text>

          {error ? <Text style={[styles.errorBox, { color: colors.danger }]}>{error}</Text> : null}

          <View style={styles.row}>
            <Input
              label="First Name"
              placeholder="John"
              value={firstName}
              onChangeText={setFirstName}
              style={{ flex: 1, marginRight: Spacing.two }}
            />
            <Input
              label="Last Name"
              placeholder="Doe"
              value={lastName}
              onChangeText={setLastName}
              style={{ flex: 1 }}
            />
          </View>

          <Input
            label="Email Address"
            placeholder="john.doe@example.com"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
          />

          <Input
            label="Mobile Number"
            placeholder="10-digit Indian mobile number"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
          />

          <Input
            label="Password"
            placeholder="At least 6 characters"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />

          <Button title="Sign Up" onPress={handleRegister} isLoading={isLoading} style={styles.registerBtn} />

          <View style={styles.footerLinkContainer}>
            <Text style={{ color: colors.textSecondary }}>Already have an account? </Text>
            <TouchableOpacity onPress={() => router.push('/(auth)/login')}>
              <Text style={[styles.loginLink, { color: colors.primary }]}>Log In</Text>
            </TouchableOpacity>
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
  row: {
    flexDirection: 'row',
  },
  registerBtn: {
    marginTop: Spacing.three,
  },
  footerLinkContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: Spacing.four,
  },
  loginLink: {
    fontWeight: '700',
  },
});
