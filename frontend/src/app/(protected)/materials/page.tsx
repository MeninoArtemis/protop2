'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/atoms/Badge';
import { Button } from '@/components/atoms/Button';
import { Icon } from '@/components/atoms/Icon';
import { ConfirmModal } from '@/components/molecules/ConfirmModal';
import type { MobileSortOption } from '@/components/molecules/MobileSortSelect';
import { SearchBar } from '@/components/molecules/SearchBar';
import {
  DataTable,
  type DataTableColumn,
} from '@/components/organisms/DataTable';
import { MaterialEditModal } from '@/components/organisms/inventory/MaterialEditModal';
import {
  useMaterialMutations,
  useMaterials,
} from '@/features/inventory/use-inventory-queries';
import { translateApiError } from '@/lib/api-errors';
import { formatCurrency, formatNumber } from '@/lib/formatters';
import type { MaterialItem, UpdateMaterialRequest } from '@/types/contracts';

const MOBILE_SORT_OPTIONS: readonly MobileSortOption[] = [
  { value: '', label: 'Padrão' },
  { value: 'name:1', label: 'Material (A–Z)' },
  { value: 'name:-1', label: 'Material (Z–A)' },
  { value: 'stock:-1', label: 'Saldo atual (maior)' },
  { value: 'stock:1', label: 'Saldo atual (menor)' },
  { value: 'stockValue:-1', label: 'Valor estoque (maior)' },
  { value: 'status:1', label: 'Status (Baixo primeiro)' },
];

