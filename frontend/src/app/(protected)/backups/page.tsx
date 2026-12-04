import { StagePlaceholderCard } from '@/components/templates/StagePlaceholderCard';
import { TABS } from '@/lib/constants';

const TAB = TABS.find((item) => item.key === 'backups')!;

export default function BackupsPage() {
  return (
    <StagePlaceholderCard
      tab={TAB}
      description="Exportação em CSV e JSON, importação de backups e reinicialização controlada de dados."
    />
  );
}
