import { StagePlaceholderCard } from '@/components/templates/StagePlaceholderCard';
import { TABS } from '@/lib/constants';

const TAB = TABS.find((item) => item.key === 'material-consumptions')!;

export default function MaterialConsumptionsPage() {
  return (
    <StagePlaceholderCard
      tab={TAB}
      description="Baixas de consumo de matéria-prima utilizadas na extrusão e no corte/solda."
    />
  );
}
