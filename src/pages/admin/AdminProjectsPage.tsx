import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronRight, FolderKanban, Plus, Search, Users } from 'lucide-react';
import { projectService } from '@/services/projectService';
import { userService } from '@/services/userService';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState, Spinner } from '@/components/ui/Feedback';
import { Input, Select, Textarea } from '@/components/ui/FormControls';
import { Modal } from '@/components/ui/Modal';
import { extractApiError } from '@/utils/format';
import type { BasicUser, ProjectWithRoles } from '@/types';

export const AdminProjectsPage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [projects, setProjects] = useState<ProjectWithRoles[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [allUsers, setAllUsers] = useState<BasicUser[]>([]);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    name: '',
    description: '',
    owner: user?.id || '',
    selectedUsers: [] as string[],
  });

  const loadProjects = useCallback(async () => {
    setLoading(true);
    try {
      const res = await projectService.getProjectUserRoles({
        project_search: search.trim(),
        page,
        page_size: 12,
      });
      setProjects(res.results);
      setTotalPages(res.total_pages);
    } catch (err) {
      showToast(extractApiError(err, 'Failed to load projects.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [page, search, showToast]);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const openCreateModal = async () => {
    setCreateOpen(true);
    try {
      const users = await userService.listBasicUsers();
      setAllUsers(users);
      if (!form.owner && users.length > 0) {
        setForm((prev) => ({ ...prev, owner: user?.id || users[0].id }));
      }
    } catch {
      // ignore
    }
  };

  const toggleMember = (userId: string) => {
    setForm((prev) => ({
      ...prev,
      selectedUsers: prev.selectedUsers.includes(userId)
        ? prev.selectedUsers.filter((id) => id !== userId)
        : [...prev.selectedUsers, userId],
    }));
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      await projectService.createProject({
        name: form.name.trim(),
        description: form.description.trim(),
        owner: form.owner,
        user_projects: form.selectedUsers.map((uid) => ({
          user: uid,
          role: 'collaborator',
        })),
      });
      showToast('Project created successfully.', 'success');
      setCreateOpen(false);
      setForm({ name: '', description: '', owner: user?.id || '', selectedUsers: [] });
      await loadProjects();
    } catch (err) {
      showToast(extractApiError(err, 'Failed to create project.'), 'error');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-brand-900">Organization Projects</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Select a project to inspect assigned users, their timesheets, and attendance logs.
          </p>
        </div>
        <Button
          variant="accent"
          icon={<Plus className="w-4 h-4" />}
          onClick={openCreateModal}
        >
          New Project
        </Button>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search projects by name..."
            className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3.5 py-2 text-sm focus:border-accent-600 focus:outline-none focus:ring-2 focus:ring-accent-100"
          />
        </div>
      </div>

      {loading ? (
        <Spinner label="Loading projects..." />
      ) : projects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No projects found"
          description="Create a project to assign team members and track timesheets."
        />
      ) : (
        <>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {projects.map((proj) => (
              <Card
                key={proj.project_id}
                onClick={() => navigate(`/admin/projects/${proj.project_id}`)}
                className="flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-brand-800 text-white flex items-center justify-center shrink-0">
                      <FolderKanban className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-base font-semibold text-brand-900 truncate">
                        {proj.project_name}
                      </h3>
                      <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                        <Users className="w-3.5 h-3.5 text-accent-600" />
                        {proj.user_count} {proj.user_count === 1 ? 'member' : 'members'}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 shrink-0 mt-1" />
                </div>

                <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
                  {proj.users.slice(0, 4).map((u) => (
                    <Badge key={u.user_id} variant={u.role === 'owner' ? 'accent' : 'neutral'}>
                      {u.user_name}
                    </Badge>
                  ))}
                  {proj.users.length > 4 && (
                    <Badge variant="brand">+{proj.users.length - 4} more</Badge>
                  )}
                </div>
              </Card>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-end gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </Button>
              <span className="text-xs text-slate-600">
                Page {page} of {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          )}
        </>
      )}

      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create New Project"
      >
        <form onSubmit={handleCreateProject} className="space-y-4">
          <Input
            label="Project Name"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Core Platform Revamp"
          />
          <Textarea
            label="Description"
            required
            rows={3}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Brief scope and deliverables..."
          />
          <Select
            label="Project Owner"
            value={form.owner}
            onChange={(e) => setForm({ ...form, owner: e.target.value })}
            options={allUsers.map((u) => ({
              label: `${u.name} (${u.employee_id || u.email})`,
              value: u.id,
            }))}
          />
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-brand-800">Assign Collaborators</p>
            <div className="max-h-40 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100">
              {allUsers.map((u) => {
                const checked = form.selectedUsers.includes(u.id);
                return (
                  <label
                    key={u.id}
                    className="flex items-center gap-2.5 px-3 py-2 text-xs cursor-pointer hover:bg-slate-50"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleMember(u.id)}
                      className="rounded border-slate-300 text-accent-600 focus:ring-accent-500"
                    />
                    <span className="font-medium text-brand-900">{u.name}</span>
                    <span className="text-slate-400">({u.email})</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="accent" isLoading={creating}>
              Create Project
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
