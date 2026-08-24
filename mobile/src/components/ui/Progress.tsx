import React, { useEffect, useRef } from 'react';
import {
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

export type ProgressVariant = 'default' | 'secondary' | 'success' | 'warning' | 'danger';

export interface ProgressProps {
  value: number; // 0 to 100 (or up to max)
  max?: number;
  height?: number;
  variant?: ProgressVariant;
  showValue?: boolean;
  label?: string;
  style?: StyleProp<ViewStyle>;
  trackStyle?: StyleProp<ViewStyle>;
  labelStyle?: StyleProp<TextStyle>;
}

export function Progress({
  value,
  max = 100,
  height = 8,
  variant = 'default',
  showValue = false,
  label,
  style,
  trackStyle,
  labelStyle,
}: ProgressProps) {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  const normalizedPercentage = Math.min(100, Math.max(0, (value / max) * 100));
  const animatedWidth = useRef(new Animated.Value(normalizedPercentage)).current;

  useEffect(() => {
    Animated.timing(animatedWidth, {
      toValue: normalizedPercentage,
      duration: 350,
      useNativeDriver: false,
    }).start();
  }, [normalizedPercentage, animatedWidth]);

  const getBarColor = (): string => {
    switch (variant) {
      case 'secondary':
        return colors.secondary;
      case 'success':
        return colors.success;
      case 'warning':
        return colors.warning;
      case 'danger':
        return colors.danger;
      case 'default':
      default:
        return colors.primary;
    }
  };

  const widthInterpolated = animatedWidth.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={[styles.container, style]}>
      {(label || showValue) && (
        <View style={styles.labelRow}>
          {label && (
            <Text style={[styles.label, { color: colors.textSecondary }, labelStyle]}>
              {label}
            </Text>
          )}
          {showValue && (
            <Text style={[styles.valueText, { color: colors.text }]}>
              {Math.round(normalizedPercentage)}%
            </Text>
          )}
        </View>
      )}

      <View
        style={[
          styles.track,
          {
            height,
            backgroundColor: colors.borderLight,
            borderRadius: height / 2,
          },
          trackStyle,
        ]}
      >
        <Animated.View
          style={[
            styles.fill,
            {
              width: widthInterpolated,
              backgroundColor: getBarColor(),
              borderRadius: height / 2,
            },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    marginVertical: Spacing.one,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.one,
  },
  label: {
    fontSize: 13,
    fontWeight: '500',
  },
  valueText: {
    fontSize: 13,
    fontWeight: '700',
  },
  track: {
    width: '100%',
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
  },
});
