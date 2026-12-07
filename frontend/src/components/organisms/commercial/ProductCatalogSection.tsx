'use client';

import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Button } from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import { FormField } from '@/components/molecules/FormField';
import type { MobileSortOption } from '@/components/molecules/MobileSortSelect';
import {
  DataTable,
  type DataTableColumn,
} from '@/components/organisms/DataTable';
import { formatNumber } from '@/lib/formatters';
import type { CreateProductRequest, ProductDto } from '@/types/contracts';

const MOBILE_SORT_OPTIONS: readonly MobileSortOption[] = [
  { value: '', label: 'Padrão' },
  { value: 'name:1', label: 'Produto (A–Z)' },
  { value: 'name:-1', label: 'Produto (Z–A)' },
  { value: 'goal:-1', label: 'Meta padrão (maior)' },
];

export interface ProductCatalogSectionProps {
  products: readonly ProductDto[];
  isLoading?: boolean;
  isSubmitting?: boolean;
  isDeleting?: boolean;
  errorMessage?: string | null;
  onCreate: (payload: CreateProductRequest) => Promise<void>;
  onUpdate: (id: string, payload: CreateProductRequest) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onClearError?: () => void;
}

export function ProductCatalogSection({
  products,
  isLoading = false,
  isSubmitting = false,
  isDeleting = false,
  errorMessage = null,
  onCreate,
  onUpdate,
  onDelete,
  onClearError,
}: ProductCatalogSectionProps) {
  const [editingProduct, setEditingProduct] = useState<ProductDto | null>(null);
  const [name, setName] = useState('');
  const [unit, setUnit] = useState('pct');
  const [defaultGoal, setDefaultGoal] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (editingProduct) {
      setName(editingProduct.name);
      setUnit(editingProduct.unit || 'pct');
      setDefaultGoal(
        editingProduct.defaultGoal && editingProduct.defaultGoal > 0
          ? String(editingProduct.defaultGoal)
          : '',
      );
      setLocalError(null);
      return;
    }

    setName('');
    setUnit('pct');
    setDefaultGoal('');
    setLocalError(null);
  }, [editingProduct]);

  const handleEdit = (product: ProductDto) => {
    onClearError?.();
    setLocalError(null);
    setEditingProduct(product);
    nameInputRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'center',
    });
  };

  const handleDelete = async (product: ProductDto) => {
    onClearError?.();
    setLocalError(null);
    if (
      typeof window !== 'undefined' &&
      !window.confirm(
        'Excluir este produto do cadastro? Os registros de produção já feitos são mantidos.',
      )
    ) {
      return;
    }

    try {
      await onDelete(product.id);
      if (editingProduct?.id === product.id) {
        setEditingProduct(null);
      }
    } catch {
      // Parent handles API error display.
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onClearError?.();

    const trimmedName = name.trim();
    if (!trimmedName) {
      setLocalError('Informe o nome do produto.');
      return;
    }

    const duplicate = products.some(
      (item) =>
        item.name.trim().toLowerCase() === trimmedName.toLowerCase() &&
        item.id !== editingProduct?.id,
    );
    if (duplicate) {
      setLocalError('Já existe um produto com esse nome.');
      return;
    }

    const parsedGoal = defaultGoal.trim()
      ? Number.parseFloat(defaultGoal)
      : 0;
    if (!Number.isFinite(parsedGoal) || parsedGoal < 0) {
      setLocalError('A meta padrão não pode ser negativa.');
      return;
    }

    setLocalError(null);
    const payload: CreateProductRequest = {
      name: trimmedName,
      unit: unit.trim() || 'un',
      defaultGoal: parsedGoal > 0 ? parsedGoal : null,
    };

    try {
      if (editingProduct) {
        await onUpdate(editingProduct.id, payload);
        setEditingProduct(null);
      } else {
        await onCreate(payload);
        setName('');
        setUnit('pct');
        setDefaultGoal('');
      }
    } catch {
      // Parent handles API error display and keeps input intact.
    }
  };

  const columns = useMemo<DataTableColumn<ProductDto>[]>(
    () => [
      {
        key: 'name',
        label: 'Produto',
        isCardTitle: true,
        sortAccessor: (row) => row.name,
        render: (row) => row.name,
      },
      {
        key: 'unit',
        label: 'Unid.',
        sortAccessor: (row) => row.unit || '',
        render: (row) => row.unit || 'un',
      },
      {
        key: 'goal',
        label: 'Meta padrão',
        alignRight: true,
        sortAccessor: (row) => Number(row.defaultGoal) || 0,
        render: (row) =>
          row.defaultGoal && row.defaultGoal > 0
            ? formatNumber(row.defaultGoal)
            : '—',
      },
      {
        key: 'actions',
        label: '',
        isAction: true,
        render: (row) => (
          <>
            <Button variant="edit" onClick={() => handleEdit(row)}>
              Editar
            </Button>
            <Button
              variant="danger"
              disabled={isDeleting}
              onClick={() => void handleDelete(row)}
            >
              Excluir
            </Button>
          </>
        ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isDeleting, editingProduct?.id],
  );

  const displayError = localError || errorMessage;

  return (
    <>
      <h2 className="sec">Cadastro de produtos (unidade e meta padrão)</h2>
      <form
        className={editingProduct ? 'card fc editing' : 'card fc'}
        onSubmit={handleSubmit}
        noValidate
      >
        <h2>{editingProduct ? 'Editar produto' : 'Cadastrar produto'}</h2>
        <div className="grid">
          <FormField label="Nome do produto">
            {(id) => (
              <Input
                ref={nameInputRef}
                id={id}
                value={name}
                placeholder="Ex: Sacola 40 × 50 cm (Mesclado)"
                onChange={(event) => setName(event.target.value)}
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
          <FormField label="Meta padrão (opcional)">
            {(id) => (
              <Input
                id={id}
                type="number"
                min="0"
                step="any"
                value={defaultGoal}
                onChange={(event) => setDefaultGoal(event.target.value)}
              />
            )}
          </FormField>
        </div>

        <div className="form-actions">
          <Button type="submit" variant="primary" disabled={isSubmitting}>
            {editingProduct ? 'Salvar alterações' : 'Salvar produto'}
          </Button>
          {editingProduct ? (
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setEditingProduct(null);
                setLocalError(null);
                onClearError?.();
              }}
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

      <DataTable
        rows={products}
        columns={columns}
        rowKey={(row) => row.id}
        mobileSortOptions={MOBILE_SORT_OPTIONS}
        emptyMessage={
          isLoading
            ? 'Carregando produtos...'
            : 'Nenhum produto cadastrado. O cadastro é opcional: preenche unidade e meta ao registrar produção.'
        }
      />
    </>
  );
}
