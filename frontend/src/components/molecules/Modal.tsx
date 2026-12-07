'use client';

import {
  useEffect,
  useId,
  useRef,
  type MouseEvent,
  type ReactNode,
  type SyntheticEvent,
} from 'react';
import { Icon } from '../atoms/Icon';

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  size?: 'sm' | 'md';
  preventClose?: boolean;
  children: ReactNode;
  footer?: ReactNode;
}

export function Modal({
  open,
  onClose,
  title,
  description,
  size = 'md',
  preventClose = false,
  children,
  footer,
}: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const mouseDownOnBackdropRef = useRef(false);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    if (!open) {
      return;
    }

    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }

    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else {
      dialog.setAttribute('open', '');
    }

    return () => {
      if (typeof dialog.close === 'function') {
        if (dialog.open) {
          dialog.close();
        }
      } else {
        dialog.removeAttribute('open');
      }
    };
  }, [open]);

  if (!open) {
    return null;
  }

  function handleCancel(event: SyntheticEvent<HTMLDialogElement>) {
    event.preventDefault();
    if (!preventClose) {
      onClose();
    }
  }

  function handleDialogMouseDown(event: MouseEvent<HTMLDialogElement>) {
    mouseDownOnBackdropRef.current = event.target === dialogRef.current;
  }

  function handleDialogClick(event: MouseEvent<HTMLDialogElement>) {
    const clickedBackdrop =
      mouseDownOnBackdropRef.current && event.target === dialogRef.current;
    mouseDownOnBackdropRef.current = false;
    if (clickedBackdrop && !preventClose) {
      onClose();
    }
  }

  const dialogClasses = ['modal-dialog', size === 'sm' ? 'modal-sm' : null]
    .filter(Boolean)
    .join(' ');

  return (
    <dialog
      ref={dialogRef}
      className={dialogClasses}
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      onCancel={handleCancel}
      onMouseDown={handleDialogMouseDown}
      onClick={handleDialogClick}
    >
      <div className="modal-panel">
        <div className="modal-header">
          <div className="modal-header-text">
            <h2 id={titleId} className="modal-title">
              {title}
            </h2>
            {description ? (
              <p id={descId} className="modal-description">
                {description}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            className="modal-close"
            aria-label="Fechar"
            disabled={preventClose}
            onClick={() => {
              if (!preventClose) {
                onClose();
              }
            }}
          >
            <Icon name="close" />
          </button>
        </div>

        <div className="modal-body">{children}</div>

        {footer ? <div className="modal-footer">{footer}</div> : null}
      </div>
    </dialog>
  );
}
