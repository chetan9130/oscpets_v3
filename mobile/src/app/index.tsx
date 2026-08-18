import React from 'react';
import { View, ActivityIndicator } from 'react-native';

export default function EntryScreen() {
  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
      <ActivityIndicator size="large" color="#208AEF" />
    </View>
  );
}
