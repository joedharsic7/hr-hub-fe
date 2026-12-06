import { apiClient } from './apiClient';
import type {
  TimesheetCreatePayload,
  TimesheetEntry,
  TimesheetsResponse,
  UserTimesheetMapping,
} from '@/types';

export const timesheetService = {
  async getTimesheets(params?: {
    month_year?: string;
    month?: number;
    year?: number;
    user_project?: string;
    project_id?: string;
    work_type?: string;
  }): Promise<TimesheetsResponse> {
    const { data } = await apiClient.get<TimesheetsResponse>('/timesheets/', { params });
    return data;
  },

  async createTimesheet(payload: TimesheetCreatePayload): Promise<TimesheetEntry> {
    const { data } = await apiClient.post<TimesheetEntry>('/timesheets/', payload);
    return data;
  },

  async updateTimesheet(
    id: string,
    payload: Partial<TimesheetCreatePayload>,
  ): Promise<TimesheetEntry> {
    const { data } = await apiClient.patch<TimesheetEntry>(`/timesheets/${id}/`, payload);
    return data;
  },

  async deleteTimesheet(id: string): Promise<void> {
    await apiClient.delete(`/timesheets/${id}/`);
  },

  async getUserTimesheetMappings(): Promise<UserTimesheetMapping[] | UserTimesheetMapping> {
    const { data } = await apiClient.get<UserTimesheetMapping[] | UserTimesheetMapping>(
      '/user-timesheets/',
    );
    return data;
  },

  async sendReminders(dryRun = false) {
    const { data } = await apiClient.post('/send-timesheet-reminders/', { dry_run: dryRun });
    return data;
  },
};
