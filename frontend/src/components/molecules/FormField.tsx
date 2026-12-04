import { useId, type ReactNode } from 'react';
import { Label } from '../atoms/Label';

export interface FormFieldProps {
  label: string;
  htmlFor?: string;
  error?: string;
  hint?: string;
  className?: string;
  children: ReactNode | ((id: string) => ReactNode);
}

export function FormField({
  label,
  htmlFor,
  error,
  hint,
  className,
  children,
}: FormFieldProps) {
  const generatedId = useId();
  const fieldId = htmlFor ?? generatedId;

  return (
    <div className={className}>
      <Label htmlFor={fieldId}>{label}</Label>
      {typeof children === 'function' ? children(fieldId) : children}
      {hint ? <small className="hint">{hint}</small> : null}
      {error ? (
        <div className="msg" role="alert">
          {error}
        </div>
      ) : null}
    </div>
  );
}
