import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { ConfirmModal } from './ConfirmModal';
import { Modal } from './Modal';

beforeAll(() => {
  if (typeof HTMLDialogElement !== 'undefined') {
    if (!HTMLDialogElement.prototype.showModal) {
      HTMLDialogElement.prototype.showModal = function showModal() {
        this.setAttribute('open', '');
      };
    }
    if (!HTMLDialogElement.prototype.close) {
      HTMLDialogElement.prototype.close = function close() {
        this.removeAttribute('open');
      };
    }
  }
});

describe('Modal', () => {
  it('renders open dialog with title, description, body, footer, and ARIA links', () => {
    const { rerender } = render(
      <Modal
        open={false}
        onClose={vi.fn()}
        title="Editar material"
        description="Atualize os dados do insumo."
      >
        <p>Conteúdo do modal</p>
      </Modal>,
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    rerender(
      <Modal
        open
        onClose={vi.fn()}
        title="Editar material"
        description="Atualize os dados do insumo."
        footer={<button type="button">Salvar</button>}
      >
        <p>Conteúdo do modal</p>
      </Modal>,
    );

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('open');

    const heading = screen.getByRole('heading', { level: 2, name: 'Editar material' });
    expect(dialog).toHaveAttribute('aria-labelledby', heading.id);

    const description = screen.getByText('Atualize os dados do insumo.');
    expect(dialog).toHaveAttribute('aria-describedby', description.id);

    expect(screen.getByText('Conteúdo do modal')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Salvar' })).toBeInTheDocument();
  });

  it('omits aria-describedby when description is not provided and supports size="sm"', () => {
    render(
      <Modal open onClose={vi.fn()} title="Confirmação" size="sm">
        <p>Corpo simples</p>
      </Modal>,
    );

    const dialog = screen.getByRole('dialog');
    expect(dialog).not.toHaveAttribute('aria-describedby');
    expect(dialog).toHaveClass('modal-dialog', 'modal-sm');
  });

  it('calls onClose on close button click unless preventClose is true', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    const { rerender } = render(
      <Modal open onClose={onClose} title="Detalhes">
        <p>Corpo</p>
      </Modal>,
    );

    const closeBtn = screen.getByRole('button', { name: 'Fechar' });
    expect(closeBtn).not.toBeDisabled();
    await user.click(closeBtn);
    expect(onClose).toHaveBeenCalledTimes(1);

    onClose.mockClear();
    rerender(
      <Modal open onClose={onClose} title="Detalhes" preventClose>
        <p>Corpo</p>
      </Modal>,
    );

    const disabledCloseBtn = screen.getByRole('button', { name: 'Fechar' });
    expect(disabledCloseBtn).toBeDisabled();
    await user.click(disabledCloseBtn);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('handles native cancel event (ESC) and respects preventClose', () => {
    const onClose = vi.fn();

    const { rerender } = render(
      <Modal open onClose={onClose} title="ESC teste">
        <p>Corpo</p>
      </Modal>,
    );

    const dialog = screen.getByRole('dialog');
    const cancelEvent = new Event('cancel', { cancelable: true });
    dialog.dispatchEvent(cancelEvent);
    expect(cancelEvent.defaultPrevented).toBe(true);
    expect(onClose).toHaveBeenCalledTimes(1);

    onClose.mockClear();
    rerender(
      <Modal open onClose={onClose} title="ESC teste" preventClose>
        <p>Corpo</p>
      </Modal>,
    );

    const blockedCancelEvent = new Event('cancel', { cancelable: true });
    screen.getByRole('dialog').dispatchEvent(blockedCancelEvent);
    expect(blockedCancelEvent.defaultPrevented).toBe(true);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('closes on backdrop click only, and ignores panel clicks or preventClose', () => {
    const onClose = vi.fn();

    const { rerender } = render(
      <Modal open onClose={onClose} title="Backdrop teste">
        <p>Corpo clicável</p>
      </Modal>,
    );

    const dialog = screen.getByRole('dialog');
    const bodyText = screen.getByText('Corpo clicável');

    fireEvent.mouseDown(bodyText);
    fireEvent.click(bodyText);
    expect(onClose).not.toHaveBeenCalled();

    // Dragging selection from inside modal panel onto the backdrop must not close
    fireEvent.mouseDown(bodyText);
    fireEvent.click(dialog);
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.mouseDown(dialog);
    fireEvent.click(dialog);
    expect(onClose).toHaveBeenCalledTimes(1);

    onClose.mockClear();
    rerender(
      <Modal open onClose={onClose} title="Backdrop teste" preventClose>
        <p>Corpo clicável</p>
      </Modal>,
    );

    const lockedDialog = screen.getByRole('dialog');
    fireEvent.mouseDown(lockedDialog);
    fireEvent.click(lockedDialog);
    expect(onClose).not.toHaveBeenCalled();
  });
});

describe('ConfirmModal', () => {
  it('renders title, message, default buttons, and invokes callbacks', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    const onCancel = vi.fn();

    render(
      <ConfirmModal
        open
        title="Excluir material"
        message={
          <>
            Deseja excluir <strong>PEBD Virgem</strong>?
          </>
        }
        onConfirm={onConfirm}
        onCancel={onCancel}
      />,
    );

    expect(screen.getByRole('dialog')).toHaveClass('modal-dialog', 'modal-sm');
    expect(screen.getByRole('heading', { level: 2, name: 'Excluir material' })).toBeInTheDocument();
    expect(screen.getByText('PEBD Virgem')).toBeInTheDocument();

    const cancelBtn = screen.getByRole('button', { name: 'Cancelar' });
    const confirmBtn = screen.getByRole('button', { name: 'Confirmar' });
    expect(confirmBtn).toHaveClass('x');

    await user.click(cancelBtn);
    expect(onCancel).toHaveBeenCalledTimes(1);

    await user.click(confirmBtn);
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('disables buttons and prevents closing when isPending is true, and displays errorMessage', () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();

    render(
      <ConfirmModal
        open
        title="Excluir material"
        message="Confirma exclusão?"
        confirmLabel="Excluir"
        cancelLabel="Voltar"
        variant="primary"
        isPending
        errorMessage="Material possui movimentações."
        onConfirm={onConfirm}
        onCancel={onCancel}
      />,
    );

    const cancelBtn = screen.getByRole('button', { name: 'Voltar' });
    const confirmBtn = screen.getByRole('button', { name: 'Processando...' });
    const closeBtn = screen.getByRole('button', { name: 'Fechar' });

    expect(cancelBtn).toBeDisabled();
    expect(confirmBtn).toBeDisabled();
    expect(confirmBtn).toHaveClass('p');
    expect(closeBtn).toBeDisabled();

    const alert = screen.getByRole('alert');
    expect(alert).toHaveClass('msg');
    expect(alert).toHaveTextContent('Material possui movimentações.');
  });
});
