import React from 'react';
import type { LucideIcon } from 'lucide-react';
import { MetricTooltip } from './MetricTooltip';

interface StatCardProps {
  label: string;
  value: string;
  unit?: string;
  detail: string;
  icon: LucideIcon;
  colorScheme: 'amber' | 'rose' | 'purple' | 'emerald';
  tooltip?: string;
}

export function StatCard({ label, value, unit, detail, icon: Icon, colorScheme, tooltip }: StatCardProps) {
  const schemeStyles = {
    amber: {
      iconBg: 'bg-amber-100/70 text-amber-800 border-amber-200',
      dot: 'bg-amber-500',
      valueColor: 'text-amber-950',
      border: 'hover:border-amber-300'
    },
    rose: {
      iconBg: 'bg-rose-100/70 text-rose-800 border-rose-200',
      dot: 'bg-rose-500',
      valueColor: 'text-rose-950',
      border: 'hover:border-rose-300'
    },
    purple: {
      iconBg: 'bg-purple-100/70 text-purple-800 border-purple-200',
      dot: 'bg-purple-500',
      valueColor: 'text-purple-950',
      border: 'hover:border-purple-300'
    },
    emerald: {
      iconBg: 'bg-emerald-100/70 text-emerald-800 border-emerald-200',
      dot: 'bg-emerald-500',
      valueColor: 'text-emerald-950',
      border: 'hover:border-emerald-300'
    }
  }[colorScheme];

  return (
    <div className={`bg-white rounded-xl border border-slate-200/90 p-4 sm:p-5 shadow-xs transition-all duration-200 ${schemeStyles.border}`}>
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center text-xs font-medium text-slate-600">
          <span>{label}</span>
          {tooltip && <MetricTooltip title={label} explanation={tooltip} />}
        </div>
        <div className={`p-2 rounded-lg border ${schemeStyles.iconBg}`}>
          <Icon size={18} />
        </div>
      </div>

      <div className="flex items-baseline gap-1.5 mb-2">
        <span className={`text-2xl sm:text-3xl font-bold tracking-tight ${schemeStyles.valueColor}`}>
          {value}
        </span>
        {unit && (
          <span className="text-xs sm:text-sm font-medium text-slate-500">
            {unit}
          </span>
        )}
      </div>

      <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
        <span className={`w-1.5 h-1.5 rounded-full ${schemeStyles.dot}`} />
        <span className="truncate">{detail}</span>
      </div>
    </div>
  );
}

