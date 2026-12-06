import { apiClient } from './apiClient';
import type { LoginPayload, LoginResponse, PublicOrganization, RegisterOrgPayload } from '@/types';

export const authService = {
  async getOrganizations(email: string): Promise<PublicOrganization[]> {
    const { data } = await apiClient.get<PublicOrganization[]>('/organizations/', {
      params: { email },
    });
    return data;
  },

  async login(payload: LoginPayload): Promise<LoginResponse> {
    const { data } = await apiClient.post<LoginResponse>('/login/', payload);
    return data;
  },

  async signup(payload: RegisterOrgPayload) {
    const { data } = await apiClient.post('/signup', payload);
    return data;
  },

  async logout(refreshToken?: string | null) {
    try {
      await apiClient.post('/auth/logout', refreshToken ? { refresh_token: refreshToken } : {});
    } catch {
      // Clear local session even if server logout fails
    }
  },

  async changePassword(oldPassword: string, newPassword: string) {
    const { data } = await apiClient.post('/change-password/', {
      old_password: oldPassword,
      new_password: newPassword,
    });
    return data;
  },
};
