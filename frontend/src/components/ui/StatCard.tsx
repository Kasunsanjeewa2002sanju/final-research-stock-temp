import type { ReactNode } from 'react';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { Card } from './Card';
import { cn } from '@/lib/utils';

export interface StatCardProps {
  label: string;
  value: string | number;
  subtitle?: string;
  icon?: ReactNode;
  delta?: {
    value: string;
    isPositive: boolean;
  };
  accentColor?: 'blue' | 'cyan' | 'up' | 'down' | 'warning';
  className?: string;
}

const iconBgMap = {
  blue: 'bg-blue-ice text-blue-vibrant',
  cyan: 'bg-accent-subtle text-accent',
  up: 'bg-data-up-subtle text-data-up',
  down: 'bg-data-down-subtle text-data-down',
  warning: 'bg-data-warning-subtle text-data-warning',
};

export function StatCard({
  label,
  value,
  subtitle,
  icon,
  delta,
  accentColor = 'blue',
  className,
}: StatCardProps) {
  return (
    <Card className={cn('p-5 hover:border-border-strong', className)}>
      <div className="flex items-start justify-between gap-3">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-text-muted">
          {label}
        </span>
        {icon && (
          <div
            className={cn(
              'flex h-8 w-8 shrink-0 items-center justify-center rounded-button',
              iconBgMap[accentColor]
            )}
          >
            {icon}
          </div>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-baseline gap-2.5">
        <span className="font-mono text-2xl font-bold tracking-tight text-text-primary tabular-nums sm:text-3xl">
          {value}
        </span>
        {delta && (
          <span
            className={cn(
              'inline-flex items-center gap-0.5 rounded-chip px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums',
              delta.isPositive
                ? 'bg-data-up-subtle text-data-up'
                : 'bg-data-down-subtle text-data-down'
            )}
          >
            {delta.isPositive ? (
              <ArrowUpRight className="h-3 w-3" />
            ) : (
              <ArrowDownRight className="h-3 w-3" />
            )}
            {delta.value}
          </span>
        )}
      </div>

      {subtitle && <p className="mt-1.5 text-xs text-text-muted">{subtitle}</p>}
    </Card>
  );
}
