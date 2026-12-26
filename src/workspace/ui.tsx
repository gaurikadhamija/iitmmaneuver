import React from 'react';
import { ProjectStatus } from '../firebase/types';

export const WS_COLORS = {
  bg: '#092D35',
  bgDeep: '#07242B',
  bgSecondary: '#103B43',
  surface: '#164750',
  glass: 'rgba(31, 83, 88, 0.55)',
  champagne: '#E8C49A',
  peach: '#E8B8A5',
  blush: '#D9A6A0',
  sage: '#A9C5A0',
  text: '#F5F0E8',
  muted: '#A9C0C2',
  border: 'rgba(160, 195, 190, 0.22)',
  grid: 'rgba(160, 195, 190, 0.12)',
} as const;

export function formatWorkspaceDate(ts: unknown): string {
  if (!ts) return 'Just now';
  if (typeof ts === 'string') {
    const d = new Date(ts);
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    }
    return ts;
  }
  if (
    typeof ts === 'object' &&
    ts !== null &&
    'toDate' in ts &&
    typeof (ts as { toDate: () => Date }).toDate === 'function'
  ) {
    const d = (ts as { toDate: () => Date }).toDate();
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }
  if (ts instanceof Date) {
    return ts.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }
  return 'Recent';
}

export function statusTextColor(status: 'feasible' | 'marginal' | 'insufficient'): string {
  if (status === 'feasible') return 'text-[#A9C5A0]';
  if (status === 'marginal') return 'text-[#E8C49A]';
  return 'text-[#D9A6A0]';
}

export function projectStatusLabel(status: ProjectStatus): string {
  if (status === 'planning') return 'Planning';
  if (status === 'in_progress') return 'In Progress';
  if (status === 'analysis_complete') return 'Analysis Complete';
  return 'Archived';
}

export function projectStatusColor(status: ProjectStatus): string {
  if (status === 'analysis_complete') return 'text-[#A9C5A0]';
  if (status === 'in_progress') return 'text-[#E8C49A]';
  if (status === 'archived') return 'text-[#A9C0C2]/70';
  return 'text-[#E8B8A5]';
}

export function PageHeader({
  kicker,
  title,
  description,
  actions,
}: {
  kicker?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[rgba(160,195,190,0.18)]">
      <div className="space-y-1.5 min-w-0">
        {kicker && (
          <div className="text-[12px] font-medium text-[#E8C49A] tracking-[0.02em]">
            {kicker}
          </div>
        )}
        <h1 className="font-display text-2xl md:text-[30px] font-semibold text-[#F5F0E8] tracking-[-0.02em] leading-tight text-balance">
          {title}
        </h1>
        {description && (
          <p className="text-sm text-[#A9C0C2] max-w-[68ch] leading-relaxed">
            {description}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>
      )}
    </div>
  );
}

export function EmptyPanel({
  title,
  description,
  action,
  icon,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
  icon?: React.ReactNode;
}) {
  return (
    <div className="mm-card p-10 md:p-12 text-center space-y-3">
      {icon && (
        <div className="mx-auto w-11 h-11 rounded-2xl bg-[rgba(232,196,154,0.10)] border border-[rgba(232,196,154,0.24)] flex items-center justify-center text-[#E8C49A]">
          {icon}
        </div>
      )}
      <h3 className="font-display text-base font-semibold text-[#F5F0E8]">{title}</h3>
      <p className="text-xs md:text-sm text-[#A9C0C2] max-w-md mx-auto leading-relaxed">
        {description}
      </p>
      {action && <div className="pt-2">{action}</div>}
    </div>
  );
}

export function BrandMark({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="1"
        y="1"
        width="38"
        height="38"
        rx="11"
        fill="#103B43"
        stroke="rgba(232,196,154,0.45)"
        strokeWidth="1.2"
      />
      <path
        d="M8.5 28.5L15.2 12H20L24.5 22.8L28 14.2H31.8L25.4 28.5H21.6L16.9 17.8L12.3 28.5H8.5Z"
        fill="#E8C49A"
      />
    </svg>
  );
}
