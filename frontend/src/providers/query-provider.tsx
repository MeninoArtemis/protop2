'use client';

import {
  MutationCache,
  QueryClient,
  QueryClientProvider,
  useIsMutating,
} from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { setUnauthorizedHandler } from '@/lib/api-client';
import { ApiClientError } from '@/lib/api-errors';

export type SyncStatusState = 'ok' | 'pending' | 'error';

export interface SyncStatus {
  state: SyncStatusState;
  text: string;
}

type MutationOutcome = 'idle' | 'saved' | 'error';

const DEFAULT_SYNC_STATUS: SyncStatus = {
  state: 'ok',
  text: 'API conectada',
};

const SyncStatusContext = createContext<SyncStatus>(DEFAULT_SYNC_STATUS);

export function useSyncStatus(): SyncStatus {
  return useContext(SyncStatusContext);
}

interface SyncStatusBridgeProps {
  outcome: MutationOutcome;
  children: ReactNode;
}

function SyncStatusBridge({ outcome, children }: SyncStatusBridgeProps) {
  const isMutating = useIsMutating({
    predicate: (mutation) => !mutation.options.meta?.skipSyncStatus,
  });

  const status = useMemo<SyncStatus>(() => {
    if (isMutating > 0) {
      return { state: 'pending', text: 'Sincronizando…' };
    }
    if (outcome === 'error') {
      return { state: 'error', text: 'Erro ao sincronizar' };
    }
    if (outcome === 'saved') {
      return { state: 'ok', text: 'Salvo no servidor' };
    }
    return DEFAULT_SYNC_STATUS;
  }, [isMutating, outcome]);

  return (
    <SyncStatusContext.Provider value={status}>
      {children}
    </SyncStatusContext.Provider>
  );
}

export function QueryProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [mutationOutcome, setMutationOutcome] = useState<MutationOutcome>('idle');

  const [queryClient] = useState(
    () =>
      new QueryClient({
        mutationCache: new MutationCache({
          onSuccess: (_data, _variables, _context, mutation) => {
            if (mutation.options.meta?.skipSyncStatus) {
              return;
            }
            setMutationOutcome('saved');
          },
          onError: (_error, _variables, _context, mutation) => {
            if (mutation.options.meta?.skipSyncStatus) {
              return;
            }
            setMutationOutcome('error');
          },
        }),
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            refetchOnWindowFocus: false,
            retry: (failureCount, error) => {
              if (error instanceof ApiClientError && error.status < 500) {
                return false;
              }
              return failureCount < 1;
            },
          },
        },
      }),
  );

  useEffect(() => {
    setUnauthorizedHandler(() => {
      queryClient.clear();
      setMutationOutcome('idle');
      router.replace('/login?reason=expired');
    });
    return () => {
      setUnauthorizedHandler(null);
    };
  }, [queryClient, router]);

  return (
    <QueryClientProvider client={queryClient}>
      <SyncStatusBridge outcome={mutationOutcome}>{children}</SyncStatusBridge>
    </QueryClientProvider>
  );
}
