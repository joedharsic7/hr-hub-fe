import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CalendarDays, Clock, FileText, Pencil, Plus, Trash2 } from 'lucide-react';
import { projectService } from '@/services/projectService';
import { timesheetService } from '@/services/timesheetService';
import { useToast } from '@/context/ToastContext';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState, Spinner } from '@/components/ui/Feedback';
import { Input, Select, Textarea } from '@/components/ui/FormControls';
import { Modal } from '@/components/ui/Modal';
import { StatCard } from '@/components/ui/StatCard';
import { formatDate, toISODate } from '@/utils/date';
import { extractApiError, formatWorkType } from '@/utils/format';
import type { ProjectItem, TimesheetEntry, WorkType } from '@/types';

const WORK_TYPES: Array<{ label: string; value: WorkType }> = [
  { label: 'Working', value: 'working' },
  { label: 'Half Day Leave', value: 'half_day_leave' },
  { label: 'Full Day Leave', value: 'full_day_leave' },
  { label: 'Weekend', value: 'weekend' },
  { label: 'Holiday', value: 'holiday' },
];

export const TimesheetsPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialProjectId = searchParams.get('projectId') || '';
  const { showToast } = useToast();

  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [timesheets, setTimesheets] = useState<TimesheetEntry[]>([]);
  const [stats, setStats] = useState({ total_duration: 0, leave_days: 0 });
  const [loading, setLoading] = useState(true);

  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });
  const [filterProjectId, setFilterProjectId] = useState(initialProjectId);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<TimesheetEntry | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    user_project: '',
    date: toISODate(new Date()),
    task_name: '',
    description: '',
    duration: '8',
    work_type: 'working' as WorkType,
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    const [yrStr, moStr] = selectedMonth.split('-');
    try {
      const [projRes, tsRes] = await Promise.all([
        projectService.getMyProjects(),
        timesheetService.getTimesheets({
          month: Number(moStr),
          year: Number(yrStr),
          project_id: filterProjectId || undefined,
        }),
      ]);
      setProjects(projRes);
      setTimesheets(tsRes.timesheets);
      setStats(tsRes.statistics);
    } catch (err) {
      showToast(extractApiError(err, 'Failed to load timesheets.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [filterProjectId, selectedMonth, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreateModal = () => {
    setEditingEntry(null);
    const defaultProject =
      projects.find((p) => p.id === filterProjectId)?.user_project_id ||
      projects[0]?.user_project_id ||
      '';
    setForm({
      user_project: defaultProject,
      date: toISODate(new Date()),
      task_name: '',
      description: '',
      duration: '8',
      work_type: 'working',
    });
    setModalOpen(true);
  };

  const openEditModal = (entry: TimesheetEntry) => {
    setEditingEntry(entry);
    setForm({
      user_project: entry.user_project,
      date: entry.date,
      task_name: entry.task_name || '',
      description: entry.description || '',
      duration: entry.duration != null ? String(entry.duration) : '',
      work_type: entry.work_type,
    });
    setModalOpen(true);
  };

  const isLeaveWorkType =
    form.work_type === 'full_day_leave' || form.work_type === 'half_day_leave';

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.user_project) {
      showToast('Please select a project.', 'error');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        user_project: form.user_project,
        date: form.date,
        work_type: form.work_type,
        task_name: isLeaveWorkType ? form.task_name.trim() || null : form.task_name.trim(),
        description: form.description.trim(),
        duration: isLeaveWorkType
          ? form.duration
            ? Number(form.duration)
            : null
          : Number(form.duration),
      };

      if (editingEntry) {
        await timesheetService.updateTimesheet(editingEntry.id, payload);
        showToast('Timesheet entry updated.', 'success');
      } else {
        await timesheetService.createTimesheet(payload);
        showToast('Timesheet entry logged.', 'success');
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      showToast(extractApiError(err, 'Failed to save timesheet.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await timesheetService.deleteTimesheet(id);
      showToast('Entry deleted.', 'info');
      await loadData();
    } catch (err) {
      showToast(extractApiError(err, 'Failed to delete entry.'), 'error');
    }
  };

  if (loading) return <Spinner label="Loading timesheets..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-brand-900">My Timesheets</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Log daily tasks and working hours against your assigned projects.
          </p>
        </div>
        <Button
          variant="accent"
          icon={<Plus className="w-4 h-4" />}
          disabled={projects.length === 0}
          onClick={openCreateModal}
        >
          Log Timesheet
        </Button>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        <StatCard
          label="Total Hours"
          value={`${stats.total_duration.toFixed(1)} hrs`}
          icon={Clock}
          tone="accent"
        />
        <StatCard label="Entries" value={timesheets.length} icon={FileText} tone="brand" />
        <StatCard
          label="Leave Days Logged"
          value={stats.leave_days}
          icon={CalendarDays}
          tone="brand"
        />
      </div>

      <Card padding="none" className="overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-wrap items-center gap-3">
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-brand-900 focus:border-accent-600 focus:outline-none"
          />
          <select
            value={filterProjectId}
            onChange={(e) => setFilterProjectId(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-brand-900 focus:border-accent-600 focus:outline-none"
          >
            <option value="">All Projects</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        {timesheets.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Clock}
              title="No timesheet entries"
              description={
                projects.length === 0
                  ? 'You need at least one assigned project before logging timesheets.'
                  : 'Log your first entry for this month.'
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/80 border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Date</th>
                  <th className="px-5 py-3.5">Project</th>
                  <th className="px-5 py-3.5">Task & Description</th>
                  <th className="px-5 py-3.5">Work Type</th>
                  <th className="px-5 py-3.5">Hours</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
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
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(ts)}
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-brand-800"
                          title="Edit"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(ts.id)}
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingEntry ? 'Edit Timesheet Entry' : 'Log Timesheet'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Select
            label="Project"
            required
            value={form.user_project}
            onChange={(e) => setForm({ ...form, user_project: e.target.value })}
            options={projects
              .filter((p) => Boolean(p.user_project_id))
              .map((p) => ({
                label: p.name,
                value: p.user_project_id as string,
              }))}
          />

          <div className="grid sm:grid-cols-2 gap-4">
            <Input
              label="Date"
              type="date"
              required
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
            />
            <Select
              label="Work Type"
              value={form.work_type}
              onChange={(e) => setForm({ ...form, work_type: e.target.value as WorkType })}
              options={WORK_TYPES}
            />
          </div>

          {!isLeaveWorkType && (
            <div className="grid sm:grid-cols-2 gap-4">
              <Input
                label="Task Name"
                required
                value={form.task_name}
                onChange={(e) => setForm({ ...form, task_name: e.target.value })}
                placeholder="API Integration"
              />
              <Input
                label="Duration (hours)"
                type="number"
                step="0.5"
                min="0.5"
                max="24"
                required
                value={form.duration}
                onChange={(e) => setForm({ ...form, duration: e.target.value })}
              />
            </div>
          )}

          <Textarea
            label="Description"
            rows={3}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Summary of work completed..."
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="accent" isLoading={saving}>
              {editingEntry ? 'Save Changes' : 'Submit Entry'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
