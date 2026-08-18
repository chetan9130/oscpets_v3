import { create } from 'zustand';
import { storage } from '../utils/storage';
import { LocationData } from '../services/location.service';

interface LocationState {
  location: LocationData | null;
  hasLocation: boolean;
  isLoading: boolean;
  setLocation: (location: LocationData) => Promise<void>;
  clearLocation: () => Promise<void>;
  loadStoredLocation: () => Promise<void>;
}

const STORAGE_KEY = 'oscpets_saved_location';

export const useLocationStore = create<LocationState>((set) => ({
  location: null,
  hasLocation: false,
  isLoading: true,

  setLocation: async (location: LocationData) => {
    try {
      await storage.setItem(STORAGE_KEY, JSON.stringify(location));
      set({ location, hasLocation: true, isLoading: false });
    } catch (error) {
      console.error('Error saving location to storage:', error);
      set({ location, hasLocation: true, isLoading: false });
    }
  },

  clearLocation: async () => {
    try {
      await storage.deleteItem(STORAGE_KEY);
      set({ location: null, hasLocation: false, isLoading: false });
    } catch (error) {
      console.error('Error clearing location from storage:', error);
      set({ location: null, hasLocation: false, isLoading: false });
    }
  },

  loadStoredLocation: async () => {
    set({ isLoading: true });
    try {
      const stored = await storage.getItem(STORAGE_KEY);
      if (stored) {
        const location = JSON.parse(stored) as LocationData;
        set({ location, hasLocation: true, isLoading: false });
      } else {
        set({ location: null, hasLocation: false, isLoading: false });
      }
    } catch (error) {
      console.error('Error loading stored location:', error);
      set({ location: null, hasLocation: false, isLoading: false });
    }
  },
}));
