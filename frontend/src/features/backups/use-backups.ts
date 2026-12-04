'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import { ApiClientError } from '@/lib/api-errors';
import { todayIso } from '@/lib/formatters';
import type {
  BackupImportResponseDto,
  BackupResetResponseDto,
} from '@/types/contracts';

function triggerBrowserDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function downloadFromBackendProxy(
  endpoint: string,
  filename: string,
  fallbackMime: string,
): Promise<void> {
  const response = await fetch(`/api/backend/${endpoint}`, {
    method: 'GET',
    credentials: 'same-origin',
    cache: 'no-store',
  });

  if (!response.ok) {
    let body: { code?: string; message?: string | string[] } | undefined;
    try {
      body = (await response.json()) as {
        code?: string;
        message?: string | string[];
      };
    } catch {
      body = undefined;
    }

    if (response.status === 401 && typeof window !== 'undefined') {
      const next = `${window.location.pathname}${window.location.search}`;
      window.location.assign(`/login?next=${encodeURIComponent(next)}`);
    }

    const message = Array.isArray(body?.message)
      ? body.message.join(' ')
      : body?.message || `Falha ao exportar arquivo (${response.status}).`;

    throw new ApiClientError(response.status, message, body?.code);
  }

  const rawBlob = await response.blob();
  const blob = rawBlob.type
    ? rawBlob
    : new Blob([rawBlob], { type: fallbackMime });
  triggerBrowserDownload(blob, filename);
}

export function useBackupActions() {
  const queryClient = useQueryClient();

  const exportCsv = useMutation({
    mutationFn: () =>
      downloadFromBackendProxy(
        'backups/export-csv',
        `gastos-fabrica-${todayIso()}.csv`,
        'text/csv;charset=utf-8;',
      ),
  });

  const exportJson = useMutation({
    mutationFn: () =>
      downloadFromBackendProxy(
        'backups/export-json',
        `backup-fabrica-${todayIso()}.json`,
        'application/json;charset=utf-8;',
      ),
  });

  const importJson = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      apiFetch<BackupImportResponseDto>('backups/import-json', {
        method: 'POST',
        body: payload,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries();
    },
  });

  const resetAll = useMutation({
    mutationFn: () =>
      apiFetch<BackupResetResponseDto>('backups/reset', {
        method: 'POST',
        body: { confirm: 'RESET_ALL_DATA' },
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries();
    },
  });

  return {
    exportCsv,
    exportJson,
    importJson,
    resetAll,
  };
}
