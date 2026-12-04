'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Button } from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import { Select } from '@/components/atoms/Select';
import { FormField } from '@/components/molecules/FormField';
import { FormPreviewBox } from '@/components/molecules/FormPreviewBox';
import { formatNumber, todayIso } from '@/lib/formatters';
import type {
  CreateProductionRequest,
  ProductDto,
  ProductionDto,
} from '@/types/contracts';

const DEFAULT_LINES = ['Linha 1', 'Linha 2'] as const;

export interface ProductionFormProps {
  products: readonly ProductDto[];
  productSuggestions: readonly string[];
  areaSuggestions: readonly string[];
  editingProduction?: ProductionDto | null;
  onSubmit: (payload: CreateProductionRequest) => Promise<void> | void;
  onCancelEdit?: () => void;
  isSubmitting?: boolean;
  errorMessage?: string | null;
}

export function ProductionForm({
  products,
  productSuggestions,
  areaSuggestions,
  editingProduction = null,
  onSubmit,
  onCancelEdit,
  isSubmitting = false,
  errorMessage = null,
}: ProductionFormProps) {
  const [date, setDate] = useState(
    editingProduction ? editingProduction.date.slice(0, 10) : todayIso(),
  );
  const [line, setLine] = useState(
    editingProduction ? editingProduction.line || 'Linha 1' : 'Linha 1',
  );
  const [productName, setProductName] = useState(
    editingProduction ? editingProduction.productName : '',
  );
  const [area, setArea] = useState(
    editingProduction ? editingProduction.area : '',
  );
  const [quantity, setQuantity] = useState(
    editingProduction ? String(editingProduction.quantity) : '',
  );
  const [unit, setUnit] = useState(
    editingProduction ? editingProduction.unit || 'pct' : 'pct',
  );
  const [goal, setGoal] = useState(
    editingProduction && editingProduction.goal && editingProduction.goal > 0
      ? String(editingProduction.goal)
      : '',
  );
  const [goalIsAuto, setGoalIsAuto] = useState(false);
  const [notes, setNotes] = useState(
    editingProduction ? (editingProduction.notes ?? '') : '',
  );
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (editingProduction) {
      setDate(editingProduction.date.slice(0, 10));
      setLine(editingProduction.line || 'Linha 1');
      setProductName(editingProduction.productName);
      setArea(editingProduction.area);
      setQuantity(String(editingProduction.quantity));
      setUnit(editingProduction.unit || 'pct');
      setGoal(
        editingProduction.goal && editingProduction.goal > 0
          ? String(editingProduction.goal)
          : '',
      );
      setGoalIsAuto(false);
      setNotes(editingProduction.notes ?? '');
      setLocalError(null);
      return;
    }

    setDate(todayIso());
    setLine('Linha 1');
    setProductName('');
    setArea('');
    setQuantity('');
    setUnit('pct');
    setGoal('');
    setGoalIsAuto(false);
    setNotes('');
    setLocalError(null);
    // Sync form only when switching into/out of edit mode.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editingProduction?.id]);

  const lines = useMemo(() => {
    const editingLine = editingProduction?.line;
    if (
      editingLine &&
      !DEFAULT_LINES.includes(editingLine as (typeof DEFAULT_LINES)[number])
    ) {
      return [editingLine, ...DEFAULT_LINES];
    }
    return [...DEFAULT_LINES];
  }, [editingProduction?.line]);

  const findProductByName = (rawName: string): ProductDto | null => {
    const normalized = rawName.trim().toLowerCase();
    if (!normalized) return null;
    return (
      products.find((item) => item.name.trim().toLowerCase() === normalized) ??
      null
    );
  };

  const handleProductNameChange = (nextValue: string) => {
    setProductName(nextValue);
    const matched = findProductByName(nextValue);
    if (!matched) {
      return;
    }

    setUnit(matched.unit || 'un');
    if (!goal || goalIsAuto) {
      const hasDefaultGoal =
        matched.defaultGoal !== null && Number(matched.defaultGoal) > 0;
      setGoal(hasDefaultGoal ? String(matched.defaultGoal) : '');
      setGoalIsAuto(hasDefaultGoal);
    }
  };

  const handleGoalChange = (nextValue: string) => {
    setGoal(nextValue);
    setGoalIsAuto(false);
  };

  const resetForCreate = () => {
    setDate(todayIso());
    setLine('Linha 1');
    setProductName('');
    setArea('');
    setQuantity('');
    setUnit('pct');
    setGoal('');
    setGoalIsAuto(false);
    setNotes('');
    setLocalError(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedProduct = productName.trim();
    const parsedQuantity = Number.parseFloat(quantity) || 0;
    const parsedGoal = Number.parseFloat(goal) || 0;

    if (!trimmedProduct || parsedQuantity <= 0) {
      setLocalError(
        'Informe o produto e uma quantidade produzida maior que zero.',
      );
      return;
    }

    if (parsedGoal < 0) {
      setLocalError('A meta não pode ser negativa.');
      return;
    }

    setLocalError(null);
    const matched = findProductByName(trimmedProduct);
    const payload: CreateProductionRequest = {
      date: date || todayIso(),
      line: line || 'Linha 1',
      ...(matched ? { productId: matched.id } : {}),
      productName: trimmedProduct,
      unit: unit.trim() || 'un',
      area: area.trim() || 'Produção',
      quantity: parsedQuantity,
      goal: parsedGoal > 0 ? parsedGoal : null,
      notes: notes.trim() || null,
    };

    try {
      await onSubmit(payload);
      if (!editingProduction) {
        resetForCreate();
      }
    } catch {
      // Parent owns API error state and keeps user input intact.
    }
  };

  const parsedQty = Math.max(0, Number.parseFloat(quantity) || 0);
  const parsedGoal = Math.max(0, Number.parseFloat(goal) || 0);
  const displayUnit = unit.trim() || 'un';
  const diff = parsedQty - parsedGoal;
  const displayError = localError || errorMessage;

  return (
    <form
      className={editingProduction ? 'card fc editing' : 'card fc'}
      onSubmit={handleSubmit}
      noValidate
    >
      <h2>
        {editingProduction
          ? 'Editar registro de produção'
          : 'Registrar produção'}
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
        <FormField label="Linha">
          {(id) => (
            <Select
              id={id}
              value={line}
              onChange={(event) => setLine(event.target.value)}
            >
              {lines.map((lineOption) => (
                <option key={lineOption} value={lineOption}>
                  {lineOption}
                </option>
              ))}
            </Select>
          )}
        </FormField>
        <FormField label="Produto">
          {(id) => (
            <Input
              id={id}
              list="dl-products"
              value={productName}
              placeholder="Ex: Sacola 40 × 50 cm (Mesclado)"
              onChange={(event) => handleProductNameChange(event.target.value)}
            />
          )}
        </FormField>
        <FormField label="Setor / Máquina">
          {(id) => (
            <Input
              id={id}
              list="dl-areas"
              value={area}
              placeholder="Ex: Extrusão 01 - Sacolas"
              onChange={(event) => setArea(event.target.value)}
            />
          )}
        </FormField>
        <FormField label="Quantidade produzida">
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
        <FormField label="Unidade">
          {(id) => (
            <Input
              id={id}
              value={unit}
              placeholder="pct, fardo, un, kg"
              onChange={(event) => setUnit(event.target.value)}
            />
          )}
        </FormField>
        <FormField label="Meta (opcional)">
          {(id) => (
            <Input
              id={id}
              type="number"
              min="0"
              step="any"
              value={goal}
              onChange={(event) => handleGoalChange(event.target.value)}
            />
          )}
        </FormField>
        <FormField label="Observação" className="span2">
          {(id) => (
            <Input
              id={id}
              value={notes}
              placeholder="Ex: Lote PEBD reciclado, ajuste de faca, troca de tela"
              onChange={(event) => setNotes(event.target.value)}
            />
          )}
        </FormField>
      </div>

      <datalist id="dl-products">
        {productSuggestions.map((item) => (
          <option key={item} value={item} />
        ))}
      </datalist>

      <datalist id="dl-areas">
        {areaSuggestions.map((item) => (
          <option key={item} value={item} />
        ))}
      </datalist>

      <FormPreviewBox>
        {parsedGoal <= 0 ? (
          'Informe uma meta (opcional) para acompanhar o atingimento.'
        ) : (
          <>
            Atingimento da meta:{' '}
            <b>{formatNumber(Math.round((parsedQty / parsedGoal) * 100))}%</b> ·
            Diferença:{' '}
            <strong className={diff < 0 ? 'neg' : 'pos'}>
              {diff > 0 ? '+' : ''}
              {formatNumber(diff)} {displayUnit}
            </strong>
          </>
        )}
      </FormPreviewBox>

      <div className="form-actions">
        <Button type="submit" variant="primary" disabled={isSubmitting}>
          {editingProduction ? 'Salvar alterações' : 'Registrar produção'}
        </Button>
        {editingProduction ? (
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
