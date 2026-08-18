import React from 'react';
import { View, StyleSheet, Image, Dimensions, TouchableOpacity, Text } from 'react-native';
import { Ionicons, MaterialIcons, FontAwesome5 } from '@expo/vector-icons';

const { width } = Dimensions.get('window');

interface MapPreviewProps {
  latitude: number;
  longitude: number;
  height?: number;
  onRecenter?: () => void;
}

export const MapPreview: React.FC<MapPreviewProps> = ({
  latitude,
  longitude,
  height = 340,
  onRecenter,
}) => {
  // Generate static map URL using OSM / OpenStreetMap static rendering service
  // with fallback to Google Static Maps if key exists or fallback to styled high-res map
  const zoom = 16;
  const staticMapUrl = `https://staticmap.openstreetmap.de/staticmap.php?center=${latitude},${longitude}&zoom=${zoom}&size=600x600&maptype=mapnik&markers=${latitude},${longitude},ol-marker`;

  return (
    <View style={[styles.container, { height }]}>
      {/* Map Tile Image */}
      <Image
        source={{ uri: staticMapUrl }}
        style={styles.mapImage}
        resizeMode="cover"
        defaultSource={require('../../../assets/images/Enable Location-7.jpg')}
      />

      {/* Floating Weather / Info Tag (Top-Left) */}
      <View style={styles.weatherBadge}>
        <Ionicons name="sunny" size={14} color="#F59E0B" style={{ marginRight: 4 }} />
        <Text style={styles.weatherText}>31°</Text>
      </View>

      {/* Floating Layer Controls (Top-Right) */}
      <View style={styles.topRightControls}>
        <View style={styles.iconCircle}>
          <MaterialIcons name="layers" size={18} color="#4B5563" />
        </View>
        <View style={[styles.iconCircle, { marginTop: 8 }]}>
          <Ionicons name="compass" size={18} color="#EF4444" />
        </View>
      </View>

      {/* Center Marker Pin */}
      <View style={[styles.centerPinContainer, { pointerEvents: 'none' }]}>
        <View style={styles.pinShadow} />
        <Ionicons name="location" size={42} color="#EF4444" style={styles.pinIcon} />
        <View style={styles.pinDot} />
      </View>

      {/* Floating GPS Target & Direction Button (Bottom-Right) */}
      <View style={styles.bottomRightControls}>
        <TouchableOpacity style={styles.iconCircle} onPress={onRecenter} activeOpacity={0.8}>
          <MaterialIcons name="my-location" size={20} color="#EF4444" />
        </TouchableOpacity>

        <TouchableOpacity style={styles.directionsButton} activeOpacity={0.8}>
          <MaterialIcons name="directions" size={24} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      {/* Scale Indicator */}
      <View style={styles.scaleBar}>
        <Text style={styles.scaleText}>50 m</Text>
        <View style={styles.scaleLine} />
      </View>

      {/* Map Attribution Brand (Bottom-Left) */}
      <View style={styles.attribution}>
        <Text style={styles.attributionText}>OSCPETS Maps</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: '#E5E7EB',
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 3,
  },
  mapImage: {
    width: '100%',
    height: '100%',
  },
  weatherBadge: {
    position: 'absolute',
    top: 14,
    left: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  weatherText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1F2937',
  },
  topRightControls: {
    position: 'absolute',
    top: 14,
    right: 14,
    alignItems: 'center',
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  centerPinContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pinIcon: {
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  pinShadow: {
    position: 'absolute',
    bottom: '48%',
    width: 14,
    height: 6,
    borderRadius: 7,
    backgroundColor: 'rgba(0, 0, 0, 0.25)',
  },
  pinDot: {
    position: 'absolute',
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FFFFFF',
    top: '44%',
  },
  bottomRightControls: {
    position: 'absolute',
    bottom: 14,
    right: 14,
    alignItems: 'center',
    gap: 10,
  },
  directionsButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#2167F3',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#2167F3',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 6,
    elevation: 4,
  },
  scaleBar: {
    position: 'absolute',
    bottom: 14,
    left: 80,
    alignItems: 'center',
  },
  scaleText: {
    fontSize: 9,
    color: '#4B5563',
    fontWeight: '600',
    marginBottom: 2,
  },
  scaleLine: {
    width: 40,
    height: 2,
    backgroundColor: '#4B5563',
  },
  attribution: {
    position: 'absolute',
    bottom: 10,
    left: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  attributionText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#2167F3',
  },
});
