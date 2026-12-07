import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { NAV_GROUPS, TABS } from '@/lib/constants';
import { Badge, TabBadge } from './Badge';
import { BarTrack } from './BarTrack';
import { Button } from './Button';
import { Icon } from './Icon';
import { Input } from './Input';
import { Label } from './Label';
import { Select } from './Select';
import { Textarea } from './Textarea';

describe('Atoms', () => {
  describe('Button', () => {
    it('maps variants and sizes to design system classes and defaults type to button', async () => {
      const user = userEvent.setup();
      const onClick = vi.fn();

      const { rerender } = render(
        <Button variant="primary" onClick={onClick}>
          Salvar
        </Button>,
      );
      const btn = screen.getByRole('button', { name: 'Salvar' });
      expect(btn).toHaveAttribute('type', 'button');
      expect(btn).toHaveClass('p');
      expect(btn).not.toHaveClass('btn-sm');

      await user.click(btn);
      expect(onClick).toHaveBeenCalledTimes(1);

      rerender(
        <Button variant="secondary" size="sm">
          Cancelar
        </Button>,
      );
      expect(screen.getByRole('button', { name: 'Cancelar' })).toHaveClass('s', 'btn-sm');

      rerender(<Button variant="danger">Excluir</Button>);
      expect(screen.getByRole('button', { name: 'Excluir' })).toHaveClass('x');

      rerender(
        <Button variant="edit" type="submit">
          Editar
        </Button>,
      );
      const editBtn = screen.getByRole('button', { name: 'Editar' });
      expect(editBtn).toHaveClass('e');
      expect(editBtn).toHaveAttribute('type', 'submit');
    });
  });

  describe('Badge & TabBadge', () => {
    it('renders Badge variants', () => {
      const { rerender } = render(<Badge variant="pos">Em dia</Badge>);
      expect(screen.getByText('Em dia')).toHaveClass('badge', 'pos');

      rerender(<Badge variant="neg">Vencida</Badge>);
      expect(screen.getByText('Vencida')).toHaveClass('badge', 'neg');

      rerender(<Badge variant="warn">Atenção</Badge>);
      expect(screen.getByText('Atenção')).toHaveClass('badge', 'warn');

      rerender(<Badge variant="muted">Sem data</Badge>);
      expect(screen.getByText('Sem data')).toHaveClass('badge', 'muted');

      rerender(<Badge>Neutro</Badge>);
      expect(screen.getByText('Neutro')).toHaveClass('badge');
    });

    it('returns null for TabBadge when count <= 0 and renders count when > 0', () => {
      const { container, rerender } = render(<TabBadge count={0} variant="warn" />);
      expect(container).toBeEmptyDOMElement();

      rerender(<TabBadge count={-3} variant="neg" />);
      expect(container).toBeEmptyDOMElement();

      rerender(<TabBadge count={4} variant="neg" />);
      const badge = screen.getByText('4');
      expect(badge).toHaveClass('tab-badge', 'neg');
    });
  });

  describe('BarTrack', () => {
    it('clamps width percentage between 0 and 100', () => {
      const { container, rerender } = render(<BarTrack percentage={65} />);
      expect(container.querySelector('.br-track i')).toHaveStyle({ width: '65%' });

      rerender(<BarTrack percentage={140} />);
      expect(container.querySelector('.br-track i')).toHaveStyle({ width: '100%' });

      rerender(<BarTrack percentage={-20} />);
      expect(container.querySelector('.br-track i')).toHaveStyle({ width: '0%' });

      rerender(<BarTrack percentage={Number.NaN} />);
      expect(container.querySelector('.br-track i')).toHaveStyle({ width: '0%' });
    });
  });

  describe('Form controls & Icon', () => {
    it('renders Label, Input, Select, Textarea, and Icon', () => {
      const { container } = render(
        <div>
          <Label htmlFor="mat-name">Nome</Label>
          <Input id="mat-name" placeholder="PEBD" />
          <Select aria-label="Unidade" defaultValue="kg">
            <option value="kg">kg</option>
          </Select>
          <Textarea aria-label="Observações" defaultValue="Nota" />
          <Icon name="search" />
        </div>,
      );

      expect(screen.getByLabelText('Nome')).toHaveAttribute('placeholder', 'PEBD');
      expect(screen.getByLabelText('Unidade')).toHaveValue('kg');
      expect(screen.getByLabelText('Observações')).toHaveValue('Nota');
      const svg = container.querySelector('svg.ico');
      expect(svg).toBeInTheDocument();
      expect(svg).toHaveAttribute('aria-hidden', 'true');
    });

    it('renders all navigation and sidebar toggle icons with non-empty SVG paths', () => {
      const iconNames = [
        ...TABS.map((tab) => tab.icon),
        'sidebar-collapse' as const,
        'sidebar-expand' as const,
      ];

      const { container } = render(
        <div>
          {iconNames.map((name, idx) => (
            <Icon key={`${name}-${idx}`} name={name} />
          ))}
        </div>,
      );

      const paths = container.querySelectorAll('svg.ico path');
      expect(paths).toHaveLength(iconNames.length);
      paths.forEach((path) => {
        expect(path.getAttribute('d')).toBeTruthy();
      });
      expect(NAV_GROUPS).toHaveLength(5);
    });
  });
});
