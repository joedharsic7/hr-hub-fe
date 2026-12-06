import { apiClient } from './apiClient';
import type { AttendanceLog } from '@/types';

export const attendanceService = {
  async getLogs(): Promise<AttendanceLog[]> {
    const { data } = await apiClient.get<AttendanceLog[]>('/attendance/');
    return data;
  },

  async clockIn(coords?: { latitude?: number; longitude?: number }): Promise<AttendanceLog> {
    const { data } = await apiClient.post<AttendanceLog>('/attendance/clock-in/', coords || {});
    return data;
  },

  async clockOut(coords?: { latitude?: number; longitude?: number }): Promise<AttendanceLog> {
    const { data } = await apiClient.post<AttendanceLog>('/attendance/clock-out/', coords || {});
    return data;
  },
};
