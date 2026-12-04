import { Badge } from '@/components/atoms/Badge';
import type { TabDefinition } from '@/lib/constants';

export interface StagePlaceholderCardProps {
  tab: TabDefinition;
  description: string;
}

export function StagePlaceholderCard({
  tab,
  description,
}: StagePlaceholderCardProps) {
  return (
    <section className="card" aria-labelledby={`placeholder-${tab.key}`}>
      <div className="bar" style={{ marginBottom: 10 }}>
        <h2 id={`placeholder-${tab.key}`} style={{ margin: 0 }}>
          {tab.label}
        </h2>
        <div className="bar-end">
          <Badge variant="muted">Em breve — Etapa {tab.stage}</Badge>
        </div>
      </div>
      <p className="hint" style={{ margin: 0 }}>
        {description}
      </p>
    </section>
  );
}
