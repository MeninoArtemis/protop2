import { StagePlaceholderCard } from '@/components/templates/StagePlaceholderCard';
import { TABS } from '@/lib/constants';

const TAB = TABS.find((item) => item.key === 'partner-credits')!;

export default function PartnerCreditsPage() {
  return (
    <StagePlaceholderCard
      tab={TAB}
      description="Acompanhamento de aportes, retiradas e saldos de crédito de sócios."
    />
  );
}
