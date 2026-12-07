import type { ComponentPropsWithRef } from 'react';

export type SelectProps = ComponentPropsWithRef<'select'>;

export function Select(props: SelectProps) {
  return <select {...props} />;
}
