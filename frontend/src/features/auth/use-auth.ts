'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { authFetch } from '@/lib/api-client';
import type { AuthMeResponse, LoginRequest } from '@/types/contracts';

export const AUTH_ME_QUERY_KEY = ['auth', 'me'] as const;

export function useSession(enabled = true) {
  return useQuery({
    queryKey: AUTH_ME_QUERY_KEY,
    queryFn: () => authFetch<AuthMeResponse>('me', undefined, true),
    enabled,
    retry: false,
  });
}

export function useLogin() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (credentials: LoginRequest) =>
      authFetch<AuthMeResponse>(
        'login',
        {
          method: 'POST',
          body: credentials,
        },
        false,
      ),
    meta: { skipSyncStatus: true },
    onSuccess: (data) => {
      queryClient.setQueryData(AUTH_ME_QUERY_KEY, data);
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: () =>
      authFetch<{ loggedOut: boolean }>(
        'logout',
        {
          method: 'POST',
        },
        false,
      ),
    meta: { skipSyncStatus: true },
    onSettled: () => {
      queryClient.clear();
      router.replace('/login');
      router.refresh();
    },
  });
}
