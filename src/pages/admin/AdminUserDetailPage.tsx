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
  Plus,
} from 'lucide-react';
import { attendanceService } from '@/services/attendanceService';
import { leaveService } from '@/services/leaveService';
import { timesheetService } from '@/services/timesheetService';
import { userService } from '@/services/userService';
import { useToast } from '@/context/ToastContext';
import { TimesheetTable } from '@/components/timesheet/TimesheetTable';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState, Spinner, Tabs } from '@/components/ui/Feedback';
import { Input, Select } from '@/components/ui/FormControls';
import { Modal } from '@/components/ui/Modal';
import { StatCard } from '@/components/ui/StatCard';
import { formatDate, formatTime, getMonthDaysGrid } from '@/utils/date';
import { extractApiError, formatLeaveType } from '@/utils/format';
import type {
  AttendanceLog,
  BasicUser,
  LeaveBalance,
  LeaveType,
  TimesheetEntry,
  UserTimesheetMapping,
} from '@/types';

export const AdminUserDetailPage: React.FC = () => {
  const { userId } = useParams<{ userId: string }>();
  const [searchParams] = useSearchParams();
  const initialUserProjectId = searchParams.get('userProjectId') || '';
  const initialProjectName = searchParams.get('projectName') || '';
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<'timesheets' | 'attendance' | 'leaves'>('timesheets');
  const [loading, setLoading] = useState(true);
  const [userInfo, setUserInfo] = useState<BasicUser | null>(null);
  const [userProjectIds, setUserProjectIds] = useState<string[]>([]);
  const [timesheets, setTimesheets] = useState<TimesheetEntry[]>([]);
  const [attendanceLogs, setAttendanceLogs] = useState<AttendanceLog[]>([]);
  const [leaveBalances, setLeaveBalances] = useState<LeaveBalance[]>([]);
  const [grantOpen, setGrantOpen] = useState(false);
  const [grantType, setGrantType] = useState<LeaveType>('EARNED');
  const [grantDays, setGrantDays] = useState('1');
  const [granting, setGranting] = useState(false);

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
      const [basicUsers, mappingsRes, allAttendance, balancesRes] = await Promise.all([
        userService.listBasicUsers(),
        timesheetService.getUserTimesheetMappings(),
        attendanceService.getLogs(),
        leaveService.getBalances(userId),
      ]);
      setLeaveBalances(balancesRes);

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

  const handleGrantLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;
    setGranting(true);
    try {
      const updated = await leaveService.allocateBalance({
        employee_id: userId,
        leave_type: grantType,
        days: Number(grantDays),
      });
      setLeaveBalances((prev) => prev.map((b) => (b.leave_type === updated.leave_type ? updated : b)));
      showToast(`Updated ${formatLeaveType(grantType)} balance.`, 'success');
      setGrantOpen(false);
    } catch (err) {
      showToast(extractApiError(err, 'Failed to allocate leave days.'), 'error');
    } finally {
      setGranting(false);
    }
  };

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
          onChange={(k) => setActiveTab(k as 'timesheets' | 'attendance' | 'leaves')}
          tabs={[
            { key: 'timesheets', label: 'Timesheets', count: timesheets.length },
            { key: 'attendance', label: 'Attendance', count: attendanceLogs.length },
            { key: 'leaves', label: 'Leave Balances', count: leaveBalances.length },
          ]}
        />
      </div>

      {activeTab === 'timesheets' ? (
        <div className="space-y-5">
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

          <TimesheetTable
            selectedMonth={selectedMonth}
            onMonthChange={setSelectedMonth}
            timesheets={timesheets}
            totalDuration={totalHours}
            leaveDays={leaveDays}
            subtitle={
              scopeToProject && initialProjectName ? initialProjectName : 'PROJECT'
            }
            title="Detailed View"
            readOnly
            showProjectColumn={!(scopeToProject && initialUserProjectId)}
            headerControls={
              initialUserProjectId ? (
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
              ) : undefined
            }
          />
        </div>
      ) : activeTab === 'attendance' ? (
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
      ) : (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-brand-900">Employee Leave Balances</h2>
              <p className="text-xs text-slate-500">
                Earned Leave (+1/month) and Sick Leave (+1/month) accrue automatically.
              </p>
            </div>
            <Button
              variant="accent"
              size="sm"
              icon={<Plus className="w-4 h-4" />}
              onClick={() => setGrantOpen(true)}
            >
              Adjust Leave Days
            </Button>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {leaveBalances.map((b) => (
              <Card key={b.id} padding="sm" className="space-y-2">
                <p className="text-xs font-semibold text-slate-500">
                  {formatLeaveType(b.leave_type)}
                </p>
                <div className="flex items-baseline justify-between">
                  <span className="text-2xl font-bold text-brand-900">{b.remaining_days}</span>
                  <span className="text-[11px] text-slate-500">available</span>
                </div>
                <div className="text-[11px] text-slate-500 flex justify-between pt-1 border-t border-slate-100">
                  <span>Used: {b.used_days}</span>
                  <span>Total: {b.total_days}</span>
                </div>
              </Card>
            ))}
          </div>

          <Modal
            isOpen={grantOpen}
            onClose={() => setGrantOpen(false)}
            title="Adjust Leave Balance"
            subtitle={`Add or adjust leave days for ${userInfo?.name || 'employee'}.`}
          >
            <form onSubmit={handleGrantLeave} className="space-y-4">
              <Select
                label="Leave Type"
                value={grantType}
                onChange={(e) => setGrantType(e.target.value as LeaveType)}
                options={[
                  { label: 'Earned Leave', value: 'EARNED' },
                  { label: 'Sick Leave', value: 'SICK' },
                  { label: 'Casual Leave', value: 'CASUAL' },
                  { label: 'Work From Home', value: 'WFH' },
                  { label: 'Comp Off', value: 'COMP_OFF' },
                ]}
              />
              <Input
                label="Days to Add (use negative to deduct)"
                type="number"
                step="0.5"
                required
                value={grantDays}
                onChange={(e) => setGrantDays(e.target.value)}
              />
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setGrantOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="accent" isLoading={granting}>
                  Save Balance
                </Button>
              </div>
            </form>
          </Modal>
        </div>
      )}
    </div>
  );
};
