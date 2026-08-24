import React, { useState } from 'react';
import {
  View,
  Text,
  PanResponder,
  StyleSheet,
  StyleProp,
  ViewStyle,
  TextStyle,
  useColorScheme,
  LayoutChangeEvent,
} from 'react-native';
import { Colors, Spacing, BorderRadius, Shadows } from '../../constants/theme';

export interface SliderProps {
  value: number;
  onValueChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  label?: string;
  showValue?: boolean;
  valueFormatter?: (val: number) => string;
  style?: StyleProp<ViewStyle>;
  labelStyle?: StyleProp<TextStyle>;
}

export function Slider({
  value,
  onValueChange,
  min = 0,
  max = 100,
  step = 1,
  disabled = false,
  label,
  showValue = true,
  valueFormatter = (v) => `${Math.round(v)}`,
  style,
  labelStyle,
}: SliderProps) {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];
  const [trackWidth, setTrackWidth] = useState(0);

  const percentage = Math.min(1, Math.max(0, (value - min) / (max - min)));

  const handleLayout = (e: LayoutChangeEvent) => {
    setTrackWidth(e.nativeEvent.layout.width);
  };

  const updateValueFromPosition = (posX: number) => {
    if (trackWidth <= 0 || disabled) return;
    const clampedX = Math.max(0, Math.min(posX, trackWidth));
    const ratio = clampedX / trackWidth;
    let rawVal = min + ratio * (max - min);

    if (step > 0) {
      rawVal = Math.round(rawVal / step) * step;
    }
    const finalVal = Math.min(max, Math.max(min, rawVal));
    onValueChange(finalVal);
  };

  const panResponder = PanResponder.create({
    onStartShouldSetPanResponder: () => !disabled,
    onMoveShouldSetPanResponder: () => !disabled,
    onPanResponderGrant: (evt) => {
      updateValueFromPosition(evt.nativeEvent.locationX);
    },
    onPanResponderMove: (evt) => {
      updateValueFromPosition(evt.nativeEvent.locationX);
    },
  });

  return (
    <View style={[styles.container, style]}>
      {(label || showValue) && (
        <View style={styles.headerRow}>
          {label && (
            <Text style={[styles.label, { color: colors.textSecondary }, labelStyle]}>
              {label}
            </Text>
          )}
          {showValue && (
            <Text style={[styles.valueText, { color: colors.primary }]}>
              {valueFormatter(value)}
            </Text>
          )}
        </View>
      )}

      <View
        style={styles.trackContainer}
        onLayout={handleLayout}
        {...panResponder.panHandlers}
      >
        <View style={[styles.trackBg, { backgroundColor: colors.borderLight }]} />
        <View
          style={[
            styles.trackFill,
            {
              backgroundColor: disabled ? colors.textMuted : colors.primary,
              width: `${percentage * 100}%`,
            },
          ]}
        />
        <View
          style={[
            styles.thumb,
            {
              backgroundColor: colors.backgroundElement,
              borderColor: disabled ? colors.textMuted : colors.primary,
              left: `${percentage * 100}%`,
              transform: [{ translateX: -12 }],
            },
            Shadows.sm,
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: Spacing.two,
    width: '100%',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.two,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
  },
  valueText: {
    fontSize: 14,
    fontWeight: '700',
  },
  trackContainer: {
    height: 36,
    justifyContent: 'center',
    position: 'relative',
  },
  trackBg: {
    height: 6,
    borderRadius: 3,
    width: '100%',
  },
  trackFill: {
    height: 6,
    borderRadius: 3,
    position: 'absolute',
    left: 0,
  },
  thumb: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2.5,
  },
});
