import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  StyleProp,
  ViewStyle,
  TextStyle,
  useColorScheme,
} from 'react-native';
import { Colors, Spacing } from '../../constants/theme';

export interface SeparatorProps {
  orientation?: 'horizontal' | 'vertical';
  label?: string;
  style?: StyleProp<ViewStyle>;
  labelStyle?: StyleProp<TextStyle>;
}

export function Separator({
  orientation = 'horizontal',
  label,
  style,
  labelStyle,
}: SeparatorProps) {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  if (orientation === 'vertical') {
    return (
      <View
        style={[
          styles.verticalLine,
          { backgroundColor: colors.border },
          style,
        ]}
      />
    );
  }

  if (label) {
    return (
      <View style={[styles.labeledContainer, style]}>
        <View style={[styles.line, { backgroundColor: colors.border }]} />
        <Text style={[styles.label, { color: colors.textMuted }, labelStyle]}>
          {label}
        </Text>
        <View style={[styles.line, { backgroundColor: colors.border }]} />
      </View>
    );
  }

  return (
    <View
      style={[
        styles.horizontalLine,
        { backgroundColor: colors.border },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  horizontalLine: {
    height: 1,
    width: '100%',
    marginVertical: Spacing.two,
  },
  verticalLine: {
    width: 1,
    height: '100%',
    marginHorizontal: Spacing.two,
  },
  labeledContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    marginVertical: Spacing.three,
  },
  line: {
    flex: 1,
    height: 1,
  },
  label: {
    paddingHorizontal: Spacing.two,
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
});
