import type { ComponentPropsWithRef } from 'react';

export type InputProps = ComponentPropsWithRef<'input'>;

export function Input(props: InputProps) {
  return <input {...props} />;
}
