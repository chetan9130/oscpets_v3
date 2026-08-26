import { useEffect, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { io, Socket } from "socket.io-client";
import { toast } from "sonner";
import axios from "../lib/axios";
import { API_URL } from "../lib/utils";
import { useAuth } from "../context/AuthContext";

export interface NotificationItem {
  _id: string;
  recipient: string;
  recipientRole?: string;
  type: string;
  category: "order" | "appointment" | "meeting" | "consultation" | "adoption" | "breeding" | "message" | "prescription" | "payment" | "system" | "vendor" | "delivery";
  title: string;
  message: string;
  referenceId?: string | null;
  referenceType?: string | null;
  metadata?: Record<string, any>;
  isRead: boolean;
  priority: "low" | "normal" | "high" | "urgent";
  createdAt: string;
}

export interface NotificationPreferences {
  orderNotifications?: boolean;
  appointmentNotifications?: boolean;
  meetingReminders?: boolean;
  messageNotifications?: boolean;
  adoptionNotifications?: boolean;
  breedingNotifications?: boolean;
  marketingNotifications?: boolean;
  emailNotifications?: boolean;
  pushNotifications?: boolean;
  soundNotifications?: boolean;
}

let socketInstance: Socket | null = null;

const playNotificationSound = () => {
  try {
    const audio = new Audio("https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3");
    audio.volume = 0.5;
    audio.play().catch(() => {
      // Audio autoplay policy fallback
    });
  } catch (e) {
    // Ignore audio error
  }
};

export const useNotifications = (categoryFilter?: string) => {
  const queryClient = useQueryClient();
  const { user, token, isAuthenticated } = useAuth();
  const userId = user?._id;

  // 1. Fetch Notifications List
  const {
    data: notifData,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ["notifications", userId, categoryFilter],
    queryFn: async () => {
      if (!isAuthenticated || !token) return { notifications: [], total: 0, unreadCount: 0 };
      const params: Record<string, any> = { page: 1, limit: 50 };
      if (categoryFilter && categoryFilter !== "all") {
        params.category = categoryFilter;
      }
      const res = await axios.get("/api/notifications", { params });
      return res.data;
    },
    enabled: !!isAuthenticated && !!token,
    staleTime: 1000 * 30, // 30s
  });

  // 2. Fetch Unread Count
  const { data: countData } = useQuery({
    queryKey: ["notifications-unread-count", userId],
    queryFn: async () => {
      if (!isAuthenticated || !token) return 0;
      const res = await axios.get("/api/notifications/unread-count");
      return res.data.unreadCount || 0;
    },
    enabled: !!isAuthenticated && !!token,
    staleTime: 1000 * 15,
  });

  // 3. Fetch User Preferences
  const { data: preferences } = useQuery<NotificationPreferences>({
    queryKey: ["notifications-preferences", userId],
    queryFn: async () => {
      if (!isAuthenticated || !token) return {};
      const res = await axios.get("/api/notifications/preferences");
      return res.data.preferences || {};
    },
    enabled: !!isAuthenticated && !!token,
    staleTime: 1000 * 60 * 5,
  });

  // 4. Mark Single as Read
  const markAsReadMutation = useMutation({
    mutationFn: async (notificationId: string) => {
      const res = await axios.patch(`/api/notifications/${notificationId}/read`);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications", userId] });
      queryClient.invalidateQueries({ queryKey: ["notifications-unread-count", userId] });
    },
  });

  // 5. Mark All as Read
  const markAllAsReadMutation = useMutation({
    mutationFn: async () => {
      const res = await axios.patch("/api/notifications/read-all");
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications", userId] });
      queryClient.invalidateQueries({ queryKey: ["notifications-unread-count", userId] });
    },
  });

  // 6. Delete Notification
  const deleteNotificationMutation = useMutation({
    mutationFn: async (notificationId: string) => {
      const res = await axios.delete(`/api/notifications/${notificationId}`);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications", userId] });
      queryClient.invalidateQueries({ queryKey: ["notifications-unread-count", userId] });
    },
  });

  // 7. Clear All Notifications
  const clearAllMutation = useMutation({
    mutationFn: async () => {
      const res = await axios.delete("/api/notifications");
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications", userId] });
      queryClient.invalidateQueries({ queryKey: ["notifications-unread-count", userId] });
    },
  });

  // 8. Update Preferences
  const updatePreferencesMutation = useMutation({
    mutationFn: async (updatedPrefs: NotificationPreferences) => {
      const res = await axios.patch("/api/notifications/preferences", updatedPrefs);
      return res.data.preferences;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications-preferences", userId] });
      toast.success("Notification preferences updated");
    },
  });

  // 9. Realtime Socket.io Integration
  useEffect(() => {
    if (!isAuthenticated || !userId) return;

    if (!socketInstance) {
      socketInstance = io(API_URL, {
        transports: ["websocket", "polling"],
      });
    }

    const socket = socketInstance;

    // Join personal notification channel
    socket.emit("join-user", { userId, role: user?.role });

    const handleNewNotification = (notification: NotificationItem) => {
      // Invalidate queries so UI reflects immediately
      queryClient.invalidateQueries({ queryKey: ["notifications", userId] });
      queryClient.invalidateQueries({ queryKey: ["notifications-unread-count", userId] });

      // Play sound if not disabled
      if (preferences?.soundNotifications !== false) {
        playNotificationSound();
      }

      // Display rich toast
      toast(notification.title, {
        description: notification.message,
        duration: 5000,
        action: {
          label: "View",
          onClick: () => {
            if (notification._id) {
              markAsReadMutation.mutate(notification._id);
            }
          },
        },
      });
    };

    const handleRead = () => {
      queryClient.invalidateQueries({ queryKey: ["notifications", userId] });
      queryClient.invalidateQueries({ queryKey: ["notifications-unread-count", userId] });
    };

    socket.on("notification:new", handleNewNotification);
    socket.on("notification:read", handleRead);
    socket.on("notification:read-all", handleRead);
    socket.on("notification:deleted", handleRead);

    return () => {
      socket.off("notification:new", handleNewNotification);
      socket.off("notification:read", handleRead);
      socket.off("notification:read-all", handleRead);
      socket.off("notification:deleted", handleRead);
    };
  }, [isAuthenticated, userId, user?.role, preferences, queryClient]);

  const markAsRead = useCallback(
    (notificationId: string) => {
      return markAsReadMutation.mutateAsync(notificationId);
    },
    [markAsReadMutation]
  );

  const markAllAsRead = useCallback(() => {
    return markAllAsReadMutation.mutateAsync();
  }, [markAllAsReadMutation]);

  const deleteNotification = useCallback(
    (notificationId: string) => {
      return deleteNotificationMutation.mutateAsync(notificationId);
    },
    [deleteNotificationMutation]
  );

  const clearAll = useCallback(() => {
    return clearAllMutation.mutateAsync();
  }, [clearAllMutation]);

  const refreshNotifications = useCallback(() => {
    return refetch();
  }, [refetch]);

  const updatePreferences = useCallback(
    (newPrefs: NotificationPreferences) => {
      return updatePreferencesMutation.mutateAsync(newPrefs);
    },
    [updatePreferencesMutation]
  );

  return {
    notifications: (notifData?.notifications as NotificationItem[]) || [],
    unreadCount: countData !== undefined ? countData : notifData?.unreadCount || 0,
    total: notifData?.total || 0,
    isLoading,
    preferences: preferences || {},
    markAsRead,
    markAllAsRead,
    deleteNotification,
    clearAll,
    refreshNotifications,
    refetch,
    updatePreferences,
  };
};
