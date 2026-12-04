'use client';

import { useEffect, useId, useState, type FormEvent } from 'react';
import { Button } from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import { FormField } from '@/components/molecules/FormField';
import { todayIso } from '@/lib/formatters';
import type {
  CreatePartnerCreditRequest,
  PartnerCreditDto,
} from '@/types/contracts';

export interface PartnerCreditFormProps {
  partnerSuggestions?: readonly string[];
  editingCredit?: PartnerCreditDto | null;
  onSubmit: (payload: CreatePartnerCreditRequest) => Promise<void> | void;
  onCancelEdit?: () => void;
  isSubmitting?: boolean;
  errorMessage?: string | null;
}

export function PartnerCreditForm({
  partnerSuggestions = [],
  editingCredit = null,
  onSubmit,
  onCancelEdit,
  isSubmitting = false,
  errorMessage = null,
}: PartnerCreditFormProps) {
  const datalistId = useId();
  const [partnerName, setPartnerName] = useState(
    editingCredit ? editingCredit.partnerName : '',
  );
  const [description, setDescription] = useState(
    editingCredit ? editingCredit.description : '',
  );
  const [amount, setAmount] = useState(
    editingCredit ? String(editingCredit.amount) : '',
  );
  const [date, setDate] = useState(
    editingCredit ? editingCredit.date.slice(0, 10) : todayIso(),
  );
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (editingCredit) {
      setPartnerName(editingCredit.partnerName);
      setDescription(editingCredit.description);
      setAmount(String(editingCredit.amount));
      setDate(editingCredit.date.slice(0, 10));
      setLocalError(null);
      return;
    }

    setPartnerName('');
    setDescription('');
    setAmount('');
    setDate(todayIso());
    setLocalError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editingCredit?.id]);

  const resetForCreate = () => {
    setPartnerName('');
    setDescription('');
    setAmount('');
    setDate(todayIso());
    setLocalError(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedDesc = description.trim();
    const parsedAmount = Number.parseFloat(amount) || 0;

    if (!trimmedDesc || parsedAmount <= 0) {
      setLocalError('Informe a descrição e um valor maior que zero.');
      return;
    }

    setLocalError(null);
    const payload: CreatePartnerCreditRequest = {
      date: date || todayIso(),
      partnerName: partnerName.trim() || 'Sócio',
      description: trimmedDesc,
      amount: parsedAmount,
    };

    try {
      await onSubmit(payload);
      if (!editingCredit) {
        resetForCreate();
      }
    } catch {
      // Parent owns API error state and keeps user input intact.
    }
  };

  const displayError = localError || errorMessage;

  return (
    <form
      className={editingCredit ? 'card fc editing' : 'card fc'}
      onSubmit={handleSubmit}
      noValidate
    >
      <h2>
        {editingCredit ? 'Editar crédito de sócio' : 'Novo crédito de sócio'}
      </h2>
      <div className="grid">
        <FormField label="Sócio">
          {(id) => (
            <Input
              id={id}
              list={datalistId}
              value={partnerName}
              placeholder="Ex: Sócio 1, João"
              onChange={(event) => setPartnerName(event.target.value)}
            />
          )}
        </FormField>
        <FormField label="Descrição">
          {(id) => (
            <Input
              id={id}
              value={description}
              placeholder="Ex: Aporte para capital de giro ou máquina"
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
      </div>

      <datalist id={datalistId}>
        {partnerSuggestions.map((partner) => (
          <option key={partner} value={partner} />
        ))}
      </datalist>

      <div className="form-actions">
        <Button type="submit" variant="primary" disabled={isSubmitting}>
          {editingCredit ? 'Salvar alterações' : 'Registrar crédito'}
        </Button>
        {editingCredit ? (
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
