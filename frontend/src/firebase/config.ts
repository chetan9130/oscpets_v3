import { initializeApp, getApps, getApp } from "firebase/app";
import { getMessaging, isSupported } from "firebase/messaging";

// Client-safe Firebase Web App configuration
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyDummyKeyForDevelopmentPlaceholder",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "oscpets-bd8ae.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "oscpets-bd8ae",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "oscpets-bd8ae.appspot.com",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "1032483120194",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:1032483120194:web:e05085d7b56184511ba90f",
};

// Initialize Firebase App instance
export const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

// Helper to safely get FCM Messaging instance
export const getFirebaseMessaging = async () => {
  try {
    const supported = await isSupported();
    if (supported && typeof window !== "undefined") {
      return getMessaging(app);
    }
  } catch (err) {
    console.warn("Firebase Messaging not supported in this browser environment:", err);
  }
  return null;
};
