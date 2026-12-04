'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Button } from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import { Select } from '@/components/atoms/Select';
import { FormField } from '@/components/molecules/FormField';
import { FormPreviewBox } from '@/components/molecules/FormPreviewBox';
import { calcSalePreview } from '@/features/commercial/production-sales-math';
import { formatCurrency, formatNumber, todayIso } from '@/lib/formatters';
import type {
  CreateSaleRequest,
  FinishedStockItemDto,
  ProductDto,
  SaleDto,
} from '@/types/contracts';

export interface SaleFormProps {
  products: readonly ProductDto[];
  productSuggestions: readonly string[];
  customerSuggestions: readonly string[];
  finishedStock: readonly FinishedStockItemDto[];
  editingSale?: SaleDto | null;
  onSubmit: (payload: CreateSaleRequest) => Promise<void> | void;
  onCancelEdit?: () => void;
  isSubmitting?: boolean;
  errorMessage?: string | null;
}

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function SaleForm({
  products,
  productSuggestions,
  customerSuggestions,
  finishedStock,
  editingSale = null,
  onSubmit,
  onCancelEdit,
  isSubmitting = false,
  errorMessage = null,
}: SaleFormProps) {
  const [date, setDate] = useState(
    editingSale ? editingSale.date.slice(0, 10) : todayIso(),
  );
  const [productName, setProductName] = useState(
    editingSale ? editingSale.productName : '',
  );
  const [unit, setUnit] = useState(
    editingSale ? editingSale.unit || 'pct' : 'pct',
  );
  const [quantity, setQuantity] = useState(
    editingSale ? String(editingSale.quantity) : '',
  );
  const [unitPrice, setUnitPrice] = useState(
    editingSale ? String(editingSale.unitPrice) : '',
  );
  const [discount, setDiscount] = useState(
    editingSale ? String(editingSale.discount ?? 0) : '0',
  );
  const [customer, setCustomer] = useState(
    editingSale ? (editingSale.customer ?? '') : '',
  );
  const [isPaid, setIsPaid] = useState(editingSale ? editingSale.isPaid : true);
  const [dueDate, setDueDate] = useState(
    editingSale && !editingSale.isPaid && editingSale.dueDate
      ? editingSale.dueDate.slice(0, 10)
      : '',
  );
  const [notes, setNotes] = useState(
    editingSale ? (editingSale.notes ?? '') : '',
  );
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (editingSale) {
      setDate(editingSale.date.slice(0, 10));
      setProductName(editingSale.productName);
      setUnit(editingSale.unit || 'pct');
      setQuantity(String(editingSale.quantity));
      setUnitPrice(String(editingSale.unitPrice));
      setDiscount(String(editingSale.discount ?? 0));
      setCustomer(editingSale.customer ?? '');
      setIsPaid(editingSale.isPaid);
      setDueDate(
        !editingSale.isPaid && editingSale.dueDate
          ? editingSale.dueDate.slice(0, 10)
          : '',
      );
      setNotes(editingSale.notes ?? '');
      setLocalError(null);
      return;
    }

    setDate(todayIso());
    setProductName('');
    setUnit('pct');
    setQuantity('');
    setUnitPrice('');
    setDiscount('0');
    setCustomer('');
    setIsPaid(true);
    setDueDate('');
    setNotes('');
    setLocalError(null);
    // Sync form only when switching into/out of edit mode.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editingSale?.id]);

  useEffect(() => {
    if (!editingSale) {
      return;
    }
    setIsPaid(editingSale.isPaid);
    setDueDate(
      !editingSale.isPaid && editingSale.dueDate
        ? editingSale.dueDate.slice(0, 10)
        : '',
    );
  }, [editingSale?.id, editingSale?.isPaid, editingSale?.dueDate]);

  const findProductByName = (rawName: string): ProductDto | null => {
    const normalized = rawName.trim().toLowerCase();
    if (!normalized) return null;
    return (
      products.find((item) => item.name.trim().toLowerCase() === normalized) ??
      null
    );
  };

  const handleProductChange = (nextValue: string) => {
    setProductName(nextValue);
    const matched = findProductByName(nextValue);
    if (matched) {
      setUnit(matched.unit || 'un');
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
    setDate(todayIso());
    setProductName('');
    setUnit('pct');
    setQuantity('');
    setUnitPrice('');
    setDiscount('0');
    setCustomer('');
    setIsPaid(true);
    setDueDate('');
    setNotes('');
    setLocalError(null);
  };

  const matchedStock = useMemo(() => {
    const normalized = productName.trim().toLowerCase();
    if (!normalized) return null;
    return (
      finishedStock.find(
        (item) => item.productName.trim().toLowerCase() === normalized,
      ) ?? null
    );
  }, [finishedStock, productName]);

  const parsedQty = Math.max(0, Number.parseFloat(quantity) || 0);
  const parsedUnitPrice = Math.max(0, Number.parseFloat(unitPrice) || 0);
  const parsedDiscount = Math.max(0, Number.parseFloat(discount) || 0);

  const preview = useMemo(() => {
    const editingSameProductQty =
      editingSale &&
      matchedStock &&
      editingSale.productName.trim().toLowerCase() ===
        matchedStock.productName.trim().toLowerCase()
        ? Number(editingSale.quantity) || 0
        : 0;

    return calcSalePreview({
      qty: parsedQty,
      unitPrice: parsedUnitPrice,
      discount: parsedDiscount,
      finishedStock: matchedStock ? matchedStock.stockQuantity : null,
      editingSameProductQty,
    });
  }, [
    editingSale,
    matchedStock,
    parsedQty,
    parsedUnitPrice,
    parsedDiscount,
  ]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedProduct = productName.trim();
    const rawQty = Number.parseFloat(quantity) || 0;
    const rawUnitPrice = Number.parseFloat(unitPrice) || 0;
    const rawDiscount = Number.parseFloat(discount) || 0;

    if (!trimmedProduct || rawQty <= 0) {
      setLocalError(
        'Informe o produto e uma quantidade vendida maior que zero.',
      );
      return;
    }

    if (rawUnitPrice < 0 || rawDiscount < 0) {
      setLocalError('Preço unitário e desconto não podem ser negativos.');
      return;
    }

    if (rawDiscount > round2(rawQty * rawUnitPrice)) {
      setLocalError(
        'O desconto não pode ser maior que o valor bruto da venda.',
      );
      return;
    }

    setLocalError(null);
    const matched = findProductByName(trimmedProduct);
    const payload: CreateSaleRequest = {
      date: date || todayIso(),
      ...(matched ? { productId: matched.id } : {}),
      productName: trimmedProduct,
      unit: unit.trim() || 'un',
      quantity: rawQty,
      unitPrice: rawUnitPrice,
      discount: rawDiscount,
      customer: customer.trim() || null,
      isPaid,
      dueDate: isPaid ? null : dueDate || null,
      notes: notes.trim() || null,
    };

    try {
      await onSubmit(payload);
      if (!editingSale) {
        resetForCreate();
      }
    } catch {
      // Parent owns API error state and keeps user input intact.
    }
  };

  const displayUnit = unit.trim() || 'un';
  const displayError = localError || errorMessage;
  const stockCls =
    preview.availableFinished === null
      ? 'warn'
      : parsedQty > preview.availableFinished
        ? 'neg'
        : preview.availableFinished > 0
          ? 'pos'
          : 'warn';

  return (
    <form
      className={editingSale ? 'card fc editing' : 'card fc'}
      onSubmit={handleSubmit}
      noValidate
    >
      <h2>{editingSale ? 'Editar venda' : 'Registrar venda'}</h2>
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
        <FormField label="Produto">
          {(id) => (
            <Input
              id={id}
              list="dl-products-sales"
              value={productName}
              placeholder="Ex: Sacola 40 × 50 cm (Mesclado)"
              onChange={(event) => handleProductChange(event.target.value)}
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
        <FormField label="Preço unitário (R$)">
          {(id) => (
            <Input
              id={id}
              type="number"
              min="0"
              step="any"
              value={unitPrice}
              onChange={(event) => setUnitPrice(event.target.value)}
            />
          )}
        </FormField>
        <FormField label="Desconto (R$)">
          {(id) => (
            <Input
              id={id}
              type="number"
              min="0"
              step="any"
              value={discount}
              onChange={(event) => setDiscount(event.target.value)}
            />
          )}
        </FormField>
        <FormField label="Cliente">
          {(id) => (
            <Input
              id={id}
              list="dl-customers"
              value={customer}
              placeholder="Nome do cliente"
              onChange={(event) => setCustomer(event.target.value)}
            />
          )}
        </FormField>
        <FormField label="Situação">
          {(id) => (
            <Select
              id={id}
              value={isPaid ? '1' : '0'}
              onChange={(event) => handlePaidChange(event.target.value)}
            >
              <option value="1">Recebido</option>
              <option value="0">A receber</option>
            </Select>
          )}
        </FormField>
        <FormField label="Vencimento (se a receber)">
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
        <FormField label="Observação" className="span2">
          {(id) => (
            <Input
              id={id}
              value={notes}
              placeholder="Ex: Pedido #104, entrega programada, faturamento 15 dias"
              onChange={(event) => setNotes(event.target.value)}
            />
          )}
        </FormField>
      </div>

      <datalist id="dl-products-sales">
        {productSuggestions.map((item) => (
          <option key={item} value={item} />
        ))}
      </datalist>

      <datalist id="dl-customers">
        {customerSuggestions.map((item) => (
          <option key={item} value={item} />
        ))}
      </datalist>

      <FormPreviewBox>
        Total da venda: <b>{formatCurrency(preview.total)}</b>
        {parsedDiscount > 0 ? (
          <>
            {' '}
            · Desconto: <span>{formatCurrency(parsedDiscount)}</span>
          </>
        ) : null}{' '}
        · Valor líquido unitário:{' '}
        <span>
          {formatCurrency(preview.netUnit)}/{displayUnit}
        </span>
        {matchedStock && preview.availableFinished !== null ? (
          <>
            {' '}
            · Saldo acabado:{' '}
            <b className={stockCls}>
              {formatNumber(preview.availableFinished)} {matchedStock.unit}
            </b>
          </>
        ) : null}
      </FormPreviewBox>

      <div className="form-actions">
        <Button type="submit" variant="primary" disabled={isSubmitting}>
          {editingSale ? 'Salvar alterações' : 'Registrar venda'}
        </Button>
        {editingSale ? (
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
