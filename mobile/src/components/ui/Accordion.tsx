import React, { createContext, useContext, useState } from 'react';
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
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, BorderRadius } from '../../constants/theme';

interface AccordionContextValue {
  expandedItems: string[];
  toggleItem: (value: string) => void;
}

const AccordionContext = createContext<AccordionContextValue>({
  expandedItems: [],
  toggleItem: () => {},
});

export interface AccordionProps {
  type?: 'single' | 'multiple';
  defaultValue?: string | string[];
  value?: string | string[];
  onValueChange?: (value: string | string[]) => void;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function Accordion({
  type = 'single',
  defaultValue,
  value,
  onValueChange,
  children,
  style,
}: AccordionProps) {
  const [internalExpanded, setInternalExpanded] = useState<string[]>(() => {
    if (defaultValue) {
      return Array.isArray(defaultValue) ? defaultValue : [defaultValue];
    }
    return [];
  });

  const expandedItems = value
    ? Array.isArray(value)
      ? value
      : [value]
    : internalExpanded;

  const toggleItem = (itemValue: string) => {
    let next: string[];
    if (type === 'single') {
      next = expandedItems.includes(itemValue) ? [] : [itemValue];
    } else {
      next = expandedItems.includes(itemValue)
        ? expandedItems.filter((i) => i !== itemValue)
        : [...expandedItems, itemValue];
    }

    if (value === undefined) {
      setInternalExpanded(next);
    }

    onValueChange?.(type === 'single' ? next[0] || '' : next);
  };

  return (
    <AccordionContext.Provider value={{ expandedItems, toggleItem }}>
      <View style={[styles.accordionRoot, style]}>{children}</View>
    </AccordionContext.Provider>
  );
}

interface AccordionItemContextValue {
  itemValue: string;
  isExpanded: boolean;
}

const AccordionItemContext = createContext<AccordionItemContextValue>({
  itemValue: '',
  isExpanded: false,
});

export interface AccordionItemProps {
  value: string;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function AccordionItem({ value, children, style }: AccordionItemProps) {
  const { expandedItems } = useContext(AccordionContext);
  const isExpanded = expandedItems.includes(value);
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  return (
    <AccordionItemContext.Provider value={{ itemValue: value, isExpanded }}>
      <View
        style={[
          styles.accordionItem,
          {
            borderColor: colors.borderLight,
            backgroundColor: colors.backgroundElement,
          },
          style,
        ]}
      >
        {children}
      </View>
    </AccordionItemContext.Provider>
  );
}

export interface AccordionTriggerProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
}

export function AccordionTrigger({
  children,
  style,
  textStyle,
}: AccordionTriggerProps) {
  const { toggleItem } = useContext(AccordionContext);
  const { itemValue, isExpanded } = useContext(AccordionItemContext);
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  return (
    <TouchableOpacity
      onPress={() => toggleItem(itemValue)}
      activeOpacity={0.7}
      style={[styles.accordionTrigger, style]}
    >
      {typeof children === 'string' ? (
        <Text style={[styles.triggerText, { color: colors.text }, textStyle]}>
          {children}
        </Text>
      ) : (
        <View style={styles.customTrigger}>{children}</View>
      )}
      <Ionicons
        name={isExpanded ? 'chevron-up' : 'chevron-down'}
        size={18}
        color={colors.textSecondary}
      />
    </TouchableOpacity>
  );
}

export interface AccordionContentProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function AccordionContent({ children, style }: AccordionContentProps) {
  const { isExpanded } = useContext(AccordionItemContext);

  if (!isExpanded) {
    return null;
  }

  return <View style={[styles.accordionContent, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  accordionRoot: {
    width: '100%',
    gap: Spacing.two,
  },
  accordionItem: {
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    overflow: 'hidden',
  },
  accordionTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
  },
  triggerText: {
    fontSize: 15,
    fontWeight: '600',
    flex: 1,
    marginRight: Spacing.two,
  },
  customTrigger: {
    flex: 1,
    marginRight: Spacing.two,
  },
  accordionContent: {
    paddingHorizontal: Spacing.four,
    paddingBottom: Spacing.four,
    paddingTop: 0,
  },
});
