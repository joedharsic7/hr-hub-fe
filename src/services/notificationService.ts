import { apiClient } from './apiClient';
import type { NotificationItem } from '@/types';

export const notificationService = {
  async list(): Promise<NotificationItem[]> {
    const { data } = await apiClient.get<NotificationItem[]>('/notifications/');
    return data;
  },

  async markAllRead(): Promise<void> {
    await apiClient.post('/notifications/read/');
  },

  async markOneRead(id: string): Promise<void> {
    await apiClient.post(`/notifications/${id}/read/`);
  },
};
