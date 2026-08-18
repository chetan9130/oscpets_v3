import React from 'react';
import { View, StyleSheet, Text, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../../store/auth.store';
import { Colors, Spacing } from '../../constants/theme';
import { useColorScheme } from 'react-native';
import { Card } from '../../components/ui/Card';
import Ionicons from '@expo/vector-icons/Ionicons';
import { notificationService } from '../../services/notification.service';

export default function ProfileScreen() {
  const router = useRouter();
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];
  
  const { user, clearAuth } = useAuthStore();

  const handleLogout = () => {
    Alert.alert(
      'Log Out',
      'Are you sure you want to log out of your OSCPETS account?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Log Out',
          style: 'destructive',
          onPress: async () => {
            await clearAuth();
            // Automatically redirected to login by _layout listener
          },
        },
      ]
    );
  };

  const handleRegisterNotifications = async () => {
    const token = await notificationService.registerForPushNotifications();
    if (token && user) {
      await notificationService.sendTokenToBackend(user._id, token);
      Alert.alert('Notifications Enabled', 'Your device is registered for push alerts.');
    } else {
      Alert.alert(
        'Simulated or Denied',
        'Push notifications require a physical device and permission approval to fetch credentials.'
      );
    }
  };

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} showsVerticalScrollIndicator={false}>
      {/* Profile Info Header */}
      <View style={styles.profileHeader}>
        <View style={[styles.avatarFrame, { backgroundColor: colors.backgroundSelected }]}>
          <Ionicons name="person" size={48} color={colors.textSecondary} />
        </View>
        <Text style={[styles.userName, { color: colors.text }]}>
          {user ? `${user.firstName} ${user.lastName}` : 'Pet Lover'}
        </Text>
        <View style={[styles.roleBadge, { backgroundColor: `${colors.primary}15` }]}>
          <Text style={[styles.roleText, { color: colors.primary }]}>
            {user?.role.toUpperCase() || 'USER'}
          </Text>
        </View>
      </View>

      <View style={styles.sectionContainer}>
        {/* Contact details */}
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Contact Information</Text>
        <Card style={[styles.infoCard, { borderColor: colors.border }]}>
          <View style={styles.infoRow}>
            <Ionicons name="mail-outline" size={18} color={colors.textSecondary} style={{ width: 24 }} />
            <View>
              <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>Email Address</Text>
              <Text style={[styles.infoValue, { color: colors.text }]}>{user?.email || 'N/A'}</Text>
            </View>
          </View>
          <View style={[styles.infoRow, { borderBottomWidth: 0, paddingBottom: 0 }]}>
            <Ionicons name="call-outline" size={18} color={colors.textSecondary} style={{ width: 24 }} />
            <View>
              <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>Mobile Number</Text>
              <Text style={[styles.infoValue, { color: colors.text }]}>{user?.phone || 'N/A'}</Text>
            </View>
          </View>
        </Card>

        {/* Quick Menu */}
        <Text style={[styles.sectionTitle, { color: colors.text, marginTop: Spacing.four }]}>Account Settings</Text>
        <Card style={[styles.infoCard, { borderColor: colors.border, paddingVertical: Spacing.one }]}>
          <TouchableOpacity
            onPress={() => router.push('/orders')}
            style={[styles.menuItem, { borderBottomColor: colors.border }]}
          >
            <View style={styles.menuLeft}>
              <Ionicons name="cube-outline" size={18} color={colors.text} />
              <Text style={[styles.menuText, { color: colors.text }]}>My Order History</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleRegisterNotifications}
            style={[styles.menuItem, { borderBottomColor: colors.border }]}
          >
            <View style={styles.menuLeft}>
              <Ionicons name="notifications-outline" size={18} color={colors.text} />
              <Text style={[styles.menuText, { color: colors.text }]}>Enable Push Alerts</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleLogout}
            style={[styles.menuItem, { borderBottomWidth: 0 }]}
          >
            <View style={styles.menuLeft}>
              <Ionicons name="log-out-outline" size={18} color={colors.danger} />
              <Text style={[styles.menuText, { color: colors.danger, fontWeight: '600' }]}>Log Out</Text>
            </View>
          </TouchableOpacity>
        </Card>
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
  },
  avatarFrame: {
    width: 90,
    height: 90,
    borderRadius: 45,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.three,
  },
  userName: {
    fontSize: 20,
    fontWeight: '700',
  },
  roleBadge: {
    paddingVertical: 3,
    paddingHorizontal: 10,
    borderRadius: 8,
    marginTop: Spacing.two,
  },
  roleText: {
    fontSize: 11,
    fontWeight: '700',
  },
  sectionContainer: {
    paddingHorizontal: Spacing.four,
    paddingBottom: Spacing.six,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: Spacing.two,
  },
  infoCard: {
    borderWidth: 1,
    padding: Spacing.three,
    borderRadius: 16,
    marginBottom: Spacing.two,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: Spacing.three,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    marginBottom: Spacing.two,
  },
  infoLabel: {
    fontSize: 11,
    fontWeight: '500',
    marginBottom: 2,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '600',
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
    fontWeight: '500',
  },
});
