'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { MaterialForm } from '@/components/organisms/inventory/MaterialForm';
import { useMaterialMutations } from '@/features/inventory/use-inventory-queries';
import { translateApiError } from '@/lib/api-errors';
import type { CreateMaterialRequest } from '@/types/contracts';

export default function NewMaterialPage() {
  const router = useRouter();
  const { create } = useMaterialMutations();
  const [createError, setCreateError] = useState<string | null>(null);

  const handleCreate = async (payload: CreateMaterialRequest) => {
    setCreateError(null);
    try {
      await create.mutateAsync(payload);
      toast.success('Material cadastrado com sucesso!', {
        action: {
          label: 'Ver estoque',
          onClick: () => router.push('/materials'),
        },
      });
    } catch (error) {
      setCreateError(translateApiError(error));
      throw error;
    }
  };

  return (
    <>
      <div className="bar">
        <Link href="/materials" className="btn-s">
          ← Voltar para estoque de materiais
        </Link>
      </div>

      <MaterialForm
        onSubmit={handleCreate}
        isSubmitting={create.isPending}
        errorMessage={createError}
      />
    </>
  );
}
