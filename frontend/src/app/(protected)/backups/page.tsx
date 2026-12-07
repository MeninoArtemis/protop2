'use client';

import { useRef, useState, type ChangeEvent } from 'react';
import { Button } from '@/components/atoms/Button';
import { Icon } from '@/components/atoms/Icon';
import {
  LEGACY_LOCAL_STORAGE_KEY,
  MAX_BACKUP_FILE_BYTES,
  validateBackupJson,
} from '@/features/backups/backup-validator';
import { useBackupActions } from '@/features/backups/use-backups';
import { translateApiError } from '@/lib/api-errors';

export default function BackupsPage() {
  const { exportCsv, exportJson, importJson, resetAll } = useBackupActions();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const runValidatedImport = async (parsed: unknown, sourceName: string) => {
    const validation = validateBackupJson(parsed, sourceName);

    if (!validation.valid) {
      const truncatedErrors = validation.errors.slice(0, 12).join('\n');
      const remaining =
        validation.errors.length > 12
          ? `\n… e mais ${validation.errors.length - 12} erro(s)`
          : '';
      const alertText = `${validation.previewText}\n\nCorrija os erros antes de importar:\n${truncatedErrors}${remaining}`;
      if (typeof window !== 'undefined') {
        window.alert(alertText);
      }
      setStatusMessage('Backup inválido. Corrija os erros antes de importar.');
      setErrorMessage(validation.errors[0] ?? 'Backup inválido.');
      return;
    }

    const confirmed =
      typeof window === 'undefined' ||
      window.confirm(
        `${validation.previewText}\n\nA importação substituirá os dados operacionais atuais. Deseja continuar?`,
      );

    if (!confirmed) {
      setStatusMessage('Importação cancelada.');
      return;
    }

    setStatusMessage('Importando backup…');
    await importJson.mutateAsync(parsed as Record<string, unknown>);
    setStatusMessage('Backup importado com sucesso.');
  };

  const handleExportCsv = async () => {
    setErrorMessage(null);
    try {
      await exportCsv.mutateAsync();
      setStatusMessage('Planilha CSV exportada com sucesso.');
    } catch (error) {
      setErrorMessage(translateApiError(error));
    }
  };

  const handleExportJson = async () => {
    setErrorMessage(null);
    try {
      await exportJson.mutateAsync();
      setStatusMessage('Backup JSON exportado com sucesso.');
    } catch (error) {
      setErrorMessage(translateApiError(error));
    }
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) {
      return;
    }

    setErrorMessage(null);
    setStatusMessage('Validando backup…');

    if (file.size > MAX_BACKUP_FILE_BYTES) {
      const limitMessage = 'O backup excede o limite de 25 MB.';
      if (typeof window !== 'undefined') {
        window.alert(limitMessage);
      }
      setStatusMessage(limitMessage);
      setErrorMessage(limitMessage);
      input.value = '';
      return;
    }

    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      await runValidatedImport(parsed, file.name);
    } catch (error) {
      if (error instanceof SyntaxError) {
        const msg = 'O arquivo não contém JSON válido.';
        if (typeof window !== 'undefined') {
          window.alert(msg);
        }
        setStatusMessage('Falha ao importar o backup.');
        setErrorMessage(msg);
      } else {
        const msg = translateApiError(error);
        if (typeof window !== 'undefined') {
          window.alert(`Não foi possível importar o backup. ${msg}`);
        }
        setStatusMessage('Falha ao importar o backup.');
        setErrorMessage(msg);
      }
    } finally {
      input.value = '';
    }
  };

  const handleMigrateLocalStorage = async () => {
    setErrorMessage(null);
    if (typeof window === 'undefined') {
      return;
    }

    const raw = window.localStorage.getItem(LEGACY_LOCAL_STORAGE_KEY);
    if (!raw) {
      const msg = 'Nenhum dado local encontrado neste navegador.';
      window.alert(msg);
      setStatusMessage(msg);
      return;
    }

    setStatusMessage('Validando dados locais do navegador…');
    try {
      const parsed: unknown = JSON.parse(raw);
      await runValidatedImport(parsed, LEGACY_LOCAL_STORAGE_KEY);
    } catch (error) {
      if (error instanceof SyntaxError) {
        const msg = 'Os dados locais armazenados não contêm JSON válido.';
        window.alert(msg);
        setStatusMessage('Falha na migração local.');
        setErrorMessage(msg);
      } else {
        const msg = translateApiError(error);
        window.alert(`Não foi possível migrar os dados locais. ${msg}`);
        setStatusMessage('Falha na migração local.');
        setErrorMessage(msg);
      }
    }
  };

  const handleResetAll = async () => {
    setErrorMessage(null);
    if (typeof window !== 'undefined') {
      const firstConfirm = window.confirm(
        'Tem certeza que deseja apagar TODOS os dados operacionais (materiais, compras, consumos, perdas, produção, vendas, despesas e créditos)?',
      );
      if (!firstConfirm) {
        return;
      }
      const secondConfirm = window.confirm(
        'Confirmação final: esta ação não pode ser desfeita (faça um backup JSON antes se necessário). Deseja realmente apagar todos os dados?',
      );
      if (!secondConfirm) {
        return;
      }
    }

    try {
      await resetAll.mutateAsync();
      setStatusMessage('Todos os dados operacionais foram apagados.');
    } catch (error) {
      setErrorMessage(translateApiError(error));
    }
  };

  const isBusy =
    exportCsv.isPending ||
    exportJson.isPending ||
    importJson.isPending ||
    resetAll.isPending;

  return (
    <>
      {errorMessage ? (
        <div className="alert-card alert-danger" role="alert">
          <div className="alert-head" style={{ marginBottom: 0 }}>
            <span>{errorMessage}</span>
          </div>
        </div>
      ) : null}

      <div className="card">
        <h2>Exportar planilha (CSV) e backup JSON</h2>
        <div className="backup-grid">
          <div className="backup-col">
            <h3>Exportar dados</h3>
            <div className="bar">
              <Button
                variant="primary"
                disabled={isBusy}
                onClick={() => void handleExportCsv()}
              >
                <Icon name="csv" /> Exportar planilha (CSV / Excel)
              </Button>
              <Button
                variant="secondary"
                disabled={isBusy}
                onClick={() => void handleExportJson()}
              >
                Exportar backup (JSON)
              </Button>
            </div>
          </div>

          <div className="backup-col">
            <h3>Importar backup</h3>
            <label htmlFor="imp-json">Selecionar arquivo JSON</label>
            <input
              ref={fileInputRef}
              id="imp-json"
              type="file"
              accept=".json"
              disabled={isBusy}
              onChange={(event) => void handleFileChange(event)}
            />
            <p
              id="import-status"
              className="hint"
              role="status"
              aria-live="polite"
            >
              {statusMessage}
            </p>
            <p className="hint" style={{ margin: '10px 0 0' }}>
              O arquivo selecionado será importado para o servidor e substituirá
              os dados operacionais atuais.
            </p>
            <Button
              variant="secondary"
              style={{ marginTop: 12 }}
              disabled={isBusy}
              onClick={() => void handleMigrateLocalStorage()}
            >
              Migrar dados deste navegador
            </Button>
          </div>
        </div>
        <p className="hint" style={{ margin: '12px 0 0' }}>
          Cada aba operacional (Estoque materiais, Compras, Consumo, Aparas e
          perdas, Produção, Vendas, Gastos gerais e Crédito de sócio) agora
          possui seu próprio cadastro independente.
        </p>
      </div>

      <div className="card danger-zone">
        <h2>Apagar dados operacionais</h2>
        <p className="hint">
          Remove materiais, compras, produção, vendas, despesas e demais
          registros operacionais. Usuários e sessões de acesso são preservados.
        </p>
        <Button
          variant="danger"
          disabled={isBusy}
          onClick={() => void handleResetAll()}
        >
          Apagar todos os dados
        </Button>
      </div>
    </>
  );
}
