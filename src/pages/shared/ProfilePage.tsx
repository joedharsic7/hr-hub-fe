import React, { useState } from 'react';
import { KeyRound, Save, UserCircle } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { userService } from '@/services/userService';
import { authService } from '@/services/authService';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/FormControls';
import { extractApiError, formatRoleLabel } from '@/utils/format';
import { formatDate } from '@/utils/date';

export const ProfilePage: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();

  const [firstName, setFirstName] = useState(user?.first_name || '');
  const [lastName, setLastName] = useState(user?.last_name || '');
  const [designation, setDesignation] = useState(user?.designation || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await userService.updateMe({
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        designation: designation.trim(),
      });
      await refreshUser();
      showToast('Profile updated successfully.', 'success');
    } catch (err) {
      showToast(extractApiError(err, 'Could not update profile.'), 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPassword(true);
    try {
      await authService.changePassword(oldPassword, newPassword);
      setOldPassword('');
      setNewPassword('');
      showToast('Password updated successfully.', 'success');
    } catch (err) {
      showToast(extractApiError(err, 'Failed to change password.'), 'error');
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-brand-900">Account & Profile</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Manage your personal details and security credentials.
        </p>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-1 flex flex-col items-center text-center">
          <div className="w-20 h-20 rounded-2xl bg-brand-800 text-white flex items-center justify-center text-2xl font-bold shadow-sm">
            {(user?.name || user?.email || 'U').slice(0, 2).toUpperCase()}
          </div>
          <h2 className="mt-4 text-lg font-bold text-brand-900">{user?.name}</h2>
          <p className="text-xs text-slate-500">{user?.email}</p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            <Badge variant="accent">{formatRoleLabel(user?.role)}</Badge>
            {user?.employee_id && <Badge variant="brand">{user.employee_id}</Badge>}
          </div>
          <div className="w-full mt-6 pt-5 border-t border-slate-100 space-y-2.5 text-xs text-left">
            <div className="flex justify-between">
              <span className="text-slate-500">Organization</span>
              <span className="font-semibold text-brand-900">
                {user?.company_name || user?.org_id || 'Platform'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Designation</span>
              <span className="font-semibold text-brand-900">{user?.designation || '—'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Joined</span>
              <span className="font-semibold text-brand-900">
                {formatDate(user?.date_of_joining)}
              </span>
            </div>
          </div>
        </Card>

        <div className="lg:col-span-2 space-y-6">
          <Card>
            <div className="flex items-center gap-2.5 mb-5">
              <UserCircle className="w-5 h-5 text-accent-600" />
              <h3 className="text-base font-semibold text-brand-900">Personal Information</h3>
            </div>
            <form onSubmit={handleUpdateProfile} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <Input
                  label="First Name"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                />
                <Input
                  label="Last Name"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                />
              </div>
              <Input
                label="Designation"
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
              />
              <div className="flex justify-end">
                <Button
                  type="submit"
                  variant="primary"
                  isLoading={savingProfile}
                  icon={<Save className="w-4 h-4" />}
                >
                  Save Changes
                </Button>
              </div>
            </form>
          </Card>

          <Card>
            <div className="flex items-center gap-2.5 mb-5">
              <KeyRound className="w-5 h-5 text-accent-600" />
              <h3 className="text-base font-semibold text-brand-900">Change Password</h3>
            </div>
            <form onSubmit={handleChangePassword} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <Input
                  label="Current Password"
                  type="password"
                  required
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                />
                <Input
                  label="New Password"
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>
              <div className="flex justify-end">
                <Button type="submit" variant="accent" isLoading={savingPassword}>
                  Update Password
                </Button>
              </div>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
};
