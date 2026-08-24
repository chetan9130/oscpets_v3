import React from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  StyleProp,
  ViewStyle,
  TextStyle,
  useColorScheme,
} from 'react-native';
import { Colors, Spacing, BorderRadius } from '../../constants/theme';

export interface TableProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  horizontalScroll?: boolean;
}

export function Table({ children, style, horizontalScroll = false }: TableProps) {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  const content = (
    <View
      style={[
        styles.table,
        {
          borderColor: colors.border,
          backgroundColor: colors.backgroundElement,
        },
        style,
      ]}
    >
      {children}
    </View>
  );

  if (horizontalScroll) {
    return (
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {content}
      </ScrollView>
    );
  }

  return content;
}

export interface TableHeaderProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function TableHeader({ children, style }: TableHeaderProps) {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  return (
    <View
      style={[
        styles.tableHeader,
        {
          backgroundColor: colors.backgroundSelected,
          borderBottomColor: colors.border,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export interface TableBodyProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function TableBody({ children, style }: TableBodyProps) {
  return <View style={[styles.tableBody, style]}>{children}</View>;
}

export interface TableRowProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  isLast?: boolean;
}

export function TableRow({ children, style, isLast = false }: TableRowProps) {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  return (
    <View
      style={[
        styles.tableRow,
        !isLast && { borderBottomColor: colors.borderLight, borderBottomWidth: 1 },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export interface TableHeadProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  flex?: number;
}

export function TableHead({
  children,
  style,
  textStyle,
  flex = 1,
}: TableHeadProps) {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  return (
    <View style={[styles.cell, { flex }, style]}>
      {typeof children === 'string' ? (
        <Text style={[styles.headText, { color: colors.textSecondary }, textStyle]}>
          {children}
        </Text>
      ) : (
        children
      )}
    </View>
  );
}

export interface TableCellProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  flex?: number;
}

export function TableCell({
  children,
  style,
  textStyle,
  flex = 1,
}: TableCellProps) {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  return (
    <View style={[styles.cell, { flex }, style]}>
      {typeof children === 'string' || typeof children === 'number' ? (
        <Text style={[styles.cellText, { color: colors.text }, textStyle]}>
          {children}
        </Text>
      ) : (
        children
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  table: {
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    overflow: 'hidden',
    width: '100%',
    marginVertical: Spacing.two,
  },
  tableHeader: {
    flexDirection: 'row',
    borderBottomWidth: 1,
  },
  tableBody: {
    width: '100%',
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cell: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
    justifyContent: 'center',
  },
  headText: {
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  cellText: {
    fontSize: 14,
  },
});
