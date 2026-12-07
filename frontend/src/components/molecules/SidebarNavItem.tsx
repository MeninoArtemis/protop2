'use client';

import Link from 'next/link';
import { TabBadge, type TabBadgeVariant } from '@/components/atoms/Badge';
import { Icon, type IconName } from '@/components/atoms/Icon';

export interface SidebarNavItemProps {
  href: string;
  label: string;
  icon: IconName;
  isActive: boolean;
  collapsed?: boolean;
  badge?: { count: number; variant: TabBadgeVariant } | null;
  onNavigate?: () => void;
}

export function SidebarNavItem({
  href,
  label,
  icon,
  isActive,
  collapsed = false,
  badge = null,
  onNavigate,
}: SidebarNavItemProps) {
  const hasVisibleBadge = Boolean(badge && badge.count > 0);
  const accessibleLabel =
    collapsed && hasVisibleBadge ? `${label} (${badge!.count})` : label;

  return (
    <Link
      href={href}
      className={isActive ? 'sidebar-item on' : 'sidebar-item'}
      aria-current={isActive ? 'page' : undefined}
      aria-label={collapsed ? accessibleLabel : undefined}
      title={collapsed ? label : undefined}
      onClick={onNavigate}
    >
      <span className="sidebar-item-ico" aria-hidden="true">
        <Icon name={icon} />
      </span>
      <span className="sidebar-item-label">{label}</span>
      {badge ? (
        <TabBadge count={badge.count} variant={badge.variant} />
      ) : null}
    </Link>
  );
}
