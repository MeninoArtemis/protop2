import { StagePlaceholderCard } from '@/components/templates/StagePlaceholderCard';
import { TABS } from '@/lib/constants';

const TAB = TABS.find((item) => item.key === 'expenses')!;

export default function ExpensesPage() {
  return (
    <StagePlaceholderCard
      tab={TAB}
      description="Lançamento de gastos operacionais, administrativos e controle de pagamentos."
    />
  );
}
