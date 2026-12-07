import Link from 'next/link';

export interface EmptyMaterialsGuardProps {
  href?: string;
  buttonLabel?: string;
}

export function EmptyMaterialsGuard({
  href = '/materials',
  buttonLabel = 'Ir para Estoque materiais',
}: EmptyMaterialsGuardProps) {
  return (
    <div className="card empty">
      Cadastre um material primeiro na aba <strong>Estoque materiais</strong>.
      <div className="bar" style={{ justifyContent: 'center', marginTop: 12 }}>
        <Link
          href={href}
          className="p"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: 38,
            padding: '6px 16px',
            background: 'var(--ac)',
            color: 'var(--acx)',
            border: '1px solid var(--ac)',
            borderRadius: 'var(--radius-sm)',
            fontWeight: 600,
            textDecoration: 'none',
          }}
        >
          {buttonLabel}
        </Link>
      </div>
    </div>
  );
}
