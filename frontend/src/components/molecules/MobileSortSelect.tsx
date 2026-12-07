'use client';

import { useId } from 'react';
import { Label } from '../atoms/Label';
import { Select } from '../atoms/Select';

export interface MobileSortOption {
  value: string;
  label: string;
}

export interface MobileSortSelectProps {
  options: readonly MobileSortOption[];
  value: string;
  onChange: (spec: string) => void;
  id?: string;
  label?: string;
  className?: string;
}

export function MobileSortSelect({
  options,
  value,
  onChange,
  id,
  label = 'Ordenar por',
  className,
}: MobileSortSelectProps) {
  const generatedId = useId();
  const selectId = id ?? generatedId;
  const classes = ['mobile-sort', className].filter(Boolean).join(' ');

  return (
    <div className={classes}>
      <Label htmlFor={selectId}>{label}</Label>
      <Select
        id={selectId}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </Select>
    </div>
  );
}
