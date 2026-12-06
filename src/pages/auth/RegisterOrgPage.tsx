import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Building2 } from 'lucide-react';
import { authService } from '@/services/authService';
import { useToast } from '@/context/ToastContext';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/FormControls';
import { extractApiError } from '@/utils/format';

export const RegisterOrgPage: React.FC = () => {
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    org_name: '',
    country: 'India',
    state: '',
    phone: '',
    password: '',
    confirm_password: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const update = (field: keyof typeof form, value: string) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirm_password) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      await authService.signup(form);
      showToast('Organization registered! Please sign in.', 'success');
      navigate('/login');
    } catch (err) {
      setError(extractApiError(err, 'Failed to register organization.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-xl bg-white rounded-2xl border border-slate-200/80 shadow-elevated p-8">
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700 hover:text-brand-900 mb-6"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Sign In
        </Link>

        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-brand-800 text-white flex items-center justify-center">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-brand-900">Register Your Organization</h1>
            <p className="text-xs text-slate-500">
              Create an isolated organization workspace with a Super Admin account.
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Input
              label="Full Name"
              required
              value={form.name}
              onChange={(e) => update('name', e.target.value)}
              placeholder="Jane Doe"
            />
            <Input
              label="Work Email"
              type="email"
              required
              value={form.email}
              onChange={(e) => update('email', e.target.value)}
              placeholder="jane@acme.com"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <Input
              label="Organization Name"
              required
              value={form.org_name}
              onChange={(e) => update('org_name', e.target.value)}
              placeholder="Acme Technologies"
            />
            <Input
              label="Phone Number"
              required
              value={form.phone}
              onChange={(e) => update('phone', e.target.value)}
              placeholder="+1 555 0199"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <Input
              label="Country"
              required
              value={form.country}
              onChange={(e) => update('country', e.target.value)}
            />
            <Input
              label="State / Province"
              required
              value={form.state}
              onChange={(e) => update('state', e.target.value)}
              placeholder="California"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <Input
              label="Password"
              type="password"
              required
              minLength={8}
              value={form.password}
              onChange={(e) => update('password', e.target.value)}
              placeholder="Min 8 characters"
            />
            <Input
              label="Confirm Password"
              type="password"
              required
              minLength={8}
              value={form.confirm_password}
              onChange={(e) => update('confirm_password', e.target.value)}
              placeholder="Re-enter password"
            />
          </div>

          <Button type="submit" variant="accent" size="lg" isLoading={submitting} className="w-full">
            Create Organization
          </Button>
        </form>
      </div>
    </div>
  );
};
