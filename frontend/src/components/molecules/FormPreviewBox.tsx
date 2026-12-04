import type { ReactNode } from 'react';

export interface FormPreviewBoxProps {
  children?: ReactNode;
  id?: string;
  className?: string;
}

export function FormPreviewBox({
  children,
  id,
  className,
}: FormPreviewBoxProps) {
  if (!children) {
    return null;
  }

  const classes = ['prev', className].filter(Boolean).join(' ');

  return (
    <div id={id} className={classes} role="status" aria-live="polite">
      {children}
    </div>
  );
}
