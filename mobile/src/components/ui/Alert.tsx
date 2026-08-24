import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  StyleProp,
  ViewStyle,
  TextStyle,
  useColorScheme,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, BorderRadius } from '../../constants/theme';

export type AlertVariant = 'default' | 'info' | 'success' | 'warning' | 'destructive';

export interface AlertProps {
  children?: React.ReactNode;
  variant?: AlertVariant;
  title?: string;
  description?: string;
  icon?: React.ReactNode;
  onDismiss?: () => void;
  style?: StyleProp<ViewStyle>;
}

export function Alert({
  children,
  variant = 'default',
  title,
  description,
  icon,
  onDismiss,
  style,
}: AlertProps) {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  const getVariantStyles = () => {
    switch (variant) {
      case 'info':
        return {
          bg: '#E0F2FE',
          border: '#BAE6FD',
          iconColor: '#0284C7',
          defaultIconName: 'information-circle-outline' as const,
        };
      case 'success':
        return {
          bg: '#DCFCE7',
          border: '#BBF7D0',
          iconColor: '#16A34A',
          defaultIconName: 'checkmark-circle-outline' as const,
        };
      case 'warning':
        return {
          bg: '#FEF3C7',
          border: '#FDE68A',
          iconColor: '#D97706',
          defaultIconName: 'warning-outline' as const,
        };
      case 'destructive':
        return {
          bg: '#FEE2E2',
          border: '#FECACA',
          iconColor: '#DC2626',
          defaultIconName: 'alert-circle-outline' as const,
        };
      case 'default':
      default:
        return {
          bg: colors.backgroundSelected,
          border: colors.border,
          iconColor: colors.primary,
          defaultIconName: 'information-circle-outline' as const,
        };
    }
  };

  const currentStyles = getVariantStyles();

  return (
    <View
      style={[
        styles.alert,
        {
          backgroundColor: currentStyles.bg,
          borderColor: currentStyles.border,
        },
        style,
      ]}
    >
      <View style={styles.iconWrapper}>
        {icon || (
          <Ionicons
            name={currentStyles.defaultIconName}
            size={22}
            color={currentStyles.iconColor}
          />
        )}
      </View>

      <View style={styles.contentWrapper}>
        {title && <Text style={[styles.title, { color: colors.text }]}>{title}</Text>}
        {description && (
          <Text style={[styles.description, { color: colors.textSecondary }]}>
            {description}
          </Text>
        )}
        {children}
      </View>

      {onDismiss && (
        <TouchableOpacity
          onPress={onDismiss}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          style={styles.dismissBtn}
        >
          <Ionicons name="close" size={18} color={colors.textSecondary} />
        </TouchableOpacity>
      )}
    </View>
  );
}

export interface AlertTitleProps {
  children: React.ReactNode;
  style?: StyleProp<TextStyle>;
}

export function AlertTitle({ children, style }: AlertTitleProps) {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  return (
    <Text style={[styles.title, { color: colors.text }, style]}>
      {children}
    </Text>
  );
}

export interface AlertDescriptionProps {
  children: React.ReactNode;
  style?: StyleProp<TextStyle>;
}

export function AlertDescription({ children, style }: AlertDescriptionProps) {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  return (
    <Text style={[styles.description, { color: colors.textSecondary }, style]}>
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  alert: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: Spacing.three,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    marginVertical: Spacing.two,
  },
  iconWrapper: {
    marginRight: Spacing.three,
    marginTop: 1,
  },
  contentWrapper: {
    flex: 1,
    gap: 3,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: -0.1,
  },
  description: {
    fontSize: 13,
    lineHeight: 18,
  },
  dismissBtn: {
    marginLeft: Spacing.two,
    padding: 2,
  },
});
