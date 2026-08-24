import React from 'react';
import { View, Text, StyleSheet, StyleProp, ViewStyle, TextStyle, useColorScheme } from 'react-native';
import { Colors, BorderRadius } from '../../constants/theme';

export type BadgeVariant =
  | 'default'
  | 'secondary'
  | 'destructive'
  | 'outline'
  | 'success'
  | 'warning'
  | 'info'
  | 'ghost';

export type BadgeSize = 'sm' | 'md' | 'lg';

export interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  size?: BadgeSize;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  icon?: React.ReactNode;
}

export function Badge({
  children,
  variant = 'default',
  size = 'md',
  style,
  textStyle,
  icon,
}: BadgeProps) {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  const getVariantStyles = (): { container: ViewStyle; text: TextStyle } => {
    switch (variant) {
      case 'secondary':
        return {
          container: {
            backgroundColor: colors.paleBlue,
            borderColor: 'transparent',
          },
          text: {
            color: colors.primary,
          },
        };
      case 'destructive':
        return {
          container: {
            backgroundColor: '#FEE2E2',
            borderColor: 'transparent',
          },
          text: {
            color: colors.danger,
          },
        };
      case 'success':
        return {
          container: {
            backgroundColor: '#DCFCE7',
            borderColor: 'transparent',
          },
          text: {
            color: '#16A34A',
          },
        };
      case 'warning':
        return {
          container: {
            backgroundColor: '#FEF3C7',
            borderColor: 'transparent',
          },
          text: {
            color: '#D97706',
          },
        };
      case 'info':
        return {
          container: {
            backgroundColor: '#E0F2FE',
            borderColor: 'transparent',
          },
          text: {
            color: '#0284C7',
          },
        };
      case 'outline':
        return {
          container: {
            backgroundColor: 'transparent',
            borderColor: colors.border,
          },
          text: {
            color: colors.text,
          },
        };
      case 'ghost':
        return {
          container: {
            backgroundColor: 'transparent',
            borderColor: 'transparent',
          },
          text: {
            color: colors.textSecondary,
          },
        };
      case 'default':
      default:
        return {
          container: {
            backgroundColor: colors.primary,
            borderColor: 'transparent',
          },
          text: {
            color: '#FFFFFF',
          },
        };
    }
  };

  const getSizeStyles = (): { container: ViewStyle; text: TextStyle } => {
    switch (size) {
      case 'sm':
        return {
          container: {
            paddingHorizontal: 8,
            paddingVertical: 2,
            minHeight: 20,
          },
          text: {
            fontSize: 11,
            fontWeight: '600',
          },
        };
      case 'lg':
        return {
          container: {
            paddingHorizontal: 14,
            paddingVertical: 6,
            minHeight: 30,
          },
          text: {
            fontSize: 14,
            fontWeight: '700',
          },
        };
      case 'md':
      default:
        return {
          container: {
            paddingHorizontal: 10,
            paddingVertical: 4,
            minHeight: 24,
          },
          text: {
            fontSize: 12,
            fontWeight: '600',
          },
        };
    }
  };

  const variantStyles = getVariantStyles();
  const sizeStyles = getSizeStyles();

  return (
    <View
      style={[
        styles.badge,
        sizeStyles.container,
        variantStyles.container,
        style,
      ]}
    >
      {icon && <View style={styles.icon}>{icon}</View>}
      {typeof children === 'string' || typeof children === 'number' ? (
        <Text style={[styles.text, sizeStyles.text, variantStyles.text, textStyle]}>
          {children}
        </Text>
      ) : (
        children
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  icon: {
    marginRight: 4,
  },
  text: {
    letterSpacing: 0.1,
  },
});
