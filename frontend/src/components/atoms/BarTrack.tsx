export interface BarTrackProps {
  percentage: number;
  className?: string;
}

export function BarTrack({ percentage, className }: BarTrackProps) {
  const safe = Number.isFinite(percentage) ? percentage : 0;
  const clamped = Math.min(100, Math.max(0, safe));
  const classes = ['br-track', className].filter(Boolean).join(' ');

  return (
    <span className={classes}>
      <i style={{ width: `${clamped}%` }} />
    </span>
  );
}
