import React, { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { useColorScheme, ActivityIndicator, View } from 'react-native';
import { useAuthStore } from '../store/auth.store';
import { useLocationStore } from '../store/location.store';
import { Colors } from '../constants/theme';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { ToastProvider } from '../components/ui/Toast';

const queryClient = new QueryClient();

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
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="location" />
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="(tabs)" />
        </Stack>
      </ToastProvider>
    </QueryClientProvider>
  );
}
