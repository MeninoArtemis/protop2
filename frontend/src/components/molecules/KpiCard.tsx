import type { ReactNode } from 'react';

export type KpiTone = 'default' | 'pos' | 'neg' | 'warn';

export interface KpiCardProps {
  title: string;
  value: ReactNode;
  subtitle?: ReactNode;
  tone?: KpiTone;
  highlight?: boolean;
  className?: string;
}

export function KpiCard({
  title,
  value,
  subtitle,
  tone = 'default',
  highlight = false,
  className,
}: KpiCardProps) {
  const classes = ['kpi', highlight ? 'kpi-main' : null, className]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={classes}>
      <small>{title}</small>
      <b className={tone !== 'default' ? tone : undefined}>{value}</b>
      {subtitle ? <span className="sub">{subtitle}</span> : null}
    </div>
  );
}
