import React, { useState } from 'react';
import {
  View,
  TextInput,
  Text,
  StyleSheet,
  StyleProp,
  ViewStyle,
  TextStyle,
  useColorScheme,
  TextInputProps,
} from 'react-native';
import { Colors, Spacing, BorderRadius } from '../../constants/theme';

export interface TextareaProps extends Omit<TextInputProps, 'style'> {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  error?: string;
  label?: string;
  helperText?: string;
  minHeight?: number;
  maxLength?: number;
  showCount?: boolean;
  style?: StyleProp<ViewStyle>;
  inputStyle?: StyleProp<TextStyle>;
  containerStyle?: StyleProp<ViewStyle>;
}

export function Textarea({
  value,
  onChangeText,
  placeholder,
  error,
  label,
  helperText,
  minHeight = 100,
  maxLength,
  showCount = false,
  style,
  inputStyle,
  containerStyle,
  editable = true,
  onFocus,
  onBlur,
  ...rest
}: TextareaProps) {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];
  const [isFocused, setIsFocused] = useState(false);

  return (
    <View style={[styles.container, containerStyle]}>
      {label && (
        <Text style={[styles.label, { color: colors.textSecondary }]}>
          {label}
        </Text>
      )}

      <View
        style={[
          styles.inputWrapper,
          {
            minHeight,
            backgroundColor: editable ? colors.backgroundElement : colors.backgroundSelected,
            borderColor: error
              ? colors.danger
              : isFocused
              ? colors.primary
              : colors.border,
          },
          !editable && styles.disabled,
          style,
        ]}
      >
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.textMuted}
          multiline={true}
          textAlignVertical="top"
          maxLength={maxLength}
          editable={editable}
          onFocus={(e) => {
            setIsFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setIsFocused(false);
            onBlur?.(e);
          }}
          style={[
            styles.textInput,
            {
              color: colors.text,
              minHeight: minHeight - 24,
            },
            inputStyle,
          ]}
          {...rest}
        />
      </View>

      <View style={styles.footerRow}>
        {error ? (
          <Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text>
        ) : helperText ? (
          <Text style={[styles.helperText, { color: colors.textMuted }]}>
            {helperText}
          </Text>
        ) : (
          <View />
        )}

        {showCount && maxLength && (
          <Text style={[styles.counterText, { color: colors.textMuted }]}>
            {value ? value.length : 0}/{maxLength}
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: Spacing.three,
    alignSelf: 'stretch',
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: Spacing.one,
  },
  inputWrapper: {
    borderWidth: 1.5,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  textInput: {
    fontSize: 15,
    paddingTop: 0,
    paddingBottom: 0,
  },
  disabled: {
    opacity: 0.6,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Spacing.half,
  },
  errorText: {
    fontSize: 12,
    fontWeight: '500',
  },
  helperText: {
    fontSize: 12,
  },
  counterText: {
    fontSize: 12,
    fontWeight: '500',
  },
});
