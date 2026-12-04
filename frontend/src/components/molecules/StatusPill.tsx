import type { ReactNode } from 'react';
import { StatusDot, type StatusState } from '../atoms/StatusDot';

export interface StatusPillProps {
  state: StatusState;
  text: string;
  actions?: ReactNode;
  className?: string;
}

export function StatusPill({
  state,
  text,
  actions,
  className,
}: StatusPillProps) {
  const classes = ['status-pill', className].filter(Boolean).join(' ');

  return (
    <div className={classes} data-state={state}>
      <StatusDot state={state} />
      <small aria-live="polite">{text}</small>
      {actions}
    </div>
  );
}
