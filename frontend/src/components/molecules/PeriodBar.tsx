'use client';

import type { ReactNode } from 'react';
import { formatIsoDate, todayIso } from '@/lib/formatters';
import { Button } from '../atoms/Button';
import { Input } from '../atoms/Input';

export interface PeriodRange {
  from: string;
  to: string;
}

export interface PeriodBarProps {
  period: PeriodRange;
  onChange: (next: PeriodRange) => void;
  rightSlot?: ReactNode;
  className?: string;
}

export function PeriodBar({
  period,
  onChange,
  rightSlot,
  className,
}: PeriodBarProps) {
  const classes = ['bar', className].filter(Boolean).join(' ');

  const applyPreset = (preset: 'month' | '30d' | 'all') => {
    const today = todayIso();
    if (preset === 'month') {
      onChange({ from: `${today.slice(0, 8)}01`, to: today });
      return;
    }
    if (preset === '30d') {
      const start = new Date();
      start.setDate(start.getDate() - 30);
      onChange({ from: formatIsoDate(start), to: today });
      return;
    }
    onChange({ from: '', to: '' });
  };

  return (
    <div className={classes}>
      <span>Período:</span>
      <Input
        type="date"
        aria-label="Data inicial"
        value={period.from}
        onChange={(event) =>
          onChange({ ...period, from: event.target.value })
        }
      />
      <span>até</span>
      <Input
        type="date"
        aria-label="Data final"
        value={period.to}
        onChange={(event) => onChange({ ...period, to: event.target.value })}
      />
      <Button variant="secondary" onClick={() => applyPreset('month')}>
        Este mês
      </Button>
      <Button variant="secondary" onClick={() => applyPreset('30d')}>
        30 dias
      </Button>
      <Button variant="secondary" onClick={() => applyPreset('all')}>
        Tudo
      </Button>
      {rightSlot}
    </div>
  );
}
