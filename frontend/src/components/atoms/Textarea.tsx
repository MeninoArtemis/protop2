import type { ComponentPropsWithRef } from 'react';

export type TextareaProps = ComponentPropsWithRef<'textarea'>;

export function Textarea(props: TextareaProps) {
  return <textarea {...props} />;
}
