'use client';

import Link from 'next/link';
import { useState } from 'react';
import { TabBadge, type TabBadgeVariant } from '@/components/atoms/Badge';
import { Icon } from '@/components/atoms/Icon';
import type { ShellBadgeCounts } from '@/features/shell/use-shell-badges';
import { TABS, type TabDefinition } from '@/lib/constants';

export interface MainNavProps {
  activeHref: string;
  badges: ShellBadgeCounts;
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

export function MainNav({ activeHref, badges }: MainNavProps) {
  const [open, setOpen] = useState(false);

  const activeTab =
    TABS.find(
      (tab) => activeHref === tab.href || activeHref.startsWith(`${tab.href}/`),
    ) ?? TABS[0];

  return (
    <div className={open ? 'nav-wrap open' : 'nav-wrap'}>
      <button
        type="button"
        id="nav-toggle"
        className="nav-toggle"
        aria-expanded={open}
        aria-controls="main-nav-list"
        onClick={() => setOpen((prev) => !prev)}
      >
        <span className="nav-toggle-lbl">
          <span className="nav-toggle-cap">Seção:</span>
          <strong>{activeTab.label}</strong>
        </span>
        <span className="nav-toggle-ico" aria-hidden="true">
          <Icon name={open ? 'close' : 'menu'} />
        </span>
      </button>

      <nav id="main-nav-list" aria-label="Navegação principal">
        {TABS.map((tab) => {
          const isActive =
            activeHref === tab.href || activeHref.startsWith(`${tab.href}/`);
          const badge = getBadgeForTab(tab, badges);

          return (
            <Link
              key={tab.key}
              href={tab.href}
              className={isActive ? 'on' : undefined}
              aria-current={isActive ? 'page' : undefined}
              onClick={() => setOpen(false)}
            >
              <span>{tab.label}</span>
              {badge ? (
                <TabBadge count={badge.count} variant={badge.variant} />
              ) : null}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
