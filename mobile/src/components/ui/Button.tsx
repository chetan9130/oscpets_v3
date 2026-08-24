import React from 'react';
import {
  TouchableOpacity,
  Text,
  ActivityIndicator,
  StyleSheet,
  StyleProp,
  ViewStyle,
  TextStyle,
  View,
  useColorScheme,
} from 'react-native';
import { Colors, Spacing, BorderRadius, Shadows } from '../../constants/theme';

export type ButtonVariant =
  | 'default'
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'danger'
  | 'destructive'
  | 'ghost'
  | 'link'
  | 'success';

export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'icon';

export interface ButtonProps {
  title?: string;
  children?: React.ReactNode;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  loadingText?: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  icon?: React.ReactNode;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  fullWidth?: boolean;
  activeOpacity?: number;
}

export function Button({
  title,
  children,
  onPress,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  loadingText,
  disabled = false,
  style,
  textStyle,
  icon,
  leftIcon,
  rightIcon,
  fullWidth = false,
  activeOpacity = 0.82,
}: ButtonProps) {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  const effectiveLeftIcon = leftIcon || (icon && !rightIcon ? icon : undefined);

  const getVariantStyles = (): { buttonStyle: ViewStyle; labelStyle: TextStyle; indicatorColor: string } => {
    let buttonStyle: ViewStyle = {
      backgroundColor: colors.primary,
      borderColor: 'transparent',
      borderWidth: 1,
    };
    let labelStyle: TextStyle = {
      color: '#FFFFFF',
    };
    let indicatorColor = '#FFFFFF';

    switch (variant) {
      case 'secondary':
        buttonStyle = {
          backgroundColor: colors.paleBlue,
          borderColor: 'transparent',
          borderWidth: 1,
        };
        labelStyle = {
          color: colors.primary,
        };
        indicatorColor = colors.primary;
        break;

      case 'outline':
        buttonStyle = {
          backgroundColor: 'transparent',
          borderColor: colors.primary,
          borderWidth: 1.5,
        };
        labelStyle = {
          color: colors.primary,
        };
        indicatorColor = colors.primary;
        break;

      case 'danger':
      case 'destructive':
        buttonStyle = {
          backgroundColor: colors.danger,
          borderColor: 'transparent',
          borderWidth: 1,
        };
        labelStyle = {
          color: '#FFFFFF',
        };
        indicatorColor = '#FFFFFF';
        break;

      case 'success':
        buttonStyle = {
          backgroundColor: colors.success,
          borderColor: 'transparent',
          borderWidth: 1,
        };
        labelStyle = {
          color: '#FFFFFF',
        };
        indicatorColor = '#FFFFFF';
        break;

      case 'ghost':
        buttonStyle = {
          backgroundColor: 'transparent',
          borderColor: 'transparent',
          borderWidth: 0,
        };
        labelStyle = {
          color: colors.primary,
        };
        indicatorColor = colors.primary;
        break;

      case 'link':
        buttonStyle = {
          backgroundColor: 'transparent',
          borderColor: 'transparent',
          borderWidth: 0,
          paddingHorizontal: 0,
          height: 'auto' as unknown as number,
        };
        labelStyle = {
          color: colors.primary,
          textDecorationLine: 'underline',
        };
        indicatorColor = colors.primary;
        break;

      case 'default':
      case 'primary':
      default:
        buttonStyle = {
          backgroundColor: colors.primary,
          borderColor: 'transparent',
          borderWidth: 1,
        };
        labelStyle = {
          color: '#FFFFFF',
        };
        indicatorColor = '#FFFFFF';
        break;
    }

    if (disabled || isLoading) {
      buttonStyle.opacity = 0.55;
    }

    return { buttonStyle, labelStyle, indicatorColor };
  };

  const getSizeStyles = (): { buttonSize: ViewStyle; textSize: TextStyle } => {
    switch (size) {
      case 'xs':
        return {
          buttonSize: {
            height: 32,
            paddingHorizontal: Spacing.two + 2,
            borderRadius: BorderRadius.full,
          },
          textSize: { fontSize: 12, fontWeight: '600' },
        };
      case 'sm':
        return {
          buttonSize: {
            height: 38,
            paddingHorizontal: Spacing.three,
            borderRadius: BorderRadius.full,
          },
          textSize: { fontSize: 13, fontWeight: '600' },
        };
      case 'lg':
        return {
          buttonSize: {
            height: 54,
            paddingHorizontal: Spacing.five,
            borderRadius: BorderRadius.full,
          },
          textSize: { fontSize: 16, fontWeight: '700' },
        };
      case 'xl':
        return {
          buttonSize: {
            height: 60,
            paddingHorizontal: Spacing.six,
            borderRadius: BorderRadius.full,
          },
          textSize: { fontSize: 18, fontWeight: '700' },
        };
      case 'icon':
        return {
          buttonSize: {
            width: 44,
            height: 44,
            paddingHorizontal: 0,
            borderRadius: BorderRadius.full,
            justifyContent: 'center',
            alignItems: 'center',
          },
          textSize: { fontSize: 14, fontWeight: '600' },
        };
      case 'md':
      default:
        return {
          buttonSize: {
            height: 48,
            paddingHorizontal: Spacing.four,
            borderRadius: BorderRadius.full,
          },
          textSize: { fontSize: 15, fontWeight: '600' },
        };
    }
  };

  const { buttonStyle, labelStyle, indicatorColor } = getVariantStyles();
  const { buttonSize, textSize } = getSizeStyles();

  const isElevated =
    (variant === 'primary' || variant === 'default') && !disabled && !isLoading;

  const content = children || (
    <>
      {isLoading ? (
        <View style={styles.contentRow}>
          <ActivityIndicator color={indicatorColor} size="small" style={styles.loadingSpinner} />
          {loadingText ? (
            <Text style={[styles.baseText, textSize, labelStyle, textStyle]}>
              {loadingText}
            </Text>
          ) : null}
        </View>
      ) : (
        <View style={styles.contentRow}>
          {effectiveLeftIcon && <View style={styles.leftIconContainer}>{effectiveLeftIcon}</View>}
          {title ? (
            <Text style={[styles.baseText, textSize, labelStyle, textStyle]}>{title}</Text>
          ) : null}
          {rightIcon && <View style={styles.rightIconContainer}>{rightIcon}</View>}
        </View>
      )}
    </>
  );

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || isLoading}
      activeOpacity={activeOpacity}
      style={[
        styles.baseButton,
        isElevated && Shadows.sm,
        fullWidth && styles.fullWidth,
        buttonSize,
        buttonStyle,
        style,
      ]}
    >
      {content}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  baseButton: {
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
  },
  fullWidth: {
    alignSelf: 'stretch',
    width: '100%',
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  leftIconContainer: {
    marginRight: Spacing.two,
  },
  rightIconContainer: {
    marginLeft: Spacing.two,
  },
  loadingSpinner: {
    marginRight: Spacing.two,
  },
  baseText: {
    letterSpacing: 0.2,
  },
});
