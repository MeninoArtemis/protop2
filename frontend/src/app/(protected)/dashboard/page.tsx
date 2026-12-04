import { StagePlaceholderCard } from '@/components/templates/StagePlaceholderCard';
import { TABS } from '@/lib/constants';

const TAB = TABS.find((item) => item.key === 'dashboard')!;

export default function DashboardPage() {
  return (
    <StagePlaceholderCard
      tab={TAB}
      description="Visão geral de indicadores, faturamento, custos, alertas de estoque e vencimentos."
    />
  );
}
