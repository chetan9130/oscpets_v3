import React from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';

interface BrandHeaderProps {
  size?: 'small' | 'medium' | 'large';
  light?: boolean;
}

export const BrandHeader: React.FC<BrandHeaderProps> = ({ size = 'medium', light = true }) => {
  const isLarge = size === 'large';
  const badgeSize = isLarge ? 120 : size === 'medium' ? 100 : 70;

  return (
    <View style={styles.container}>
      {/* Circular Badge with Hand & Paw High-Five */}
      <View style={[styles.badgeOuter, { width: badgeSize, height: badgeSize, borderRadius: badgeSize / 2 }]}>
        <View style={[styles.badgeInner, { width: badgeSize - 8, height: badgeSize - 8, borderRadius: (badgeSize - 8) / 2 }]}>
          <Image
            source={require('../../../assets/images/logo-glow.png')}
            style={{ width: badgeSize * 0.75, height: badgeSize * 0.75 }}
            resizeMode="contain"
          />
        </View>
      </View>

      {/* Brand Title: OSCPETS */}
      <View style={styles.titleRow}>
        <MaterialCommunityIcons name="paw" size={isLarge ? 30 : 26} color="#FFFFFF" style={styles.pawIcon} />
        <Text style={[styles.brandTitle, isLarge && styles.brandTitleLarge]}>SCPETS</Text>
      </View>

      {/* Tagline */}
      <Text style={styles.tagline}>ONE STEP CARE FOR PETS</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  badgeOuter: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderWidth: 4,
    borderColor: '#387CF6',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
    marginBottom: 14,
  },
  badgeInner: {
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pawIcon: {
    marginRight: -2,
  },
  brandTitle: {
    fontSize: 32,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 2,
  },
  brandTitleLarge: {
    fontSize: 40,
    letterSpacing: 2.5,
  },
  tagline: {
    fontSize: 11,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.92)',
    letterSpacing: 2.5,
    marginTop: 4,
  },
});
