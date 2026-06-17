import { create } from 'zustand';
import { notificationsApi } from '@/api/notifications';
import type { Notification } from '@/types';

interface NotificationState {
  notifications: Notification[];
  unreadCount: number;
  isLoading: boolean;
  fetchNotifications: () => Promise<void>;
  markAsRead: (id: number) => Promise<void>;
  markAllAsRead: () => Promise<void>;
}

export const useNotificationStore = create<NotificationState>((set, get) => ({
  notifications: [],
  unreadCount: 0,
  isLoading: false,

  fetchNotifications: async () => {
    set({ isLoading: true });
    const response = await notificationsApi.getNotifications();
    
    if (response.success && response.data) {
      const notifications = response.data;
      const unreadCount = notifications.filter((n) => !n.isRead).length;
      set({
        notifications,
        unreadCount,
        isLoading: false,
      });
    } else {
      set({ isLoading: false });
    }
  },

  markAsRead: async (id: number) => {
    const response = await notificationsApi.markAsRead(id);
    
    if (response.success) {
      const { notifications } = get();
      const updated = notifications.map((n) =>
        n.id === id ? { ...n, isRead: true } : n
      );
      const unreadCount = updated.filter((n) => !n.isRead).length;
      set({
        notifications: updated,
        unreadCount,
      });
    }
  },

  markAllAsRead: async () => {
    const response = await notificationsApi.markAllAsRead();
    
    if (response.success) {
      const { notifications } = get();
      const updated = notifications.map((n) => ({ ...n, isRead: true }));
      set({
        notifications: updated,
        unreadCount: 0,
      });
    }
  },
}));
