import { StagePlaceholderCard } from '@/components/templates/StagePlaceholderCard';
import { TABS } from '@/lib/constants';

const TAB = TABS.find((item) => item.key === 'material-entries')!;

export default function MaterialEntriesPage() {
  return (
    <StagePlaceholderCard
      tab={TAB}
      description="Registro de compras e entradas de matéria-prima com controle de fornecedores e vencimentos."
    />
  );
}
