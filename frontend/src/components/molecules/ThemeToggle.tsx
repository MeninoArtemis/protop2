'use client';

import {
  THEME_LABELS,
  useOptionalTheme,
  type ThemeMode,
} from '@/providers/theme-provider';
import { Button } from '../atoms/Button';

export interface ThemeToggleProps {
  theme?: ThemeMode;
  onCycle?: () => void;
  className?: string;
}

export function ThemeToggle({ theme, onCycle, className }: ThemeToggleProps) {
  const context = useOptionalTheme();
  const currentTheme: ThemeMode = theme ?? context?.theme ?? 'auto';
  const handleCycle = onCycle ?? context?.cycleTheme;

  return (
    <Button
      variant="secondary"
      onClick={handleCycle}
      title="Alternar tema"
      className={className}
    >
      {THEME_LABELS[currentTheme]}
    </Button>
  );
}
