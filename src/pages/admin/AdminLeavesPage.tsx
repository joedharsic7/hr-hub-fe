import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarCheck, Check, X } from 'lucide-react';
import { leaveService } from '@/services/leaveService';
import { useToast } from '@/context/ToastContext';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState, Spinner, Tabs } from '@/components/ui/Feedback';
import { Textarea } from '@/components/ui/FormControls';
import { Modal } from '@/components/ui/Modal';
import { calculateInclusiveDays, formatDate } from '@/utils/date';
import { extractApiError, formatLeaveType } from '@/utils/format';
import type { LeaveRequest } from '@/types';

export const AdminLeavesPage: React.FC = () => {
  const { showToast } = useToast();

  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'pending' | 'approved' | 'rejected' | 'all'>('pending');
  const [processingId, setProcessingId] = useState<string | null>(null);

  const [declineTarget, setDeclineTarget] = useState<LeaveRequest | null>(null);
  const [declineReason, setDeclineReason] = useState('');

  const loadLeaves = useCallback(async () => {
    setLoading(true);
    try {
      const res = await leaveService.getLeaves();
      setLeaves(res);
    } catch (err) {
      showToast(extractApiError(err, 'Failed to load leave requests.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadLeaves();
  }, [loadLeaves]);

  const counts = useMemo(
    () => ({
      pending: leaves.filter((l) => l.status === 'pending').length,
      approved: leaves.filter((l) => l.status === 'approved').length,
      rejected: leaves.filter((l) => l.status === 'rejected').length,
      all: leaves.length,
    }),
    [leaves],
  );

  const filteredLeaves = useMemo(
    () => (filter === 'all' ? leaves : leaves.filter((l) => l.status === filter)),
    [filter, leaves],
  );

  const handleApprove = async (leave: LeaveRequest) => {
    setProcessingId(leave.id);
    try {
      const updated = await leaveService.approveLeave(leave.id);
      setLeaves((prev) => prev.map((l) => (l.id === leave.id ? updated : l)));
      showToast(
        `Approved ${leave.employee_name || 'employee'}'s leave request.`,
        'success',
      );
    } catch (err) {
      showToast(extractApiError(err, 'Could not approve leave request.'), 'error');
    } finally {
      setProcessingId(null);
    }
  };

  const handleDeclineSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!declineTarget) return;
    setProcessingId(declineTarget.id);
    try {
      const updated = await leaveService.rejectLeave(
        declineTarget.id,
        declineReason.trim() || 'Declined by administrator',
      );
      setLeaves((prev) => prev.map((l) => (l.id === declineTarget.id ? updated : l)));
      showToast('Leave request declined.', 'info');
      setDeclineTarget(null);
      setDeclineReason('');
    } catch (err) {
      showToast(extractApiError(err, 'Could not decline leave request.'), 'error');
    } finally {
      setProcessingId(null);
    }
  };

  if (loading) return <Spinner label="Loading leave requests..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-brand-900">Leave Requests</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Review employee leave applications. Approving deducts days from their leave balance.
          </p>
        </div>

        <Tabs
          activeKey={filter}
          onChange={(k) => setFilter(k as typeof filter)}
          tabs={[
            { key: 'pending', label: 'Pending', count: counts.pending },
            { key: 'approved', label: 'Approved', count: counts.approved },
            { key: 'rejected', label: 'Declined', count: counts.rejected },
            { key: 'all', label: 'All', count: counts.all },
          ]}
        />
      </div>

      <Card padding="none" className="overflow-hidden">
        {filteredLeaves.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={CalendarCheck}
              title={`No ${filter === 'all' ? '' : filter} leave requests`}
              description="Leave requests submitted by employees will appear here."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/80 border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Employee</th>
                  <th className="px-5 py-3.5">Type</th>
                  <th className="px-5 py-3.5">Dates & Duration</th>
                  <th className="px-5 py-3.5">Reason</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLeaves.map((leave) => {
                  const days = calculateInclusiveDays(leave.start_date, leave.end_date);
                  const isPending = leave.status === 'pending';
                  return (
                    <tr key={leave.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-brand-900">
                          {leave.employee_name || 'Employee'}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Applied {formatDate(leave.applied_on)}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <Badge variant="brand">{formatLeaveType(leave.leave_type)}</Badge>
                      </td>
                      <td className="px-5 py-4 text-xs">
                        <p className="font-medium text-brand-900">
                          {formatDate(leave.start_date)} – {formatDate(leave.end_date)}
                        </p>
                        <p className="text-slate-500">
                          {days} {days === 1 ? 'day' : 'days'}
                        </p>
                      </td>
                      <td className="px-5 py-4 text-xs text-slate-600 max-w-xs">
                        <p className="line-clamp-2">{leave.reason}</p>
                        {leave.rejection_reason && (
                          <p className="text-red-600 mt-1">Decline note: {leave.rejection_reason}</p>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <Badge
                          variant={
                            leave.status === 'approved'
                              ? 'accent'
                              : leave.status === 'rejected'
                                ? 'danger'
                                : 'neutral'
                          }
                        >
                          {leave.status}
                        </Badge>
                      </td>
                      <td className="px-5 py-4 text-right">
                        {isPending ? (
                          <div className="inline-flex items-center gap-2">
                            <Button
                              size="sm"
                              variant="accent"
                              isLoading={processingId === leave.id}
                              icon={<Check className="w-3.5 h-3.5" />}
                              onClick={() => handleApprove(leave)}
                            >
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={processingId === leave.id}
                              icon={<X className="w-3.5 h-3.5 text-red-600" />}
                              onClick={() => setDeclineTarget(leave)}
                            >
                              Decline
                            </Button>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">
                            {leave.approver_name ? `By ${leave.approver_name}` : 'Processed'}
                          </span>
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
        isOpen={Boolean(declineTarget)}
        onClose={() => {
          setDeclineTarget(null);
          setDeclineReason('');
        }}
        title="Decline Leave Request"
        subtitle={
          declineTarget
            ? `${declineTarget.employee_name || 'Employee'} · ${formatDate(
                declineTarget.start_date,
              )} to ${formatDate(declineTarget.end_date)}`
            : undefined
        }
      >
        <form onSubmit={handleDeclineSubmit} className="space-y-4">
          <Textarea
            label="Reason for Declining"
            required
            rows={3}
            value={declineReason}
            onChange={(e) => setDeclineReason(e.target.value)}
            placeholder="Provide a brief explanation for the employee..."
          />
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setDeclineTarget(null);
                setDeclineReason('');
              }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="danger"
              isLoading={Boolean(declineTarget && processingId === declineTarget.id)}
            >
              Confirm Decline
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
