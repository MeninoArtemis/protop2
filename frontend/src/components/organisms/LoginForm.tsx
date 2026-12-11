'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/atoms/Button';
import { Icon } from '@/components/atoms/Icon';
import { Input } from '@/components/atoms/Input';
import { AlertCard } from '@/components/molecules/AlertCard';
import { FormField } from '@/components/molecules/FormField';
import { useLogin } from '@/features/auth/use-auth';
import { translateApiError } from '@/lib/api-errors';

export interface LoginFormProps {
  initialError?: string;
}

export function LoginForm({ initialError }: LoginFormProps) {
  const router = useRouter();
  const loginMutation = useLogin();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [dismissedInitialError, setDismissedInitialError] = useState(false);

  const errorMessage = loginMutation.error
    ? translateApiError(loginMutation.error)
    : !dismissedInitialError
      ? initialError
      : undefined;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setDismissedInitialError(true);

    loginMutation.mutate(
      { email: email.trim(), password },
      {
        onSuccess: () => {
          router.replace('/dashboard');
          router.refresh();
        },
      },
    );
  };

  return (
    <section className="auth-card" aria-labelledby="login-heading">
      <div className="brand" style={{ marginBottom: 14 }}>
        <span className="brand-icon" aria-hidden="true">
          <Icon name="brand" />
        </span>
        <div>
          <h1 id="login-heading">Gestão da Fábrica</h1>
        </div>
      </div>
      <p>Entre com seu e-mail e senha para acessar o painel operacional.</p>

      {errorMessage ? (
        <AlertCard variant="danger" title={errorMessage} />
      ) : null}

      <form onSubmit={handleSubmit}>
        <FormField label="E-mail">
          {(id) => (
            <Input
              id={id}
              name="email"
              type="email"
              autoComplete="email"
              placeholder="Digite seu e-mail"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              disabled={loginMutation.isPending}
              required
            />
          )}
        </FormField>

        <FormField label="Senha">
          {(id) => (
            <Input
              id={id}
              name="password"
              type="password"
              autoComplete="current-password"
              placeholder="Digite sua senha"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              disabled={loginMutation.isPending}
              required
            />
          )}
        </FormField>

        <Button
          type="submit"
          variant="primary"
          disabled={loginMutation.isPending}
        >
          {loginMutation.isPending ? 'Conectando…' : 'Entrar'}
        </Button>
      </form>
    </section>
  );
}
