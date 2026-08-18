import axios from 'axios';
import { useAuthStore } from '../store/auth.store';

// Set up Axios client with dynamic base URL
const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3001';

export const api = axios.create({
  baseURL: API_URL.endsWith('/api') ? API_URL : `${API_URL}/api`,
  headers: {
    'Content-Type': 'application/json',
  },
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
    const message = error.response?.data?.error || error.response?.data?.message || 'Something went wrong. Please try again.';
    return Promise.reject({
      ...error,
      userFriendlyMessage: message,
    });
  }
);

export default api;
