import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  Building2,
  CalendarDays,
  CalendarCheck,
  Clock,
  FolderKanban,
  LayoutDashboard,
  UserCircle,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { formatRoleLabel } from '@/utils/format';

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  end?: boolean;
}

export const Sidebar: React.FC<{ mobileOpen: boolean; onClose: () => void }> = ({
  mobileOpen,
  onClose,
}) => {
  const { user, isOwner, isAdmin } = useAuth();

  const ownerLinks: NavItem[] = [
    { to: '/owner', label: 'Organizations', icon: Building2, end: true },
    { to: '/profile', label: 'Profile', icon: UserCircle },
  ];

  const adminLinks: NavItem[] = [
    { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/admin/projects', label: 'Projects', icon: FolderKanban },
    { to: '/admin/users', label: 'Employees', icon: Users },
    { to: '/admin/leaves', label: 'Leave Requests', icon: CalendarCheck },
    { to: '/profile', label: 'Profile', icon: UserCircle },
  ];

  const employeeLinks: NavItem[] = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/attendance', label: 'Attendance', icon: CalendarDays },
    { to: '/leaves', label: 'Leaves', icon: CalendarCheck },
    { to: '/projects', label: 'Projects', icon: FolderKanban },
    { to: '/timesheets', label: 'Timesheets', icon: Clock },
    { to: '/profile', label: 'Profile', icon: UserCircle },
  ];

  const links = isOwner ? ownerLinks : isAdmin ? adminLinks : employeeLinks;

  const content = (
    <div className="flex h-full flex-col bg-brand-900 text-white w-64">
      <div className="flex items-center justify-between px-5 h-16 border-b border-white/10">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-accent-600 flex items-center justify-center font-bold text-sm text-white shadow-sm">
            HR
          </div>
          <div>
            <p className="text-sm font-bold tracking-tight leading-none">HR Hub</p>
            <p className="text-[11px] text-brand-300 mt-0.5 truncate max-w-[140px]">
              {user?.company_name || (isOwner ? 'Platform Console' : 'Workspace')}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="lg:hidden rounded-lg p-1 text-brand-200 hover:bg-white/10"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="px-3 py-4 flex-1 overflow-y-auto space-y-1">
        <p className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-widest text-brand-300">
          {formatRoleLabel(user?.role)}
        </p>
        {links.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-accent-600 text-white shadow-sm'
                    : 'text-brand-200 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </div>

      <div className="p-4 border-t border-white/10 bg-brand-800/40">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-accent-600/20 border border-accent-400/40 flex items-center justify-center text-xs font-bold text-accent-300 shrink-0">
            {(user?.name || user?.email || 'U').slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-white truncate">{user?.name || 'User'}</p>
            <p className="text-[11px] text-brand-300 truncate">{user?.email}</p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:block shrink-0 sticky top-0 h-screen">{content}</aside>

      {/* Mobile overlay sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div className="fixed inset-0 bg-brand-900/60" onClick={onClose} />
          <div className="relative z-10 flex h-full">{content}</div>
        </div>
      )}
    </>
  );
};
