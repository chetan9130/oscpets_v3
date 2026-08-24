import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StyleProp,
  ViewStyle,
  TextStyle,
  ImageStyle,
  useColorScheme,
} from 'react-native';
import { Image, ImageSource } from 'expo-image';
import { Colors, BorderRadius } from '../../constants/theme';

export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
export type AvatarStatus = 'online' | 'offline' | 'busy' | 'away';

const SIZE_MAP: Record<AvatarSize, number> = {
  xs: 24,
  sm: 32,
  md: 40,
  lg: 56,
  xl: 72,
  '2xl': 96,
};

interface AvatarContextValue {
  size: AvatarSize;
  dimension: number;
}

const AvatarContext = React.createContext<AvatarContextValue>({
  size: 'md',
  dimension: 40,
});

export interface AvatarProps {
  children: React.ReactNode;
  size?: AvatarSize;
  status?: AvatarStatus;
  style?: StyleProp<ViewStyle>;
}

export function Avatar({
  children,
  size = 'md',
  status,
  style,
}: AvatarProps) {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];
  const dimension = SIZE_MAP[size] || 40;

  const getStatusColor = () => {
    switch (status) {
      case 'online':
        return '#10B981';
      case 'busy':
        return '#EF4444';
      case 'away':
        return '#F59E0B';
      case 'offline':
      default:
        return '#94A3B8';
    }
  };

  const statusSize = Math.max(8, Math.round(dimension * 0.25));

  return (
    <AvatarContext.Provider value={{ size, dimension }}>
      <View
        style={[
          styles.container,
          {
            width: dimension,
            height: dimension,
            borderRadius: dimension / 2,
            backgroundColor: colors.borderLight,
          },
          style,
        ]}
      >
        {children}
        {status && (
          <View
            style={[
              styles.statusDot,
              {
                width: statusSize,
                height: statusSize,
                borderRadius: statusSize / 2,
                backgroundColor: getStatusColor(),
                borderColor: colors.backgroundElement,
                bottom: 0,
                right: 0,
              },
            ]}
          />
        )}
      </View>
    </AvatarContext.Provider>
  );
}

export interface AvatarImageProps {
  source: ImageSource | string;
  style?: StyleProp<ImageStyle>;
}

export function AvatarImage({ source, style }: AvatarImageProps) {
  const { dimension } = React.useContext(AvatarContext);
  const [hasError, setHasError] = useState(false);

  if (hasError || !source) {
    return null;
  }

  const imageSource = typeof source === 'string' ? { uri: source } : source;

  return (
    <Image
      source={imageSource}
      onError={() => setHasError(true)}
      style={[
        styles.image,
        {
          width: dimension,
          height: dimension,
          borderRadius: dimension / 2,
        },
        style,
      ]}
      contentFit="cover"
      transition={200}
    />
  );
}

export interface AvatarFallbackProps {
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
}

export function AvatarFallback({
  children,
  style,
  textStyle,
}: AvatarFallbackProps) {
  const { dimension } = React.useContext(AvatarContext);
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  const fontSize = Math.max(10, Math.round(dimension * 0.38));

  return (
    <View
      style={[
        styles.fallback,
        {
          width: dimension,
          height: dimension,
          borderRadius: dimension / 2,
          backgroundColor: colors.paleBlue,
        },
        style,
      ]}
    >
      {typeof children === 'string' ? (
        <Text
          style={[
            styles.fallbackText,
            {
              fontSize,
              color: colors.primary,
            },
            textStyle,
          ]}
        >
          {children}
        </Text>
      ) : (
        children
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    overflow: 'visible',
    justifyContent: 'center',
    alignItems: 'center',
  },
  image: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  fallback: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  fallbackText: {
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  statusDot: {
    position: 'absolute',
    borderWidth: 2,
    zIndex: 2,
  },
});
