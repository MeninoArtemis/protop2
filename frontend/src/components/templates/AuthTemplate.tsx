import type { ReactNode } from 'react';

export interface AuthTemplateProps {
  children: ReactNode;
}

export function AuthTemplate({ children }: AuthTemplateProps) {
  return <main className="auth-root">{children}</main>;
}
