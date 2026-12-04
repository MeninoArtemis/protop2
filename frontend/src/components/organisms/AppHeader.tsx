'use client';

import { Button } from '@/components/atoms/Button';
import { Icon } from '@/components/atoms/Icon';
import { StatusPill } from '@/components/molecules/StatusPill';
import { ThemeToggle } from '@/components/molecules/ThemeToggle';
import type { SyncStatus } from '@/providers/query-provider';

export interface AppHeaderProps {
  userName?: string;
  syncStatus: SyncStatus;
  onLogout: () => void;
  isLoggingOut?: boolean;
}

export function AppHeader({
  userName,
  syncStatus,
  onLogout,
  isLoggingOut = false,
}: AppHeaderProps) {
  return (
    <header className="top">
      <div className="brand">
        <span className="brand-icon" aria-hidden="true">
          <Icon name="brand" />
        </span>
        <div>
          <h1>Gestão da Fábrica</h1>
          <p className="brand-sub">
            Gestão de matéria-prima reciclada, extrusão, corte/solda, vendas e
            despesas
          </p>
        </div>
      </div>

      <div className="top-actions">
        <StatusPill state={syncStatus.state} text={syncStatus.text} />
        <ThemeToggle />
        {userName ? <span className="user-label">{userName}</span> : null}
        <Button
          variant="secondary"
          size="sm"
          onClick={onLogout}
          disabled={isLoggingOut}
        >
          Sair
        </Button>
      </div>
    </header>
  );
}
