import React from 'react';
import { TouchableOpacity, Text, ActivityIndicator, StyleSheet, StyleProp, ViewStyle, TextStyle } from 'react-native';
import { Colors, Spacing } from '../../constants/theme';
import { useColorScheme } from 'react-native';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'danger';
  isLoading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  isLoading = false,
  disabled = false,
  style,
  textStyle,
}: ButtonProps) {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  const getStyles = () => {
    let buttonStyle: ViewStyle = {
      backgroundColor: colors.primary,
    };
    let labelStyle: TextStyle = {
      color: '#FFFFFF',
    };

    if (variant === 'secondary') {
      buttonStyle.backgroundColor = colors.backgroundSelected;
      labelStyle.color = colors.text;
    } else if (variant === 'outline') {
      buttonStyle.backgroundColor = 'transparent';
      buttonStyle.borderWidth = 1.5;
      buttonStyle.borderColor = colors.primary;
      labelStyle.color = colors.primary;
    } else if (variant === 'danger') {
      buttonStyle.backgroundColor = colors.danger;
      labelStyle.color = '#FFFFFF';
    }

    if (disabled || isLoading) {
      buttonStyle.opacity = 0.6;
    }

    return { buttonStyle, labelStyle };
  };

  const { buttonStyle, labelStyle } = getStyles();

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || isLoading}
      activeOpacity={0.7}
      style={[styles.button, buttonStyle, style]}
    >
      {isLoading ? (
        <ActivityIndicator color={variant === 'outline' || variant === 'secondary' ? colors.primary : '#FFFFFF'} />
      ) : (
        <Text style={[styles.text, labelStyle, textStyle]}>{title}</Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    height: 50,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    paddingHorizontal: Spacing.four,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  text: {
    fontSize: 16,
    fontWeight: '600',
  },
});
