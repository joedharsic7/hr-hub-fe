import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Lock, Mail } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { authService } from '@/services/authService';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/FormControls';
import { extractApiError, isAdminRole, isOwnerRole } from '@/utils/format';
import type { PublicOrganization } from '@/types';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [step, setStep] = useState<'email' | 'credentials'>('email');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [organizations, setOrganizations] = useState<PublicOrganization[]>([]);
  const [selectedOrgId, setSelectedOrgId] = useState('');
  const [error, setError] = useState('');
  const [loadingOrgs, setLoadingOrgs] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleEmailContinue = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail) return;

    setError('');
    setLoadingOrgs(true);
    try {
      const matchedOrgs = await authService.getOrganizations(cleanEmail);
      setOrganizations(matchedOrgs);
      setSelectedOrgId(matchedOrgs.length === 1 ? matchedOrgs[0].id : '');
      setStep('credentials');
    } catch (err) {
      setError(extractApiError(err, 'Unable to look up organizations for this email.'));
    } finally {
      setLoadingOrgs(false);
    }
  };

  const handleChangeEmail = () => {
    setStep('email');
    setPassword('');
    setOrganizations([]);
    setSelectedOrgId('');
    setError('');
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (organizations.length > 0 && !selectedOrgId) {
      setError('Please select your organization.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await login({
        email: email.trim(),
        password,
        org_id: selectedOrgId || undefined,
      });
      showToast(`Welcome back, ${user.name || user.email}!`, 'success');
      if (isOwnerRole(user.role)) {
        navigate('/owner', { replace: true });
      } else if (isAdminRole(user.role)) {
        navigate('/admin', { replace: true });
      } else {
        navigate('/dashboard', { replace: true });
      }
    } catch (err) {
      setError(extractApiError(err, 'Invalid credentials'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-slate-50">
      {/* Left 2-color executive brand panel */}
      <div className="hidden lg:flex flex-col justify-between bg-brand-900 text-white p-12 relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-accent-600/15 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-96 h-96 rounded-full bg-accent-600/10 blur-3xl pointer-events-none" />

        <div className="relative flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-accent-600 flex items-center justify-center font-bold text-base shadow-sm">
            HR
          </div>
          <div>
            <span className="text-lg font-bold tracking-tight">HR Hub</span>
            <p className="text-xs text-brand-300">Workforce & Operations Suite</p>
          </div>
        </div>

        <div className="relative space-y-6 max-w-md">
          <h1 className="text-3xl font-bold leading-tight tracking-tight">
            Unified attendance, leaves, projects, and timesheets for modern teams.
          </h1>
          <p className="text-sm text-brand-200 leading-relaxed">
            Built for platform owners, organization administrators, and employees with role-tailored
            clarity.
          </p>
          <div className="space-y-3 pt-2">
            {[
              'Multi-organization oversight & tenant management',
              'Real-time attendance calendar & punch tracking',
              'Streamlined leave balances & instant approval workflow',
            ].map((item) => (
              <div key={item} className="flex items-center gap-3 text-sm text-brand-100">
                <CheckCircle2 className="w-4 h-4 text-accent-400 shrink-0" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        <p className="relative text-xs text-brand-300">HR Hub Enterprise Portal</p>
      </div>

      {/* Right login form */}
      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200/80 shadow-elevated p-8">
          <div className="lg:hidden flex items-center gap-2.5 mb-6">
            <div className="w-9 h-9 rounded-xl bg-accent-600 flex items-center justify-center font-bold text-sm text-white">
              HR
            </div>
            <span className="text-base font-bold text-brand-900">HR Hub</span>
          </div>

          <h2 className="text-2xl font-bold text-brand-900">Sign in to your account</h2>
          <p className="text-sm text-slate-500 mt-1">
            {step === 'email'
              ? 'Enter your work email to find your organization.'
              : 'Select your organization and enter your password.'}
          </p>

          {error && (
            <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          {step === 'email' ? (
            <form onSubmit={handleEmailContinue} className="mt-6 space-y-4">
              <div className="relative">
                <Input
                  label="Email Address"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  autoComplete="email"
                  autoFocus
                />
                <Mail className="w-4 h-4 text-slate-400 absolute right-3.5 top-9 pointer-events-none" />
              </div>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                isLoading={loadingOrgs}
                className="w-full mt-2"
                icon={<ArrowRight className="w-4 h-4" />}
              >
                Continue
              </Button>
            </form>
          ) : (
            <form onSubmit={handleLoginSubmit} className="mt-6 space-y-4">
              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
                <div className="flex items-center gap-2 min-w-0">
                  <Mail className="w-4 h-4 text-accent-600 shrink-0" />
                  <span className="text-xs font-semibold text-brand-900 truncate">{email}</span>
                </div>
                <button
                  type="button"
                  onClick={handleChangeEmail}
                  className="text-xs font-semibold text-accent-700 hover:text-accent-800 shrink-0 ml-2"
                >
                  Change
                </button>
              </div>

              {organizations.length > 0 && (
                <Select
                  label="Organization"
                  required
                  value={selectedOrgId}
                  onChange={(e) => setSelectedOrgId(e.target.value)}
                  options={[
                    { label: 'Select your organization', value: '' },
                    ...organizations.map((org) => ({
                      label: org.name,
                      value: org.id,
                    })),
                  ]}
                />
              )}

              <div className="relative">
                <Input
                  label="Password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  autoFocus
                />
                <Lock className="w-4 h-4 text-slate-400 absolute right-3.5 top-9 pointer-events-none" />
              </div>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                isLoading={submitting}
                className="w-full mt-2"
                icon={<ArrowRight className="w-4 h-4" />}
              >
                Sign In
              </Button>
            </form>
          )}

          <div className="mt-6 pt-5 border-t border-slate-100 text-center text-xs text-slate-500">
            Setting up a new company?{' '}
            <Link to="/register" className="font-semibold text-accent-700 hover:text-accent-800">
              Register Organization
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
