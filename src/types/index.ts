export type UserRole = 'owner' | 'super_admin' | 'superadmin' | 'admin' | 'user' | string;

export interface UserProjectSummary {
  user_project_id?: string;
  project_id: string;
  project_name: string;
  role: 'owner' | 'collaborator' | string;
}

export interface AuthUser {
  id: string;
  user_id: string;
  employee_id: string;
  org_id: string;
  company_name: string;
  name: string;
  first_name: string;
  last_name: string;
  designation: string;
  email: string;
  role: UserRole;
  is_active: boolean;
  password_changed_at?: string | null;
  date_of_joining?: string | null;
  projects?: UserProjectSummary[];
  projects_count?: number;
}

export interface PublicOrganization {
  id: string;
  name: string;
}

export interface LoginPayload {
  email: string;
  password: string;
  org_id?: string;
}

export interface LoginResponse {
  status: 'success' | 'error';
  user: AuthUser;
  access_token: string;
  refresh_token: string;
  expires_in: number;
  message?: string;
  code?: string;
}

export interface RegisterOrgPayload {
  name: string;
  email: string;
  org_name: string;
  country: string;
  state: string;
  phone: string;
  password: string;
  confirm_password: string;
  prefix?: string;
}

/* ---------------- Owner & Organizations ---------------- */

export interface OrgUserSummary {
  id: string;
  employee_id: string;
  name: string;
  email: string;
  role: UserRole;
  designation: string;
  is_active: boolean;
  status: string;
}

export interface Organization {
  id: string;
  name: string;
  org_name: string;
  prefix: string;
  url_identifier: string;
  urlidentifier: string;
  db_name: string;
  email: string;
  phone: string;
  address: string;
  industry: string;
  company_size: string;
  country: string;
  state: string;
  account_type: string;
  status: 'active' | 'inactive' | 'suspended' | string;
  created: string | null;
  updated: string | null;
  total_users: number;
  active_users: number;
  role_counts: Record<string, number>;
  users?: OrgUserSummary[];
  // Optional summary counts if provided by backend
  timesheets_count?: number;
  projects_count?: number;
  leaves_count?: number;
}

export interface OwnerDashboardResponse {
  summary: {
    total_companies: number;
    active_companies: number;
    total_users: number;
  };
  companies: Organization[];
}

export interface CreateCompanyPayload {
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  industry?: string;
  prefix?: string;
  super_admin_email?: string;
  super_admin_first_name?: string;
  super_admin_last_name?: string;
  super_admin_password?: string;
  super_admin_designation?: string;
}

export interface AddCompanyMemberPayload {
  first_name: string;
  last_name?: string;
  email: string;
  designation?: string;
  role: 'super_admin' | 'admin' | 'user';
  date_of_joining?: string;
  password?: string;
}

/* ---------------- Admin Dashboard & Users ---------------- */

export interface AdminStatsResponse {
  timesheets_submitted: number;
  active_projects: number;
}

export interface AdminAnalyticsResponse {
  attendance_trend: Array<{ date: string; present: number }>;
  leave_summary: Array<{ leave_type: string; count: number }>;
  project_distribution: Array<{ name: string; member_count: number }>;
  active_employees: number;
  missing_timesheets: number;
}

export interface AdminActivityItem {
  icon: string;
  iconClass: string;
  text: string;
  time: string;
  type: string;
}

export interface UpcomingAnniversary {
  name: string;
  years: string;
  date: string;
  day_of_month: number;
}

