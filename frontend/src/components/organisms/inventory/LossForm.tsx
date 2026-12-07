'use client';

import { useEffect, useId, useMemo, useState, type FormEvent } from 'react';
import { Button } from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import { Select } from '@/components/atoms/Select';
import { FormField } from '@/components/molecules/FormField';
import { FormPreviewBox } from '@/components/molecules/FormPreviewBox';
import { calcLossPreview } from '@/features/inventory/inventory-math';
import { formatCurrency, formatNumber, todayIso } from '@/lib/formatters';
import type {
  CreateMaterialLossRequest,
  LossKind,
  MaterialItem,
  MaterialLossItem,
} from '@/types/contracts';

export interface LossFormProps {
  materials: readonly MaterialItem[];
  areas?: readonly string[];
  editingLoss?: MaterialLossItem | null;
  onSubmit: (payload: CreateMaterialLossRequest) => Promise<void> | void;
  onCancelEdit?: () => void;
  isSubmitting?: boolean;
  errorMessage?: string | null;
}

export function LossForm({
  materials,
  areas = [],
  editingLoss = null,
  onSubmit,
  onCancelEdit,
  isSubmitting = false,
  errorMessage = null,
}: LossFormProps) {
  const areasDatalistId = useId();

  const [date, setDate] = useState(
    editingLoss ? editingLoss.date.slice(0, 10) : todayIso(),
  );
  const [materialId, setMaterialId] = useState(
    editingLoss ? editingLoss.materialId : (materials[0]?.id ?? ''),
  );
  const [quantity, setQuantity] = useState(
    editingLoss ? String(editingLoss.quantity) : '',
  );
  const [kind, setKind] = useState<LossKind>(
    editingLoss ? editingLoss.kind : 'RECYCLABLE',
  );
  const [area, setArea] = useState(editingLoss ? (editingLoss.area ?? '') : '');
  const [reason, setReason] = useState(
    editingLoss ? (editingLoss.reason ?? '') : '',
  );
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (editingLoss) {
      setDate(editingLoss.date.slice(0, 10));
      setMaterialId(editingLoss.materialId);
      setQuantity(String(editingLoss.quantity));
      setKind(editingLoss.kind);
      setArea(editingLoss.area ?? '');
      setReason(editingLoss.reason ?? '');
      setLocalError(null);
      return;
    }

    setDate(todayIso());
    setMaterialId(materials[0]?.id ?? '');
    setQuantity('');
    setKind('RECYCLABLE');
    setArea('');
    setReason('');
    setLocalError(null);
    // Sync form only when switching into/out of edit mode.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editingLoss?.id]);

  useEffect(() => {
    if (!editingLoss && !materialId && materials.length > 0) {
      setMaterialId(materials[0].id);
    }
  }, [editingLoss, materialId, materials]);

  const selectedMaterial = useMemo(
    () => materials.find((m) => m.id === materialId) ?? null,
    [materials, materialId],
  );

  const editingSameMaterialQty =
    editingLoss && editingLoss.materialId === materialId
      ? Number(editingLoss.quantity) || 0
      : 0;

  const preview = useMemo(
    () =>
      calcLossPreview(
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
    setKind('RECYCLABLE');
    setArea('');
    setReason('');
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
    const payload: CreateMaterialLossRequest = {
      date: date || todayIso(),
      materialId,
      quantity: parsedQuantity,
      area: area.trim() || 'Produção',
      kind,
      reason: reason.trim() || 'Refugo / Quebra / Avaria',
    };

    try {
      await onSubmit(payload);
      if (!editingLoss) {
        resetForCreate();
      }
    } catch {
      // Parent owns API error state and keeps user input intact.
    }
  };

  const isRecyclable = kind === 'RECYCLABLE';
  const previewLabel = isRecyclable
    ? 'Valor em apara reaproveitável'
    : 'Prejuízo estimado (perda definitiva)';
  const displayError = localError || errorMessage;

  return (
    <form
      className={editingLoss ? 'card fc editing' : 'card fc'}
      onSubmit={handleSubmit}
      noValidate
    >
      <h2>
        {editingLoss
          ? 'Editar aparas / perda de material'
          : 'Registrar aparas e perdas de material'}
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
        <FormField label="Quantidade">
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
        <FormField label="Tipo">
          {(id) => (
            <Select
              id={id}
              value={kind}
              onChange={(event) =>
                setKind(
                  event.target.value === 'DEFINITIVE'
                    ? 'DEFINITIVE'
                    : 'RECYCLABLE',
                )
              }
            >
              <option value="RECYCLABLE">
                Apara reaproveitável (reprocessamento)
              </option>
              <option value="DEFINITIVE">Perda definitiva</option>
            </Select>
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
        <FormField label="Motivo" className="wide">
          {(id) => (
            <Input
              id={id}
              value={reason}
              placeholder="Ex: Aparas para reprocessamento, refugo, queima"
              onChange={(event) => setReason(event.target.value)}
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
          Custo médio do material:{' '}
          <span>
            {formatCurrency(selectedMaterial.averageCost)}/
            {selectedMaterial.unit}
          </span>{' '}
          · {previewLabel}:{' '}
          <b className={isRecyclable ? 'warn' : 'neg'}>
            {formatCurrency(preview.estimatedCost)}
          </b>
        </FormPreviewBox>
      ) : null}

      <div className="form-actions">
        <Button type="submit" variant="primary" disabled={isSubmitting}>
          {editingLoss ? 'Salvar alterações' : 'Registrar perda'}
        </Button>
        {editingLoss ? (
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
