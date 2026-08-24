import React from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
  StyleProp,
  ViewStyle,
  useColorScheme,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, BorderRadius, Shadows } from '../../constants/theme';
import { Button } from './Button';

export interface AlertDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  cancelText?: string;
  confirmText?: string;
  onCancel?: () => void;
  onConfirm: () => void;
  variant?: 'default' | 'destructive' | 'warning' | 'info';
  isLoading?: boolean;
  icon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function AlertDialog({
  open,
  onOpenChange,
  title,
  description,
  cancelText = 'Cancel',
  confirmText = 'Continue',
  onCancel,
  onConfirm,
  variant = 'default',
  isLoading = false,
  icon,
  style,
}: AlertDialogProps) {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  const handleCancel = () => {
    onCancel?.();
    onOpenChange(false);
  };

  const handleConfirm = () => {
    onConfirm();
  };

  const getHeaderIcon = () => {
    if (icon) return icon;
    if (variant === 'destructive') {
      return (
        <View style={[styles.iconBadge, { backgroundColor: '#FEE2E2' }]}>
          <Ionicons name="trash-outline" size={24} color={colors.danger} />
        </View>
      );
    }
    if (variant === 'warning') {
      return (
        <View style={[styles.iconBadge, { backgroundColor: '#FEF3C7' }]}>
          <Ionicons name="alert-circle-outline" size={24} color="#D97706" />
        </View>
      );
    }
    return (
      <View style={[styles.iconBadge, { backgroundColor: colors.paleBlue }]}>
        <Ionicons name="information-circle-outline" size={24} color={colors.primary} />
      </View>
    );
  };

  return (
    <Modal
      visible={open}
      transparent
      animationType="fade"
      onRequestClose={handleCancel}
      statusBarTranslucent
    >
      <TouchableWithoutFeedback onPress={handleCancel}>
        <View style={styles.backdrop}>
          <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
            <View
              style={[
                styles.card,
                {
                  backgroundColor: colors.backgroundElement,
                  borderColor: colors.borderLight,
                },
                Shadows.lg,
                style,
              ]}
            >
              <View style={styles.header}>
                {getHeaderIcon()}
                <View style={styles.headerText}>
                  <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
                  {description && (
                    <Text style={[styles.description, { color: colors.textSecondary }]}>
                      {description}
                    </Text>
                  )}
                </View>
              </View>

              <View style={styles.footer}>
                <Button
                  title={cancelText}
                  variant="outline"
                  size="sm"
                  onPress={handleCancel}
                  disabled={isLoading}
                  style={styles.actionBtn}
                />
                <Button
                  title={confirmText}
                  variant={variant === 'destructive' ? 'danger' : 'primary'}
                  size="sm"
                  onPress={handleConfirm}
                  isLoading={isLoading}
                  style={styles.actionBtn}
                />
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.four,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    borderRadius: BorderRadius.lg,
    padding: Spacing.four,
    borderWidth: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.three,
    marginBottom: Spacing.four,
  },
  iconBadge: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.full,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerText: {
    flex: 1,
    gap: Spacing.one,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  description: {
    fontSize: 13,
    lineHeight: 18,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: Spacing.two,
  },
  actionBtn: {
    flex: 1,
  },
});
