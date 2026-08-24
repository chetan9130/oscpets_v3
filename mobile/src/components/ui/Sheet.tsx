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
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, BorderRadius, Shadows } from '../../constants/theme';

interface SheetContextValue {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const SheetContext = createContext<SheetContextValue>({
  open: false,
  onOpenChange: () => {},
});

export interface SheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: React.ReactNode;
}

export function Sheet({ open, onOpenChange, children }: SheetProps) {
  return (
    <SheetContext.Provider value={{ open, onOpenChange }}>
      {children}
    </SheetContext.Provider>
  );
}

export interface SheetContentProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  showCloseButton?: boolean;
  showHandle?: boolean;
  maxHeight?: number | string;
}

export function SheetContent({
  children,
  style,
  showCloseButton = true,
  showHandle = true,
  maxHeight = '85%',
}: SheetContentProps) {
  const { open, onOpenChange } = useContext(SheetContext);
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  return (
    <Modal
      visible={open}
      transparent
      animationType="slide"
      onRequestClose={() => onOpenChange(false)}
      statusBarTranslucent
    >
      <TouchableWithoutFeedback onPress={() => onOpenChange(false)}>
        <View style={styles.backdrop}>
          <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
            <View
              style={[
                styles.sheetContainer,
                {
                  backgroundColor: colors.backgroundElement,
                  borderColor: colors.borderLight,
                  maxHeight: maxHeight as any,
                },
                Shadows.lg,
                style,
              ]}
            >
              {showHandle && (
                <View style={styles.handleWrapper}>
                  <View
                    style={[
                      styles.handlePill,
                      { backgroundColor: colors.border },
                    ]}
                  />
                </View>
              )}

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
                <SafeAreaView />
              </ScrollView>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

export interface SheetHeaderProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function SheetHeader({ children, style }: SheetHeaderProps) {
  return <View style={[styles.sheetHeader, style]}>{children}</View>;
}

export interface SheetTitleProps {
  children: React.ReactNode;
  style?: StyleProp<TextStyle>;
}

export function SheetTitle({ children, style }: SheetTitleProps) {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  return (
    <Text style={[styles.sheetTitle, { color: colors.text }, style]}>
      {children}
    </Text>
  );
}

export interface SheetDescriptionProps {
  children: React.ReactNode;
  style?: StyleProp<TextStyle>;
}

export function SheetDescription({ children, style }: SheetDescriptionProps) {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  return (
    <Text style={[styles.sheetDescription, { color: colors.textSecondary }, style]}>
      {children}
    </Text>
  );
}

export interface SheetFooterProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function SheetFooter({ children, style }: SheetFooterProps) {
  return <View style={[styles.sheetFooter, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    width: '100%',
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  handleWrapper: {
    alignItems: 'center',
    paddingTop: Spacing.two,
    paddingBottom: Spacing.one,
  },
  handlePill: {
    width: 40,
    height: 4,
    borderRadius: 2,
  },
  closeButton: {
    position: 'absolute',
    top: Spacing.three,
    right: Spacing.three,
    zIndex: 10,
    padding: Spacing.one,
  },
  scrollContent: {
    paddingHorizontal: Spacing.five,
    paddingBottom: Spacing.four,
    paddingTop: Spacing.two,
  },
  sheetHeader: {
    marginBottom: Spacing.three,
    gap: Spacing.one,
    paddingRight: Spacing.four,
  },
  sheetTitle: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  sheetDescription: {
    fontSize: 14,
    lineHeight: 20,
  },
  sheetFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: Spacing.two,
    marginTop: Spacing.four,
  },
});
