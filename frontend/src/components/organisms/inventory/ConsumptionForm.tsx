'use client';

import { useEffect, useId, useMemo, useState, type FormEvent } from 'react';
import { Button } from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import { Select } from '@/components/atoms/Select';
import { FormField } from '@/components/molecules/FormField';
import { FormPreviewBox } from '@/components/molecules/FormPreviewBox';
import { calcConsumptionPreview } from '@/features/inventory/inventory-math';
import { formatCurrency, formatNumber, todayIso } from '@/lib/formatters';
import type {
  CreateMaterialConsumptionRequest,
  MaterialConsumptionItem,
  MaterialItem,
} from '@/types/contracts';

export interface ConsumptionFormProps {
  materials: readonly MaterialItem[];
  areas?: readonly string[];
  editingConsumption?: MaterialConsumptionItem | null;
  onSubmit: (payload: CreateMaterialConsumptionRequest) => Promise<void> | void;
  onCancelEdit?: () => void;
  isSubmitting?: boolean;
  errorMessage?: string | null;
}

export function ConsumptionForm({
  materials,
  areas = [],
  editingConsumption = null,
  onSubmit,
  onCancelEdit,
  isSubmitting = false,
  errorMessage = null,
}: ConsumptionFormProps) {
  const areasDatalistId = useId();

  const [date, setDate] = useState(
    editingConsumption ? editingConsumption.date.slice(0, 10) : todayIso(),
  );
  const [materialId, setMaterialId] = useState(
    editingConsumption ? editingConsumption.materialId : (materials[0]?.id ?? ''),
  );
  const [quantity, setQuantity] = useState(
    editingConsumption ? String(editingConsumption.quantity) : '',
  );
  const [area, setArea] = useState(
    editingConsumption ? (editingConsumption.area ?? '') : '',
  );
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (editingConsumption) {
      setDate(editingConsumption.date.slice(0, 10));
      setMaterialId(editingConsumption.materialId);
      setQuantity(String(editingConsumption.quantity));
      setArea(editingConsumption.area ?? '');
      setLocalError(null);
      return;
    }

    setDate(todayIso());
    setMaterialId(materials[0]?.id ?? '');
    setQuantity('');
    setArea('');
    setLocalError(null);
    // Sync form only when switching into/out of edit mode.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editingConsumption?.id]);

  useEffect(() => {
    if (!editingConsumption && !materialId && materials.length > 0) {
      setMaterialId(materials[0].id);
    }
  }, [editingConsumption, materialId, materials]);

  const selectedMaterial = useMemo(
    () => materials.find((m) => m.id === materialId) ?? null,
    [materials, materialId],
  );

  const editingSameMaterialQty =
    editingConsumption && editingConsumption.materialId === materialId
      ? Number(editingConsumption.quantity) || 0
      : 0;

  const preview = useMemo(
    () =>
      calcConsumptionPreview(
        Math.max(0, Number.parseFloat(quantity) || 0),
        selectedMaterial?.stock ?? 0,
        selectedMaterial?.averageCost ?? 0,
        editingSameMaterialQty,
      ),
    [quantity, selectedMaterial, editingSameMaterialQty],
  );

  const resetForCreate = () => {
    setDate(todayIso());
    setMaterialId(materials[0]?.id ?? '');
    setQuantity('');
    setArea('');
    setLocalError(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsedQuantity = Number.parseFloat(quantity) || 0;
    if (!materialId || parsedQuantity <= 0) {
      setLocalError(
        'Selecione um material e informe quantidade maior que zero.',
      );
      return;
    }

    if (selectedMaterial && parsedQuantity > preview.availableStock) {
      setLocalError(
        `Saldo insuficiente no estoque (disponível: ${formatNumber(preview.availableStock)}).`,
      );
      return;
    }

    setLocalError(null);
    const payload: CreateMaterialConsumptionRequest = {
      date: date || todayIso(),
      materialId,
      quantity: parsedQuantity,
      area: area.trim() || 'Produção',
    };

    try {
      await onSubmit(payload);
      if (!editingConsumption) {
        resetForCreate();
      }
    } catch {
      // Parent owns API error state and keeps user input intact.
    }
  };

  const displayError = localError || errorMessage;

  return (
    <form
      className={editingConsumption ? 'card fc editing' : 'card fc'}
      onSubmit={handleSubmit}
      noValidate
    >
      <h2>
        {editingConsumption
          ? 'Editar consumo de material'
          : 'Consumo de material (saída para produção)'}
      </h2>
      <div className="grid">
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
        <FormField label="Material" className="span2">
          {(id) => (
            <Select
              id={id}
              value={materialId}
              onChange={(event) => setMaterialId(event.target.value)}
            >
              {materials.map((material) => (
                <option key={material.id} value={material.id}>
                  {`${material.name} (saldo: ${formatNumber(material.stock)} ${material.unit})`}
                </option>
              ))}
            </Select>
          )}
        </FormField>
        <FormField label="Quantidade consumida">
          {(id) => (
            <Input
              id={id}
              type="number"
              min="0"
              step="any"
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
            />
          )}
        </FormField>
        <FormField label="Setor / Linha">
          {(id) => (
            <Input
              id={id}
              list={areasDatalistId}
              value={area}
              placeholder="Ex: Extrusão 01, Corte e Solda"
              onChange={(event) => setArea(event.target.value)}
            />
          )}
        </FormField>
      </div>

      <datalist id={areasDatalistId}>
        {areas.map((item) => (
          <option key={item} value={item} />
        ))}
      </datalist>

      {selectedMaterial ? (
        <FormPreviewBox>
          Custo médio:{' '}
          <span>
            {formatCurrency(selectedMaterial.averageCost)}/
            {selectedMaterial.unit}
          </span>{' '}
          · Custo estimado: <b>{formatCurrency(preview.estimatedCost)}</b> ·
          Saldo restante:{' '}
          <strong className={preview.remainingStock < 0 ? 'neg' : 'pos'}>
            {formatNumber(preview.remainingStock)} {selectedMaterial.unit}
          </strong>
        </FormPreviewBox>
      ) : null}

      <div className="form-actions">
        <Button type="submit" variant="primary" disabled={isSubmitting}>
          {editingConsumption ? 'Salvar alterações' : 'Registrar consumo'}
        </Button>
        {editingConsumption ? (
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
