import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type BadgeVariant =
  | 'default'
  | 'navy'
  | 'accent'
  | 'success'
  | 'danger'
  | 'warning'
  | 'outline';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  size?: 'sm' | 'md';
  children: ReactNode;
}

const variantClasses: Record<BadgeVariant, string> = {
  default: 'bg-surface-subtle text-text-muted border border-border',
  navy: 'bg-blue-navy text-white border border-blue-navy',
  accent: 'bg-accent-subtle text-blue-navy dark:text-accent border border-accent/30',
  success: 'bg-data-up-subtle text-data-up border border-data-up/30',
  danger: 'bg-data-down-subtle text-data-down border border-data-down/30',
  warning: 'bg-data-warning-subtle text-data-warning border border-data-warning/30',
  outline: 'bg-transparent text-text-muted border border-border',
};

export function Badge({
  variant = 'default',
  size = 'md',
  className,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-chip font-mono font-semibold tracking-tight',
        size === 'sm' ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-0.5 text-[11px]',
        variantClasses[variant],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}

export function CategoryBadge({ category }: { category?: string | null }) {
  const cat = (category || '').toUpperCase();
  if (cat === 'GOVERNMENT_POLICY' || cat === 'POLICY') {
    return <Badge variant="warning" size="sm">Government Policy</Badge>;
  }
  if (cat === 'POLITICAL_ARREST' || cat === 'ARREST') {
    return <Badge variant="danger" size="sm">Political Arrest</Badge>;
  }
  if (cat === 'ELECTION') {
    return <Badge variant="accent" size="sm">Election</Badge>;
  }
  return <Badge variant="default" size="sm">{category || 'General'}</Badge>;
}
