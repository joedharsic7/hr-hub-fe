import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building2,
  CheckCircle2,
  ChevronRight,
  Plus,
  Search,
  Users,
} from 'lucide-react';
import { ownerService } from '@/services/ownerService';
import { useToast } from '@/context/ToastContext';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState, Spinner } from '@/components/ui/Feedback';
import { Input } from '@/components/ui/FormControls';
import { Modal } from '@/components/ui/Modal';
import { StatCard } from '@/components/ui/StatCard';
import { formatDate } from '@/utils/date';
import { extractApiError } from '@/utils/format';
import type { Organization, OwnerDashboardResponse } from '@/types';

export const OwnerDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [data, setData] = useState<OwnerDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);

  const [form, setForm] = useState({
    name: '',
    prefix: '',
    industry: '',
    email: '',
    phone: '',
    super_admin_first_name: '',
    super_admin_last_name: '',
    super_admin_email: '',
    super_admin_password: '',
  });

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await ownerService.getDashboard();
      setData(res);
    } catch (err) {
      showToast(extractApiError(err, 'Failed to load organizations.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const filteredCompanies = useMemo(() => {
    const companies = data?.companies || [];
    const q = search.trim().toLowerCase();
    if (!q) return companies;
    return companies.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.url_identifier.toLowerCase().includes(q) ||
        c.industry.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q),
    );
  }, [data, search]);

  const handleCreateCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      await ownerService.createCompany({
        name: form.name.trim(),
        prefix: form.prefix.trim() || undefined,
        industry: form.industry.trim(),
        email: form.email.trim() || undefined,
        phone: form.phone.trim(),
        super_admin_first_name: form.super_admin_first_name.trim() || undefined,
        super_admin_last_name: form.super_admin_last_name.trim() || undefined,
        super_admin_email: form.super_admin_email.trim() || undefined,
        super_admin_password: form.super_admin_password || undefined,
      });
      showToast('Organization created successfully.', 'success');
      setCreateOpen(false);
      setForm({
        name: '',
        prefix: '',
        industry: '',
        email: '',
        phone: '',
        super_admin_first_name: '',
        super_admin_last_name: '',
        super_admin_email: '',
        super_admin_password: '',
      });
      await loadDashboard();
    } catch (err) {
      showToast(extractApiError(err, 'Failed to create organization.'), 'error');
    } finally {
      setCreating(false);
    }
  };

  if (loading) return <Spinner label="Loading platform organizations..." />;

  const summary = data?.summary || {
    total_companies: 0,
    active_companies: 0,
    total_users: 0,
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-brand-900">Organizations Overview</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Monitor all tenant organizations, their user rosters, and platform activity.
          </p>
        </div>
        <Button
          variant="accent"
          icon={<Plus className="w-4 h-4" />}
          onClick={() => setCreateOpen(true)}
        >
          New Organization
        </Button>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        <StatCard
          label="Total Organizations"
          value={summary.total_companies}
          icon={Building2}
          tone="brand"
        />
        <StatCard
          label="Active Organizations"
          value={summary.active_companies}
          icon={CheckCircle2}
          tone="accent"
        />
        <StatCard
          label="Total Platform Users"
          value={summary.total_users}
          icon={Users}
          tone="brand"
        />
      </div>

      <Card padding="none" className="overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-brand-900">All Organizations</h2>
            <p className="text-xs text-slate-500">
              Click any organization to inspect its users, roles, and activity counts.
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search org name, industry, slug..."
              className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3.5 py-2 text-xs focus:border-accent-600 focus:outline-none focus:ring-2 focus:ring-accent-100"
            />
          </div>
        </div>

        {filteredCompanies.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Building2}
              title="No organizations found"
              description="Create your first organization or adjust your search query."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/80 border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Organization</th>
                  <th className="px-5 py-3.5">Identifier / Prefix</th>
                  <th className="px-5 py-3.5">Users</th>
                  <th className="px-5 py-3.5">Timesheets</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Created</th>
                  <th className="px-5 py-3.5 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCompanies.map((org: Organization) => (
                  <tr
                    key={org.id}
                    onClick={() => navigate(`/owner/companies/${org.id}`)}
                    className="hover:bg-brand-50/40 cursor-pointer transition-colors"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-brand-800 text-white flex items-center justify-center text-xs font-bold shrink-0">
                          {org.prefix || org.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-semibold text-brand-900">{org.name}</p>
                          <p className="text-xs text-slate-500">
                            {org.industry || org.email || 'General'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <span className="font-mono text-xs text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md">
                        {org.url_identifier}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="text-xs">
                        <span className="font-semibold text-brand-900">{org.total_users}</span>
                        <span className="text-slate-500"> total</span>
                        <span className="text-slate-400"> · </span>
                        <span className="font-medium text-accent-700">{org.active_users} active</span>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-xs font-medium text-slate-700">
                      {typeof org.timesheets_count === 'number' ? org.timesheets_count : '—'}
                    </td>
                    <td className="px-5 py-4">
                      <Badge variant={org.status === 'active' ? 'accent' : 'neutral'}>
                        {org.status}
                      </Badge>
                    </td>
                    <td className="px-5 py-4 text-xs text-slate-500">{formatDate(org.created)}</td>
                    <td className="px-5 py-4 text-right">
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-accent-700">
                        Open <ChevronRight className="w-4 h-4" />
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
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Organization"
        subtitle="Provision a new tenant workspace and optional Super Admin."
      >
        <form onSubmit={handleCreateCompany} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Input
              label="Organization Name"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Acme Corp"
            />
            <Input
              label="Employee ID Prefix"
              maxLength={6}
              value={form.prefix}
              onChange={(e) => setForm({ ...form, prefix: e.target.value.toUpperCase() })}
              placeholder="AC"
            />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <Input
              label="Industry"
              value={form.industry}
              onChange={(e) => setForm({ ...form, industry: e.target.value })}
              placeholder="Software / Services"
            />
            <Input
              label="Contact Email"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="ops@acme.com"
            />
          </div>

          <div className="pt-3 border-t border-slate-100">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
              Initial Super Admin (Optional)
            </p>
            <div className="grid sm:grid-cols-2 gap-4">
              <Input
                label="First Name"
                value={form.super_admin_first_name}
                onChange={(e) => setForm({ ...form, super_admin_first_name: e.target.value })}
              />
              <Input
                label="Last Name"
                value={form.super_admin_last_name}
                onChange={(e) => setForm({ ...form, super_admin_last_name: e.target.value })}
              />
              <Input
                label="Admin Email"
                type="email"
                value={form.super_admin_email}
                onChange={(e) => setForm({ ...form, super_admin_email: e.target.value })}
              />
              <Input
                label="Admin Password"
                type="password"
                minLength={8}
                value={form.super_admin_password}
                onChange={(e) => setForm({ ...form, super_admin_password: e.target.value })}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="accent" isLoading={creating}>
              Create Organization
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
