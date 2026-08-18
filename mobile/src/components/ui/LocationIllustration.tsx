import React from 'react';
import { View, StyleSheet, Image, Dimensions } from 'react-native';

const { width } = Dimensions.get('window');

interface LocationIllustrationProps {
  size?: number;
}

export const LocationIllustration: React.FC<LocationIllustrationProps> = ({ size = Math.min(width * 0.72, 280) }) => {
  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Image
        source={require('../../../assets/images/Enable Location.jpg')}
        style={[styles.image, { width: size, height: size }]}
        resizeMode="contain"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginVertical: 12,
    borderRadius: 24,
    overflow: 'hidden',
  },
  image: {
    borderRadius: 24,
  },
});
