import { apiClient } from './apiClient';
import type {
  AddCompanyMemberPayload,
  CreateCompanyPayload,
  Organization,
  OwnerDashboardResponse,
} from '@/types';

export const ownerService = {
  async getDashboard(): Promise<OwnerDashboardResponse> {
    const { data } = await apiClient.get<OwnerDashboardResponse>('/owner/dashboard/');
    return data;
  },

  async listCompanies(): Promise<Organization[]> {
    const { data } = await apiClient.get<Organization[]>('/owner/companies/');
    return data;
  },

  async getCompany(companyId: string): Promise<Organization> {
    const { data } = await apiClient.get<Organization>(`/owner/companies/${companyId}/`);
    return data;
  },

  async createCompany(payload: CreateCompanyPayload): Promise<Organization> {
    const { data } = await apiClient.post<Organization>('/owner/companies/', payload);
    return data;
  },

  async updateCompany(
    companyId: string,
    payload: Partial<{ name: string; email: string; phone: string; address: string; industry: string; status: string }>,
  ): Promise<Organization> {
    const { data } = await apiClient.patch<Organization>(`/owner/companies/${companyId}/`, payload);
    return data;
  },

  async deleteCompany(companyId: string): Promise<void> {
    await apiClient.delete(`/owner/companies/${companyId}/`);
  },

  async addCompanyMember(companyId: string, payload: AddCompanyMemberPayload) {
    const { data } = await apiClient.post(`/owner/companies/${companyId}/users/`, payload);
    return data;
  },
};
