import { apiClient } from './apiClient';
import type {
  CreateLeavePayload,
  LeaveBalance,
  LeaveRequest,
} from '@/types';

export const leaveService = {
  async getLeaves(): Promise<LeaveRequest[]> {
    const { data } = await apiClient.get<LeaveRequest[]>('/leaves/');
    return data;
  },

  async createLeave(payload: CreateLeavePayload): Promise<LeaveRequest> {
    const { data } = await apiClient.post<LeaveRequest>('/leaves/', payload);
    return data;
  },

  async getBalances(): Promise<LeaveBalance[]> {
    const { data } = await apiClient.get<LeaveBalance[]>('/leaves/balances/');
    return data;
  },

  async approveLeave(id: string): Promise<LeaveRequest> {
    const { data } = await apiClient.patch<LeaveRequest>(`/leaves/${id}/`, {
      status: 'approved',
    });
    return data;
  },

  async rejectLeave(id: string, rejectionReason: string): Promise<LeaveRequest> {
    const { data } = await apiClient.patch<LeaveRequest>(`/leaves/${id}/`, {
      status: 'rejected',
      rejection_reason: rejectionReason,
    });
    return data;
  },

  async cancelLeave(id: string): Promise<LeaveRequest> {
    const { data } = await apiClient.patch<LeaveRequest>(`/leaves/${id}/`, {
      status: 'cancelled',
    });
    return data;
  },
};
