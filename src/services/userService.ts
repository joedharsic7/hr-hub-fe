import { apiClient } from './apiClient';
import type {
  AdminUsersListResponse,
  AuthUser,
  BasicUser,
  CreateUserPayload,
} from '@/types';

export const userService = {
  async getMe(): Promise<AuthUser> {
    const { data } = await apiClient.get<AuthUser>('/me/');
    return data;
  },

  async updateMe(payload: { first_name?: string; last_name?: string; designation?: string }) {
    const { data } = await apiClient.put('/me/', payload);
    return data;
  },

  async listBasicUsers(): Promise<BasicUser[]> {
    const { data } = await apiClient.get<BasicUser[]>('/users/');
    return data;
  },

  async getAdminUsers(params?: {
    search?: string;
    page?: number;
    page_size?: number;
  }): Promise<AdminUsersListResponse> {
    const { data } = await apiClient.get<AdminUsersListResponse>('/admin-users/', { params });
    return data;
  },

  async createUser(payload: CreateUserPayload) {
    const { data } = await apiClient.post('/create-user/', payload);
    return data;
  },

  async updateAdminUser(
    userId: string,
    payload: Partial<{
      is_active: boolean;
      status: string;
      first_name: string;
      last_name: string;
      designation: string;
      role: string;
    }>,
  ) {
    const { data } = await apiClient.patch(`/admin-users/${userId}/`, payload);
    return data;
  },

  async deleteAdminUser(userId: string): Promise<void> {
    await apiClient.delete(`/admin-users/${userId}/`);
  },
};
