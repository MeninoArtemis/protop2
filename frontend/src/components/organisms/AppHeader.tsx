'use client';

import { Button } from '@/components/atoms/Button';
import { Icon } from '@/components/atoms/Icon';
import { ThemeToggle } from '@/components/molecules/ThemeToggle';

export interface AppHeaderProps {
  activeTabLabel: string;
  userName?: string;
  mobileNavOpen: boolean;
  onOpenMobileNav: () => void;
  onLogout: () => void;
  isLoggingOut?: boolean;
}

export function AppHeader({
  activeTabLabel,
  userName,
  mobileNavOpen,
  onOpenMobileNav,
  onLogout,
  isLoggingOut = false,
}: AppHeaderProps) {
  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          type="button"
          id="sidebar-mobile-toggle"
          className="sidebar-icon-btn sidebar-mobile-toggle"
          aria-expanded={mobileNavOpen}
          aria-controls="app-sidebar"
          aria-label="Abrir menu de navegação"
          onClick={onOpenMobileNav}
        >
          <Icon name="menu" />
        </button>
        <h1 className="topbar-title">{activeTabLabel}</h1>
      </div>

      <div className="top-actions">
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
