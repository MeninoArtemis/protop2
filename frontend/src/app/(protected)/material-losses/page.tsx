import { StagePlaceholderCard } from '@/components/templates/StagePlaceholderCard';
import { TABS } from '@/lib/constants';

const TAB = TABS.find((item) => item.key === 'material-losses')!;

export default function MaterialLossesPage() {
  return (
    <StagePlaceholderCard
      tab={TAB}
      description="Controle de aparas, refugos e perdas de material por processo produtivo."
    />
  );
}
