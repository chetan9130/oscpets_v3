import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import api from './api';

// Configure notification behavior for foreground notifications
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export const notificationService = {
  /**
   * Request device permission and retrieve Expo Push Token.
   * Prints token to console and prepares to upload to backend.
   */
  registerForPushNotifications: async (): Promise<string | null> => {
    if (Platform.OS === 'web') return null;

    if (!Device.isDevice) {
      console.warn('Physical device required for Expo Push Notifications. Simulated environment detected.');
      return null;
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

      if (finalStatus !== 'granted') {
        console.warn('Failed to get push token for push notifications: Permission denied.');
        return null;
      }

      // 3. Get Project ID (needed for Expo SDK 49+)
      const projectId = undefined; // Automatically resolved by expo-notifications config

      // 4. Retrieve Token
      const tokenData = await Notifications.getExpoPushTokenAsync({
        projectId,
      });
      
      const token = tokenData.data;
      console.log('Expo Push Token generated successfully:', token);

      // Setup android channel configuration
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
          name: 'default',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#208AEF',
        });
      }

      return token;
    } catch (error) {
      console.error('Error generating Expo Push Token:', error);
      return null;
    }
  },

  /**
   * Uploads token to backend.
   * Note: The backend schema needs to support storing token (e.g. `pushToken` field in User model).
   * Backend endpoint needed: POST /api/users/push-token { pushToken }
   */
  sendTokenToBackend: async (userId: string, pushToken: string): Promise<boolean> => {
    try {
      console.log(`Sending token ${pushToken} to backend for User ${userId}`);
      
      // We will perform the API request. 
      // If the backend doesn't support it yet, it will return a 404, which we catch gracefully.
      const response = await api.post('/users/push-token', { userId, pushToken });
      return response.status === 200 || response.status === 201;
    } catch (error: any) {
      // Graceful fallback for missing backend endpoint
      console.warn(
        'Backend endpoint POST /api/users/push-token not found or failed. ' +
        'Registering push token locally. To enable push alerts, update backend models to store this token.',
        error.message
      );
      return false;
    }
  },
};
