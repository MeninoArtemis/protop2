import { StagePlaceholderCard } from '@/components/templates/StagePlaceholderCard';
import { TABS } from '@/lib/constants';

const TAB = TABS.find((item) => item.key === 'materials')!;

export default function MaterialsPage() {
  return (
    <StagePlaceholderCard
      tab={TAB}
      description="Cadastro de matérias-primas, saldos em estoque, custo médio e alertas de estoque mínimo."
    />
  );
}
