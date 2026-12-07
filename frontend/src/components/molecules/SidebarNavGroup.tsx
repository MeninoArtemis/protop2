import type { ReactNode } from 'react';

export interface SidebarNavGroupProps {
  label: string;
  collapsed?: boolean;
  children: ReactNode;
}

export function SidebarNavGroup({
  label,
  collapsed = false,
  children,
}: SidebarNavGroupProps) {
  return (
    <div className="sidebar-group" role="group" aria-label={label}>
      <span className="sidebar-group-title" aria-hidden={collapsed || undefined}>
        {label}
      </span>
      <span className="sidebar-group-divider" aria-hidden="true" />
      <div className="sidebar-group-items">{children}</div>
    </div>
  );
}
