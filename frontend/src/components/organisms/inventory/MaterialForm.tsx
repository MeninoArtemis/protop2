'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Button } from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import { FormField } from '@/components/molecules/FormField';
import type { CreateMaterialRequest, MaterialItem } from '@/types/contracts';

export interface MaterialFormProps {
  editingMaterial?: MaterialItem | null;
  onSubmit: (payload: CreateMaterialRequest) => Promise<void> | void;
  onCancelEdit?: () => void;
  isSubmitting?: boolean;
  errorMessage?: string | null;
}

export function MaterialForm({
  editingMaterial = null,
  onSubmit,
  onCancelEdit,
  isSubmitting = false,
  errorMessage = null,
}: MaterialFormProps) {
  const [name, setName] = useState(editingMaterial?.name ?? '');
  const [category, setCategory] = useState(editingMaterial?.category ?? '');
  const [unit, setUnit] = useState(editingMaterial?.unit ?? 'kg');
  const [minStock, setMinStock] = useState(
    editingMaterial ? String(editingMaterial.minStock ?? 0) : '0',
  );
  const [supplier, setSupplier] = useState(editingMaterial?.supplier ?? '');
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    setName(editingMaterial?.name ?? '');
    setCategory(editingMaterial?.category ?? '');
    setUnit(editingMaterial?.unit ?? 'kg');
    setMinStock(editingMaterial ? String(editingMaterial.minStock ?? 0) : '0');
    setSupplier(editingMaterial?.supplier ?? '');
    setLocalError(null);
  }, [editingMaterial]);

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

    setLocalError(null);
    const parsedMinStock = Number.parseFloat(minStock);
    const payload: CreateMaterialRequest = {
      name: trimmedName,
      category: category.trim() || null,
      unit: unit.trim() || 'un',
      minStock: Number.isFinite(parsedMinStock) && parsedMinStock >= 0 ? parsedMinStock : 0,
      supplier: supplier.trim() || null,
    };

    try {
      await onSubmit(payload);
      if (!editingMaterial) {
        resetFields();
      }
    } catch {
      // Parent owns API error state and keeps user input intact.
    }
  };

  const displayError = localError || errorMessage;

  return (
    <form
      className={editingMaterial ? 'card fc editing' : 'card fc'}
      onSubmit={handleSubmit}
      noValidate
    >
      <h2>
        {editingMaterial
          ? 'Editar material / insumo'
          : 'Cadastrar material / insumo'}
      </h2>
      <div className="grid">
        <FormField label="Nome do material">
          {(id) => (
            <Input
              id={id}
              value={name}
              onChange={(event) => setName(event.target.value)}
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
            />
          )}
        </FormField>
        <FormField label="Unidade">
          {(id) => (
            <Input
              id={id}
              value={unit}
              onChange={(event) => setUnit(event.target.value)}
              placeholder="kg, un, fardo, rolo"
            />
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
            />
          )}
        </FormField>
        <FormField label="Fornecedor principal">
          {(id) => (
            <Input
              id={id}
              value={supplier}
              onChange={(event) => setSupplier(event.target.value)}
            />
          )}
        </FormField>
      </div>
      <div className="form-actions">
        <Button type="submit" variant="primary" disabled={isSubmitting}>
          {editingMaterial ? 'Salvar alterações' : 'Salvar material'}
        </Button>
        {editingMaterial ? (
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
