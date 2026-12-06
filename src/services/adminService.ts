import { apiClient } from './apiClient';
import type {
  AdminActivityItem,
  AdminAnalyticsResponse,
  AdminStatsResponse,
  UpcomingAnniversary,
} from '@/types';

export const adminService = {
  async getStats(): Promise<AdminStatsResponse> {
    const { data } = await apiClient.get<AdminStatsResponse>('/admin-dashboard-stats/');
    return data;
  },

  async getAnalytics(): Promise<AdminAnalyticsResponse> {
    const { data } = await apiClient.get<AdminAnalyticsResponse>('/analytics/dashboard/');
    return data;
  },

  async getRecentActivity(): Promise<AdminActivityItem[]> {
    const { data } = await apiClient.get<AdminActivityItem[]>('/admin-recent-activity/');
    return data;
  },

  async getUpcomingAnniversaries(): Promise<UpcomingAnniversary[]> {
    const { data } = await apiClient.get<UpcomingAnniversary[]>('/admin-upcoming-anniversaries/');
    return data;
  },
};
