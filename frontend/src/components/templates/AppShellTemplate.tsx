'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { AppHeader } from '@/components/organisms/AppHeader';
import { AppSidebar } from '@/components/organisms/AppSidebar';
import type { ShellBadgeCounts } from '@/features/shell/use-shell-badges';
import { SIDEBAR_COLLAPSED_KEY } from '@/lib/constants';

export interface AppShellTemplateProps {
  activeHref: string;
  activeTabLabel: string;
  userName?: string;
  badges: ShellBadgeCounts;
  onLogout: () => void;
  isLoggingOut?: boolean;
  children: ReactNode;
}

export function AppShellTemplate({
  activeHref,
  activeTabLabel,
  userName,
  badges,
  onLogout,
  isLoggingOut = false,
  children,
}: AppShellTemplateProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(SIDEBAR_COLLAPSED_KEY);
      if (saved === 'true') {
        setCollapsed(true);
      }
    } catch {
      // Ignore storage access errors in restricted environments.
    }
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [activeHref]);

  useEffect(() => {
    if (!mobileOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileOpen]);

  const handleToggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(next));
      } catch {
        // Ignore storage write errors in restricted environments.
      }
      return next;
    });
  };

  const shellClasses = [
    'app-shell',
    collapsed ? 'sidebar-collapsed' : null,
    mobileOpen ? 'mobile-nav-open' : null,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={shellClasses}>
      <AppSidebar
        activeHref={activeHref}
        badges={badges}
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        userName={userName}
        onToggleCollapse={handleToggleCollapse}
        onCloseMobile={() => setMobileOpen(false)}
      />

      {mobileOpen ? (
        <div
          className="sidebar-backdrop"
          aria-hidden="true"
          onClick={() => setMobileOpen(false)}
        />
      ) : null}

      <div className="shell-main">
        <AppHeader
          activeTabLabel={activeTabLabel}
          userName={userName}
          mobileNavOpen={mobileOpen}
          onOpenMobileNav={() => setMobileOpen(true)}
          onLogout={onLogout}
          isLoggingOut={isLoggingOut}
        />
        <main className="shell-content" aria-label={activeTabLabel}>
          {children}
        </main>
      </div>
    </div>
  );
}
