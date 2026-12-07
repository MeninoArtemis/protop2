import { isValidElement, type ReactNode } from 'react';
import { Icon } from '../atoms/Icon';

export type AlertVariant = 'warn' | 'danger';

export interface AlertTagItem {
  label: string;
  highlight?: string;
}

export interface AlertCardProps {
  variant?: AlertVariant;
  title: string;
  tags?: ReadonlyArray<AlertTagItem | ReactNode>;
  actions?: ReactNode;
  children?: ReactNode;
  className?: string;
}

function isAlertTagItem(tag: AlertTagItem | ReactNode): tag is AlertTagItem {
  return (
    typeof tag === 'object' &&
    tag !== null &&
    !isValidElement(tag) &&
    'label' in tag
  );
}

export function AlertCard({
  variant = 'warn',
  title,
  tags,
  actions,
  children,
  className,
}: AlertCardProps) {
  const classes = [
    'alert-card',
    variant === 'danger' ? 'alert-danger' : null,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={classes} role="alert">
      <div className="alert-head">
        <Icon name="alert" />
        <span>{title}</span>
        {actions ? <div className="bar-end">{actions}</div> : null}
      </div>
      {tags && tags.length > 0 ? (
        <div className="alert-tags">
          {tags.map((tag, index) => (
            <span className="alert-tag" key={index}>
              {isAlertTagItem(tag) ? (
                <>
                  <span>{tag.label}</span>
                  {tag.highlight ? <strong>{tag.highlight}</strong> : null}
                </>
              ) : (
                tag
              )}
            </span>
          ))}
        </div>
      ) : null}
      {children}
    </div>
  );
}
