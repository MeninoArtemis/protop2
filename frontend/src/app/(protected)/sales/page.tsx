import { StagePlaceholderCard } from '@/components/templates/StagePlaceholderCard';
import { TABS } from '@/lib/constants';

const TAB = TABS.find((item) => item.key === 'sales')!;

export default function SalesPage() {
  return (
    <StagePlaceholderCard
      tab={TAB}
      description="Registro de vendas, descontos, clientes e controle de recebimentos pendentes."
    />
  );
}