export default function MaterialsPage() {
  const materialsQuery = useMaterials();
  const { update, remove } = useMaterialMutations();

  const [editingMaterial, setEditingMaterial] = useState<MaterialItem | null>(
    null,
  );
  const [deletingMaterial, setDeletingMaterial] = useState<MaterialItem | null>(
    null,
  );
  const [search, setSearch] = useState('');
  const [editError, setEditError] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const materials = useMemo(
    () => materialsQuery.data ?? [],
    [materialsQuery.data],
  );

  const filteredMaterials = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) {
      return materials;
    }

    return materials.filter((material) => {
      const searchable = [
        material.name,
        material.category || '—',
        formatNumber(material.stock),
        material.unit,
        formatNumber(material.lostQuantity),
        formatCurrency(material.averageCost),
        formatCurrency(material.stockValue),
        material.isLowStock ? 'Baixo' : 'OK',
      ]
        .join(' ')
        .toLowerCase();
      return searchable.includes(query);
    });
  }, [materials, search]);

  const totalStockValue = useMemo(
    () =>
      filteredMaterials.reduce(
        (acc, material) => acc + (Number(material.stockValue) || 0),
        0,
      ),
    [filteredMaterials],
  );

  const handleEdit = (material: MaterialItem) => {
    setEditError(null);
    setEditingMaterial(material);
  };

  const handleUpdate = async (id: string, payload: UpdateMaterialRequest) => {
    setEditError(null);
    try {
      await update.mutateAsync({ id, data: payload });
      setEditingMaterial(null);
      toast.success('Material atualizado com sucesso!');
    } catch (error) {
      setEditError(translateApiError(error));
      throw error;
    }
  };

  const handleCloseEdit = () => {
    setEditingMaterial(null);
    setEditError(null);
  };

  const handleRequestDelete = (material: MaterialItem) => {
    setDeleteError(null);
    setDeletingMaterial(material);
  };

  const handleConfirmDelete = async () => {
    if (!deletingMaterial) {
      return;
    }

    setDeleteError(null);
    try {
      const deletedName = deletingMaterial.name;
      await remove.mutateAsync(deletingMaterial.id);
      if (editingMaterial?.id === deletingMaterial.id) {
        setEditingMaterial(null);
        setEditError(null);
      }
      setDeletingMaterial(null);
      toast.success(`Material "${deletedName}" excluído com sucesso!`);
    } catch (error) {
      setDeleteError(translateApiError(error));
    }
  };

  const handleCancelDelete = () => {
    setDeletingMaterial(null);
    setDeleteError(null);
  };

  const columns = useMemo<DataTableColumn<MaterialItem>[]>(
    () => [
      {
        key: 'name',
        label: 'Material',
        isCardTitle: true,
        sortAccessor: (row) => row.name,
        render: (row) => row.name,
      },
      {
        key: 'cat',
        label: 'Categoria',
        sortAccessor: (row) => row.category ?? '',
        render: (row) => row.category || '—',
      },
      {
        key: 'stock',
        label: 'Saldo atual',
        alignRight: true,
        sortAccessor: (row) => row.stock,
        render: (row) => (
          <>
            <b>{formatNumber(row.stock)}</b> {row.unit}
          </>
        ),
      },
      {
        key: 'lostQty',
        label: 'Perda acum.',
        alignRight: true,
        sortAccessor: (row) => row.lostQuantity,
        render: (row) => formatNumber(row.lostQuantity),
      },
      {
        key: 'avgCost',
        label: 'Custo médio',
        alignRight: true,
        sortAccessor: (row) => row.averageCost,
        render: (row) => formatCurrency(row.averageCost),
      },
      {
        key: 'stockValue',
        label: 'Valor estoque',
        alignRight: true,
        sortAccessor: (row) => row.stockValue,
        render: (row) => formatCurrency(row.stockValue),
      },
      {
        key: 'status',
        label: 'Status',
        sortAccessor: (row) => (row.isLowStock ? 0 : 1),
        render: (row) =>
          row.isLowStock ? (
            <Badge variant="neg">Baixo</Badge>
          ) : (
            <Badge variant="pos">OK</Badge>
          ),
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
              disabled={remove.isPending}
              onClick={() => handleRequestDelete(row)}
            >
              Excluir
            </Button>
          </>
        ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [remove.isPending],
  );

  const queryError = materialsQuery.isError
    ? translateApiError(materialsQuery.error)
    : null;

  return (
    <>
      {queryError ? (
        <div className="alert-card alert-danger" role="alert">
          <div className="alert-head" style={{ marginBottom: 0 }}>
            <span>{queryError}</span>
          </div>
        </div>
      ) : null}

      <SearchBar
        value={search}
        onChange={setSearch}
        placeholder="Buscar material ou categoria..."
        rightSlot={
          <Link href="/materials/new" className="btn-p">
            <Icon name="materials-add" />
            Novo material
          </Link>
        }
      />

      <DataTable
        rows={filteredMaterials}
        columns={columns}
        rowKey={(row) => row.id}
        mobileSortOptions={MOBILE_SORT_OPTIONS}
        emptyMessage={
          materialsQuery.isLoading
            ? 'Carregando materiais...'
            : 'Nenhum material cadastrado.'
        }
        hasFilters={Boolean(search.trim())}
        onClearFilters={() => setSearch('')}
        footer={
          filteredMaterials.length > 0 ? (
            <tr>
              <td colSpan={5} className="tfoot-title">
                Total ({filteredMaterials.length}{' '}
                {filteredMaterials.length === 1 ? 'material' : 'materiais'})
              </td>
              <td data-label="Valor total" className="r">
                {formatCurrency(totalStockValue)}
              </td>
              <td colSpan={2} className="tfoot-spacer" />
            </tr>
          ) : undefined
        }
      />

      <MaterialEditModal
        material={editingMaterial}
        onSubmit={handleUpdate}
        onClose={handleCloseEdit}
        isSubmitting={update.isPending}
        errorMessage={editError}
      />

      <ConfirmModal
        open={Boolean(deletingMaterial)}
        title="Excluir material"
        message={
          deletingMaterial ? (
            <>
              Tem certeza que deseja excluir o material{' '}
              <strong>{deletingMaterial.name}</strong>? Esta ação não pode ser
              desfeita.
            </>
          ) : null
        }
        confirmLabel="Excluir"
        variant="danger"
        isPending={remove.isPending}
        errorMessage={deleteError}
        onConfirm={handleConfirmDelete}
        onCancel={handleCancelDelete}
      />
    </>
  );
}
