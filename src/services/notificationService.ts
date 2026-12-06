import { ENV } from '@/config/env';
import { apiClient, tokenStorage } from './apiClient';
import type { NotificationItem } from '@/types';

export const notificationService = {
  async list(): Promise<NotificationItem[]> {
    const { data } = await apiClient.get<NotificationItem[]>('/notifications/');
    return data;
  },

  subscribeToStream(
    onNotifications: (items: NotificationItem[]) => void,
    onError?: () => void,
  ): () => void {
    const token = tokenStorage.getAccessToken();
    if (!token || typeof EventSource === 'undefined') {
      return () => {};
    }

    const url = `${ENV.API_BASE_URL}/notifications/stream/?token=${encodeURIComponent(token)}`;
    const source = new EventSource(url);

    source.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data);
        if (Array.isArray(parsed)) {
          onNotifications(parsed as NotificationItem[]);
        }
      } catch {
        // Ignore malformed or heartbeat payloads
      }
    };

    source.onerror = () => {
      onError?.();
    };

    return () => {
      source.close();
    };
  },

  async markAllRead(): Promise<void> {
    await apiClient.post('/notifications/read/');
  },

  async markOneRead(id: string): Promise<void> {
    await apiClient.post(`/notifications/${id}/read/`);
  },
};
