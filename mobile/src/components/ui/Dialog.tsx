import React, { createContext, useContext } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
  StyleProp,
  ViewStyle,
  TextStyle,
  useColorScheme,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, BorderRadius, Shadows } from '../../constants/theme';

interface DialogContextValue {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const DialogContext = createContext<DialogContextValue>({
  open: false,
  onOpenChange: () => {},
});

export interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: React.ReactNode;
}

export function Dialog({ open, onOpenChange, children }: DialogProps) {
  return (
    <DialogContext.Provider value={{ open, onOpenChange }}>
      {children}
    </DialogContext.Provider>
  );
}

export interface DialogContentProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  showCloseButton?: boolean;
  dismissOnBackdropPress?: boolean;
}

export function DialogContent({
  children,
  style,
  showCloseButton = true,
  dismissOnBackdropPress = true,
}: DialogContentProps) {
  const { open, onOpenChange } = useContext(DialogContext);
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  return (
    <Modal
      visible={open}
      transparent
      animationType="fade"
      onRequestClose={() => onOpenChange(false)}
      statusBarTranslucent
    >
      <TouchableWithoutFeedback
        onPress={() => {
          if (dismissOnBackdropPress) {
            onOpenChange(false);
          }
        }}
      >
        <View style={styles.backdrop}>
          <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
            <View
              style={[
                styles.modalCard,
                {
                  backgroundColor: colors.backgroundElement,
                  borderColor: colors.borderLight,
                },
                Shadows.lg,
                style,
              ]}
            >
              {showCloseButton && (
                <TouchableOpacity
                  onPress={() => onOpenChange(false)}
                  hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                  style={styles.closeButton}
                >
                  <Ionicons name="close" size={20} color={colors.textSecondary} />
                </TouchableOpacity>
              )}
              <ScrollView
                bounces={false}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
              >
                {children}
              </ScrollView>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

export interface DialogHeaderProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function DialogHeader({ children, style }: DialogHeaderProps) {
  return <View style={[styles.dialogHeader, style]}>{children}</View>;
}

export interface DialogTitleProps {
  children: React.ReactNode;
  style?: StyleProp<TextStyle>;
}

export function DialogTitle({ children, style }: DialogTitleProps) {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  return (
    <Text style={[styles.dialogTitle, { color: colors.text }, style]}>
      {children}
    </Text>
  );
}

export interface DialogDescriptionProps {
  children: React.ReactNode;
  style?: StyleProp<TextStyle>;
}

export function DialogDescription({ children, style }: DialogDescriptionProps) {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  return (
    <Text style={[styles.dialogDescription, { color: colors.textSecondary }, style]}>
      {children}
    </Text>
  );
}

export interface DialogFooterProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function DialogFooter({ children, style }: DialogFooterProps) {
  return <View style={[styles.dialogFooter, style]}>{children}</View>;
}

export interface DialogCloseProps {
  children: React.ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

export function DialogClose({ children, onPress, style }: DialogCloseProps) {
  const { onOpenChange } = useContext(DialogContext);

  return (
    <TouchableOpacity
      onPress={() => {
        onPress?.();
        onOpenChange(false);
      }}
      style={style}
      activeOpacity={0.8}
    >
      {children}
    </TouchableOpacity>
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
  modalCard: {
    width: '100%',
    maxWidth: 420,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
    maxHeight: '85%',
  },
  scrollContent: {
    padding: Spacing.five,
  },
  closeButton: {
    position: 'absolute',
    top: Spacing.three,
    right: Spacing.three,
    zIndex: 10,
    padding: Spacing.one,
  },
  dialogHeader: {
    marginBottom: Spacing.three,
    gap: Spacing.one,
    paddingRight: Spacing.four,
  },
  dialogTitle: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  dialogDescription: {
    fontSize: 14,
    lineHeight: 20,
  },
  dialogFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: Spacing.two,
    marginTop: Spacing.four,
  },
});
