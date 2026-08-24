import React, { createContext, useContext, useState, useRef, useCallback } from 'react';
import {
  Animated,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  useColorScheme,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, BorderRadius, Shadows } from '../../constants/theme';

export type ToastVariant = 'default' | 'success' | 'error' | 'warning' | 'info';

export interface ToastOptions {
  id?: string;
  title: string;
  description?: string;
  variant?: ToastVariant;
  duration?: number; // ms
  action?: {
    label: string;
    onPress: () => void;
  };
}

interface ToastContextValue {
  toast: (options: ToastOptions | string) => void;
  success: (title: string, description?: string) => void;
  error: (title: string, description?: string) => void;
  info: (title: string, description?: string) => void;
  warning: (title: string, description?: string) => void;
  dismiss: (id?: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastOptions[]>([]);
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  const dismiss = useCallback((id?: string) => {
    setToasts((prev) => (id ? prev.filter((t) => t.id !== id) : []));
  }, []);

  const showToast = useCallback(
    (options: ToastOptions | string) => {
      const toastData: ToastOptions =
        typeof options === 'string'
          ? { id: Math.random().toString(), title: options, variant: 'default' }
          : { id: options.id || Math.random().toString(), ...options };

      setToasts((prev) => [...prev.slice(-2), toastData]);

      const duration = toastData.duration ?? 3500;
      if (duration > 0) {
        setTimeout(() => {
          dismiss(toastData.id);
        }, duration);
      }
    },
    [dismiss]
  );

  const success = useCallback(
    (title: string, description?: string) => {
      showToast({ title, description, variant: 'success' });
    },
    [showToast]
  );

  const error = useCallback(
    (title: string, description?: string) => {
      showToast({ title, description, variant: 'error' });
    },
    [showToast]
  );

  const info = useCallback(
    (title: string, description?: string) => {
      showToast({ title, description, variant: 'info' });
    },
    [showToast]
  );

  const warning = useCallback(
    (title: string, description?: string) => {
      showToast({ title, description, variant: 'warning' });
    },
    [showToast]
  );

  return (
    <ToastContext.Provider
      value={{
        toast: showToast,
        success,
        error,
        info,
        warning,
        dismiss,
      }}
    >
      {children}
      <View pointerEvents="box-none" style={styles.toastContainer}>
        <SafeAreaView pointerEvents="box-none">
          {toasts.map((item) => (
            <ToastItem
              key={item.id}
              toast={item}
              onDismiss={() => dismiss(item.id)}
              colors={colors}
            />
          ))}
        </SafeAreaView>
      </View>
    </ToastContext.Provider>
  );
}

function ToastItem({
  toast,
  onDismiss,
  colors,
}: {
  toast: ToastOptions;
  onDismiss: () => void;
  colors: (typeof Colors)['light'];
}) {
  const translateY = useRef(new Animated.Value(-60)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    Animated.parallel([
      Animated.spring(translateY, {
        toValue: 0,
        useNativeDriver: true,
        bounciness: 6,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();
  }, [translateY, opacity]);

  const getVariantDetails = () => {
    switch (toast.variant) {
      case 'success':
        return {
          icon: 'checkmark-circle' as const,
          iconColor: '#16A34A',
          bgColor: '#DCFCE7',
          borderColor: '#BBF7D0',
        };
      case 'error':
        return {
          icon: 'alert-circle' as const,
          iconColor: '#DC2626',
          bgColor: '#FEE2E2',
          borderColor: '#FECACA',
        };
      case 'warning':
        return {
          icon: 'warning' as const,
          iconColor: '#D97706',
          bgColor: '#FEF3C7',
          borderColor: '#FDE68A',
        };
      case 'info':
        return {
          icon: 'information-circle' as const,
          iconColor: '#0284C7',
          bgColor: '#E0F2FE',
          borderColor: '#BAE6FD',
        };
      case 'default':
      default:
        return {
          icon: 'notifications' as const,
          iconColor: colors.primary,
          bgColor: colors.backgroundElement,
          borderColor: colors.borderLight,
        };
    }
  };

  const details = getVariantDetails();

  return (
    <Animated.View
      style={[
        styles.toastCard,
        {
          backgroundColor: details.bgColor,
          borderColor: details.borderColor,
          transform: [{ translateY }],
          opacity,
        },
        Shadows.md,
      ]}
    >
      <Ionicons
        name={details.icon}
        size={22}
        color={details.iconColor}
        style={styles.toastIcon}
      />
      <View style={styles.textContainer}>
        <Text style={[styles.title, { color: colors.text }]}>{toast.title}</Text>
        {toast.description && (
          <Text style={[styles.description, { color: colors.textSecondary }]}>
            {toast.description}
          </Text>
        )}
      </View>
      {toast.action && (
        <TouchableOpacity
          onPress={() => {
            toast.action?.onPress();
            onDismiss();
          }}
          style={styles.actionBtn}
        >
          <Text style={[styles.actionText, { color: colors.primary }]}>
            {toast.action.label}
          </Text>
        </TouchableOpacity>
      )}
      <TouchableOpacity
        onPress={onDismiss}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        style={styles.closeBtn}
      >
        <Ionicons name="close" size={16} color={colors.textSecondary} />
      </TouchableOpacity>
    </Animated.View>
  );
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) {
    // Return safe fallback if outside provider
    return {
      toast: (msg) => console.log('Toast:', msg),
      success: (msg) => console.log('Success:', msg),
      error: (msg) => console.error('Error:', msg),
      info: (msg) => console.info('Info:', msg),
      warning: (msg) => console.warn('Warning:', msg),
      dismiss: () => {},
    };
  }
  return context;
}

const { width } = Dimensions.get('window');

const styles = StyleSheet.create({
  toastContainer: {
    position: 'absolute',
    top: 10,
    left: 0,
    right: 0,
    zIndex: 9999,
    alignItems: 'center',
    paddingHorizontal: Spacing.four,
    gap: Spacing.two,
  },
  toastCard: {
    width: Math.min(width - 32, 420),
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    marginVertical: 4,
  },
  toastIcon: {
    marginRight: Spacing.three,
  },
  textContainer: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
  },
  description: {
    fontSize: 12,
    lineHeight: 16,
  },
  actionBtn: {
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
  },
  actionText: {
    fontSize: 13,
    fontWeight: '700',
  },
  closeBtn: {
    padding: Spacing.one,
    marginLeft: Spacing.one,
  },
});
