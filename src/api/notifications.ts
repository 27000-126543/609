import { apiClient } from './client';
import type { Notification, ApiResponse } from '@/types';

export const notificationsApi = {
  getNotifications: (): Promise<ApiResponse<Notification[]>> => {
    return apiClient.get<Notification[]>('/notifications');
  },

  markAsRead: (id: number): Promise<ApiResponse<Notification>> => {
    return apiClient.put<Notification>(`/notifications/${id}/read`);
  },

  markAllAsRead: (): Promise<ApiResponse<void>> => {
    return apiClient.put<void>('/notifications/read-all');
  },
};
