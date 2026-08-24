import React, { createContext, useContext } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  StyleProp,
  ViewStyle,
  TextStyle,
  useColorScheme,
} from 'react-native';
import { Colors, Spacing, BorderRadius, Shadows } from '../../constants/theme';

interface TabsContextValue {
  value: string;
  onValueChange: (value: string) => void;
}

const TabsContext = createContext<TabsContextValue>({
  value: '',
  onValueChange: () => {},
});

export interface TabsProps {
  value: string;
  onValueChange: (value: string) => void;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function Tabs({ value, onValueChange, children, style }: TabsProps) {
  return (
    <TabsContext.Provider value={{ value, onValueChange }}>
      <View style={[styles.tabsRoot, style]}>{children}</View>
    </TabsContext.Provider>
  );
}

export interface TabsListProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  variant?: 'pill' | 'underline' | 'segmented';
}

export function TabsList({ children, style }: TabsListProps) {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  return (
    <View
      style={[
        styles.tabsList,
        {
          backgroundColor: colors.backgroundSelected,
          borderColor: colors.borderLight,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export interface TabsTriggerProps {
  value: string;
  children: React.ReactNode;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  disabled?: boolean;
}

export function TabsTrigger({
  value,
  children,
  icon,
  badge,
  style,
  textStyle,
  disabled = false,
}: TabsTriggerProps) {
  const { value: activeValue, onValueChange } = useContext(TabsContext);
  const isActive = activeValue === value;
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  return (
    <TouchableOpacity
      onPress={() => onValueChange(value)}
      disabled={disabled}
      activeOpacity={0.7}
      style={[
        styles.tabsTrigger,
        isActive && [
          styles.tabsTriggerActive,
          {
            backgroundColor: colors.backgroundElement,
            ...Shadows.sm,
          },
        ],
        disabled && styles.disabledTrigger,
        style,
      ]}
    >
      {icon && <View style={styles.iconContainer}>{icon}</View>}
      {typeof children === 'string' ? (
        <Text
          style={[
            styles.triggerText,
            {
              color: isActive ? colors.primary : colors.textSecondary,
              fontWeight: isActive ? '700' : '500',
            },
            textStyle,
          ]}
        >
          {children}
        </Text>
      ) : (
        children
      )}
      {badge && <View style={styles.badgeContainer}>{badge}</View>}
    </TouchableOpacity>
  );
}

export interface TabsContentProps {
  value: string;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function TabsContent({ value, children, style }: TabsContentProps) {
  const { value: activeValue } = useContext(TabsContext);

  if (activeValue !== value) {
    return null;
  }

  return <View style={[styles.tabsContent, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  tabsRoot: {
    width: '100%',
  },
  tabsList: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.one,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
  },
  tabsTrigger: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: BorderRadius.md,
  },
  tabsTriggerActive: {
    borderRadius: BorderRadius.md,
  },
  triggerText: {
    fontSize: 14,
  },
  iconContainer: {
    marginRight: Spacing.one + 2,
  },
  badgeContainer: {
    marginLeft: Spacing.one + 2,
  },
  disabledTrigger: {
    opacity: 0.4,
  },
  tabsContent: {
    paddingTop: Spacing.three,
    width: '100%',
  },
});
