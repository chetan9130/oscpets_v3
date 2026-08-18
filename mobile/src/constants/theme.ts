/**
 * OSCPETS Design System & Theme Constants
 * Synchronized with the Web Frontend Theme & Tailwind Design Tokens:
 * - Primary: OSC Sky Blue (#3B82F6)
 * - Accent: OSC Cyan (#06B6D4)
 * - Pale Blue / Tint: OSC Pale Blue (#E0F2FE)
 * - Slate / Text: OSC Slate (#334155) & Dark Gray (#1E293B)
 * - SaaS Rounded Corners: 24px (lg), 16px (md), 8px (sm)
 */

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#1E293B',
    textSecondary: '#64748B',
    textMuted: '#94A3B8',
    background: '#F8FAFC',
    backgroundElement: '#FFFFFF',
    backgroundSelected: '#F1F5F9',
    backgroundTint: '#E0F2FE', // osc-pale-blue

    // OSCPETS Brand Palette (from frontend/tailwind.config.ts)
    primary: '#3B82F6',        // osc-blue (Sky Blue)
    primaryLight: '#60A5FA',
    primaryDark: '#2563EB',
    secondary: '#06B6D4',      // osc-cyan (Cyan)
    paleBlue: '#E0F2FE',       // osc-pale-blue (Light Blue)
    slate: '#334155',          // osc-slate (Slate Gray)
    darkGray: '#1E293B',

    // Status Colors
    success: '#10B981',
    warning: '#F59E0B',
    danger: '#EF4444',
    border: '#E2E8F0',
    borderLight: '#F1F5F9',
    card: '#FFFFFF',
    shadow: 'rgba(59, 130, 246, 0.08)',
  },
  dark: {
    text: '#F8FAFC',
    textSecondary: '#94A3B8',
    textMuted: '#64748B',
    background: '#0F172A',
    backgroundElement: '#1E293B',
    backgroundSelected: '#334155',
    backgroundTint: 'rgba(59, 130, 246, 0.15)',

    primary: '#3B82F6',
    primaryLight: '#60A5FA',
    primaryDark: '#2563EB',
    secondary: '#06B6D4',
    paleBlue: '#1E293B',
    slate: '#94A3B8',
    darkGray: '#F8FAFC',

    success: '#34D399',
    warning: '#FBBF24',
    danger: '#F87171',
    border: '#334155',
    borderLight: '#1E293B',
    card: '#1E293B',
    shadow: 'rgba(0, 0, 0, 0.3)',
  },
} as const;

export const Gradients = {
  primary: ['#3B82F6', '#06B6D4'] as const,       // osc-blue to osc-cyan (Frontend Primary)
  primaryReverse: ['#06B6D4', '#3B82F6'] as const,
  hero: ['#387CF6', '#6DB1FF'] as const,          // Header Hero Blue
  pale: ['#EFF6FF', '#E0F2FE'] as const,          // Soft Background
  card: ['#FFFFFF', '#F8FAFC'] as const,
  darkCard: ['#1E293B', '#0F172A'] as const,
} as const;

export const BorderRadius = {
  sm: 8,
  md: 16,     // SaaS Intermediate Corner
  lg: 24,     // SaaS Rounded Corner (Frontend standard)
  xl: 32,
  full: 9999,
} as const;

export const Shadows = {
  sm: {
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  md: {
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 14,
    elevation: 4,
  },
  lg: {
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.12,
    shadowRadius: 24,
    elevation: 8,
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    sans: 'System',
    serif: 'Georgia',
    rounded: 'System',
    mono: 'Courier',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'Outfit, Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    serif: 'Georgia, serif',
    rounded: 'Outfit, sans-serif',
    mono: 'monospace',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 48,
  seven: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
