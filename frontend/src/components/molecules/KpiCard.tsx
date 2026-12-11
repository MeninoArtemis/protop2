import Link from 'next/link';
import type { ReactNode } from 'react';
import { Icon } from '@/components/atoms/Icon';

export type KpiTone = 'default' | 'pos' | 'neg' | 'warn';

export interface KpiCardProps {
  title: string;
  value: ReactNode;
  subtitle?: ReactNode;
  tone?: KpiTone;
  highlight?: boolean;
  href?: string;
  className?: string;
}

export function KpiCard({
  title,
  value,
  subtitle,
  tone = 'default',
  highlight = false,
  href,
  className,
}: KpiCardProps) {
  const classes = [
    'kpi',
    highlight ? 'kpi-main' : null,
    href ? 'kpi-link' : null,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const content = (
    <>
      <span className="kpi-head">
        <small>{title}</small>
        {href ? (
          <Icon name="chevron-right" className="kpi-link-icon" />
        ) : null}
      </span>
      <b className={tone !== 'default' ? tone : undefined}>{value}</b>
      {subtitle ? <span className="sub">{subtitle}</span> : null}
    </>
  );

  if (href) {
    return (
      <Link href={href} className={classes}>
        {content}
      </Link>
    );
  }

  return <div className={classes}>{content}</div>;
}
