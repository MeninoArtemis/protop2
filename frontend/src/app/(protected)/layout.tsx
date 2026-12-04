'use client';

import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { AlertCard } from '@/components/molecules/AlertCard';
import { AppShellTemplate } from '@/components/templates/AppShellTemplate';
import { AuthTemplate } from '@/components/templates/AuthTemplate';
import { useLogout, useSession } from '@/features/auth/use-auth';
import { PeriodProvider } from '@/features/shell/period-context';
import { useShellBadges } from '@/features/shell/use-shell-badges';
import { ApiClientError, translateApiError } from '@/lib/api-errors';
import { TABS } from '@/lib/constants';
import { useSyncStatus } from '@/providers/query-provider';

function ProtectedShell({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? '/dashboard';
  const logoutMutation = useLogout();
  const isLoggingOut = logoutMutation.isPending || logoutMutation.isSuccess;
  const sessionQuery = useSession(!isLoggingOut);
  const syncStatus = useSyncStatus();
  const isAuthenticated = Boolean(sessionQuery.data) && !isLoggingOut;
  const badges = useShellBadges(isAuthenticated);

  if (isLoggingOut) {
    return null;
  }

  if (sessionQuery.isPending) {
    return (
      <AuthTemplate>
        <div className="auth-card" role="status" aria-live="polite">
          <p style={{ margin: 0 }}>Carregando sessão…</p>
        </div>
      </AuthTemplate>
    );
  }

  if (sessionQuery.isError) {
    if (
      sessionQuery.error instanceof ApiClientError &&
      sessionQuery.error.status === 401
    ) {
      return null;
    }

    return (
      <AuthTemplate>
        <div className="auth-card">
          <AlertCard
            variant="danger"
            title={translateApiError(sessionQuery.error)}
          />
        </div>
      </AuthTemplate>
    );
  }

  if (!sessionQuery.data) {
    return null;
  }

  const activeTab =
    TABS.find(
      (tab) => pathname === tab.href || pathname.startsWith(`${tab.href}/`),
    ) ?? TABS[0];

  return (
    <AppShellTemplate
      activeHref={pathname}
      activeTabLabel={activeTab.label}
      userName={sessionQuery.data.user.name}
      syncStatus={syncStatus}
      badges={badges}
      onLogout={() => logoutMutation.mutate()}
      isLoggingOut={logoutMutation.isPending}
    >
      {children}
    </AppShellTemplate>
  );
}

export default function ProtectedLayout({ children }: { children: ReactNode }) {
  return (
    <PeriodProvider>
      <ProtectedShell>{children}</ProtectedShell>
    </PeriodProvider>
  );
}
