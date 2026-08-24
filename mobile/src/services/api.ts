import axios from 'axios';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { useAuthStore } from '../store/auth.store';

/**
 * Dynamically resolves the Backend API Base URL across all environments:
 * 1. Explicit EXPO_PUBLIC_API_URL environment variable if provided
 * 2. Web browser: localhost:3001
 * 3. Physical Device / Expo Go: Auto-detects the host computer's LAN IP via Constants.expoConfig
 * 4. Android Emulator: 10.0.2.2:3001
 * 5. iOS Simulator: localhost:3001
 */
const getBaseApiUrl = (): string => {
  const envUrl = process.env.EXPO_PUBLIC_API_URL?.trim();

  if (Platform.OS === 'web') {
    if (envUrl) return envUrl.endsWith('/api') ? envUrl : `${envUrl}/api`;
    return 'http://localhost:3001/api';
  }

  // If envUrl is explicitly provided and does NOT use localhost, use it
  if (envUrl && !envUrl.includes('localhost') && !envUrl.includes('127.0.0.1')) {
    return envUrl.endsWith('/api') ? envUrl : `${envUrl}/api`;
  }

  // Attempt to extract LAN IP from Expo hostUri (e.g. "192.168.1.12:8081" -> "192.168.1.12")
  const hostUri =
    Constants.expoConfig?.hostUri ||
    (Constants as any).manifest2?.extra?.expoGo?.debuggerHost ||
    (Constants as any).manifest?.debuggerHost;

  if (hostUri) {
    const hostIp = hostUri.split(':')[0];
    if (hostIp && hostIp !== 'localhost' && hostIp !== '127.0.0.1') {
      return `http://${hostIp}:3001/api`;
    }
  }

  // Fallback for Android Emulator
  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:3001/api';
  }

  // Default fallback
  return 'http://localhost:3001/api';
};

const BASE_URL = getBaseApiUrl();
console.log(`[OSCPETS Mobile API] Initialized with Base URL: ${BASE_URL}`);

export const api = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

// Request Interceptor: Automatically inject JWT Bearer Token
api.interceptors.request.use(
  (config) => {
    const token = useAuthStore.getState().token;
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response Interceptor: Handle errors globally (e.g. 401 Unauthorized token expiry)
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Check if error is due to expired token (401)
    if (error.response && error.response.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      console.warn('Session expired or unauthorized, logging out user.');
      await useAuthStore.getState().clearAuth();
    }

    // Normalize user-friendly error messages
    const message =
      error.response?.data?.error ||
      error.response?.data?.message ||
      'Something went wrong. Please try again.';

    return Promise.reject({
      ...error,
      userFriendlyMessage: message,
    });
  }
);

export default api;
