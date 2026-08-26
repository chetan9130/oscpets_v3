import React from 'react';
import { View, StyleSheet, Text, ScrollView, TouchableOpacity, Alert, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../../store/auth.store';
import { useLocationStore } from '../../store/location.store';
import { Colors, Spacing, BorderRadius, Shadows } from '../../constants/theme';
import { Card } from '../../components/ui/Card';
import Ionicons from '@expo/vector-icons/Ionicons';
import { notificationService } from '../../services/notification.service';
import { paymentService } from '../../services/payment.service';

export default function ProfileScreen() {
  const router = useRouter();
  const colors = Colors.light;

  const { user, clearAuth } = useAuthStore();
  const { location } = useLocationStore();

  const handleLogout = async () => {
    const doLogout = async () => {
      try {
        await clearAuth();
        router.replace('/(auth)/login');
      } catch (err) {
        console.error('Logout error:', err);
      }
    };

    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm('Are you sure you want to log out of your OSCPETS account?')) {
        await doLogout();
      }
    } else {
      Alert.alert(
        'Confirm Log Out',
        'Are you sure you want to log out of your OSCPETS account?',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Log Out',
            style: 'destructive',
            onPress: doLogout,
          },
        ]
      );
    }
  };

  const handleViewPayments = async () => {
    if (!user?._id) return;
    try {
      const payments = await paymentService.getUserPayments(user._id);
      if (!payments || payments.length === 0) {
        Alert.alert('Payment History', 'No past payment transactions found on this account.');
      } else {
        const summary = payments.slice(0, 5).map(p => 
          `• [${p.module}] ₹${p.grossAmount} - ${p.status.toUpperCase()} (${new Date(p.createdAt).toLocaleDateString()})`
        ).join('\n');
        Alert.alert('Recent Razorpay Payments', summary);
      }
    } catch (err: any) {
      Alert.alert('Payments', 'Could not load payment records.');
    }
  };

  const handleRegisterNotifications = async () => {
    const result = await notificationService.registerForPushNotifications();
    if (result && result.token && user) {
      await notificationService.sendTokenToBackend(result.token, result.provider);
      if (__DEV__) {
        notificationService.showDebugTokenPopup(result.token, result.provider);
      } else {
        Alert.alert('Notifications Enabled', 'Your device is registered for push alerts.');
      }
    } else {
      Alert.alert(
        'Push Notifications',
        'Push notifications require a physical mobile device with notification permission enabled.'
      );
    }
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      showsVerticalScrollIndicator={false}
    >
      {/* Profile Info Header */}
      <View style={[styles.profileHeader, { backgroundColor: colors.backgroundElement, borderBottomColor: colors.border }]}>
        <View style={[styles.avatarFrame, { backgroundColor: colors.paleBlue, borderColor: colors.primary }]}>
          <Ionicons name="person" size={44} color={colors.primary} />
        </View>
        <Text style={[styles.userName, { color: colors.text }]}>
          {user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'Pet Lover' : 'Pet Lover'}
        </Text>
        <View style={[styles.roleBadge, { backgroundColor: colors.paleBlue }]}>
          <Text style={[styles.roleText, { color: colors.primary }]}>
            {(user?.role || 'CUSTOMER').toUpperCase()}
          </Text>
        </View>
      </View>

      <View style={styles.sectionContainer}>
        {/* Saved Location */}
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Delivery Address</Text>
        <Card style={[styles.infoCard, { borderColor: colors.border, backgroundColor: colors.backgroundElement }, Shadows.sm]}>
          <View style={styles.locationRow}>
            <View style={[styles.locIconBadge, { backgroundColor: colors.paleBlue }]}>
              <Ionicons name="location" size={20} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.locationTitle, { color: colors.text }]}>
                {location ? location.city || location.state || 'Selected Location' : 'No Location Set'}
              </Text>
              <Text style={[styles.locationSubtitle, { color: colors.textSecondary }]} numberOfLines={2}>
                {location ? location.formattedAddress : 'Tap below to select your delivery area'}
              </Text>
            </View>
          </View>
          <TouchableOpacity
            onPress={() => router.push('/location' as any)}
            style={[styles.changeLocBtn, { borderColor: colors.border, backgroundColor: colors.background }]}
          >
            <Text style={[styles.changeLocBtnText, { color: colors.primary }]}>Change Location</Text>
          </TouchableOpacity>
        </Card>

        {/* Contact details */}
        <Text style={[styles.sectionTitle, { color: colors.text, marginTop: Spacing.four }]}>
          Contact Information
        </Text>
        <Card style={[styles.infoCard, { borderColor: colors.border, backgroundColor: colors.backgroundElement }, Shadows.sm]}>
          <View style={styles.infoRow}>
            <Ionicons name="mail-outline" size={18} color={colors.primary} style={{ width: 24 }} />
            <View>
              <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>Email Address</Text>
              <Text style={[styles.infoValue, { color: colors.text }]}>{user?.email || 'N/A'}</Text>
            </View>
          </View>
          <View style={[styles.infoRow, { borderBottomWidth: 0, paddingBottom: 0 }]}>
            <Ionicons name="call-outline" size={18} color={colors.primary} style={{ width: 24 }} />
            <View>
              <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>Mobile Number</Text>
              <Text style={[styles.infoValue, { color: colors.text }]}>
                {user?.phone ? `+91 ${user.phone}` : 'N/A'}
              </Text>
            </View>
          </View>
        </Card>

        {/* Quick Menu */}
        <Text style={[styles.sectionTitle, { color: colors.text, marginTop: Spacing.four }]}>
          Account & App Settings
        </Text>
        <Card style={[styles.infoCard, { borderColor: colors.border, backgroundColor: colors.backgroundElement, paddingVertical: Spacing.one }, Shadows.sm]}>
          <TouchableOpacity
            onPress={() => router.push('/orders' as any)}
            style={[styles.menuItem, { borderBottomColor: colors.border }]}
          >
            <View style={styles.menuLeft}>
              <Ionicons name="cube-outline" size={18} color={colors.primary} />
              <Text style={[styles.menuText, { color: colors.text }]}>My Order History</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleViewPayments}
            style={[styles.menuItem, { borderBottomColor: colors.border }]}
          >
            <View style={styles.menuLeft}>
              <Ionicons name="card-outline" size={18} color={colors.primary} />
              <Text style={[styles.menuText, { color: colors.text }]}>My Payments & Transactions</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleRegisterNotifications}
            style={[styles.menuItem, { borderBottomColor: colors.border }]}
          >
            <View style={styles.menuLeft}>
              <Ionicons name="notifications-outline" size={18} color={colors.primary} />
              <Text style={[styles.menuText, { color: colors.text }]}>Push Notification Alerts</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => router.push('/ai' as any)}
            style={[styles.menuItem, { borderBottomWidth: 0 }]}
          >
            <View style={styles.menuLeft}>
              <Ionicons name="sparkles" size={18} color={colors.secondary} />
              <Text style={[styles.menuText, { color: colors.text }]}>PetAI Diagnostic Assistant</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
          </TouchableOpacity>
        </Card>

        {/* Logout Button */}
        <TouchableOpacity
          onPress={handleLogout}
          style={[styles.logoutButton, { backgroundColor: '#FEE2E2', borderColor: '#FCA5A5' }]}
        >
          <Ionicons name="log-out-outline" size={20} color={colors.danger} style={{ marginRight: 8 }} />
          <Text style={[styles.logoutText, { color: colors.danger }]}>Log Out</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  profileHeader: {
    alignItems: 'center',
    paddingVertical: Spacing.five,
    borderBottomWidth: 1,
  },
  avatarFrame: {
    width: 84,
    height: 84,
    borderRadius: 42,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    marginBottom: Spacing.two,
  },
  userName: {
    fontSize: 20,
    fontWeight: '800',
    marginBottom: Spacing.one,
  },
  roleBadge: {
    paddingHorizontal: Spacing.three,
    paddingVertical: 3,
    borderRadius: BorderRadius.full,
  },
  roleText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  sectionContainer: {
    padding: Spacing.four,
    paddingBottom: Spacing.seven,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: Spacing.two,
    letterSpacing: -0.2,
  },
  infoCard: {
    borderRadius: BorderRadius.lg, // 24px
    padding: Spacing.four,
    borderWidth: 1,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  locIconBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  locationTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  locationSubtitle: {
    fontSize: 13,
    marginTop: 2,
  },
  changeLocBtn: {
    marginTop: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    alignItems: 'center',
  },
  changeLocBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.two,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  infoLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 2,
  },
  menuItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.three,
    borderBottomWidth: 1,
  },
  menuLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  menuText: {
    fontSize: 14,
    fontWeight: '600',
  },
  logoutButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    height: 50,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    marginTop: Spacing.five,
  },
  logoutText: {
    fontSize: 15,
    fontWeight: '700',
  },
});
