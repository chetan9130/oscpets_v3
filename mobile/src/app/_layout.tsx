import React, { useEffect, useRef } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { useColorScheme, ActivityIndicator, View } from 'react-native';
import * as Notifications from 'expo-notifications';
import { useAuthStore } from '../store/auth.store';
import { useLocationStore } from '../store/location.store';
import { Colors } from '../constants/theme';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ToastProvider, useToast } from '../components/ui/Toast';
import { notificationService } from '../services/notification.service';

const queryClient = new QueryClient();

function NotificationWatcher() {
  const { user, isAuthenticated, isLoading: isAuthLoading } = useAuthStore();
  const { info } = useToast();
  const router = useRouter();
  const notificationListener = useRef<any>(null);
  const responseListener = useRef<any>(null);
  const registeredUserId = useRef<string | null>(null);

  useEffect(() => {
    // Wait until authentication initialization has completed
    if (isAuthLoading) return;

    if (!isAuthenticated || !user) {
      registeredUserId.current = null;
      return;
    }

    const userId = user._id || (user as any).id;
    if (!userId) return;

    // Diagnostic logging for authenticated mobile user
    console.log('🔐 Authenticated mobile user:');
    console.log(`   ID: ${userId}`);
    console.log(`   Email: ${user.email}`);

    // Register push token when user is authenticated or changed
    if (registeredUserId.current !== userId) {
      registeredUserId.current = userId;

      console.log('📱 Registering push token for authenticated session...');
      notificationService.registerForPushNotifications().then((result) => {
        if (result && result.token) {
          notificationService.sendTokenToBackend(result.token, result.provider).then(() => {
            if (__DEV__) {
              notificationService.showDebugTokenPopup(result.token, result.provider);
            }
          });
        }
      });
    }

    // 2. Listen for foreground notifications
    notificationListener.current = Notifications.addNotificationReceivedListener((notification) => {
      const { title, body } = notification.request.content;
      info(title || 'Notification', body || '');
    });

    // 3. Listen for user tapping on notification (background/killed app)
    responseListener.current = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data;
      if (data) {
        notificationService.handleNotificationNavigation(data, router);
      }
    });

    return () => {
      if (notificationListener.current) {
        notificationListener.current.remove();
      }
      if (responseListener.current) {
        responseListener.current.remove();
      }
    };
  }, [isAuthenticated, isAuthLoading, user, router]);

  return null;
}

export default function RootLayout() {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  const { isAuthenticated, isLoading: isAuthLoading, loadStoredAuth } = useAuthStore();
  const { hasLocation, isLoading: isLocationLoading, loadStoredLocation } = useLocationStore();
  const segments = useSegments();
  const router = useRouter();

  // Load auth state and location from storage on startup
  useEffect(() => {
    loadStoredAuth();
    loadStoredLocation();
  }, []);

  const isInitializing = isAuthLoading || isLocationLoading;

  // Handle automatic routing redirection based on auth and location state
  useEffect(() => {
    if (isInitializing) return;

    const currentSegment = segments[0] as string | undefined;
    const inAuthGroup = currentSegment === '(auth)';
    const inLocationGroup = currentSegment === 'location';

    if (isAuthenticated) {
      // User is authenticated and trying to access onboarding, auth, or landing screens
      if (inAuthGroup || inLocationGroup || !currentSegment || currentSegment === 'index') {
        router.replace('/(tabs)');
      }
    } else {
      // User is NOT authenticated
      if (!hasLocation) {
        // Location not set yet -> direct to Enable Location onboarding
        if (!inLocationGroup) {
          router.replace('/location' as any);
        }
      } else {
        // Location is already saved -> direct to Login if not in auth screens
        if (!inAuthGroup && !inLocationGroup) {
          router.replace('/(auth)/login');
        }
      }
    }
  }, [isAuthenticated, hasLocation, isInitializing, segments]);

  if (isInitializing) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#387CF6' }}>
        <ActivityIndicator size="large" color="#FFFFFF" />
      </View>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <NotificationWatcher />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="location" />
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="(tabs)" />
        </Stack>
      </ToastProvider>
    </QueryClientProvider>
  );
}