export interface BasicUser {
  id: string;
  employee_id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface AdminUserItem {
  id: string;
  user_id: string;
  employee_id: string;
  name: string;
  first_name: string;
  last_name: string;
  email: string;
  designation: string;
  role: UserRole;
  is_active: boolean;
  status: string;
  projects: UserProjectSummary[];
}

export interface AdminUsersListResponse {
  count: number;
  total_pages: number;
  current_page: number;
  page_size: number;
  active_count: number;
  roles_count: number;
  users: AdminUserItem[];
}

export interface CreateUserPayload {
  email: string;
  first_name: string;
  last_name: string;
  role: 'user' | 'admin' | 'super_admin';
  designation: string;
  date_of_joining: string;
  password?: string;
}

/* ---------------- Projects ---------------- */

export interface ProjectItem {
  id: string;
  name: string;
  description: string;
  owner: string;
  owner_name: string | null;
  user_project_id?: string;
  role?: 'owner' | 'collaborator' | string;
}

export interface ProjectRoleUser {
  user_id: string;
  user_name: string;
  email: string;
  role: string;
}

export interface ProjectWithRoles {
  project_id: string;
  project_name: string;
  user_count: number;
  users: ProjectRoleUser[];
}

export interface ProjectUserRolesResponse {
  count: number;
  total_pages: number;
  current_page: number;
  page_size: number;
  results: ProjectWithRoles[];
}

export interface ProjectDetailUser {
  user_project_id: string;
  user_id: string;
  user_name: string;
  email: string;
  designation: string;
  role: string;
}

export interface ProjectUsersDetailResponse {
  project_id: string;
  project_name: string;
  project_description: string;
  total_duration: number;
  count: number;
  total_pages: number;
  current_page: number;
  page_size: number;
  users: ProjectDetailUser[];
}

export interface CreateProjectPayload {
  name: string;
  description: string;
  owner: string;
  user_projects?: Array<{ user: string; role: 'owner' | 'collaborator' }>;
}

/* ---------------- Timesheets ---------------- */

export type WorkType =
  | 'working'
  | 'weekend'
  | 'holiday'
  | 'half_day_leave'
  | 'full_day_leave';

export interface TimesheetEntry {
  id: string;
  user_project: string;
  date: string;
  task_name: string | null;
  description: string;
  duration: number | null;
  work_type: WorkType;
  user_name: string | null;
  project_name: string | null;
  leave_day_value: number;
}

export interface TimesheetsResponse {
  timesheets: TimesheetEntry[];
  statistics: {
    total_duration: number;
    leave_days: number;
  };
}

export interface TimesheetCreatePayload {
  user_project: string;
  date: string;
  task_name?: string | null;
  description?: string;
  duration?: number | null;
  work_type: WorkType;
}

export interface UserTimesheetMapping {
  user_id: string;
  user_name: string;
  user_email: string;
  projects: Array<{
    user_project_id: string;
    project_id: string;
    project_name: string;
    role: string;
    timesheets_link: string;
  }>;
}

/* ---------------- Attendance ---------------- */

export interface AttendanceLog {
  id: string;
  employee: string;
  employee_name: string | null;
  date: string;
  clock_in: string | null;
  clock_out: string | null;
  punch_in_latitude: number | null;
  punch_in_longitude: number | null;
  punch_in_address: string | null;
  punch_out_latitude: number | null;
  punch_out_longitude: number | null;
  punch_out_address: string | null;
  is_late_login: boolean;
  is_early_logout: boolean;
  total_working_hours: number;
  attendance_status: 'Present' | 'Half Day' | 'Absent' | string;
}

/* ---------------- Leaves ---------------- */

export type LeaveType = 'CASUAL' | 'SICK' | 'EARNED' | 'WFH' | 'COMP_OFF';
export type LeaveStatus =
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'cancelled'
  | 'withdrawal_requested'
  | 'withdrawn';

export interface LeaveRequest {
  id: string;
  employee: string;
  employee_name: string | null;
  leave_type: LeaveType;
  start_date: string;
  end_date: string;
  reason: string;
  status: LeaveStatus;
  approver: string | null;
  approver_name: string | null;
  applied_on: string | null;
  updated: string | null;
  rejection_reason: string | null;
  previous_status?: string | null;
  withdrawal_reason?: string | null;
}

export interface LeaveBalance {
  id: string;
  employee: string;
  leave_type: LeaveType;
  total_days: number;
  used_days: number;
  remaining_days: number;
}

export interface CreateLeavePayload {
  leave_type: LeaveType;
  start_date: string;
  end_date: string;
  reason: string;
}

/* ---------------- Notifications ---------------- */

export interface NotificationItem {
  id: string;
  user_id?: string;
  type?: string;
  notification_type?: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at?: string;
  created?: string;
}
