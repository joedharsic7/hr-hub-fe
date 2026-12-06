import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarCheck, Plus } from 'lucide-react';
import { leaveService } from '@/services/leaveService';
import { useToast } from '@/context/ToastContext';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState, Spinner } from '@/components/ui/Feedback';
import { Input, Select, Textarea } from '@/components/ui/FormControls';
import { Modal } from '@/components/ui/Modal';
import { StatCard } from '@/components/ui/StatCard';
import { calculateInclusiveDays, formatDate, toISODate } from '@/utils/date';
import { extractApiError, formatLeaveType } from '@/utils/format';
import type { LeaveBalance, LeaveRequest, LeaveType } from '@/types';

const LEAVE_TYPE_OPTIONS: Array<{ label: string; value: LeaveType }> = [
  { label: 'Casual Leave', value: 'CASUAL' },
  { label: 'Sick Leave', value: 'SICK' },
  { label: 'Earned Leave', value: 'EARNED' },
  { label: 'Work From Home', value: 'WFH' },
  { label: 'Comp Off', value: 'COMP_OFF' },
];

export const LeavesPage: React.FC = () => {
  const { showToast } = useToast();

  const [balances, setBalances] = useState<LeaveBalance[]>([]);
  const [requests, setRequests] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);

  const [applyOpen, setApplyOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [withdrawTarget, setWithdrawTarget] = useState<LeaveRequest | null>(null);
  const [withdrawReason, setWithdrawReason] = useState('');
  const [withdrawing, setWithdrawing] = useState(false);
  const today = toISODate(new Date());
  const [form, setForm] = useState({
    leave_type: 'CASUAL' as LeaveType,
    start_date: today,
    end_date: today,
    reason: '',
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [balRes, reqRes] = await Promise.all([
        leaveService.getBalances(),
        leaveService.getLeaves(),
      ]);
      setBalances(balRes);
      setRequests(reqRes);
    } catch (err) {
      showToast(extractApiError(err, 'Failed to load leaves.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const onLiveNotification = () => {
      Promise.all([leaveService.getBalances(), leaveService.getLeaves()])
        .then(([balRes, reqRes]) => {
          setBalances(balRes);
          setRequests(reqRes);
        })
        .catch(() => {});
    };
    window.addEventListener('hrhub:notification', onLiveNotification);
    return () => window.removeEventListener('hrhub:notification', onLiveNotification);
  }, []);

  const totals = useMemo(() => {
    return balances.reduce(
      (acc, b) => {
        acc.total += b.total_days;
        acc.used += b.used_days;
        acc.remaining += b.remaining_days;
        return acc;
      },
      { total: 0, used: 0, remaining: 0 },
    );
  }, [balances]);

  const selectedTypeBalance = useMemo(
    () => balances.find((b) => b.leave_type === form.leave_type),
    [balances, form.leave_type],
  );

  const requestedDays = useMemo(
    () => calculateInclusiveDays(form.start_date, form.end_date),
    [form.start_date, form.end_date],
  );

  const handleApplyLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (requestedDays <= 0) {
      showToast('End date must be on or after start date.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await leaveService.createLeave({
        leave_type: form.leave_type,
        start_date: form.start_date,
        end_date: form.end_date,
        reason: form.reason.trim(),
      });
      showToast('Leave request submitted for approval.', 'success');
      setApplyOpen(false);
      setForm({ leave_type: 'CASUAL', start_date: today, end_date: today, reason: '' });
      await loadData();
    } catch (err) {
      showToast(extractApiError(err, 'Failed to submit leave request.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleWithdrawSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!withdrawTarget) return;
    setWithdrawing(true);
    try {
      await leaveService.withdrawLeave(withdrawTarget.id, withdrawReason.trim() || undefined);
      showToast('Withdrawal request sent to admin for approval.', 'info');
      setWithdrawTarget(null);
      setWithdrawReason('');
      await loadData();
    } catch (err) {
      showToast(extractApiError(err, 'Failed to request withdrawal.'), 'error');
    } finally {
      setWithdrawing(false);
    }
  };

  if (loading) return <Spinner label="Loading leave balances..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-brand-900">Leaves & Balances</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Track your available leave count and submit leave requests. Approved leaves automatically
            deduct from your balance.
          </p>
        </div>
        <Button
          variant="accent"
          icon={<Plus className="w-4 h-4" />}
          onClick={() => setApplyOpen(true)}
        >
          Apply Leave
        </Button>
      </div>

      {/* Summary metrics */}
      <div className="grid sm:grid-cols-3 gap-4">
        <StatCard
          label="Available Leave Count"
          value={totals.remaining}
          subtitle="Remaining days to use"
          icon={CalendarCheck}
          tone="accent"
        />
        <StatCard
          label="Approved / Used Leaves"
          value={totals.used}
          subtitle="Deducted after approval"
          icon={CalendarCheck}
          tone="brand"
        />
        <StatCard
          label="Total Allocated"
          value={totals.total}
          subtitle="Annual allowance"
          icon={CalendarCheck}
          tone="brand"
        />
      </div>

      {/* Category balance cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {balances.map((b) => (
          <Card key={b.id} padding="sm" className="space-y-2">
            <p className="text-xs font-semibold text-slate-500">{formatLeaveType(b.leave_type)}</p>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-bold text-brand-900">{b.remaining_days}</span>
              <span className="text-[11px] text-slate-500">avail.</span>
            </div>
            <div className="text-[11px] text-slate-500 flex justify-between pt-1 border-t border-slate-100">
              <span>Used: {b.used_days}</span>
              <span>Total: {b.total_days}</span>
            </div>
          </Card>
        ))}
      </div>

      {/* My Leave Requests table */}
      <Card padding="none" className="overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h2 className="text-base font-semibold text-brand-900">My Leave Applications</h2>
        </div>

        {requests.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={CalendarCheck}
              title="No leave applications yet"
              description="Click Apply Leave to submit a new request."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/80 border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Leave Type</th>
                  <th className="px-5 py-3.5">Dates</th>
                  <th className="px-5 py-3.5">Days</th>
                  <th className="px-5 py-3.5">Reason</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Reviewer Note</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {requests.map((req) => {
                  const days = calculateInclusiveDays(req.start_date, req.end_date);
                  const canWithdraw = req.status === 'pending' || req.status === 'approved';
                  const statusLabel =
                    req.status === 'withdrawal_requested'
                      ? 'Withdrawal Pending'
                      : req.status;
                  return (
                    <tr key={req.id}>
                      <td className="px-5 py-3.5">
                        <Badge variant="brand">{formatLeaveType(req.leave_type)}</Badge>
                      </td>
                      <td className="px-5 py-3.5 text-xs font-medium text-brand-900">
                        {formatDate(req.start_date)} – {formatDate(req.end_date)}
                      </td>
                      <td className="px-5 py-3.5 text-xs font-bold text-brand-900">
                        {days} {days === 1 ? 'day' : 'days'}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-600 max-w-xs">{req.reason}</td>
                      <td className="px-5 py-3.5">
                        <Badge
                          variant={
                            req.status === 'approved'
                              ? 'accent'
                              : req.status === 'rejected'
                                ? 'danger'
                                : req.status === 'withdrawal_requested'
                                  ? 'brand'
                                  : 'neutral'
                          }
                        >
                          {statusLabel}
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-500">
                        {req.status === 'withdrawal_requested'
                          ? 'Pending admin withdrawal approval'
                          : req.status === 'withdrawn'
                            ? 'Withdrawal approved'
                            : req.rejection_reason
                              ? req.rejection_reason
                              : req.approver_name
                                ? `Approved by ${req.approver_name}`
                                : 'Awaiting review'}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        {canWithdraw ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setWithdrawTarget(req)}
                          >
                            Withdraw
                          </Button>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        isOpen={applyOpen}
        onClose={() => setApplyOpen(false)}
        title="Apply for Leave"
        subtitle="Submit a leave request to your organization admin."
      >
        <form onSubmit={handleApplyLeave} className="space-y-4">
          <Select
            label="Leave Type"
            value={form.leave_type}
            onChange={(e) => setForm({ ...form, leave_type: e.target.value as LeaveType })}
            options={LEAVE_TYPE_OPTIONS.map((opt) => {
              const bal = balances.find((b) => b.leave_type === opt.value);
              return {
                label: `${opt.label} (${bal ? bal.remaining_days : 0} available)`,
                value: opt.value,
              };
            })}
          />

          <div className="grid sm:grid-cols-2 gap-4">
            <Input
              label="Start Date"
              type="date"
              required
              value={form.start_date}
              onChange={(e) => setForm({ ...form, start_date: e.target.value })}
            />
            <Input
              label="End Date"
              type="date"
              required
              min={form.start_date}
              value={form.end_date}
              onChange={(e) => setForm({ ...form, end_date: e.target.value })}
            />
          </div>

          <div className="rounded-xl bg-brand-50 border border-brand-100 px-4 py-2.5 flex items-center justify-between text-xs">
            <span className="font-medium text-brand-800">Requested Duration</span>
            <span className="font-bold text-brand-900">
              {requestedDays} {requestedDays === 1 ? 'day' : 'days'}
            </span>
          </div>

          {selectedTypeBalance && requestedDays > selectedTypeBalance.remaining_days && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
              Note: Requested duration ({requestedDays}d) exceeds your current available{' '}
              {formatLeaveType(form.leave_type)} balance ({selectedTypeBalance.remaining_days}d).
            </div>
          )}

          <Textarea
            label="Reason"
            required
            rows={3}
            value={form.reason}
            onChange={(e) => setForm({ ...form, reason: e.target.value })}
            placeholder="Brief description of your leave..."
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setApplyOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="accent" isLoading={submitting}>
              Submit Request
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(withdrawTarget)}
        onClose={() => {
          setWithdrawTarget(null);
          setWithdrawReason('');
        }}
        title="Withdraw Leave Request"
        subtitle={
          withdrawTarget
            ? `${formatLeaveType(withdrawTarget.leave_type)} · ${formatDate(
                withdrawTarget.start_date,
              )} to ${formatDate(withdrawTarget.end_date)}`
            : undefined
        }
      >
        <form onSubmit={handleWithdrawSubmit} className="space-y-4">
          <p className="text-xs text-slate-600">
            Your withdrawal request will be sent to an administrator for approval.
            {withdrawTarget?.status === 'approved'
              ? ' Once approved, deducted leave days will be restored to your balance.'
              : ''}
          </p>
          <Textarea
            label="Withdrawal Reason (Optional)"
            rows={3}
            value={withdrawReason}
            onChange={(e) => setWithdrawReason(e.target.value)}
            placeholder="Let your admin know why you are withdrawing this leave..."
          />
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setWithdrawTarget(null);
                setWithdrawReason('');
              }}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={withdrawing}>
              Request Withdrawal
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
