import { StagePlaceholderCard } from '@/components/templates/StagePlaceholderCard';
import { TABS } from '@/lib/constants';

const TAB = TABS.find((item) => item.key === 'cashflow')!;

export default function CashflowPage() {
  return (
    <StagePlaceholderCard
      tab={TAB}
      description="Contas a pagar, contas a receber, vencimentos e projeção de fluxo de caixa."
    />
  );
}
