import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  CalendarCheck,
  Clock,
  FolderKanban,
  Users,
} from 'lucide-react';
import { adminService } from '@/services/adminService';
import { leaveService } from '@/services/leaveService';
import { projectService } from '@/services/projectService';
import { useToast } from '@/context/ToastContext';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Spinner } from '@/components/ui/Feedback';
import { StatCard } from '@/components/ui/StatCard';
import { formatDate } from '@/utils/date';
import { extractApiError, formatLeaveType } from '@/utils/format';
import type {
  AdminAnalyticsResponse,
  AdminStatsResponse,
  LeaveRequest,
  UpcomingAnniversary,
} from '@/types';

export const AdminDashboardPage: React.FC = () => {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<AdminStatsResponse | null>(null);
  const [analytics, setAnalytics] = useState<AdminAnalyticsResponse | null>(null);
  const [pendingLeaves, setPendingLeaves] = useState<LeaveRequest[]>([]);
  const [anniversaries, setAnniversaries] = useState<UpcomingAnniversary[]>([]);
  const [totalProjects, setTotalProjects] = useState(0);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [statsRes, analyticsRes, leavesRes, annivRes, projRolesRes] = await Promise.all([
        adminService.getStats(),
        adminService.getAnalytics(),
        leaveService.getLeaves(),
        adminService.getUpcomingAnniversaries(),
        projectService.getProjectUserRoles({ page: 1, page_size: 1 }),
      ]);
      setStats(statsRes);
      setAnalytics(analyticsRes);
      setPendingLeaves(
        leavesRes.filter(
          (l) => l.status === 'pending' || l.status === 'withdrawal_requested',
        ),
      );
      setAnniversaries(annivRes);
      setTotalProjects(projRolesRes.count);
    } catch (err) {
      showToast(extractApiError(err, 'Failed to load dashboard metrics.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const onLiveNotification = () => {
      leaveService
        .getLeaves()
        .then((leavesRes) =>
          setPendingLeaves(
            leavesRes.filter(
              (l) => l.status === 'pending' || l.status === 'withdrawal_requested',
            ),
          ),
        )
        .catch(() => {});
    };
    window.addEventListener('hrhub:notification', onLiveNotification);
    return () => window.removeEventListener('hrhub:notification', onLiveNotification);
  }, []);

  const handleQuickApprove = async (leave: LeaveRequest) => {
    try {
      if (leave.status === 'withdrawal_requested') {
        await leaveService.approveWithdrawal(leave.id);
        showToast('Leave withdrawal approved.', 'success');
      } else {
        await leaveService.approveLeave(leave.id);
        showToast('Leave approved and balance updated.', 'success');
      }
      setPendingLeaves((prev) => prev.filter((l) => l.id !== leave.id));
    } catch (err) {
      showToast(extractApiError(err, 'Unable to process request.'), 'error');
    }
  };

  if (loading) return <Spinner label="Loading organization dashboard..." />;

  const trend = analytics?.attendance_trend || [];
  const maxPresent = Math.max(1, ...trend.map((d) => d.present));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-brand-900">Organization Dashboard</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Track workforce attendance, active projects, timesheets, and leave approvals.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/admin/projects">
            <Button variant="outline">View Projects</Button>
          </Link>
          <Link to="/admin/leaves">
            <Button variant="accent">Review Leaves ({pendingLeaves.length})</Button>
          </Link>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Active Employees"
          value={analytics?.active_employees ?? 0}
          icon={Users}
          tone="brand"
        />
        <StatCard
          label="Organization Projects"
          value={totalProjects}
          icon={FolderKanban}
          tone="accent"
        />
        <StatCard
          label="Timesheets Submitted"
          value={stats?.timesheets_submitted ?? 0}
          subtitle="User-month submissions"
          icon={Clock}
          tone="brand"
        />
        <StatCard
          label="Pending Leave Requests"
          value={pendingLeaves.length}
          subtitle="Awaiting approval"
          icon={CalendarCheck}
          tone="accent"
        />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* 7-day attendance trend bar chart */}
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-base font-semibold text-brand-900">7-Day Attendance Trend</h2>
              <p className="text-xs text-slate-500">Daily employee check-ins across your organization</p>
            </div>
            <Badge variant="brand">Last 7 Days</Badge>
          </div>
          <div className="grid grid-cols-7 gap-3 items-end h-44 pt-4">
            {trend.map((day) => {
              const heightPct = Math.max(8, Math.round((day.present / maxPresent) * 100));
              const shortLabel = new Date(`${day.date}T00:00:00`).toLocaleDateString('en-US', {
                weekday: 'short',
              });
              return (
                <div key={day.date} className="flex flex-col items-center gap-2 h-full justify-end">
                  <span className="text-xs font-bold text-brand-900">{day.present}</span>
                  <div className="w-full max-w-[42px] bg-slate-100 rounded-t-xl flex items-end h-28 overflow-hidden">
                    <div
                      className="w-full bg-gradient-to-t from-brand-800 to-accent-600 rounded-t-xl transition-all duration-300"
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-medium text-slate-500">{shortLabel}</span>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Project distribution */}
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-brand-900">Projects Headcount</h2>
            <Link
              to="/admin/projects"
              className="text-xs font-semibold text-accent-700 hover:text-accent-800 inline-flex items-center gap-1"
            >
              All <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="space-y-3">
            {(analytics?.project_distribution || []).slice(0, 6).map((proj) => (
              <div key={proj.name} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-brand-900 truncate">{proj.name}</span>
                  <span className="font-semibold text-accent-700">{proj.member_count} members</span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-brand-800"
                    style={{
                      width: `${Math.min(100, Math.max(12, proj.member_count * 15))}%`,
                    }}
                  />
                </div>
              </div>
            ))}
            {(analytics?.project_distribution || []).length === 0 && (
              <p className="text-xs text-slate-500 py-6 text-center">No projects created yet.</p>
            )}
          </div>
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Pending leaves quick review */}
        <Card>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-brand-900">Pending Leave Approvals</h2>
              <p className="text-xs text-slate-500">Approve directly or open Leave Requests for details</p>
            </div>
            <Link
              to="/admin/leaves"
              className="text-xs font-semibold text-accent-700 hover:text-accent-800"
            >
              Manage all
            </Link>
          </div>

          {pendingLeaves.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">
              All caught up — no pending leave requests.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {pendingLeaves.slice(0, 5).map((leave) => (
                <div key={leave.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-brand-900 truncate">
                        {leave.employee_name || 'Employee'}
                      </p>
                      {leave.status === 'withdrawal_requested' && (
                        <Badge variant="brand">Withdrawal</Badge>
                      )}
                    </div>
                    <p className="text-xs text-slate-500">
                      {formatLeaveType(leave.leave_type)} · {formatDate(leave.start_date)} to{' '}
                      {formatDate(leave.end_date)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      size="sm"
                      variant="accent"
                      onClick={() => handleQuickApprove(leave)}
                    >
                      {leave.status === 'withdrawal_requested' ? 'Approve Withdrawal' : 'Approve'}
                    </Button>
                    <Link to="/admin/leaves">
                      <Button size="sm" variant="outline">
                        Review
                      </Button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Upcoming work anniversaries */}
        <Card>
          <div className="flex items-center gap-2 mb-4">
            <Award className="w-5 h-5 text-accent-600" />
            <div>
              <h2 className="text-base font-semibold text-brand-900">Upcoming Anniversaries</h2>
              <p className="text-xs text-slate-500">Employee milestones this month</p>
            </div>
          </div>
          {anniversaries.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">
              No work anniversaries this month.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {anniversaries.map((a, idx) => (
                <div key={`${a.name}-${idx}`} className="py-3 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-brand-900">{a.name}</p>
                    <p className="text-xs text-slate-500">{a.date}</p>
                  </div>
                  <Badge variant="accent">{a.years}</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};
