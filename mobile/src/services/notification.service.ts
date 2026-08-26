import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import * as Clipboard from 'expo-clipboard';
import { Alert, Platform } from 'react-native';
import { Router } from 'expo-router';
import Constants from 'expo-constants';
import api from './api';

// Mask token for privacy in logs
const maskToken = (token?: string | null) => {
  if (!token || typeof token !== 'string') return '[invalid]';
  if (token.length <= 16) return token.slice(0, 4) + '...' + token.slice(-4);
  return token.slice(0, 8) + '...' + token.slice(-8);
};

// Configure foreground notification behavior
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export const notificationService = {
  /**
   * Request device permission and retrieve Push Token (FCM or Expo).
   * Exact token is retrieved from native notification API without manual prefixing.
   */
  registerForPushNotifications: async (): Promise<{ token: string; provider: 'fcm' | 'expo' } | null> => {
    if (Platform.OS === 'web') return null;

    if (!Device.isDevice) {
      console.warn('Physical device recommended for push notifications. Simulator/Emulator detected.');
    }

    try {
      // 1. Check existing permissions
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      // 2. Request permission if not granted
      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      console.log(`🔔 Notification permission status: ${finalStatus}`);

      if (finalStatus !== 'granted') {
        console.warn('Push notification permission denied by user.');
        return null;
      }

      // 3. Setup Android notification channel (High importance)
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
          name: 'OSCPETS Alerts',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#208AEF',
          enableLights: true,
          enableVibrate: true,
          showBadge: true,
        });
      }

      // 4. Retrieve Token
      let token: string | null = null;
      let provider: 'fcm' | 'expo' = 'expo';

      const isExpoGo =
        Constants.appOwnership === 'expo' ||
        (Constants as any).executionEnvironment === 'storeClient';

      if (isExpoGo && Platform.OS === 'android') {
        console.warn(
          '📱 [Expo Go Detected] Remote Android push notifications require a Development Build (expo-dev-client / EAS Build) starting with Expo SDK 53+. Run using a development build (npx expo run:android or EAS) to receive remote push notifications.'
        );
        return null;
      }

      // Step A: In development build or standalone build with FCM credentials, get native device FCM token
      try {
        const deviceToken = await Notifications.getDevicePushTokenAsync();
        if (deviceToken && typeof deviceToken.data === 'string' && deviceToken.data) {
          token = deviceToken.data;
          provider = 'fcm';
          console.log(`📱 Native FCM push token retrieved:`);
          console.log(`   Platform: ${Platform.OS}`);
          console.log(`   Token type: ${deviceToken.type || 'fcm'}`);
          console.log(`   Token length: ${token.length}`);
          console.log(`   Token prefix: ${token.slice(0, 12)}...`);
        }
      } catch (deviceErr: any) {
        console.log('Native device push token not available in current runtime, trying Expo Push Service:', deviceErr?.message);
      }

      // Step B: If native FCM token wasn't retrieved, fallback to Expo Push Service
      if (!token && !isExpoGo) {
        try {
          const projectId =
            Constants.expoConfig?.extra?.eas?.projectId ??
            (Constants as any).easConfig?.projectId ??
            Constants.expoConfig?.extra?.projectId;

          const tokenData = await Notifications.getExpoPushTokenAsync(
            projectId ? { projectId } : undefined
          );
          if (tokenData && tokenData.data) {
            token = tokenData.data;
            provider = 'expo';
            console.log(`📱 Expo push token retrieved:`);
            console.log(`   Platform: ${Platform.OS}`);
            console.log(`   Token type: expo`);
            console.log(`   Token length: ${token.length}`);
            console.log(`   Token prefix: ${token.slice(0, 16)}...`);
          }
        } catch (expoErr: any) {
          console.warn('Could not get Expo Push Token:', expoErr?.message);
        }
      }

      if (!token) {
        console.warn('Could not generate any valid push token.');
        return null;
      }

      return { token, provider };
    } catch (error: any) {
      console.error('Error generating Push Token:', error?.message || error);
      return null;
    }
  },

  /**
   * Registers push token with the backend (Authenticated with JWT)
   */
  sendTokenToBackend: async (token: string, provider: 'fcm' | 'expo' = 'expo'): Promise<boolean> => {
    try {
      const platform = Platform.OS === 'ios' ? 'ios' : Platform.OS === 'android' ? 'android' : 'web';
      const deviceId = Device.modelName || Device.osName || 'mobile_device';

      console.log(`📱 Sending token registration to backend:`);
      console.log(`   Provider: ${provider}`);
      console.log(`   Platform: ${platform}`);
      console.log(`   Token: ${maskToken(token)}`);

      const response = await api.post('/notifications/register-device', {
        token,
        provider,
        platform,
        deviceId,
      });

      if (response.data?.success === true) {
        console.log(`✅ Push token registered with backend successfully.`);
        return true;
      }
      return false;
    } catch (error: any) {
      console.warn('Failed to register push token with backend (non-fatal):', error.message);
      return false;
    }
  },

  /**
   * Displays temporary debug popup on phone after token generation (development only)
   */
  showDebugTokenPopup: async (token: string, provider: 'fcm' | 'expo') => {
    if (!__DEV__) return;

    const tokenPrefix = token.length > 30 ? token.slice(0, 30) + '...' : token;

    Alert.alert(
      'Push Token (Debug)',
      `Provider: ${provider.toUpperCase()}\nLength: ${token.length}\n\n${tokenPrefix}`,
      [
        {
          text: 'Copy Token',
          onPress: async () => {
            await Clipboard.setStringAsync(token);
            Alert.alert('✅ Copied', 'Push token copied to clipboard for Firebase testing.');
          },
        },
        {
          text: 'Close',
          style: 'cancel',
        },
      ],
      { cancelable: true }
    );
  },

  /**
   * Unregisters push token on logout
   */
  unregisterToken: async (token: string): Promise<boolean> => {
    try {
      const response = await api.post('/notifications/unregister-token', { token });
      return response.data?.success === true;
    } catch (error: any) {
      console.warn('Failed to unregister push token (non-fatal):', error.message);
      return false;
    }
  },

  /**
   * Handles deep linking navigation when a notification is tapped
   */
  handleNotificationNavigation: (data: Record<string, any>, router: Router) => {
    if (!data) return;

    const { type, category, referenceId, referenceType } = data;
    console.log('🔔 User tapped notification:', { type, category, referenceId, referenceType });

    try {
      if (
        referenceType === 'Order' ||
        category === 'order' ||
        (type && (type.startsWith('ORDER_') || type === 'ORDER_CANCELLED'))
      ) {
        if (referenceId) {
          router.push(`/orders/${referenceId}` as any);
        } else {
          router.push('/orders' as any);
        }
      } else if (
        referenceType === 'Appointment' ||
        category === 'appointment' ||
        category === 'consultation' ||
        category === 'meeting' ||
        (type && (type.startsWith('APPOINTMENT_') || type.startsWith('MEETING_') || type.startsWith('VET_')))
      ) {
        if (referenceId) {
          router.push(`/appointments/${referenceId}` as any);
        } else {
          router.push('/(tabs)/appointments' as any);
        }
      } else if (category === 'adoption' || (type && type.startsWith('ADOPTION_'))) {
        router.push('/adoption' as any);
      } else if (category === 'breeding' || (type && type.startsWith('BREEDING_'))) {
        router.push('/breeding' as any);
      } else if (category === 'prescription' || type === 'PRESCRIPTION_READY') {
        if (referenceId) {
          router.push(`/appointments/${referenceId}` as any);
        } else {
          router.push('/(tabs)/appointments' as any);
        }
      } else {
        // Fallback to tabs home
        router.push('/(tabs)' as any);
      }
    } catch (err: any) {
      console.error('Deep link navigation error:', err.message);
    }
  },
};
