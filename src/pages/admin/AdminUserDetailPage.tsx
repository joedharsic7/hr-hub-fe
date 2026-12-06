import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  MapPin,
} from 'lucide-react';
import { attendanceService } from '@/services/attendanceService';
import { timesheetService } from '@/services/timesheetService';
import { userService } from '@/services/userService';
import { useToast } from '@/context/ToastContext';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState, Spinner, Tabs } from '@/components/ui/Feedback';
import { StatCard } from '@/components/ui/StatCard';
import { formatDate, formatTime, getMonthDaysGrid } from '@/utils/date';
import { extractApiError, formatWorkType } from '@/utils/format';
import type {
  AttendanceLog,
  BasicUser,
  TimesheetEntry,
  UserTimesheetMapping,
} from '@/types';

export const AdminUserDetailPage: React.FC = () => {
  const { userId } = useParams<{ userId: string }>();
  const [searchParams] = useSearchParams();
  const initialUserProjectId = searchParams.get('userProjectId') || '';
  const initialProjectName = searchParams.get('projectName') || '';
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<'timesheets' | 'attendance'>('timesheets');
  const [loading, setLoading] = useState(true);
  const [userInfo, setUserInfo] = useState<BasicUser | null>(null);
  const [userProjectIds, setUserProjectIds] = useState<string[]>([]);
  const [timesheets, setTimesheets] = useState<TimesheetEntry[]>([]);
  const [attendanceLogs, setAttendanceLogs] = useState<AttendanceLog[]>([]);

  const [scopeToProject, setScopeToProject] = useState(Boolean(initialUserProjectId));
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });

  // Calendar state for Attendance tab
  const [calDate, setCalDate] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });

  const loadData = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const [basicUsers, mappingsRes, allAttendance] = await Promise.all([
        userService.listBasicUsers(),
        timesheetService.getUserTimesheetMappings(),
        attendanceService.getLogs(),
      ]);

      const foundUser = basicUsers.find((u) => u.id === userId) || null;
      setUserInfo(foundUser);

      const mappingsList: UserTimesheetMapping[] = Array.isArray(mappingsRes)
        ? mappingsRes
        : [mappingsRes];
      const userMapping = mappingsList.find((m) => m.user_id === userId);
      const upIds = userMapping ? userMapping.projects.map((p) => p.user_project_id) : [];
      if (initialUserProjectId && !upIds.includes(initialUserProjectId)) {
        upIds.push(initialUserProjectId);
      }
      setUserProjectIds(upIds);

      const [yrStr, moStr] = selectedMonth.split('-');
      const tsRes = await timesheetService.getTimesheets({
        month: Number(moStr),
        year: Number(yrStr),
        user_project: scopeToProject && initialUserProjectId ? initialUserProjectId : undefined,
      });

      const filteredTs =
        scopeToProject && initialUserProjectId
          ? tsRes.timesheets
          : tsRes.timesheets.filter((t) => upIds.includes(t.user_project));
      setTimesheets(filteredTs);

      setAttendanceLogs(allAttendance.filter((a) => a.employee === userId));
    } catch (err) {
      showToast(extractApiError(err, 'Failed to load user records.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [initialUserProjectId, scopeToProject, selectedMonth, showToast, userId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const totalHours = useMemo(
    () => timesheets.reduce((sum, t) => sum + (t.duration || 0), 0),
    [timesheets],
  );
  const leaveDays = useMemo(
    () => timesheets.reduce((sum, t) => sum + (t.leave_day_value || 0), 0),
    [timesheets],
  );

  const attendanceByDate = useMemo(() => {
    const map: Record<string, AttendanceLog> = {};
    attendanceLogs.forEach((log) => {
      map[log.date] = log;
    });
    return map;
  }, [attendanceLogs]);

  const calendarCells = useMemo(
    () => getMonthDaysGrid(calDate.year, calDate.month),
    [calDate.month, calDate.year],
  );

  const monthLabel = new Date(calDate.year, calDate.month, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  if (loading) return <Spinner label="Loading user timesheets & attendance..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <Link
            to="/admin/users"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700 hover:text-brand-900 mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Employees
          </Link>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-brand-900">
              {userInfo?.name || 'Employee Details'}
            </h1>
            {userInfo?.employee_id && <Badge variant="brand">{userInfo.employee_id}</Badge>}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            {userInfo?.email} · {userProjectIds.length} assigned project(s)
          </p>
        </div>

        <Tabs
          activeKey={activeTab}
          onChange={(k) => setActiveTab(k as 'timesheets' | 'attendance')}
          tabs={[
            { key: 'timesheets', label: 'Timesheets', count: timesheets.length },
            { key: 'attendance', label: 'Attendance', count: attendanceLogs.length },
          ]}
        />
      </div>

      {activeTab === 'timesheets' ? (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-brand-900 focus:border-accent-600 focus:outline-none"
              />
              {initialUserProjectId && (
                <button
                  type="button"
                  onClick={() => setScopeToProject((v) => !v)}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    scopeToProject
                      ? 'bg-accent-50 border-accent-300 text-accent-800'
                      : 'bg-white border-slate-300 text-slate-700'
                  }`}
                >
                  {scopeToProject
                    ? `Filtered: ${initialProjectName || 'Selected Project'}`
                    : 'Showing All Projects'}
                </button>
              )}
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <StatCard
              label="Total Hours Logged"
              value={`${totalHours.toFixed(1)} hrs`}
              icon={Clock}
              tone="brand"
            />
            <StatCard
              label="Entries Count"
              value={timesheets.length}
              icon={FileText}
              tone="accent"
            />
            <StatCard
              label="Leave Days (Timesheet)"
              value={leaveDays}
              icon={CalendarDays}
              tone="brand"
            />
          </div>

          <Card padding="none" className="overflow-hidden">
            {timesheets.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  icon={Clock}
                  title="No timesheets for this period"
                  description="Try choosing another month or switching project scope."
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50/80 border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-5 py-3.5">Date</th>
                      <th className="px-5 py-3.5">Project</th>
                      <th className="px-5 py-3.5">Task</th>
                      <th className="px-5 py-3.5">Type</th>
                      <th className="px-5 py-3.5">Duration</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {timesheets.map((ts) => (
                      <tr key={ts.id} className="hover:bg-slate-50/60">
                        <td className="px-5 py-3.5 text-xs font-medium text-brand-900">
                          {formatDate(ts.date)}
                        </td>
                        <td className="px-5 py-3.5 text-xs font-semibold text-accent-700">
                          {ts.project_name || '—'}
                        </td>
                        <td className="px-5 py-3.5">
                          <p className="text-sm font-medium text-brand-900">
                            {ts.task_name || formatWorkType(ts.work_type)}
                          </p>
                          {ts.description && (
                            <p className="text-xs text-slate-500 line-clamp-1">{ts.description}</p>
                          )}
                        </td>
                        <td className="px-5 py-3.5">
                          <Badge variant={ts.work_type === 'working' ? 'accent' : 'neutral'}>
                            {formatWorkType(ts.work_type)}
                          </Badge>
                        </td>
                        <td className="px-5 py-3.5 text-xs font-bold text-brand-900">
                          {ts.duration != null ? `${ts.duration} h` : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Calendar View */}
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-brand-900">Attendance Calendar</h2>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setCalDate((d) =>
                      d.month === 0
                        ? { year: d.year - 1, month: 11 }
                        : { year: d.year, month: d.month - 1 },
                    )
                  }
                  icon={<ChevronLeft className="w-4 h-4" />}
                />
                <span className="text-xs font-semibold text-brand-900 min-w-[120px] text-center">
                  {monthLabel}
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setCalDate((d) =>
                      d.month === 11
                        ? { year: d.year + 1, month: 0 }
                        : { year: d.year, month: d.month + 1 },
                    )
                  }
                  icon={<ChevronRight className="w-4 h-4" />}
                />
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold text-slate-500 mb-2">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <div key={d} className="py-1">
                  {d}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {calendarCells.map((cell) => {
                const log = attendanceByDate[cell.dateStr];
                return (
                  <div
                    key={cell.dateStr}
                    className={`min-h-[72px] rounded-xl border p-2 text-left transition-colors ${
                      !cell.inCurrentMonth
                        ? 'bg-slate-50/50 border-slate-100 text-slate-300'
                        : log
                          ? 'bg-accent-50/50 border-accent-200 text-brand-900'
                          : 'bg-white border-slate-200/70 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold">{cell.day}</span>
                      {log && (
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-brand-800 text-white">
                          {log.total_working_hours ? `${log.total_working_hours}h` : 'In'}
                        </span>
                      )}
                    </div>
                    {log && (
                      <div className="mt-1.5 space-y-0.5 text-[10px] text-slate-600">
                        <p>In: {formatTime(log.clock_in)}</p>
                        <p>Out: {formatTime(log.clock_out)}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </Card>

          {/* Detailed Attendance Table */}
          <Card padding="none" className="overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100">
              <h3 className="text-sm font-semibold text-brand-900">Punch History</h3>
            </div>
            {attendanceLogs.length === 0 ? (
              <div className="p-6">
                <EmptyState icon={CalendarDays} title="No attendance punches recorded" />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50/80 border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-5 py-3">Date</th>
                      <th className="px-5 py-3">Clock In</th>
                      <th className="px-5 py-3">Clock Out</th>
                      <th className="px-5 py-3">Hours</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3">Location</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {attendanceLogs.map((log) => (
                      <tr key={log.id}>
                        <td className="px-5 py-3 text-xs font-semibold text-brand-900">
                          {formatDate(log.date)}
                        </td>
                        <td className="px-5 py-3 text-xs text-slate-700">
                          {formatTime(log.clock_in)}
                          {log.is_late_login && (
                            <span className="ml-1.5 text-[10px] font-semibold text-red-600">
                              Late
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-3 text-xs text-slate-700">
                          {formatTime(log.clock_out)}
                        </td>
                        <td className="px-5 py-3 text-xs font-bold text-brand-900">
                          {log.total_working_hours.toFixed(2)} hrs
                        </td>
                        <td className="px-5 py-3">
                          <Badge
                            variant={
                              log.attendance_status === 'Present'
                                ? 'accent'
                                : log.attendance_status === 'Half Day'
                                  ? 'brand'
                                  : 'neutral'
                            }
                          >
                            {log.attendance_status}
                          </Badge>
                        </td>
                        <td className="px-5 py-3 text-xs text-slate-500 max-w-xs truncate">
                          {log.punch_in_address ? (
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="w-3 h-3 text-accent-600 shrink-0" />
                              {log.punch_in_address}
                            </span>
                          ) : (
                            '—'
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
};
