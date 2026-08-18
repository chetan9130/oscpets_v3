import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { locationService, AddressSearchResult } from '../../services/location.service';

export default function YourLocationSearchScreen() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<AddressSearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Debounced live search
  const handleQueryChange = (text: string) => {
    setQuery(text);
    setError(null);

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    if (!text || text.trim().length < 2) {
      setResults([]);
      setHasSearched(false);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    debounceTimerRef.current = setTimeout(async () => {
      try {
        const searchResults = await locationService.searchAddresses(text);
        setResults(searchResults);
        setHasSearched(true);
      } catch (err: any) {
        console.error('Search error:', err);
        setError('Unable to search locations. Please check your connection.');
        setResults([]);
      } finally {
        setIsLoading(false);
      }
    }, 350);
  };

  const handleClear = () => {
    setQuery('');
    setResults([]);
    setHasSearched(false);
    setError(null);
  };

  const handleSelectLocation = async (item: AddressSearchResult) => {
    setIsLoading(true);
    try {
      const details = await locationService.getPlaceDetails(item);
      router.push({
        pathname: '/location/info' as any,
        params: {
          lat: details.latitude.toString(),
          lng: details.longitude.toString(),
          address: details.formattedAddress,
          city: details.city || item.title,
          state: details.state || '',
          country: details.country || 'India',
          postalCode: details.postalCode || '',
          name: details.name || item.title,
          accuracy: 'precise',
        },
      });
    } catch (e) {
      console.error('Error selecting location:', e);
      // Fallback with current item coords
      router.push({
        pathname: '/location/info' as any,
        params: {
          lat: (item.latitude || 20.9042).toString(),
          lng: (item.longitude || 74.7749).toString(),
          address: item.subtitle ? `${item.title}, ${item.subtitle}` : item.title,
          city: item.city || item.title,
          state: item.state || '',
          country: item.country || 'India',
          postalCode: item.postalCode || '',
          name: item.title,
          accuracy: 'precise',
        },
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.container}
      >
        {/* Header Bar */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <Ionicons name="chevron-back" size={26} color="#0F172A" />
          </TouchableOpacity>

          <Text style={styles.headerTitle}>Your Location</Text>
          <View style={{ width: 40 }} />
        </View>

        <View style={styles.headerDivider} />

        {/* Content Container */}
        <View style={styles.content}>
          {/* Search Input Box */}
          <View style={styles.searchBox}>
            <Ionicons name="search-outline" size={20} color="#64748B" style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search a new address"
              placeholderTextColor="#94A3B8"
              value={query}
              onChangeText={handleQueryChange}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
              autoFocus
            />
            {query.length > 0 && (
              <TouchableOpacity onPress={handleClear} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Ionicons name="close-circle" size={20} color="#94A3B8" />
              </TouchableOpacity>
            )}
          </View>

          {/* Loading Indicator */}
          {isLoading && (
            <View style={styles.centerContainer}>
              <ActivityIndicator size="small" color="#2167F3" />
              <Text style={styles.loadingText}>Searching addresses...</Text>
            </View>
          )}

          {/* Error State */}
          {error && !isLoading && (
            <View style={styles.centerContainer}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          {/* Initial State with Artwork */}
          {!isLoading && !error && !hasSearched && query.length === 0 && (
            <View style={styles.initialCenterContainer}>
              <Image
                source={require('../../../assets/images/Good doggy-rafiki.png')}
                style={styles.initialArtwork}
                resizeMode="contain"
              />
              <Text style={styles.initialTitle}>Locate Your Pet Care Zone</Text>
              <Text style={styles.initialSubtitle}>
                Search your address, area, or city to find nearby verified vets and instant doorstep pet delivery.
              </Text>
            </View>
          )}

          {/* Empty State */}
          {!isLoading && !error && hasSearched && results.length === 0 && (
            <View style={styles.centerContainer}>
              <Ionicons name="location-outline" size={48} color="#CBD5E1" />
              <Text style={styles.emptyTitle}>No locations found</Text>
              <Text style={styles.emptySubtitle}>Try searching with a city, area, or pin code</Text>
            </View>
          )}

          {/* Results List */}
          <FlatList
            data={results}
            keyExtractor={(item) => item.id}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.resultItem}
                onPress={() => handleSelectLocation(item)}
                activeOpacity={0.7}
              >
                <View style={styles.iconColumn}>
                  <MaterialIcons name="location-on" size={26} color="#2167F3" />
                </View>

                <View style={styles.textColumn}>
                  <Text style={styles.resultTitle} numberOfLines={1}>
                    {item.title}
                  </Text>
                  <Text style={styles.resultSubtitle} numberOfLines={2}>
                    {item.subtitle}
                  </Text>
                </View>
              </TouchableOpacity>
            )}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.3,
  },
  headerDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    borderWidth: 1.2,
    borderColor: '#E2E8F0',
    paddingHorizontal: 14,
    height: 52,
    marginBottom: 16,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#0F172A',
    fontWeight: '500',
  },
  listContent: {
    paddingBottom: 24,
  },
  resultItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 14,
  },
  iconColumn: {
    width: 36,
    paddingTop: 2,
  },
  textColumn: {
    flex: 1,
    paddingLeft: 4,
  },
  resultTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 4,
  },
  resultSubtitle: {
    fontSize: 14,
    color: '#64748B',
    lineHeight: 20,
  },
  separator: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginLeft: 36,
  },
  centerContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 14,
    color: '#64748B',
    fontWeight: '500',
  },
  errorText: {
    fontSize: 14,
    color: '#EF4444',
    textAlign: 'center',
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#334155',
    marginTop: 12,
  },
  emptySubtitle: {
    fontSize: 13,
    color: '#94A3B8',
    marginTop: 4,
  },
  initialCenterContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
    paddingHorizontal: 20,
  },
  initialArtwork: {
    width: 200,
    height: 160,
    marginBottom: 16,
  },
  initialTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    textAlign: 'center',
    marginBottom: 6,
  },
  initialSubtitle: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 19,
  },
});
