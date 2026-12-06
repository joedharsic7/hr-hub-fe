import { apiClient } from './apiClient';
import type {
  CreateLeavePayload,
  LeaveBalance,
  LeaveRequest,
  LeaveType,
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

  async getBalances(userId?: string): Promise<LeaveBalance[]> {
    const { data } = await apiClient.get<LeaveBalance[]>('/leaves/balances/', {
      params: userId ? { user_id: userId } : undefined,
    });
    return data;
  },

  async allocateBalance(payload: {
    employee_id: string;
    leave_type: LeaveType;
    days: number;
  }): Promise<LeaveBalance> {
    const { data } = await apiClient.post<LeaveBalance>('/leaves/balances/allocate/', payload);
    return data;
  },

  async accrueMonthly(): Promise<{ status: string; users_synced: number }> {
    const { data } = await apiClient.post<{ status: string; users_synced: number }>(
      '/leaves/accrue-monthly/',
    );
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

  async withdrawLeave(id: string, reason?: string): Promise<LeaveRequest> {
    const { data } = await apiClient.post<LeaveRequest>(`/leaves/${id}/withdraw/`, {
      reason: reason || undefined,
    });
    return data;
  },

  async approveWithdrawal(id: string): Promise<LeaveRequest> {
    const { data } = await apiClient.post<LeaveRequest>(`/leaves/${id}/approve-withdrawal/`);
    return data;
  },

  async declineWithdrawal(id: string, reason: string): Promise<LeaveRequest> {
    const { data } = await apiClient.post<LeaveRequest>(`/leaves/${id}/decline-withdrawal/`, {
      reason,
    });
    return data;
  },
};
