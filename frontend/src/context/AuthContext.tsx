import React, { createContext, useContext, useState, useEffect } from "react";
import axios from "../lib/axios";
import { initWebPushNotifications, unregisterDeviceTokenFromBackend } from "../firebase/messaging";

export type UserRole = "user" | "vendor" | "vet" | "delivery" | "agent" | "admin";

export interface UserProfile {
  _id: string;
  firstName: string;
  lastName?: string;
  email: string;
  phone?: string;
  role: UserRole;
  verified?: boolean;
  isSeller?: boolean;
  sellerDetails?: any;
}

interface AuthContextType {
  user: UserProfile | null;
  token: string | null;
  role: UserRole | null;
  isAuthenticated: boolean;
  loading: boolean;
  login: (token: string, userData: UserProfile, role?: UserRole) => void;
  logout: () => void;
  updateUser: (userData: Partial<UserProfile>) => void;
  getDashboardRoute: (role?: UserRole | null) => string;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [role, setRole] = useState<UserRole | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Helper to map roles to dashboard paths
  const getDashboardRoute = (userRole?: UserRole | null): string => {
    const currentRole = userRole || role || user?.role;
    switch (currentRole) {
      case "admin":
        return "/admin/dashboard";
      case "vendor":
        return "/vendor/dashboard";
      case "vet":
        return "/vet/dashboard";
      case "agent":
        return "/agent/dashboard";
      case "delivery":
        return "/delivery/dashboard";
      case "user":
      default:
        return "/userprofile";
    }
  };

  // Initialize Auth state from localStorage
  useEffect(() => {
    const initAuth = () => {
      try {
        const storedToken = localStorage.getItem("osc_token");
        const storedUser = localStorage.getItem("osc_user");
        const storedRole = localStorage.getItem("osc_role") as UserRole | null;

        if (storedToken && storedUser) {
          const parsedUser = JSON.parse(storedUser);
          setToken(storedToken);
          setUser(parsedUser);
          setRole(storedRole || parsedUser.role || "user");

          // Set default Axios header
          axios.defaults.headers.common["Authorization"] = `Bearer ${storedToken}`;

          // Initialize Web Push Notifications
          setTimeout(() => {
            initWebPushNotifications().catch(() => {});
          }, 1500);
        }
      } catch (err) {
        console.error("Failed to restore auth state:", err);
        localStorage.removeItem("osc_token");
        localStorage.removeItem("osc_user");
        localStorage.removeItem("osc_role");
      } finally {
        setLoading(false);
      }
    };

    initAuth();
  }, []);

  // Axios 401 Interceptor for automatic session expiration handling
  useEffect(() => {
    const interceptor = axios.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          // Token expired or invalid
          logout();
        }
        return Promise.reject(error);
      }
    );

    return () => {
      axios.interceptors.response.eject(interceptor);
    };
  }, []);

  const login = (newToken: string, userData: UserProfile, explicitRole?: UserRole) => {
    const activeRole = explicitRole || userData.role || "user";
    setToken(newToken);
    setUser(userData);
    setRole(activeRole);

    localStorage.setItem("osc_token", newToken);
    localStorage.setItem("token", newToken);
    localStorage.setItem("osc_user", JSON.stringify(userData));
    localStorage.setItem("user", JSON.stringify(userData));
    localStorage.setItem("osc_role", activeRole);
    localStorage.setItem("role", activeRole);

    localStorage.setItem(activeRole, JSON.stringify(userData));

    axios.defaults.headers.common["Authorization"] = `Bearer ${newToken}`;

    // Initialize Web Push Notifications
    setTimeout(() => {
      initWebPushNotifications().catch(() => {});
    }, 1000);
  };

  const logout = () => {
    const savedFcmToken = localStorage.getItem("oscpets_fcm_token");
    if (savedFcmToken) {
      unregisterDeviceTokenFromBackend(savedFcmToken).catch(() => {});
      localStorage.removeItem("oscpets_fcm_token");
    }

    setUser(null);
    setToken(null);
    setRole(null);

    localStorage.removeItem("osc_token");
    localStorage.removeItem("token");
    localStorage.removeItem("osc_user");
    localStorage.removeItem("user");
    localStorage.removeItem("osc_role");
    localStorage.removeItem("role");
    localStorage.removeItem("admin");
    localStorage.removeItem("vet");
    localStorage.removeItem("vendor");
    localStorage.removeItem("agent");
    localStorage.removeItem("delivery");

    delete axios.defaults.headers.common["Authorization"];
  };

  const updateUser = (updatedFields: Partial<UserProfile>) => {
    if (!user) return;
    const newProfile = { ...user, ...updatedFields };
    setUser(newProfile);
    localStorage.setItem("osc_user", JSON.stringify(newProfile));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        role,
        isAuthenticated: !!token && !!user,
        loading,
        login,
        logout,
        updateUser,
        getDashboardRoute,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    let localUser: UserProfile | null = null;
    let localToken: string | null = null;
    try {
      const storedUser = localStorage.getItem("osc_user") || localStorage.getItem("user");
      const storedToken = localStorage.getItem("osc_token") || localStorage.getItem("token");
      if (storedUser) localUser = JSON.parse(storedUser);
      if (storedToken) localToken = storedToken;
    } catch (e) {
      // ignore
    }

    return {
      user: localUser,
      token: localToken,
      role: localUser?.role || null,
      isAuthenticated: !!localToken && !!localUser,
      loading: false,
      login: () => {},
      logout: () => {},
      updateUser: () => {},
      getDashboardRoute: () => "/userprofile",
    };
  }
  return context;
};
