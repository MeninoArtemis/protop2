'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Button } from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import { Select } from '@/components/atoms/Select';
import { FormField } from '@/components/molecules/FormField';
import { FormPreviewBox } from '@/components/molecules/FormPreviewBox';
import { calcEntryPreview } from '@/features/inventory/inventory-math';
import { formatCurrency, formatNumber, todayIso } from '@/lib/formatters';
import type {
  CreateMaterialEntryRequest,
  MaterialEntryItem,
  MaterialItem,
} from '@/types/contracts';

export interface EntryFormProps {
  materials: readonly MaterialItem[];
  editingEntry?: MaterialEntryItem | null;
  onSubmit: (payload: CreateMaterialEntryRequest) => Promise<void> | void;
  onCancelEdit?: () => void;
  isSubmitting?: boolean;
  errorMessage?: string | null;
}

export function EntryForm({
  materials,
  editingEntry = null,
  onSubmit,
  onCancelEdit,
  isSubmitting = false,
  errorMessage = null,
}: EntryFormProps) {
  const [date, setDate] = useState(
    editingEntry ? editingEntry.date.slice(0, 10) : todayIso(),
  );
  const [materialId, setMaterialId] = useState(
    editingEntry ? editingEntry.materialId : (materials[0]?.id ?? ''),
  );
  const [quantity, setQuantity] = useState(
    editingEntry ? String(editingEntry.quantity) : '',
  );
  const [unitCost, setUnitCost] = useState(
    editingEntry ? String(editingEntry.unitCost) : '',
  );
  const [extraCost, setExtraCost] = useState(
    editingEntry ? String(editingEntry.extraCost ?? 0) : '0',
  );
  const [supplier, setSupplier] = useState(
    editingEntry ? (editingEntry.supplier ?? '') : (materials[0]?.supplier ?? ''),
  );
  const [isPaid, setIsPaid] = useState(editingEntry ? editingEntry.isPaid : true);
  const [dueDate, setDueDate] = useState(
    editingEntry && !editingEntry.isPaid && editingEntry.dueDate
      ? editingEntry.dueDate.slice(0, 10)
      : '',
  );
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (editingEntry) {
      setDate(editingEntry.date.slice(0, 10));
      setMaterialId(editingEntry.materialId);
      setQuantity(String(editingEntry.quantity));
      setUnitCost(String(editingEntry.unitCost));
      setExtraCost(String(editingEntry.extraCost ?? 0));
      setSupplier(editingEntry.supplier ?? '');
      setIsPaid(editingEntry.isPaid);
      setDueDate(
        !editingEntry.isPaid && editingEntry.dueDate
          ? editingEntry.dueDate.slice(0, 10)
          : '',
      );
      setLocalError(null);
      return;
    }

    const firstMaterial = materials[0];
    setDate(todayIso());
    setMaterialId(firstMaterial?.id ?? '');
    setQuantity('');
    setUnitCost('');
    setExtraCost('0');
    setSupplier(firstMaterial?.supplier ?? '');
    setIsPaid(true);
    setDueDate('');
    setLocalError(null);
    // Sync form only when switching into/out of edit mode (not on background refetches of materials).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editingEntry?.id]);

  useEffect(() => {
    if (!editingEntry) {
      return;
    }
    setIsPaid(editingEntry.isPaid);
    setDueDate(
      !editingEntry.isPaid && editingEntry.dueDate
        ? editingEntry.dueDate.slice(0, 10)
        : '',
    );
  }, [editingEntry?.id, editingEntry?.isPaid, editingEntry?.dueDate]);

  useEffect(() => {
    if (!editingEntry && !materialId && materials.length > 0) {
      setMaterialId(materials[0].id);
      setSupplier(materials[0].supplier ?? '');
    }
  }, [editingEntry, materialId, materials]);

  const selectedMaterial = useMemo(
    () => materials.find((m) => m.id === materialId) ?? null,
    [materials, materialId],
  );

  const preview = useMemo(
    () =>
      calcEntryPreview(
        Math.max(0, Number.parseFloat(quantity) || 0),
        Math.max(0, Number.parseFloat(unitCost) || 0),
        Math.max(0, Number.parseFloat(extraCost) || 0),
      ),
    [quantity, unitCost, extraCost],
  );

  const handleMaterialChange = (nextMaterialId: string) => {
    setMaterialId(nextMaterialId);
    if (!editingEntry) {
      const nextMaterial = materials.find((m) => m.id === nextMaterialId);
      setSupplier(nextMaterial?.supplier ?? '');
    }
  };

  const handlePaidChange = (value: string) => {
    const paid = value === '1';
    setIsPaid(paid);
    if (paid) {
      setDueDate('');
    }
  };

  const resetForCreate = () => {
    const firstMaterial = materials[0];
    setDate(todayIso());
    setMaterialId(firstMaterial?.id ?? '');
    setQuantity('');
    setUnitCost('');
    setExtraCost('0');
    setSupplier(firstMaterial?.supplier ?? '');
    setIsPaid(true);
    setDueDate('');
    setLocalError(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsedQuantity = Number.parseFloat(quantity) || 0;
    const parsedUnitCost = Number.parseFloat(unitCost) || 0;
    const parsedExtraCost = Number.parseFloat(extraCost) || 0;
    if (!materialId || parsedQuantity <= 0) {
      setLocalError(
        'Selecione um material e informe quantidade maior que zero.',
      );
      return;
    }

    if (parsedUnitCost < 0 || parsedExtraCost < 0) {
      setLocalError('Custo unitário e frete/despesa não podem ser negativos.');
      return;
    }

    setLocalError(null);
    const payload: CreateMaterialEntryRequest = {
      date: date || todayIso(),
      materialId,
      quantity: parsedQuantity,
      unitCost: parsedUnitCost,
      extraCost: parsedExtraCost,
      supplier: supplier.trim() || null,
      isPaid,
      dueDate: isPaid ? null : dueDate || null,
    };

    try {
      await onSubmit(payload);
      if (!editingEntry) {
        resetForCreate();
      }
    } catch {
      // Parent owns API error state and keeps user input intact.
    }
  };

  const displayError = localError || errorMessage;

  return (
    <form
      className={editingEntry ? 'card fc editing' : 'card fc'}
      onSubmit={handleSubmit}
      noValidate
    >
      <h2>
        {editingEntry
          ? 'Editar entrada / compra de material'
          : 'Entrada / Compra de material'}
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
              onChange={(event) => handleMaterialChange(event.target.value)}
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
        <FormField label="Valor unitário (R$)">
          {(id) => (
            <Input
              id={id}
              type="number"
              min="0"
              step="0.01"
              value={unitCost}
              onChange={(event) => setUnitCost(event.target.value)}
            />
          )}
        </FormField>
        <FormField label="Frete / extras (R$)">
          {(id) => (
            <Input
              id={id}
              type="number"
              min="0"
              step="0.01"
              value={extraCost}
              onChange={(event) => setExtraCost(event.target.value)}
            />
          )}
        </FormField>
        <FormField label="Fornecedor">
          {(id) => (
            <Input
              id={id}
              value={supplier}
              onChange={(event) => setSupplier(event.target.value)}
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

      {selectedMaterial ? (
        <FormPreviewBox>
          Total da compra: <b>{formatCurrency(preview.total)}</b> · Custo efetivo
          unitário:{' '}
          <span>
            {formatCurrency(preview.effectiveUnitCost)}/{selectedMaterial.unit}
          </span>
        </FormPreviewBox>
      ) : null}

      <div className="form-actions">
        <Button type="submit" variant="primary" disabled={isSubmitting}>
          {editingEntry ? 'Salvar alterações' : 'Registrar entrada'}
        </Button>
        {editingEntry ? (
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
