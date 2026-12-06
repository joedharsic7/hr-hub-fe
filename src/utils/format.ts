import type { AxiosError } from 'axios';
import type { UserRole } from '@/types';

export function getInitials(name?: string | null, email?: string | null): string {
  const source = (name || email || 'U').trim();
  const parts = source.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function formatRoleLabel(role?: UserRole): string {
  const r = (role || 'user').toLowerCase();
  if (r === 'owner') return 'Application Owner';
  if (r === 'super_admin' || r === 'superadmin') return 'Super Admin';
  if (r === 'admin') return 'Admin';
  return 'Employee';
}

export function isOwnerRole(role?: UserRole): boolean {
  return (role || '').toLowerCase() === 'owner';
}

export function isAdminRole(role?: UserRole): boolean {
  const r = (role || '').toLowerCase();
  return r === 'super_admin' || r === 'superadmin' || r === 'admin';
}

export function formatWorkType(workType?: string): string {
  const map: Record<string, string> = {
    working: 'Working',
    weekend: 'Weekend',
    holiday: 'Holiday',
    half_day_leave: 'Half Day Leave',
    full_day_leave: 'Full Day Leave',
  };
  return map[workType || ''] || workType || 'Working';
}

export function formatLeaveType(leaveType?: string): string {
  const map: Record<string, string> = {
    CASUAL: 'Casual Leave',
    SICK: 'Sick Leave',
    EARNED: 'Earned Leave',
    WFH: 'Work From Home',
    COMP_OFF: 'Comp Off',
  };
  return map[leaveType || ''] || leaveType || '';
}

export function extractApiError(err: unknown, fallback = 'Something went wrong. Please try again.'): string {
  const axiosErr = err as AxiosError<{
    error?: string;
    message?: string;
    detail?: string | { message?: string; code?: string; errors?: Record<string, string[]> };
  }>;

  const data = axiosErr?.response?.data;
  if (!data) {
    return axiosErr?.message || fallback;
  }
  if (typeof data.error === 'string' && data.error) return data.error;
  if (typeof data.message === 'string' && data.message) return data.message;
  if (typeof data.detail === 'string' && data.detail) return data.detail;
  if (data.detail && typeof data.detail === 'object') {
    if (data.detail.message) return data.detail.message;
    if (data.detail.errors) {
      const firstKey = Object.keys(data.detail.errors)[0];
      const firstErr = firstKey ? data.detail.errors[firstKey]?.[0] : undefined;
      if (firstErr) return firstErr;
    }
  }
  return fallback;
}
