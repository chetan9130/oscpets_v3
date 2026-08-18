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
} from 'react-native';
import { Colors, Spacing, BorderRadius, Shadows } from '../../constants/theme';
import { useColorScheme } from 'react-native';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  icon?: React.ReactNode;
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  disabled = false,
  style,
  textStyle,
  icon,
}: ButtonProps) {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  const getVariantStyles = (): { buttonStyle: ViewStyle; labelStyle: TextStyle } => {
    let buttonStyle: ViewStyle = {
      backgroundColor: colors.primary,
      borderColor: 'transparent',
      borderWidth: 1,
    };
    let labelStyle: TextStyle = {
      color: '#FFFFFF',
    };

    if (variant === 'secondary') {
      buttonStyle.backgroundColor = colors.paleBlue;
      buttonStyle.borderColor = colors.border;
      labelStyle.color = colors.primary;
    } else if (variant === 'outline') {
      buttonStyle.backgroundColor = 'transparent';
      buttonStyle.borderWidth = 1.5;
      buttonStyle.borderColor = colors.primary;
      labelStyle.color = colors.primary;
    } else if (variant === 'danger') {
      buttonStyle.backgroundColor = colors.danger;
      labelStyle.color = '#FFFFFF';
    } else if (variant === 'ghost') {
      buttonStyle.backgroundColor = 'transparent';
      buttonStyle.borderWidth = 0;
      labelStyle.color = colors.primary;
    }

    if (disabled || isLoading) {
      buttonStyle.opacity = 0.55;
    }

    return { buttonStyle, labelStyle };
  };

  const getSizeStyles = (): { buttonSize: ViewStyle; textSize: TextStyle } => {
    switch (size) {
      case 'sm':
        return {
          buttonSize: { height: 38, paddingHorizontal: Spacing.three, borderRadius: BorderRadius.full },
          textSize: { fontSize: 13, fontWeight: '600' },
        };
      case 'lg':
        return {
          buttonSize: { height: 56, paddingHorizontal: Spacing.five, borderRadius: BorderRadius.full },
          textSize: { fontSize: 17, fontWeight: '700' },
        };
      case 'md':
      default:
        return {
          buttonSize: { height: 48, paddingHorizontal: Spacing.four, borderRadius: BorderRadius.full },
          textSize: { fontSize: 15, fontWeight: '600' },
        };
    }
  };

  const { buttonStyle, labelStyle } = getVariantStyles();
  const { buttonSize, textSize } = getSizeStyles();

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || isLoading}
      activeOpacity={0.82}
      style={[
        styles.baseButton,
        variant === 'primary' && Shadows.md,
        buttonSize,
        buttonStyle,
        style,
      ]}
    >
      {isLoading ? (
        <ActivityIndicator
          color={
            variant === 'outline' || variant === 'secondary' || variant === 'ghost'
              ? colors.primary
              : '#FFFFFF'
          }
          size="small"
        />
      ) : (
        <View style={styles.contentRow}>
          {icon && <View style={styles.iconContainer}>{icon}</View>}
          <Text style={[styles.baseText, textSize, labelStyle, textStyle]}>{title}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  baseButton: {
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconContainer: {
    marginRight: Spacing.two,
  },
  baseText: {
    letterSpacing: 0.2,
  },
});
