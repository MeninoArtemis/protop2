'use client';

import { useState, type FormEvent } from 'react';
import { Button } from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import { Select } from '@/components/atoms/Select';
import { FormField } from '@/components/molecules/FormField';
import { MATERIAL_UNITS } from '@/lib/constants';
import type { CreateMaterialRequest } from '@/types/contracts';

export interface MaterialFormProps {
  onSubmit: (payload: CreateMaterialRequest) => Promise<void> | void;
  isSubmitting?: boolean;
  errorMessage?: string | null;
}

export function MaterialForm({
  onSubmit,
  isSubmitting = false,
  errorMessage = null,
}: MaterialFormProps) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [unit, setUnit] = useState<string>('kg');
  const [minStock, setMinStock] = useState('0');
  const [supplier, setSupplier] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const resetFields = () => {
    setName('');
    setCategory('');
    setUnit('kg');
    setMinStock('0');
    setSupplier('');
    setLocalError(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setLocalError('Informe o nome do material.');
      return;
    }

    const trimmedMinStock = minStock.trim();
    const parsedMinStock =
      trimmedMinStock === '' ? 0 : Number.parseFloat(trimmedMinStock);
    if (!Number.isFinite(parsedMinStock) || parsedMinStock < 0) {
      setLocalError('Estoque mínimo não pode ser negativo.');
      return;
    }

    setLocalError(null);
    const payload: CreateMaterialRequest = {
      name: trimmedName,
      category: category.trim() || null,
      unit,
      minStock: parsedMinStock,
      supplier: supplier.trim() || null,
    };

    try {
      await onSubmit(payload);
      resetFields();
    } catch {
      // Parent owns API error state and keeps user input intact.
    }
  };

  const displayError = localError || errorMessage;

  return (
    <form className="card fc" onSubmit={handleSubmit} noValidate>
      <h2>Cadastrar material / insumo</h2>
      <div className="grid">
        <FormField label="Nome do material">
          {(id) => (
            <Input
              id={id}
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={160}
              disabled={isSubmitting}
            />
          )}
        </FormField>
        <FormField label="Categoria">
          {(id) => (
            <Input
              id={id}
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              placeholder="Ex: Matéria-prima, Aditivos e Pigmentos, Embalagem"
              maxLength={120}
              disabled={isSubmitting}
            />
          )}
        </FormField>
        <FormField label="Unidade">
          {(id) => (
            <Select
              id={id}
              value={unit}
              onChange={(event) => setUnit(event.target.value)}
              disabled={isSubmitting}
            >
              {MATERIAL_UNITS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          )}
        </FormField>
        <FormField label="Estoque mínimo">
          {(id) => (
            <Input
              id={id}
              type="number"
              min="0"
              step="any"
              value={minStock}
              onChange={(event) => setMinStock(event.target.value)}
              disabled={isSubmitting}
            />
          )}
        </FormField>
        <FormField label="Fornecedor principal">
          {(id) => (
            <Input
              id={id}
              value={supplier}
              onChange={(event) => setSupplier(event.target.value)}
              maxLength={160}
              disabled={isSubmitting}
            />
          )}
        </FormField>
      </div>
      <div className="form-actions">
        <Button type="submit" variant="primary" disabled={isSubmitting}>
          Salvar material
        </Button>
      </div>
      {displayError ? (
        <div className="msg" role="alert">
          {displayError}
        </div>
      ) : null}
    </form>
  );
}
