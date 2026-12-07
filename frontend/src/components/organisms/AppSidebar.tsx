'use client';

import type { TabBadgeVariant } from '@/components/atoms/Badge';
import { Icon } from '@/components/atoms/Icon';
import { SidebarNavGroup } from '@/components/molecules/SidebarNavGroup';
import { SidebarNavItem } from '@/components/molecules/SidebarNavItem';
import type { ShellBadgeCounts } from '@/features/shell/use-shell-badges';
import {
  NAV_GROUPS,
  resolveActiveTab,
  TABS,
  type TabDefinition,
} from '@/lib/constants';

export interface AppSidebarProps {
  activeHref: string;
  badges: ShellBadgeCounts;
  collapsed: boolean;
  mobileOpen: boolean;
  userName?: string;
  onToggleCollapse: () => void;
  onCloseMobile: () => void;
}

function getBadgeForTab(
  tab: TabDefinition,
  badges: ShellBadgeCounts,
): { count: number; variant: TabBadgeVariant } | null {
  if (tab.href === '/materials') {
    return { count: badges.materials, variant: 'warn' };
  }
  if (tab.href === '/sales') {
    return { count: badges.sales, variant: 'warn' };
  }
  if (tab.href === '/cashflow') {
    return { count: badges.cashflow, variant: 'neg' };
  }
  return null;
}

export function AppSidebar({
  activeHref,
  badges,
  collapsed,
  mobileOpen,
  userName,
  onToggleCollapse,
  onCloseMobile,
}: AppSidebarProps) {
  const activeTab = resolveActiveTab(activeHref);

  const sidebarClasses = [
    'sidebar',
    collapsed ? 'is-collapsed' : null,
    mobileOpen ? 'is-mobile-open' : null,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <aside id="app-sidebar" className={sidebarClasses} aria-label="Menu lateral">
      <div className="sidebar-head">
        <div className="sidebar-brand">
          <span className="brand-icon" aria-hidden="true">
            <Icon name="brand" />
          </span>
          <div className="brand-text">
            <strong className="sidebar-brand-title">Gestão da Fábrica</strong>
            <span className="sidebar-brand-sub">Operação e financeiro</span>
          </div>
        </div>

        <button
          type="button"
          id="sidebar-collapse-toggle"
          className="sidebar-icon-btn sidebar-collapse-btn"
          aria-label={collapsed ? 'Expandir menu lateral' : 'Recolher menu lateral'}
          aria-pressed={collapsed}
          title={collapsed ? 'Expandir menu' : 'Recolher menu'}
          onClick={onToggleCollapse}
        >
          <Icon name={collapsed ? 'sidebar-expand' : 'sidebar-collapse'} />
        </button>

        <button
          type="button"
          id="sidebar-close-btn"
          className="sidebar-icon-btn sidebar-close-btn"
          aria-label="Fechar menu de navegação"
          onClick={onCloseMobile}
        >
          <Icon name="close" />
        </button>
      </div>

      <nav
        id="main-nav-list"
        className="sidebar-nav"
        aria-label="Navegação principal"
      >
        {NAV_GROUPS.map((group) => {
          const groupTabs = TABS.filter((tab) => tab.group === group.key);
          return (
            <SidebarNavGroup
              key={group.key}
              label={group.label}
              collapsed={collapsed}
            >
              {groupTabs.map((tab) => {
                const isActive = activeTab?.key === tab.key;
                return (
                  <SidebarNavItem
                    key={tab.key}
                    href={tab.href}
                    label={tab.label}
                    icon={tab.icon}
                    isActive={isActive}
                    collapsed={collapsed}
                    badge={getBadgeForTab(tab, badges)}
                    onNavigate={onCloseMobile}
                  />
                );
              })}
            </SidebarNavGroup>
          );
        })}
      </nav>

      {userName ? (
        <div className="sidebar-mobile-footer">
          <span className="sidebar-user-label">{userName}</span>
        </div>
      ) : null}
    </aside>
  );
}
