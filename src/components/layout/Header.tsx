import React, { useEffect, useRef, useState } from 'react';
import { Bell, LogOut, Menu, CheckCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { notificationService } from '@/services/notificationService';
import { formatRoleLabel } from '@/utils/format';
import { formatDateTime } from '@/utils/date';
import { Badge } from '@/components/ui/Badge';
import type { NotificationItem } from '@/types';

export const Header: React.FC<{ onOpenMenu: () => void }> = ({ onOpenMenu }) => {
  const { user, logout, isOwner } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const seenIdsRef = useRef<Set<string> | null>(null);

  useEffect(() => {
    if (isOwner || !user?.id) return;

    seenIdsRef.current = null;

    const handleIncoming = (items: NotificationItem[]) => {
      setNotifications(items);

      if (seenIdsRef.current === null) {
        seenIdsRef.current = new Set(items.map((item) => item.id));
        return;
      }

      const newlyArrived = items.filter(
        (item) => !item.is_read && !seenIdsRef.current?.has(item.id),
      );

      items.forEach((item) => seenIdsRef.current?.add(item.id));

      newlyArrived.forEach((item) => {
        const variant =
          item.notification_type === 'leave_rejected' ||
          item.notification_type === 'leave_withdrawal_rejected'
            ? 'error'
            : item.notification_type === 'leave_requested' ||
                item.notification_type === 'leave_withdrawal_requested'
              ? 'info'
              : 'success';
        showToast(`${item.title}: ${item.message}`, variant);
        window.dispatchEvent(new CustomEvent('hrhub:notification', { detail: item }));
      });
    };

    const unsubscribe = notificationService.subscribeToStream(handleIncoming);

    return () => {
      unsubscribe();
    };
  }, [isOwner, showToast, user?.id]);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    } catch {
      // ignore
    }
  };

  const handleMarkOneRead = async (notif: NotificationItem) => {
    if (notif.is_read) return;
    try {
      await notificationService.markOneRead(notif.id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === notif.id ? { ...n, is_read: true } : n)),
      );
    } catch {
      // ignore
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-20 h-16 bg-white border-b border-slate-200/80 px-4 sm:px-6 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMenu}
          className="lg:hidden rounded-lg p-2 text-brand-800 hover:bg-slate-100"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="hidden sm:flex items-center gap-2">
          <Badge variant="accent">{formatRoleLabel(user?.role)}</Badge>
          {user?.employee_id && (
            <span className="text-xs font-medium text-slate-500">ID: {user.employee_id}</span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        {!isOwner && (
          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setNotifOpen((v) => !v)}
              className="relative rounded-xl p-2 text-slate-600 hover:bg-slate-100 hover:text-brand-800 transition-colors"
              aria-label="Notifications"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-accent-600 text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 rounded-2xl bg-white border border-slate-200 shadow-elevated overflow-hidden z-30">
                <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 bg-slate-50">
                  <span className="text-xs font-semibold text-brand-900">Notifications</span>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={handleMarkAllRead}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-accent-700 hover:text-accent-800"
                    >
                      <CheckCheck className="w-3.5 h-3.5" />
                      Mark all read
                    </button>
                  )}
                </div>
                <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                  {notifications.length === 0 ? (
                    <p className="p-4 text-xs text-slate-500 text-center">No notifications yet.</p>
                  ) : (
                    notifications.slice(0, 10).map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => handleMarkOneRead(n)}
                        className={`w-full text-left px-4 py-3 text-xs transition-colors hover:bg-slate-50 ${n.is_read ? 'bg-white' : 'bg-accent-50/40'
                          }`}
                      >
                        <p className="font-semibold text-brand-900">{n.title}</p>
                        <p className="text-slate-600 mt-0.5">{n.message}</p>
                        {(n.created_at || n.created) && (
                          <p className="text-[10px] text-slate-400 mt-1">
                            {formatDateTime(n.created_at || n.created)}
                          </p>
                        )}
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-brand-800 hover:bg-brand-50 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign out</span>
        </button>
      </div>
    </header>
  );
};
