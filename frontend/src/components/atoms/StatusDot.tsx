export type StatusState = 'ok' | 'pending' | 'error';

export interface StatusDotProps {
  state: StatusState;
  className?: string;
}

export function StatusDot({ state, className }: StatusDotProps) {
  const classes = ['status-dot', className].filter(Boolean).join(' ');

  return <span className={classes} data-state={state} aria-hidden="true" />;
}
