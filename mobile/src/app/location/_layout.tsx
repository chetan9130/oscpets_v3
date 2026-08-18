import React from 'react';
import { Stack } from 'expo-router';

export default function LocationLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="search" />
      <Stack.Screen name="info" />
    </Stack>
  );
}
