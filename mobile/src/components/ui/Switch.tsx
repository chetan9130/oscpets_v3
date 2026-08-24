import React, { useEffect, useRef } from 'react';
import {
  TouchableOpacity,
  View,
  Text,
  Animated,
  StyleSheet,
  StyleProp,
  ViewStyle,
  TextStyle,
  useColorScheme,
} from 'react-native';
import { Colors, Spacing, BorderRadius } from '../../constants/theme';

export interface SwitchProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
  label?: string;
  description?: string;
  style?: StyleProp<ViewStyle>;
  labelStyle?: StyleProp<TextStyle>;
}

export function Switch({
  checked,
  onCheckedChange,
  disabled = false,
  label,
  description,
  style,
  labelStyle,
}: SwitchProps) {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  const translateX = useRef(new Animated.Value(checked ? 20 : 2)).current;

  useEffect(() => {
    Animated.spring(translateX, {
      toValue: checked ? 20 : 2,
      useNativeDriver: true,
      bounciness: 4,
      speed: 16,
    }).start();
  }, [checked, translateX]);

  const handleToggle = () => {
    if (!disabled) {
      onCheckedChange(!checked);
    }
  };

  const track = (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={handleToggle}
      disabled={disabled}
      style={[
        styles.track,
        {
          backgroundColor: checked ? colors.primary : colors.border,
        },
        disabled && styles.disabled,
      ]}
    >
      <Animated.View
        style={[
          styles.thumb,
          {
            backgroundColor: '#FFFFFF',
            transform: [{ translateX }],
          },
        ]}
      />
    </TouchableOpacity>
  );

  if (!label && !description) {
    return <View style={style}>{track}</View>;
  }

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={handleToggle}
      disabled={disabled}
      style={[styles.containerRow, disabled && styles.disabled, style]}
    >
      <View style={styles.textContainer}>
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
      {track}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  containerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.two,
  },
  textContainer: {
    flex: 1,
    paddingRight: Spacing.three,
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
  },
  description: {
    fontSize: 13,
    marginTop: 2,
  },
  track: {
    width: 48,
    height: 28,
    borderRadius: BorderRadius.full,
    justifyContent: 'center',
    paddingHorizontal: 0,
  },
  thumb: {
    width: 24,
    height: 24,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 3,
    elevation: 3,
  },
  disabled: {
    opacity: 0.5,
  },
});
