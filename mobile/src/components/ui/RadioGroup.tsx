import React, { createContext, useContext } from 'react';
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
import { Colors, Spacing, BorderRadius } from '../../constants/theme';

interface RadioGroupContextValue {
  value: string;
  onValueChange: (value: string) => void;
  disabled?: boolean;
}

const RadioGroupContext = createContext<RadioGroupContextValue>({
  value: '',
  onValueChange: () => {},
});

export interface RadioGroupProps {
  value: string;
  onValueChange: (value: string) => void;
  disabled?: boolean;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function RadioGroup({
  value,
  onValueChange,
  disabled = false,
  children,
  style,
}: RadioGroupProps) {
  return (
    <RadioGroupContext.Provider value={{ value, onValueChange, disabled }}>
      <View style={[styles.groupContainer, style]}>{children}</View>
    </RadioGroupContext.Provider>
  );
}

export interface RadioGroupItemProps {
  value: string;
  label?: string;
  description?: string;
  icon?: React.ReactNode;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  labelStyle?: StyleProp<TextStyle>;
}

export function RadioGroupItem({
  value,
  label,
  description,
  icon,
  disabled = false,
  style,
  labelStyle,
}: RadioGroupItemProps) {
  const { value: selectedValue, onValueChange, disabled: groupDisabled } =
    useContext(RadioGroupContext);
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  const isSelected = selectedValue === value;
  const isItemDisabled = disabled || groupDisabled;

  const handlePress = () => {
    if (!isItemDisabled) {
      onValueChange(value);
    }
  };

  return (
    <TouchableOpacity
      onPress={handlePress}
      disabled={isItemDisabled}
      activeOpacity={0.75}
      style={[
        styles.itemContainer,
        {
          borderColor: isSelected ? colors.primary : colors.borderLight,
          backgroundColor: isSelected ? colors.paleBlue : colors.backgroundElement,
        },
        isItemDisabled && styles.disabled,
        style,
      ]}
    >
      <View
        style={[
          styles.radioCircle,
          {
            borderColor: isSelected ? colors.primary : colors.border,
            backgroundColor: isSelected ? colors.primary : colors.backgroundElement,
          },
        ]}
      >
        {isSelected && <View style={styles.radioInnerDot} />}
      </View>

      {icon && <View style={styles.itemIcon}>{icon}</View>}

      <View style={styles.itemContent}>
        {label && (
          <Text
            style={[
              styles.itemLabel,
              {
                color: isSelected ? colors.primary : colors.text,
                fontWeight: isSelected ? '700' : '500',
              },
              labelStyle,
            ]}
          >
            {label}
          </Text>
        )}
        {description && (
          <Text
            style={[
              styles.itemDesc,
              {
                color: colors.textSecondary,
              },
            ]}
          >
            {description}
          </Text>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  groupContainer: {
    gap: Spacing.two,
    width: '100%',
  },
  itemContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.three,
    borderRadius: BorderRadius.md,
    borderWidth: 1.5,
  },
  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.three,
  },
  radioInnerDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FFFFFF',
  },
  itemIcon: {
    marginRight: Spacing.two,
  },
  itemContent: {
    flex: 1,
    gap: 2,
  },
  itemLabel: {
    fontSize: 15,
  },
  itemDesc: {
    fontSize: 12,
    lineHeight: 16,
  },
  disabled: {
    opacity: 0.5,
  },
});
