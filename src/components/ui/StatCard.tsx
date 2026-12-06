import React from 'react';
import type { LucideIcon } from 'lucide-react';

interface StatCardProps {
  label: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  tone?: 'brand' | 'accent';
}

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  subtitle,
  icon: Icon,
  tone = 'brand',
}) => {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card p-5 flex items-start justify-between gap-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{label}</p>
        <p className="mt-2 text-2xl font-bold text-brand-900 tracking-tight">{value}</p>
        {subtitle && <p className="mt-1 text-xs text-slate-500">{subtitle}</p>}
      </div>
      <div
        className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
          tone === 'accent'
            ? 'bg-accent-50 text-accent-700 border border-accent-100'
            : 'bg-brand-50 text-brand-800 border border-brand-100'
        }`}
      >
        <Icon className="w-5 h-5" />
      </div>
    </div>
  );
};
