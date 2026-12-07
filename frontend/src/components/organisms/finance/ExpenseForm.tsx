'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Button } from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import { Select } from '@/components/atoms/Select';
import { FormField } from '@/components/molecules/FormField';
import { todayIso } from '@/lib/formatters';
import type {
  CreateExpenseRequest,
  ExpenseDto,
  ExpenseKind,
} from '@/types/contracts';

export const DEFAULT_EXPENSE_CATEGORIES = [
  'Energia (Fábrica)',
  'Manutenção',
  'Água',
  'Aluguel / Galpão',
  'Transporte / Frete',
  'Equipamentos / Máquinas',
  'Reforma / Estrutura',
  'Outros gastos',
] as const;

export interface ExpenseFormProps {
  categorySuggestions?: readonly string[];
  editingExpense?: ExpenseDto | null;
  onSubmit: (payload: CreateExpenseRequest) => Promise<void> | void;
  onCancelEdit?: () => void;
  isSubmitting?: boolean;
  errorMessage?: string | null;
}

export function ExpenseForm({
  categorySuggestions = [],
  editingExpense = null,
  onSubmit,
  onCancelEdit,
  isSubmitting = false,
  errorMessage = null,
}: ExpenseFormProps) {
  const categories = useMemo(() => {
    const unique = new Set<string>();
    if (editingExpense?.category?.trim()) {
      unique.add(editingExpense.category.trim());
    }
    for (const cat of DEFAULT_EXPENSE_CATEGORIES) {
      unique.add(cat);
    }
    for (const cat of categorySuggestions) {
      if (cat.trim()) {
        unique.add(cat.trim());
      }
    }
    return [...unique];
  }, [categorySuggestions, editingExpense?.category]);

  const [kind, setKind] = useState<ExpenseKind>(
    editingExpense ? editingExpense.kind : 'OPERATIONAL',
  );
  const [category, setCategory] = useState(
    editingExpense ? editingExpense.category : DEFAULT_EXPENSE_CATEGORIES[0],
  );
  const [description, setDescription] = useState(
    editingExpense ? editingExpense.description : '',
  );
  const [amount, setAmount] = useState(
    editingExpense ? String(editingExpense.amount) : '',
  );
  const [date, setDate] = useState(
    editingExpense ? editingExpense.date.slice(0, 10) : todayIso(),
  );
  const [isPaid, setIsPaid] = useState(
    editingExpense ? editingExpense.isPaid : true,
  );
  const [dueDate, setDueDate] = useState(
    editingExpense && !editingExpense.isPaid && editingExpense.dueDate
      ? editingExpense.dueDate.slice(0, 10)
      : '',
  );
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (editingExpense) {
      setKind(editingExpense.kind);
      setCategory(editingExpense.category);
      setDescription(editingExpense.description);
      setAmount(String(editingExpense.amount));
      setDate(editingExpense.date.slice(0, 10));
      setIsPaid(editingExpense.isPaid);
      setDueDate(
        !editingExpense.isPaid && editingExpense.dueDate
          ? editingExpense.dueDate.slice(0, 10)
          : '',
      );
      setLocalError(null);
      return;
    }

    setKind('OPERATIONAL');
    setCategory(DEFAULT_EXPENSE_CATEGORIES[0]);
    setDescription('');
    setAmount('');
    setDate(todayIso());
    setIsPaid(true);
    setDueDate('');
    setLocalError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editingExpense?.id]);

  useEffect(() => {
    if (!editingExpense) {
      return;
    }
    setIsPaid(editingExpense.isPaid);
    setDueDate(
      !editingExpense.isPaid && editingExpense.dueDate
        ? editingExpense.dueDate.slice(0, 10)
        : '',
    );
  }, [editingExpense?.id, editingExpense?.isPaid, editingExpense?.dueDate]);

  const handlePaidChange = (value: string) => {
    const paid = value === '1';
    setIsPaid(paid);
    if (paid) {
      setDueDate('');
    }
  };

  const resetForCreate = () => {
    setKind('OPERATIONAL');
    setCategory(DEFAULT_EXPENSE_CATEGORIES[0]);
    setDescription('');
    setAmount('');
    setDate(todayIso());
    setIsPaid(true);
    setDueDate('');
    setLocalError(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedDesc = description.trim();
    const parsedAmount = Number.parseFloat(amount) || 0;

    if (!trimmedDesc || parsedAmount <= 0) {
      setLocalError('Informe descrição e valor maior que zero.');
      return;
    }

    setLocalError(null);
    const payload: CreateExpenseRequest = {
      date: date || todayIso(),
      kind,
      category: category || DEFAULT_EXPENSE_CATEGORIES[0],
      description: trimmedDesc,
      amount: parsedAmount,
      isPaid,
      dueDate: isPaid ? null : dueDate || null,
    };

    try {
      await onSubmit(payload);
      if (!editingExpense) {
        resetForCreate();
      }
    } catch {
      // Parent displays API error and preserves input.
    }
  };

  const displayError = localError || errorMessage;

  return (
    <form
      className={editingExpense ? 'card fc editing' : 'card fc'}
      onSubmit={handleSubmit}
      noValidate
    >
      <h2>
        {editingExpense
          ? 'Editar gasto ou investimento'
          : 'Novo gasto ou investimento'}
      </h2>
      <div className="grid">
        <FormField label="Tipo">
          {(id) => (
            <Select
              id={id}
              value={kind}
              onChange={(event) => setKind(event.target.value as ExpenseKind)}
            >
              <option value="OPERATIONAL">Gasto operacional</option>
              <option value="INVESTMENT">Investimento</option>
            </Select>
          )}
        </FormField>
        <FormField label="Categoria">
          {(id) => (
            <Select
              id={id}
              value={category}
              onChange={(event) => setCategory(event.target.value)}
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </Select>
          )}
        </FormField>
        <FormField label="Descrição">
          {(id) => (
            <Input
              id={id}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          )}
        </FormField>
        <FormField label="Valor (R$)">
          {(id) => (
            <Input
              id={id}
              type="number"
              min="0"
              step="0.01"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
            />
          )}
        </FormField>
        <FormField label="Data">
          {(id) => (
            <Input
              id={id}
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
            />
          )}
        </FormField>
        <FormField label="Pago?">
          {(id) => (
            <Select
              id={id}
              value={isPaid ? '1' : '0'}
              onChange={(event) => handlePaidChange(event.target.value)}
            >
              <option value="1">Sim</option>
              <option value="0">Não</option>
            </Select>
          )}
        </FormField>
        <FormField label="Vencimento">
          {(id) => (
            <Input
              id={id}
              type="date"
              value={dueDate}
              disabled={isPaid}
              onChange={(event) => setDueDate(event.target.value)}
            />
          )}
        </FormField>
      </div>

      <div className="form-actions">
        <Button type="submit" variant="primary" disabled={isSubmitting}>
          {editingExpense ? 'Salvar alterações' : 'Registrar gasto'}
        </Button>
        {editingExpense ? (
          <Button
            type="button"
            variant="secondary"
            onClick={onCancelEdit}
            disabled={isSubmitting}
          >
            Cancelar
          </Button>
        ) : null}
      </div>

      {displayError ? (
        <div className="msg" role="alert">
          {displayError}
        </div>
      ) : null}
    </form>
  );
}
