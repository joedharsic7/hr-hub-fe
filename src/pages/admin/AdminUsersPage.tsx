import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronRight, Plus, Search, Users } from 'lucide-react';
import { userService } from '@/services/userService';
import { useToast } from '@/context/ToastContext';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState, Spinner } from '@/components/ui/Feedback';
import { Input, Select } from '@/components/ui/FormControls';
import { Modal } from '@/components/ui/Modal';
import { toISODate } from '@/utils/date';
import { extractApiError, formatRoleLabel } from '@/utils/format';
import type { AdminUserItem } from '@/types';

export const AdminUsersPage: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    email: '',
    designation: '',
    role: 'user' as 'user' | 'admin' | 'super_admin',
    date_of_joining: toISODate(new Date()),
    password: '',
  });

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await userService.getAdminUsers({
        search: search.trim(),
        page,
        page_size: 15,
      });
      setUsers(res.users);
      setTotalPages(res.total_pages);
    } catch (err) {
      showToast(extractApiError(err, 'Failed to load employees.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [page, search, showToast]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      await userService.createUser({
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim(),
        email: form.email.trim(),
        designation: form.designation.trim(),
        role: form.role,
        date_of_joining: form.date_of_joining,
        password: form.password || undefined,
      });
      showToast('Employee created successfully.', 'success');
      setCreateOpen(false);
      setForm({
        first_name: '',
        last_name: '',
        email: '',
        designation: '',
        role: 'user',
        date_of_joining: toISODate(new Date()),
        password: '',
      });
      await loadUsers();
    } catch (err) {
      showToast(extractApiError(err, 'Failed to create employee.'), 'error');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-brand-900">Employees Directory</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Click any employee to view their timesheets and attendance punches.
          </p>
        </div>
        <Button
          variant="accent"
          icon={<Plus className="w-4 h-4" />}
          onClick={() => setCreateOpen(true)}
        >
          Add Employee
        </Button>
      </div>

      <Card padding="none" className="overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setPage(1);
                setSearch(e.target.value);
              }}
              placeholder="Search name, email, designation..."
              className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3.5 py-2 text-xs focus:border-accent-600 focus:outline-none focus:ring-2 focus:ring-accent-100"
            />
          </div>
        </div>

        {loading ? (
          <Spinner label="Loading employees..." />
        ) : users.length === 0 ? (
          <div className="p-6">
            <EmptyState icon={Users} title="No employees found" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/80 border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">ID</th>
                  <th className="px-5 py-3.5">Name</th>
                  <th className="px-5 py-3.5">Role</th>
                  <th className="px-5 py-3.5">Projects</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr
                    key={u.id}
                    onClick={() => navigate(`/admin/users/${u.id}`)}
                    className="hover:bg-brand-50/40 cursor-pointer transition-colors"
                  >
                    <td className="px-5 py-4 font-mono text-xs font-semibold text-brand-800">
                      {u.employee_id || '—'}
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-semibold text-brand-900">{u.name}</p>
                      <p className="text-xs text-slate-500">
                        {u.email} {u.designation ? `· ${u.designation}` : ''}
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      <Badge variant={u.role === 'user' ? 'neutral' : 'brand'}>
                        {formatRoleLabel(u.role)}
                      </Badge>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex flex-wrap gap-1">
                        {u.projects.slice(0, 2).map((p) => (
                          <Badge key={p.project_id} variant="neutral">
                            {p.project_name}
                          </Badge>
                        ))}
                        {u.projects.length > 2 && (
                          <Badge variant="brand">+{u.projects.length - 2}</Badge>
                        )}
                        {u.projects.length === 0 && (
                          <span className="text-xs text-slate-400">None</span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <Badge variant={u.is_active ? 'accent' : 'danger'}>
                        {u.status || (u.is_active ? 'active' : 'inactive')}
                      </Badge>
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

        {totalPages > 1 && (
          <div className="p-4 border-t border-slate-100 flex items-center justify-end gap-2">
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
      </Card>

      <Modal isOpen={createOpen} onClose={() => setCreateOpen(false)} title="Add Employee">
        <form onSubmit={handleCreateUser} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Input
              label="First Name"
              required
              value={form.first_name}
              onChange={(e) => setForm({ ...form, first_name: e.target.value })}
            />
            <Input
              label="Last Name"
              required
              value={form.last_name}
              onChange={(e) => setForm({ ...form, last_name: e.target.value })}
            />
          </div>
          <Input
            label="Work Email"
            type="email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
          <div className="grid sm:grid-cols-2 gap-4">
            <Select
              label="Role"
              value={form.role}
              onChange={(e) =>
                setForm({ ...form, role: e.target.value as 'user' | 'admin' | 'super_admin' })
              }
              options={[
                { label: 'Employee', value: 'user' },
                { label: 'Admin', value: 'admin' },
                { label: 'Super Admin', value: 'super_admin' },
              ]}
            />
            <Input
              label="Date of Joining"
              type="date"
              required
              value={form.date_of_joining}
              onChange={(e) => setForm({ ...form, date_of_joining: e.target.value })}
            />
          </div>
          <Input
            label="Designation"
            value={form.designation}
            onChange={(e) => setForm({ ...form, designation: e.target.value })}
            placeholder="Frontend Developer"
          />
          <Input
            label="Initial Password (Optional)"
            type="password"
            minLength={8}
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            hint="If omitted, a temporary password is generated and emailed."
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="accent" isLoading={creating}>
              Create Employee
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
