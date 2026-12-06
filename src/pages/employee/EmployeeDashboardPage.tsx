import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarCheck,
  CalendarDays,
  Clock,
  FolderKanban,
  LogIn,
  LogOut,
} from 'lucide-react';
import { attendanceService } from '@/services/attendanceService';
import { leaveService } from '@/services/leaveService';
import { projectService } from '@/services/projectService';
import { timesheetService } from '@/services/timesheetService';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Spinner } from '@/components/ui/Feedback';
import { StatCard } from '@/components/ui/StatCard';
import { formatDate, formatTime, toISODate } from '@/utils/date';
import { extractApiError, formatLeaveType, formatWorkType } from '@/utils/format';
import type {
  AttendanceLog,
  LeaveBalance,
  ProjectItem,
  TimesheetEntry,
} from '@/types';

function getBrowserCoords(): Promise<{ latitude?: number; longitude?: number }> {
  return new Promise((resolve) => {
    if (!navigator.geolocation) {
      resolve({});
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolve({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        }),
      () => resolve({}),
      { timeout: 4000 },
    );
  });
}

export const EmployeeDashboardPage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [punching, setPunching] = useState(false);
  const [attendanceLogs, setAttendanceLogs] = useState<AttendanceLog[]>([]);
  const [balances, setBalances] = useState<LeaveBalance[]>([]);
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [timesheets, setTimesheets] = useState<TimesheetEntry[]>([]);
  const [monthlyHours, setMonthlyHours] = useState(0);

  const loadData = useCallback(async () => {
    setLoading(true);
    const now = new Date();
    try {
      const [attRes, balRes, projRes, tsRes] = await Promise.all([
        attendanceService.getLogs(),
        leaveService.getBalances(),
        projectService.getMyProjects(),
        timesheetService.getTimesheets({
          month: now.getMonth() + 1,
          year: now.getFullYear(),
        }),
      ]);
      setAttendanceLogs(attRes);
      setBalances(balRes);
      setProjects(projRes);
      setTimesheets(tsRes.timesheets);
      setMonthlyHours(tsRes.statistics?.total_duration || 0);
    } catch (err) {
      showToast(extractApiError(err, 'Failed to load dashboard.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const todayStr = toISODate(new Date());
  const todayLog = useMemo(
    () => attendanceLogs.find((l) => l.date === todayStr) || null,
    [attendanceLogs, todayStr],
  );

  const totalAvailableLeaves = useMemo(
    () => balances.reduce((sum, b) => sum + b.remaining_days, 0),
    [balances],
  );

  const handleClockIn = async () => {
    setPunching(true);
    try {
      const coords = await getBrowserCoords();
      const updated = await attendanceService.clockIn(coords);
      setAttendanceLogs((prev) => [updated, ...prev.filter((l) => l.date !== updated.date)]);
      showToast('Punched in for today!', 'success');
    } catch (err) {
      showToast(extractApiError(err, 'Clock-in failed.'), 'error');
    } finally {
      setPunching(false);
    }
  };

  const handleClockOut = async () => {
    setPunching(true);
    try {
      const coords = await getBrowserCoords();
      const updated = await attendanceService.clockOut(coords);
      setAttendanceLogs((prev) => prev.map((l) => (l.date === updated.date ? updated : l)));
      showToast('Punched out successfully!', 'success');
    } catch (err) {
      showToast(extractApiError(err, 'Clock-out failed.'), 'error');
    } finally {
      setPunching(false);
    }
  };

  if (loading) return <Spinner label="Loading your workspace..." />;

  const hasClockedIn = Boolean(todayLog?.clock_in);
  const hasClockedOut = Boolean(todayLog?.clock_out);

  return (
    <div className="space-y-6">
      {/* Top welcome & quick punch bar */}
      <div className="rounded-2xl bg-brand-900 text-white p-6 shadow-card flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-accent-300">
            {formatDate(todayStr)}
          </p>
          <h1 className="text-2xl font-bold mt-1">
            Welcome back, {user?.first_name || user?.name}
          </h1>
          <p className="text-sm text-brand-200 mt-1">
            {!hasClockedIn
              ? 'You have not punched in yet today.'
              : !hasClockedOut
                ? `Clocked in at ${formatTime(todayLog?.clock_in)} — shift in progress.`
                : `Completed today's shift (${todayLog?.total_working_hours.toFixed(2)} hrs).`}
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {!hasClockedIn && (
            <Button
              variant="accent"
              size="lg"
              isLoading={punching}
              icon={<LogIn className="w-4 h-4" />}
              onClick={handleClockIn}
            >
              Punch In Now
            </Button>
          )}
          {hasClockedIn && !hasClockedOut && (
            <Button
              variant="accent"
              size="lg"
              isLoading={punching}
              icon={<LogOut className="w-4 h-4" />}
              onClick={handleClockOut}
            >
              Punch Out
            </Button>
          )}
          <Link to="/attendance">
            <Button
              variant="outline"
              size="lg"
              className="border-white/25 bg-white/10 text-white hover:bg-white/20"
            >
              Attendance Calendar
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Available Leave Days"
          value={totalAvailableLeaves}
          subtitle="Across all leave types"
          icon={CalendarCheck}
          tone="accent"
        />
        <StatCard
          label="My Projects"
          value={projects.length}
          subtitle="Active assignments"
          icon={FolderKanban}
          tone="brand"
        />
        <StatCard
          label="This Month Hours"
          value={`${monthlyHours.toFixed(1)} hrs`}
          subtitle={`${timesheets.length} entries logged`}
          icon={Clock}
          tone="accent"
        />
        <StatCard
          label="Today's Punch"
          value={
            hasClockedOut
              ? `${todayLog?.total_working_hours.toFixed(1)}h`
              : hasClockedIn
                ? formatTime(todayLog?.clock_in)
                : 'Not In'
          }
          subtitle={todayLog?.attendance_status || 'Pending punch'}
          icon={CalendarDays}
          tone="brand"
        />
      </div>

      {/* Leave balances + Projects */}
      <div className="grid lg:grid-cols-2 gap-6">
        <Card>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-brand-900">Available Leave Balance</h2>
              <p className="text-xs text-slate-500">Remaining days per category</p>
            </div>
            <Link
              to="/leaves"
              className="inline-flex items-center gap-1 text-xs font-semibold text-accent-700 hover:text-accent-800"
            >
              Apply Leave <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="space-y-3">
            {balances.map((b) => {
              const pct =
                b.total_days > 0
                  ? Math.min(100, Math.round((b.remaining_days / b.total_days) * 100))
                  : 0;
              return (
                <div key={b.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-brand-900">
                      {formatLeaveType(b.leave_type)}
                    </span>
                    <span className="text-slate-600">
                      <strong className="text-accent-700">{b.remaining_days}</strong> available ·{' '}
                      {b.used_days} used / {b.total_days} total
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-accent-600 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-brand-900">My Projects</h2>
              <p className="text-xs text-slate-500">Projects you are collaborating on</p>
            </div>
            <Link
              to="/projects"
              className="inline-flex items-center gap-1 text-xs font-semibold text-accent-700 hover:text-accent-800"
            >
              View All <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {projects.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">
              You are not assigned to any projects yet.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {projects.slice(0, 5).map((p) => (
                <div key={p.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-brand-900 truncate">{p.name}</p>
                    <p className="text-xs text-slate-500 truncate">
                      Owner: {p.owner_name || '—'}
                    </p>
                  </div>
                  <Badge variant={p.role === 'owner' ? 'accent' : 'neutral'}>
                    {p.role || 'collaborator'}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Recent timesheets */}
      <Card padding="none" className="overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-brand-900">Recent Timesheets</h2>
            <p className="text-xs text-slate-500">Latest entries logged this month</p>
          </div>
          <Link
            to="/timesheets"
            className="inline-flex items-center gap-1 text-xs font-semibold text-accent-700 hover:text-accent-800"
          >
            Manage Timesheets <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        {timesheets.length === 0 ? (
          <p className="text-xs text-slate-500 p-8 text-center">
            No timesheets logged for this month yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/80 border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Project</th>
                  <th className="px-5 py-3">Task</th>
                  <th className="px-5 py-3">Type</th>
                  <th className="px-5 py-3">Duration</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {timesheets.slice(0, 5).map((ts) => (
                  <tr key={ts.id}>
                    <td className="px-5 py-3 text-xs font-medium text-brand-900">
                      {formatDate(ts.date)}
                    </td>
                    <td className="px-5 py-3 text-xs font-semibold text-accent-700">
                      {ts.project_name || '—'}
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-700">
                      {ts.task_name || formatWorkType(ts.work_type)}
                    </td>
                    <td className="px-5 py-3">
                      <Badge variant={ts.work_type === 'working' ? 'accent' : 'neutral'}>
                        {formatWorkType(ts.work_type)}
                      </Badge>
                    </td>
                    <td className="px-5 py-3 text-xs font-bold text-brand-900">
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
  );
};
