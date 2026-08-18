import React, { useRef, useEffect } from 'react';
import {
  View,
  TextInput,
  StyleSheet,
  NativeSyntheticEvent,
  TextInputKeyPressEventData,
} from 'react-native';

interface OTPInputProps {
  length?: number;
  value: string;
  onChange: (otp: string) => void;
  onComplete?: (otp: string) => void;
  disabled?: boolean;
  hasError?: boolean;
}

export const OTPInput: React.FC<OTPInputProps> = ({
  length = 5,
  value = '',
  onChange,
  onComplete,
  disabled = false,
  hasError = false,
}) => {
  const inputRefs = useRef<Array<TextInput | null>>([]);

  const digits = Array(length)
    .fill('')
    .map((_, i) => value[i] || '');

  // Auto focus first input on mount
  useEffect(() => {
    const timer = setTimeout(() => {
      inputRefs.current[0]?.focus();
    }, 300);
    return () => clearTimeout(timer);
  }, []);

  const handleChangeText = (text: string, index: number) => {
    if (disabled) return;

    // Handle full pasted OTP (e.g. "12345")
    const cleanText = text.replace(/[^0-9]/g, '');
    if (cleanText.length > 1) {
      const newOtp = cleanText.slice(0, length);
      onChange(newOtp);
      const nextIndex = Math.min(newOtp.length, length - 1);
      inputRefs.current[nextIndex]?.focus();
      if (newOtp.length === length && onComplete) {
        onComplete(newOtp);
      }
      return;
    }

    const currentDigit = cleanText.slice(-1);
    const newDigits = [...digits];
    newDigits[index] = currentDigit;
    const newOtp = newDigits.join('');

    onChange(newOtp);

    // Auto advance focus
    if (currentDigit && index < length - 1) {
      inputRefs.current[index + 1]?.focus();
    }

    // Call onComplete when all digits entered
    if (newOtp.length === length && onComplete) {
      onComplete(newOtp);
    }
  };

  const handleKeyPress = (
    e: NativeSyntheticEvent<TextInputKeyPressEventData>,
    index: number
  ) => {
    if (disabled) return;

    if (e.nativeEvent.key === 'Backspace') {
      if (!digits[index] && index > 0) {
        // Current box is empty, move back and clear previous
        const newDigits = [...digits];
        newDigits[index - 1] = '';
        onChange(newDigits.join(''));
        inputRefs.current[index - 1]?.focus();
      } else {
        // Clear current box
        const newDigits = [...digits];
        newDigits[index] = '';
        onChange(newDigits.join(''));
      }
    }
  };

  return (
    <View style={styles.container}>
      {Array(length)
        .fill(0)
        .map((_, index) => {
          const isFilled = Boolean(digits[index]);
          const isFocused = value.length === index;

          return (
            <TextInput
              key={index}
              ref={(ref) => {
                inputRefs.current[index] = ref;
              }}
              style={[
                styles.inputBox,
                isFilled && styles.inputBoxFilled,
                isFocused && styles.inputBoxFocused,
                hasError && styles.inputBoxError,
              ]}
              value={digits[index]}
              onChangeText={(text) => handleChangeText(text, index)}
              onKeyPress={(e) => handleKeyPress(e, index)}
              keyboardType="number-pad"
              maxLength={1}
              selectTextOnFocus
              editable={!disabled}
              textAlign="center"
              caretHidden={false}
              autoFocus={index === 0}
            />
          );
        })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
    marginVertical: 18,
  },
  inputBox: {
    width: 48,
    height: 52,
    borderRadius: 10,
    borderWidth: 1.2,
    borderColor: '#4B5563',
    backgroundColor: '#FFFFFF',
    fontSize: 22,
    fontWeight: '700',
    color: '#111827',
    textAlign: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  inputBoxFilled: {
    borderColor: '#2167F3',
    backgroundColor: '#F8FAFF',
  },
  inputBoxFocused: {
    borderColor: '#2167F3',
    borderWidth: 2,
    backgroundColor: '#FFFFFF',
  },
  inputBoxError: {
    borderColor: '#EF4444',
    backgroundColor: '#FEF2F2',
  },
});
