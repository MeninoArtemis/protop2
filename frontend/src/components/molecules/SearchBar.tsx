'use client';

import type { ReactNode } from 'react';
import { Button } from '../atoms/Button';
import { Icon } from '../atoms/Icon';
import { Input } from '../atoms/Input';

export interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  rightSlot?: ReactNode;
  className?: string;
}

export function SearchBar({
  value,
  onChange,
  placeholder = 'Buscar...',
  ariaLabel,
  rightSlot,
  className,
}: SearchBarProps) {
  const classes = ['bar', className].filter(Boolean).join(' ');

  return (
    <div className={classes}>
      <div className="search-box">
        <Icon name="search" />
        <Input
          type="search"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          aria-label={ariaLabel ?? placeholder}
        />
        {value ? (
          <Button
            variant="danger"
            size="sm"
            aria-label="Limpar busca"
            onClick={() => onChange('')}
          >
            <span aria-hidden="true">×</span>
          </Button>
        ) : null}
      </div>
      {rightSlot}
    </div>
  );
}
