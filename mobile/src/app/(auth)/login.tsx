import React, { useState } from 'react';
import { View, StyleSheet, Text, TouchableOpacity, ScrollView, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../../store/auth.store';
import { authService } from '../../services/auth.service';
import { Colors, Spacing } from '../../constants/theme';
import { useColorScheme } from 'react-native';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';

const ROLES = [
  { id: 'user', label: 'User' },
  { id: 'vet', label: 'Vet' },
  { id: 'vendor', label: 'Vendor' },
  { id: 'delivery', label: 'Delivery' },
  { id: 'admin', label: 'Admin' },
];

export default function LoginScreen() {
  const router = useRouter();
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];
  
  const setAuth = useAuthStore((state) => state.setAuth);

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('user');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async () => {
    if (!identifier) {
      setError('Email or phone number is required.');
      return;
    }
    if (role !== 'vet' && role !== 'vendor' && !password) {
      // Vets and Vendors can bypass password check in fallback auth, but other roles require it
      setError('Password is required.');
      return;
    }

    setError('');
    setIsLoading(true);

    try {
      const response = await authService.login({
        emailOrPhone: identifier,
        password,
        role,
      });

      if (response.success && response.token) {
        await setAuth(response.token, response.user);
        // Auth store listener in root layout will automatically route to /(tabs)
      } else {
        setError(response.message || 'Login failed.');
      }
    } catch (err: any) {
      console.error('Login error:', err);
      const errMsg = err.userFriendlyMessage || 'Invalid credentials or server error.';
      
      // Handle non-verified error code 403 specifically
      if (err.response?.status === 403 && err.response?.data?.requiresVerification) {
        Alert.alert(
          'Verification Required',
          'Your email is not verified yet. Let\'s verify it now.',
          [
            {
              text: 'Verify Now',
              onPress: () => router.push({ pathname: '/(auth)/verify-email', params: { email: err.response.data.email } }),
            },
          ]
        );
      } else {
        setError(errMsg);
      }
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
        {/* Header Section */}
        <View style={styles.header}>
          <Text style={[styles.brandText, { color: colors.primary }]}>OSCPETS</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Your premium pet companion app
          </Text>
        </View>

        {/* Form Container */}
        <View style={[styles.formCard, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
          <Text style={[styles.title, { color: colors.text }]}>Log In</Text>

          {error ? <Text style={[styles.errorBox, { color: colors.danger }]}>{error}</Text> : null}

          {/* Role selector */}
          <Text style={[styles.roleLabel, { color: colors.textSecondary }]}>Login As</Text>
          <View style={styles.roleContainer}>
            {ROLES.map((r) => (
              <TouchableOpacity
                key={r.id}
                onPress={() => setRole(r.id)}
                style={[
                  styles.roleButton,
                  {
                    backgroundColor: role === r.id ? colors.primary : colors.background,
                    borderColor: role === r.id ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.roleText,
                    {
                      color: role === r.id ? '#FFFFFF' : colors.text,
                      fontWeight: role === r.id ? '600' : '400',
                    },
                  ]}
                >
                  {r.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Input
            label="Email or Phone Number"
            placeholder="Enter email or mobile number"
            value={identifier}
            onChangeText={setIdentifier}
            keyboardType="email-address"
          />

          <Input
            label="Password"
            placeholder="Enter password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />

          <TouchableOpacity
            onPress={() => router.push('/(auth)/forgot-password')}
            style={styles.forgotPasswordButton}
          >
            <Text style={[styles.forgotPasswordText, { color: colors.primary }]}>
              Forgot Password?
            </Text>
          </TouchableOpacity>

          <Button title="Log In" onPress={handleLogin} isLoading={isLoading} style={styles.loginBtn} />

          <View style={styles.footerLinkContainer}>
            <Text style={{ color: colors.textSecondary }}>Don't have an account? </Text>
            <TouchableOpacity onPress={() => router.push('/(auth)/register')}>
              <Text style={[styles.signUpLink, { color: colors.primary }]}>Sign Up</Text>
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
    marginBottom: Spacing.five,
  },
  brandText: {
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  subtitle: {
    fontSize: 15,
    marginTop: Spacing.one,
    fontWeight: '500',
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
  roleLabel: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: Spacing.two,
  },
  roleContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
    marginBottom: Spacing.four,
  },
  roleButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
  },
  roleText: {
    fontSize: 13,
  },
  forgotPasswordButton: {
    alignSelf: 'flex-end',
    marginBottom: Spacing.four,
  },
  forgotPasswordText: {
    fontSize: 14,
    fontWeight: '600',
  },
  loginBtn: {
    marginTop: Spacing.two,
  },
  footerLinkContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: Spacing.four,
  },
  signUpLink: {
    fontWeight: '700',
  },
});
