import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ChevronRight,
  Clock,
  FolderKanban,
  Search,
  UserPlus,
  Users,
} from 'lucide-react';
import { projectService } from '@/services/projectService';
import { userService } from '@/services/userService';
import { useToast } from '@/context/ToastContext';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState, Spinner } from '@/components/ui/Feedback';
import { Select } from '@/components/ui/FormControls';
import { Modal } from '@/components/ui/Modal';
import { StatCard } from '@/components/ui/StatCard';
import { extractApiError } from '@/utils/format';
import type { BasicUser, ProjectUsersDetailResponse } from '@/types';

export const AdminProjectDetailPage: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [detail, setDetail] = useState<ProjectUsersDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [assignOpen, setAssignOpen] = useState(false);
  const [allUsers, setAllUsers] = useState<BasicUser[]>([]);
  const [assignUserId, setAssignUserId] = useState('');
  const [assignRole, setAssignRole] = useState<'collaborator' | 'owner'>('collaborator');
  const [assigning, setAssigning] = useState(false);

  const loadDetail = useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    try {
      const res = await projectService.getProjectUsersDetail(projectId, {
        user_search: search.trim(),
        page: 1,
        page_size: 50,
      });
      setDetail(res);
    } catch (err) {
      showToast(extractApiError(err, 'Failed to load project details.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [projectId, search, showToast]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const openAssignModal = async () => {
    setAssignOpen(true);
    try {
      const users = await userService.listBasicUsers();
      setAllUsers(users);
      if (users.length > 0 && !assignUserId) {
        setAssignUserId(users[0].id);
      }
    } catch {
      // ignore
    }
  };

  const handleAssignUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectId || !assignUserId) return;
    setAssigning(true);
    try {
      await projectService.assignUserToProject(projectId, assignUserId, assignRole);
      showToast('User assigned to project.', 'success');
      setAssignOpen(false);
      await loadDetail();
    } catch (err) {
      showToast(extractApiError(err, 'Failed to assign user.'), 'error');
    } finally {
      setAssigning(false);
    }
  };

  if (loading) return <Spinner label="Loading project members..." />;
  if (!detail) {
    return (
      <EmptyState
        icon={FolderKanban}
        title="Project not found"
        action={
          <Link to="/admin/projects">
            <Button variant="primary">Back to Projects</Button>
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <Link
            to="/admin/projects"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700 hover:text-brand-900 mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            All Projects
          </Link>
          <h1 className="text-2xl font-bold text-brand-900">{detail.project_name}</h1>
          {detail.project_description && (
            <p className="text-sm text-slate-500 mt-0.5">{detail.project_description}</p>
          )}
        </div>
        <Button
          variant="accent"
          icon={<UserPlus className="w-4 h-4" />}
          onClick={openAssignModal}
        >
          Assign User
        </Button>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <StatCard label="Assigned Members" value={detail.count} icon={Users} tone="brand" />
        <StatCard
          label="Total Logged Hours"
          value={`${detail.total_duration.toFixed(1)} hrs`}
          icon={Clock}
          tone="accent"
        />
      </div>

      <Card padding="none" className="overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-brand-900">Project Team Members</h2>
            <p className="text-xs text-slate-500">
              Select any member to inspect their timesheets and attendance calendar.
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter members..."
              className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3.5 py-2 text-xs focus:border-accent-600 focus:outline-none focus:ring-2 focus:ring-accent-100"
            />
          </div>
        </div>

        {detail.users.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Users}
              title="No members assigned"
              description="Assign employees to this project to start tracking timesheets."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/80 border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Member</th>
                  <th className="px-5 py-3.5">Email</th>
                  <th className="px-5 py-3.5">Designation</th>
                  <th className="px-5 py-3.5">Project Role</th>
                  <th className="px-5 py-3.5 text-right">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {detail.users.map((u) => (
                  <tr
                    key={u.user_project_id}
                    onClick={() =>
                      navigate(
                        `/admin/users/${u.user_id}?userProjectId=${u.user_project_id}&projectName=${encodeURIComponent(
                          detail.project_name,
                        )}`,
                      )
                    }
                    className="hover:bg-brand-50/40 cursor-pointer transition-colors"
                  >
                    <td className="px-5 py-4 font-semibold text-brand-900">{u.user_name}</td>
                    <td className="px-5 py-4 text-xs text-slate-600">{u.email}</td>
                    <td className="px-5 py-4 text-xs text-slate-600">{u.designation || '—'}</td>
                    <td className="px-5 py-4">
                      <Badge variant={u.role === 'owner' ? 'accent' : 'neutral'}>{u.role}</Badge>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-accent-700">
                        Timesheet & Attendance <ChevronRight className="w-4 h-4" />
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        isOpen={assignOpen}
        onClose={() => setAssignOpen(false)}
        title={`Assign Member to ${detail.project_name}`}
      >
        <form onSubmit={handleAssignUser} className="space-y-4">
          <Select
            label="Employee"
            value={assignUserId}
            onChange={(e) => setAssignUserId(e.target.value)}
            options={allUsers.map((u) => ({
              label: `${u.name} (${u.email})`,
              value: u.id,
            }))}
          />
          <Select
            label="Project Role"
            value={assignRole}
            onChange={(e) => setAssignRole(e.target.value as 'owner' | 'collaborator')}
            options={[
              { label: 'Collaborator', value: 'collaborator' },
              { label: 'Owner', value: 'owner' },
            ]}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setAssignOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="accent" isLoading={assigning}>
              Assign
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
