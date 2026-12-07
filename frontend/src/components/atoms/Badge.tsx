import type { HTMLAttributes } from 'react';

export type BadgeVariant = 'default' | 'pos' | 'neg' | 'warn' | 'muted';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

export function Badge({
  variant = 'default',
  className,
  ...props
}: BadgeProps) {
  const classes = [
    'badge',
    variant !== 'default' ? variant : null,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return <span className={classes} {...props} />;
}

export type TabBadgeVariant = 'default' | 'warn' | 'neg';

export interface TabBadgeProps {
  count: number;
  variant?: TabBadgeVariant;
  className?: string;
}

export function TabBadge({
  count,
  variant = 'default',
  className,
}: TabBadgeProps) {
  if (!Number.isFinite(count) || count <= 0) {
    return null;
  }

  const classes = [
    'tab-badge',
    variant !== 'default' ? variant : null,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return <span className={classes}>{count}</span>;
}
