'use client';

import { useEffect, useId, useState, type FormEvent } from 'react';
import { Button } from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import { Select } from '@/components/atoms/Select';
import { FormField } from '@/components/molecules/FormField';
import { Modal } from '@/components/molecules/Modal';
import { MATERIAL_UNITS } from '@/lib/constants';
import type { MaterialItem, UpdateMaterialRequest } from '@/types/contracts';

export interface MaterialEditModalProps {
  material: MaterialItem | null;
  onSubmit: (id: string, payload: UpdateMaterialRequest) => Promise<void> | void;
  onClose: () => void;
  isSubmitting?: boolean;
  errorMessage?: string | null;
}

export function MaterialEditModal({
  material,
  onSubmit,
  onClose,
  isSubmitting = false,
  errorMessage = null,
}: MaterialEditModalProps) {
  const formId = useId();
  const [name, setName] = useState(material?.name ?? '');
  const [category, setCategory] = useState(material?.category ?? '');
  const [unit, setUnit] = useState(material?.unit ?? 'kg');
  const [minStock, setMinStock] = useState(
    material ? String(material.minStock ?? 0) : '0',
  );
  const [supplier, setSupplier] = useState(material?.supplier ?? '');
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    setName(material?.name ?? '');
    setCategory(material?.category ?? '');
    setUnit(material?.unit ?? 'kg');
    setMinStock(material ? String(material.minStock ?? 0) : '0');
    setSupplier(material?.supplier ?? '');
    setLocalError(null);
  }, [material]);

  const unitLocked = Boolean(
    material?.hasMovements ||
      (material &&
        (material.boughtQuantity > 0 ||
          material.usedQuantity > 0 ||
          material.lostQuantity > 0)),
  );

  const hasLegacyUnit = Boolean(
    material && !MATERIAL_UNITS.some((option) => option.value === material.unit),
  );

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!material) {
      return;
    }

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
    const payload: UpdateMaterialRequest = {
      name: trimmedName,
      category: category.trim() || null,
      minStock: parsedMinStock,
      supplier: supplier.trim() || null,
    };

    if (!unitLocked && unit !== material.unit) {
      payload.unit = unit;
    }

    try {
      await onSubmit(material.id, payload);
    } catch {
      // Parent owns API error state and keeps user input intact.
    }
  };

  const displayError = localError || errorMessage;

  return (
    <Modal
      open={Boolean(material)}
      onClose={onClose}
      title="Editar material / insumo"
      size="md"
      preventClose={isSubmitting}
      footer={
        <>
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            form={formId}
            variant="primary"
            disabled={isSubmitting}
          >
            Salvar alterações
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} noValidate>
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
          <FormField
            label="Unidade"
            hint={
              unitLocked
                ? 'Unidade bloqueada pois o material já possui movimentações.'
                : undefined
            }
          >
            {(id) => (
              <Select
                id={id}
                value={unit}
                onChange={(event) => setUnit(event.target.value)}
                disabled={unitLocked || isSubmitting}
              >
                {hasLegacyUnit && material ? (
                  <option value={material.unit}>{material.unit}</option>
                ) : null}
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
        {displayError ? (
          <div className="msg" role="alert">
            {displayError}
          </div>
        ) : null}
      </form>
    </Modal>
  );
}
