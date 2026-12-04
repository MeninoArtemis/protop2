import { StagePlaceholderCard } from '@/components/templates/StagePlaceholderCard';
import { TABS } from '@/lib/constants';

const TAB = TABS.find((item) => item.key === 'audit-logs')!;

export default function AuditLogsPage() {
  return (
    <StagePlaceholderCard
      tab={TAB}
      description="Trilha de auditoria com registro de criação, edição e exclusão de lançamentos."
    />
  );
}
