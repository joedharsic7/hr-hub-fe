import React from 'react';
import { Loader2 } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export const Spinner: React.FC<{ label?: string; fullScreen?: boolean }> = ({
  label = 'Loading...',
  fullScreen = false,
}) => (
  <div
    className={`flex flex-col items-center justify-center gap-3 text-slate-500 ${
      fullScreen ? 'min-h-screen' : 'py-12'
    }`}
  >
    <Loader2 className="w-7 h-7 animate-spin text-accent-600" />
    <span className="text-sm font-medium">{label}</span>
  </div>
);

export const EmptyState: React.FC<{
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
}> = ({ icon: Icon, title, description, action }) => (
  <div className="flex flex-col items-center justify-center text-center py-12 px-4 rounded-2xl border border-dashed border-slate-200 bg-slate-50/50">
    <div className="w-12 h-12 rounded-2xl bg-brand-50 text-brand-700 flex items-center justify-center mb-3">
      <Icon className="w-6 h-6" />
    </div>
    <h4 className="text-sm font-semibold text-brand-900">{title}</h4>
    {description && <p className="text-xs text-slate-500 mt-1 max-w-sm">{description}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export interface TabOption {
  key: string;
  label: string;
  count?: number;
}

export const Tabs: React.FC<{
  tabs: TabOption[];
  activeKey: string;
  onChange: (key: string) => void;
}> = ({ tabs, activeKey, onChange }) => (
  <div className="inline-flex items-center gap-1 rounded-xl bg-slate-100 p-1 border border-slate-200/80">
    {tabs.map((tab) => {
      const active = tab.key === activeKey;
      return (
        <button
          key={tab.key}
          type="button"
          onClick={() => onChange(tab.key)}
          className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all ${
            active
              ? 'bg-brand-800 text-white shadow-sm'
              : 'text-slate-600 hover:text-brand-800'
          }`}
        >
          {tab.label}
          {typeof tab.count === 'number' && (
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                active ? 'bg-accent-600 text-white' : 'bg-slate-200 text-slate-700'
              }`}
            >
              {tab.count}
            </span>
          )}
        </button>
      );
    })}
  </div>
);
