'use client';

import { Toaster } from 'sonner';
import { useTheme } from '@/providers/theme-provider';

export function ToastProvider() {
  const { theme } = useTheme();
  const sonnerTheme = theme === 'auto' ? 'system' : theme;

  return (
    <Toaster
      theme={sonnerTheme}
      position="bottom-right"
      richColors
      closeButton
    />
  );
}
