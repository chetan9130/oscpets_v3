import React from 'react';
import {
  TouchableOpacity,
  View,
  Text,
  StyleSheet,
  StyleProp,
  ViewStyle,
  TextStyle,
  useColorScheme,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, BorderRadius } from '../../constants/theme';

export interface CheckboxProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
  label?: string;
  description?: string;
  style?: StyleProp<ViewStyle>;
  boxStyle?: StyleProp<ViewStyle>;
  labelStyle?: StyleProp<TextStyle>;
}

export function Checkbox({
  checked,
  onCheckedChange,
  disabled = false,
  label,
  description,
  style,
  boxStyle,
  labelStyle,
}: CheckboxProps) {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  const handleToggle = () => {
    if (!disabled) {
      onCheckedChange(!checked);
    }
  };

  const box = (
    <View
      style={[
        styles.box,
        {
          borderColor: checked ? colors.primary : colors.border,
          backgroundColor: checked ? colors.primary : colors.backgroundElement,
        },
        disabled && styles.disabled,
        boxStyle,
      ]}
    >
      {checked && <Ionicons name="checkmark" size={16} color="#FFFFFF" />}
    </View>
  );

  if (!label && !description) {
    return (
      <TouchableOpacity
        onPress={handleToggle}
        disabled={disabled}
        activeOpacity={0.75}
        style={style}
      >
        {box}
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity
      onPress={handleToggle}
      disabled={disabled}
      activeOpacity={0.75}
      style={[styles.container, disabled && styles.disabled, style]}
    >
      {box}
      <View style={styles.textWrapper}>
        {label && (
          <Text style={[styles.label, { color: colors.text }, labelStyle]}>
            {label}
          </Text>
        )}
        {description && (
          <Text style={[styles.description, { color: colors.textSecondary }]}>
            {description}
          </Text>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: Spacing.two,
  },
  box: {
    width: 22,
    height: 22,
    borderRadius: BorderRadius.sm - 2,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 1,
  },
  textWrapper: {
    marginLeft: Spacing.two + 2,
    flex: 1,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
  },
  description: {
    fontSize: 12,
    marginTop: 2,
  },
  disabled: {
    opacity: 0.5,
  },
});
