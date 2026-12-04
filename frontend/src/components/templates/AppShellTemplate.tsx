'use client';

import type { ReactNode } from 'react';
import { AppHeader } from '@/components/organisms/AppHeader';
import { MainNav } from '@/components/organisms/MainNav';
import type { ShellBadgeCounts } from '@/features/shell/use-shell-badges';
import type { SyncStatus } from '@/providers/query-provider';

export interface AppShellTemplateProps {
  activeHref: string;
  activeTabLabel: string;
  userName?: string;
  syncStatus: SyncStatus;
  badges: ShellBadgeCounts;
  onLogout: () => void;
  isLoggingOut?: boolean;
  children: ReactNode;
}

export function AppShellTemplate({
  activeHref,
  activeTabLabel,
  userName,
  syncStatus,
  badges,
  onLogout,
  isLoggingOut = false,
  children,
}: AppShellTemplateProps) {
  return (
    <div className="wrap">
      <AppHeader
        userName={userName}
        syncStatus={syncStatus}
        onLogout={onLogout}
        isLoggingOut={isLoggingOut}
      />
      <MainNav activeHref={activeHref} badges={badges} />
      <main aria-label={activeTabLabel}>{children}</main>
    </div>
  );
}
