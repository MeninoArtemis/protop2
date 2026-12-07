import type { ComponentPropsWithRef } from 'react';

export type LabelProps = ComponentPropsWithRef<'label'>;

export function Label(props: LabelProps) {
  return <label {...props} />;
}
