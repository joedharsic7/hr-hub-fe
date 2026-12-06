import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CalendarDays, Clock, FileText, Plus } from 'lucide-react';
import { projectService } from '@/services/projectService';
import { timesheetService } from '@/services/timesheetService';
import { useToast } from '@/context/ToastContext';
import { TimesheetTable } from '@/components/timesheet/TimesheetTable';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Feedback';
import { Input, Select, Textarea } from '@/components/ui/FormControls';
import { Modal } from '@/components/ui/Modal';
import { StatCard } from '@/components/ui/StatCard';
import { toISODate } from '@/utils/date';
import { extractApiError } from '@/utils/format';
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

  const openCreateModal = (dateStr?: string) => {
    setEditingEntry(null);
    const defaultProject =
      projects.find((p) => p.id === filterProjectId)?.user_project_id ||
      projects[0]?.user_project_id ||
      '';
    setForm({
      user_project: defaultProject,
      date: dateStr || toISODate(new Date()),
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

  const selectedProject = projects.find((p) => p.id === filterProjectId);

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
          onClick={() => openCreateModal()}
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

      {projects.length === 0 && (
        <div className="rounded-xl border border-amber-200/80 bg-amber-50/80 px-4 py-3 text-xs font-medium text-amber-800">
          You need at least one assigned project before logging timesheets.
        </div>
      )}

      <TimesheetTable
        selectedMonth={selectedMonth}
        onMonthChange={setSelectedMonth}
        timesheets={timesheets}
        totalDuration={stats.total_duration}
        leaveDays={stats.leave_days}
        subtitle={selectedProject ? selectedProject.name : 'ALL PROJECTS'}
        title="Detailed View"
        showProjectColumn={!filterProjectId}
        canLog={projects.length > 0}
        onLogDate={(dateStr) => openCreateModal(dateStr)}
        onEditEntry={openEditModal}
        onDeleteEntry={handleDelete}
        headerControls={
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
        }
      />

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
