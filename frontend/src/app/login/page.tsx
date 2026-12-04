import { LoginForm } from '@/components/organisms/LoginForm';
import { AuthTemplate } from '@/components/templates/AuthTemplate';

export interface LoginPageProps {
  searchParams: Promise<{ reason?: string }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const initialError =
    params.reason === 'expired'
      ? 'Sua sessão expirou. Entre novamente.'
      : undefined;

  return (
    <AuthTemplate>
      <LoginForm initialError={initialError} />
    </AuthTemplate>
  );
}
