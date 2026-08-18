import * as Location from 'expo-location';

export interface LocationData {
  latitude: number;
  longitude: number;
  formattedAddress: string;
  name?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
  accuracy?: 'precise' | 'approximate' | null;
}

export interface AddressSearchResult {
  id: string;
  title: string;
  subtitle: string;
  latitude: number;
  longitude: number;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
}

export interface PermissionStatus {
  granted: boolean;
  canAskAgain: boolean;
  accuracy: 'precise' | 'approximate' | 'none';
  status: Location.PermissionStatus;
}

export const locationService = {
  /**
   * Request device foreground location permission
   */
  requestLocationPermission: async (): Promise<PermissionStatus> => {
    try {
      const { status, canAskAgain, android } = await Location.requestForegroundPermissionsAsync();
      const granted = status === Location.PermissionStatus.GRANTED;

      let accuracy: 'precise' | 'approximate' | 'none' = 'none';
      if (granted) {
        // Android provides accuracy in android.accuracy
        if (android?.accuracy === 'fine') {
          accuracy = 'precise';
        } else if (android?.accuracy === 'coarse') {
          accuracy = 'approximate';
        } else {
          accuracy = 'precise';
        }
      }

      return {
        granted,
        canAskAgain,
        accuracy,
        status,
      };
    } catch (error) {
      console.error('Error requesting location permission:', error);
      return {
        granted: false,
        canAskAgain: false,
        accuracy: 'none',
        status: Location.PermissionStatus.DENIED,
      };
    }
  },

  /**
   * Check current location permission status without prompting
   */
  checkPermission: async (): Promise<boolean> => {
    try {
      const { status } = await Location.getForegroundPermissionsAsync();
      return status === Location.PermissionStatus.GRANTED;
    } catch (error) {
      console.error('Error checking permission:', error);
      return false;
    }
  },

  /**
   * Get device's current GPS coordinates with accuracy fallback
   */
  getCurrentLocation: async (): Promise<LocationData> => {
    const isEnabled = await Location.hasServicesEnabledAsync().catch(() => true);
    if (!isEnabled) {
      throw new Error('Please turn on location services on your device and try again.');
    }

    let position: Location.LocationObject;
    try {
      // Try high accuracy first (Precise)
      position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
    } catch (err) {
      // Fallback to last known position or lowest accuracy if GPS takes too long
      const lastKnown = await Location.getLastKnownPositionAsync();
      if (lastKnown) {
        position = lastKnown;
      } else {
        position = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Lowest,
        });
      }
    }

    const { latitude, longitude, accuracy } = position.coords;
    const isPrecise = accuracy !== null && accuracy !== undefined ? accuracy < 100 : true;

    // Reverse geocode to get human readable address
    const geocoded = await locationService.reverseGeocode(latitude, longitude);

    return {
      ...geocoded,
      accuracy: isPrecise ? 'precise' : 'approximate',
    };
  },

  /**
   * Convert coordinates into human readable address components
   */
  reverseGeocode: async (latitude: number, longitude: number): Promise<LocationData> => {
    try {
      // 1. Try Expo native reverse geocoding
      const [address] = await Location.reverseGeocodeAsync({ latitude, longitude });

      if (address) {
        const city = address.city || address.subregion || address.district || '';
        const state = address.region || '';
        const postalCode = address.postalCode || '';
        const country = address.country || 'India';
        const name = address.name || address.street || city || 'Current Location';

        // Construct formatted address: "7/8/9, Pratap Chowk, 424311 Dhule, India"
        const addressParts = [
          address.streetNumber,
          address.street,
          address.district || address.subregion,
          postalCode,
          city,
          country,
        ].filter(Boolean);

        const formattedAddress = addressParts.length > 0 ? addressParts.join(', ') : `${city}, ${state}, ${country}`.trim();

        return {
          latitude,
          longitude,
          formattedAddress: formattedAddress || `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`,
          name,
          city,
          state,
          postalCode,
          country,
        };
      }
    } catch (e) {
      console.warn('Expo reverse geocode failed, falling back to OSM Nominatim API:', e);
    }

    // 2. Fallback to OpenStreetMap Nominatim reverse geocode
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&addressdetails=1`,
        {
          headers: {
            'User-Agent': 'Oscpets-Mobile-App/1.0',
          },
        }
      );
      const data = await res.json();
      if (data && data.address) {
        const addr = data.address;
        const city = addr.city || addr.town || addr.village || addr.county || addr.suburb || '';
        const state = addr.state || '';
        const postalCode = addr.postcode || '';
        const country = addr.country || 'India';
        const name = addr.road || addr.suburb || city || 'Selected Location';

        return {
          latitude,
          longitude,
          formattedAddress: data.display_name || `${city}, ${state}, ${country}`,
          name,
          city,
          state,
          postalCode,
          country,
        };
      }
    } catch (err) {
      console.error('Nominatim reverse geocode failed:', err);
    }

    return {
      latitude,
      longitude,
      formattedAddress: `Coordinates (${latitude.toFixed(4)}, ${longitude.toFixed(4)})`,
      name: 'Custom Location',
      city: '',
      state: '',
      postalCode: '',
      country: 'India',
    };
  },

  /**
   * Search for addresses matching query with live geocoding results
   */
  searchAddresses: async (query: string): Promise<AddressSearchResult[]> => {
    if (!query || query.trim().length < 2) {
      return [];
    }

    const cleanQuery = query.trim();

    // 1. Check Google Places API if configured
    const googleApiKey = process.env.EXPO_PUBLIC_GOOGLE_PLACES_API_KEY;
    if (googleApiKey) {
      try {
        const res = await fetch(
          `https://maps.googleapis.com/maps/api/place/autocomplete/json?input=${encodeURIComponent(
            cleanQuery
          )}&types=geocode&components=country:in&key=${googleApiKey}`
        );
        const data = await res.json();
        if (data.status === 'OK' && data.predictions) {
          return data.predictions.map((p: any) => ({
            id: p.place_id,
            title: p.structured_formatting?.main_text || p.description,
            subtitle: p.structured_formatting?.secondary_text || '',
            latitude: 0,
            longitude: 0,
          }));
        }
      } catch (err) {
        console.warn('Google Places autocomplete failed, falling back to OSM:', err);
      }
    }

    // 2. Use OpenStreetMap Nominatim forward search (free, comprehensive, works in India)
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
          cleanQuery
        )}&addressdetails=1&limit=8&countrycodes=in`,
        {
          headers: {
            'User-Agent': 'Oscpets-Mobile-App/1.0',
          },
        }
      );
      const results = await res.json();
      if (Array.isArray(results) && results.length > 0) {
        return results.map((item: any, idx: number) => {
          const addr = item.address || {};
          const city = addr.city || addr.town || addr.village || addr.county || addr.suburb || '';
          const state = addr.state || '';
          const country = addr.country || 'India';
          const title = item.name || addr.road || addr.suburb || city || cleanQuery;

          // Format subtitle: "Dhule, Maharashtra, India"
          const subtitleParts = [city, state, country].filter(
            (p, index, self) => Boolean(p) && self.indexOf(p) === index && p !== title
          );
          const subtitle = subtitleParts.length > 0 ? subtitleParts.join(', ') : item.display_name;

          return {
            id: item.place_id?.toString() || `osm-${idx}`,
            title,
            subtitle,
            latitude: parseFloat(item.lat),
            longitude: parseFloat(item.lon),
            city,
            state,
            postalCode: addr.postcode || '',
            country,
          };
        });
      }
    } catch (err) {
      console.warn('OSM forward search failed, trying Expo geocode fallback:', err);
    }

    // 3. Fallback to Expo native forward geocoding
    try {
      const geocoded = await Location.geocodeAsync(cleanQuery);
      if (geocoded && geocoded.length > 0) {
        const item = geocoded[0];
        const reverse = await locationService.reverseGeocode(item.latitude, item.longitude);
        return [
          {
            id: `expo-${item.latitude}-${item.longitude}`,
            title: reverse.name || cleanQuery,
            subtitle: reverse.formattedAddress,
            latitude: item.latitude,
            longitude: item.longitude,
            city: reverse.city,
            state: reverse.state,
            postalCode: reverse.postalCode,
            country: reverse.country,
          },
        ];
      }
    } catch (e) {
      console.error('All geocoding fallbacks failed:', e);
    }

    return [];
  },

  /**
   * Fetch complete place details by coordinates or place ID
   */
  getPlaceDetails: async (item: AddressSearchResult): Promise<LocationData> => {
    if (item.latitude && item.longitude && item.latitude !== 0 && item.longitude !== 0) {
      return locationService.reverseGeocode(item.latitude, item.longitude);
    }

    // If Google place_id was used
    const googleApiKey = process.env.EXPO_PUBLIC_GOOGLE_PLACES_API_KEY;
    if (googleApiKey && item.id) {
      try {
        const res = await fetch(
          `https://maps.googleapis.com/maps/api/place/details/json?place_id=${item.id}&fields=geometry,formatted_address,address_components,name&key=${googleApiKey}`
        );
        const data = await res.json();
        if (data.status === 'OK' && data.result) {
          const lat = data.result.geometry.location.lat;
          const lng = data.result.geometry.location.lng;
          return {
            latitude: lat,
            longitude: lng,
            formattedAddress: data.result.formatted_address || item.subtitle,
            name: data.result.name || item.title,
            city: item.city || '',
            state: item.state || '',
            postalCode: item.postalCode || '',
            country: item.country || 'India',
          };
        }
      } catch (err) {
        console.error('Google place details failed:', err);
      }
    }

    // Fallback to forward geocoding the full text
    const query = `${item.title}, ${item.subtitle}`;
    const geocoded = await Location.geocodeAsync(query);
    if (geocoded && geocoded.length > 0) {
      return locationService.reverseGeocode(geocoded[0].latitude, geocoded[0].longitude);
    }

    return {
      latitude: item.latitude || 20.9042, // Default fallback to Dhule center
      longitude: item.longitude || 74.7749,
      formattedAddress: item.subtitle ? `${item.title}, ${item.subtitle}` : item.title,
      name: item.title,
      city: item.city || item.title,
      state: item.state || '',
      postalCode: item.postalCode || '',
      country: item.country || 'India',
    };
  },
};
