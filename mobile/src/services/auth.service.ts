import api from './api';
import { User } from '../types';

export interface RegisterResponse {
  success: boolean;
  message: string;
  email: string;
  requiresVerification: boolean;
}

export interface VerifyEmailResponse {
  success: boolean;
  message: string;
  token: string;
  user: User;
}

export interface LoginResponse {
  success: boolean;
  message: string;
  token: string;
  role: string;
  user: User;
}

export const authService = {
  register: async (data: any): Promise<RegisterResponse> => {
    const response = await api.post('/auth/register', data);
    return response.data;
  },

  verifyEmail: async (email: string, otp: string): Promise<VerifyEmailResponse> => {
    const response = await api.post('/auth/verify-email', { email, otp });
    return response.data;
  },

  resendOtp: async (email: string, purpose = 'verification'): Promise<{ success: boolean; message: string }> => {
    const response = await api.post('/auth/resend-otp', { email, purpose });
    return response.data;
  },

  login: async (data: any): Promise<LoginResponse> => {
    const response = await api.post('/auth/login', data);
    return response.data;
  },

  logout: async (): Promise<{ success: boolean; message: string }> => {
    const response = await api.post('/auth/logout');
    return response.data;
  },

  forgotPassword: async (email: string): Promise<{ success: boolean; message: string; email: string }> => {
    const response = await api.post('/auth/forgot-password', { email });
    return response.data;
  },

  verifyResetOtp: async (email: string, otp: string): Promise<{ success: boolean; message: string }> => {
    const response = await api.post('/auth/verify-reset-otp', { email, otp });
    return response.data;
  },

  resetPassword: async (data: any): Promise<{ success: boolean; message: string }> => {
    const response = await api.post('/auth/reset-password', data);
    return response.data;
  },

  getProfile: async (): Promise<{ success: boolean; user: User }> => {
    const response = await api.get('/auth/profile');
    return response.data;
  },

  sendPhoneOtp: async (phone: string): Promise<{ success: boolean; message: string; phone: string }> => {
    const response = await api.post('/auth/phone/send-otp', { phone });
    return response.data;
  },

  verifyPhoneOtp: async (phone: string, otp: string): Promise<LoginResponse> => {
    const response = await api.post('/auth/phone/verify-otp', { phone, otp });
    return response.data;
  },
};
