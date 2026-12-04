'use client';

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

export interface PeriodRange {
  from: string;
  to: string;
}

export interface PeriodContextValue {
  period: PeriodRange;
  setPeriod: (next: PeriodRange) => void;
  resetPeriod: () => void;
}

const DEFAULT_PERIOD: PeriodRange = { from: '', to: '' };

const PeriodContext = createContext<PeriodContextValue | null>(null);

export interface PeriodProviderProps {
  children: ReactNode;
}

export function PeriodProvider({ children }: PeriodProviderProps) {
  const [period, setPeriodState] = useState<PeriodRange>(DEFAULT_PERIOD);

  const setPeriod = useCallback((next: PeriodRange) => {
    setPeriodState({ from: next.from, to: next.to });
  }, []);

  const resetPeriod = useCallback(() => {
    setPeriodState(DEFAULT_PERIOD);
  }, []);

  const value = useMemo<PeriodContextValue>(
    () => ({ period, setPeriod, resetPeriod }),
    [period, setPeriod, resetPeriod],
  );

  return (
    <PeriodContext.Provider value={value}>{children}</PeriodContext.Provider>
  );
}

export function usePeriod(): PeriodContextValue {
  const context = useContext(PeriodContext);
  if (!context) {
    throw new Error('usePeriod must be used within a PeriodProvider');
  }
  return context;
}
