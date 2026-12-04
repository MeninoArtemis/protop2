import { StagePlaceholderCard } from '@/components/templates/StagePlaceholderCard';
import { TABS } from '@/lib/constants';

const TAB = TABS.find((item) => item.key === 'productions')!;

export default function ProductionsPage() {
  return (
    <StagePlaceholderCard
      tab={TAB}
      description="Lançamentos de produção diária, catálogo de produtos acabados e rendimento."
    />
  );
}
