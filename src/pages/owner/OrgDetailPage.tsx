import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  Clock,
  FolderKanban,
  Search,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { ownerService } from '@/services/ownerService';
import { useToast } from '@/context/ToastContext';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState, Spinner } from '@/components/ui/Feedback';
import { Input, Select } from '@/components/ui/FormControls';
import { Modal } from '@/components/ui/Modal';
import { StatCard } from '@/components/ui/StatCard';
import { extractApiError, formatRoleLabel } from '@/utils/format';
import type { Organization } from '@/types';

export const OrgDetailPage: React.FC = () => {
  const { companyId } = useParams<{ companyId: string }>();
  const { showToast } = useToast();

  const [org, setOrg] = useState<Organization | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const [memberForm, setMemberForm] = useState({
    first_name: '',
    last_name: '',
    email: '',
    designation: '',
    role: 'user' as 'super_admin' | 'admin' | 'user',
    password: '',
  });

  const loadCompany = useCallback(async () => {
    if (!companyId) return;
    setLoading(true);
    try {
      const res = await ownerService.getCompany(companyId);
      setOrg(res);
    } catch (err) {
      showToast(extractApiError(err, 'Failed to load organization details.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [companyId, showToast]);

  useEffect(() => {
    loadCompany();
  }, [loadCompany]);

  const filteredUsers = useMemo(() => {
    const users = org?.users || [];
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.employee_id.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q),
    );
  }, [org, search]);

  const handleToggleStatus = async () => {
    if (!org) return;
    const nextStatus = org.status === 'active' ? 'inactive' : 'active';
    setUpdatingStatus(true);
    try {
      const updated = await ownerService.updateCompany(org.id, { status: nextStatus });
      setOrg(updated);
      showToast(`Organization marked as ${nextStatus}.`, 'success');
    } catch (err) {
      showToast(extractApiError(err, 'Failed to update status.'), 'error');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!org) return;
    setSubmitting(true);
    try {
      await ownerService.addCompanyMember(org.id, {
        first_name: memberForm.first_name.trim(),
        last_name: memberForm.last_name.trim(),
        email: memberForm.email.trim(),
        designation: memberForm.designation.trim(),
        role: memberForm.role,
        password: memberForm.password || undefined,
      });
      showToast('Member added to organization.', 'success');
      setAddOpen(false);
      setMemberForm({
        first_name: '',
        last_name: '',
        email: '',
        designation: '',
        role: 'user',
        password: '',
      });
      await loadCompany();
    } catch (err) {
      showToast(extractApiError(err, 'Failed to add member.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Spinner label="Loading organization..." />;
  if (!org) {
    return (
      <EmptyState
        icon={Building2}
        title="Organization not found"
        action={
          <Link to="/owner">
            <Button variant="primary">Back to Organizations</Button>
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <Link
            to="/owner"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700 hover:text-brand-900"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            All Organizations
          </Link>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-brand-900">{org.name}</h1>
            <Badge variant={org.status === 'active' ? 'accent' : 'neutral'}>{org.status}</Badge>
          </div>
          <p className="text-xs text-slate-500">
            Identifier: <span className="font-mono">{org.url_identifier}</span> · Prefix:{' '}
            <span className="font-semibold text-brand-800">{org.prefix}</span>
            {org.industry ? ` · ${org.industry}` : ''}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="md"
            isLoading={updatingStatus}
            onClick={handleToggleStatus}
          >
            {org.status === 'active' ? 'Deactivate Org' : 'Activate Org'}
          </Button>
          <Button
            variant="accent"
            icon={<UserPlus className="w-4 h-4" />}
            onClick={() => setAddOpen(true)}
          >
            Add Member
          </Button>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Users" value={org.total_users} icon={Users} tone="brand" />
        <StatCard label="Active Users" value={org.active_users} icon={UserCheck} tone="accent" />
        <StatCard
          label="Timesheets Count"
          value={typeof org.timesheets_count === 'number' ? org.timesheets_count : '—'}
          subtitle={typeof org.timesheets_count === 'number' ? 'Logged entries' : 'Tenant-scoped metric'}
          icon={Clock}
          tone="brand"
        />
        <StatCard
          label="Super Admins"
          value={(org.role_counts?.super_admin || 0) + (org.role_counts?.superadmin || 0)}
          subtitle={`${org.role_counts?.admin || 0} admins · ${org.role_counts?.user || 0} users`}
          icon={FolderKanban}
          tone="accent"
        />
      </div>

      <Card padding="none" className="overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-brand-900">Organization Users</h2>
            <p className="text-xs text-slate-500">
              All registered members belonging to {org.name}.
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, role..."
              className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3.5 py-2 text-xs focus:border-accent-600 focus:outline-none focus:ring-2 focus:ring-accent-100"
            />
          </div>
        </div>

        {filteredUsers.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Users}
              title="No users found"
              description="Add a Super Admin or Employee to this organization."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/80 border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Employee ID</th>
                  <th className="px-5 py-3.5">Name</th>
                  <th className="px-5 py-3.5">Email</th>
                  <th className="px-5 py-3.5">Designation</th>
                  <th className="px-5 py-3.5">Role</th>
                  <th className="px-5 py-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-mono text-xs text-brand-800 font-semibold">
                      {u.employee_id || '—'}
                    </td>
                    <td className="px-5 py-3.5 font-medium text-brand-900">{u.name}</td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">{u.email}</td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">
                      {u.designation || '—'}
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge variant={u.role === 'user' ? 'neutral' : 'brand'}>
                        {formatRoleLabel(u.role)}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge variant={u.is_active ? 'accent' : 'danger'}>
                        {u.status || (u.is_active ? 'active' : 'inactive')}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        isOpen={addOpen}
        onClose={() => setAddOpen(false)}
        title={`Add Member to ${org.name}`}
      >
        <form onSubmit={handleAddMember} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Input
              label="First Name"
              required
              value={memberForm.first_name}
              onChange={(e) => setMemberForm({ ...memberForm, first_name: e.target.value })}
            />
            <Input
              label="Last Name"
              value={memberForm.last_name}
              onChange={(e) => setMemberForm({ ...memberForm, last_name: e.target.value })}
            />
          </div>
          <Input
            label="Email"
            type="email"
            required
            value={memberForm.email}
            onChange={(e) => setMemberForm({ ...memberForm, email: e.target.value })}
          />
          <div className="grid sm:grid-cols-2 gap-4">
            <Select
              label="Role"
              value={memberForm.role}
              onChange={(e) =>
                setMemberForm({
                  ...memberForm,
                  role: e.target.value as 'super_admin' | 'admin' | 'user',
                })
              }
              options={[
                { label: 'Employee (User)', value: 'user' },
                { label: 'Admin', value: 'admin' },
                { label: 'Super Admin', value: 'super_admin' },
              ]}
            />
            <Input
              label="Designation"
              value={memberForm.designation}
              onChange={(e) => setMemberForm({ ...memberForm, designation: e.target.value })}
              placeholder="Software Engineer"
            />
          </div>
          <Input
            label="Initial Password (Optional)"
            type="password"
            minLength={8}
            value={memberForm.password}
            onChange={(e) => setMemberForm({ ...memberForm, password: e.target.value })}
            hint="Leave blank to generate a temporary password."
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="accent" isLoading={submitting}>
              Add Member
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
