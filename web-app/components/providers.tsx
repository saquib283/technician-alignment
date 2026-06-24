'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SessionProvider } from 'next-auth/react';
import { useState, ReactNode } from 'react';
import type { Session } from 'next-auth';
import { ConfirmProvider } from './providers/confirm-provider';

export default function Providers({ children, session }: { children: ReactNode, session?: Session | null }) {
  const [queryClient] = useState(() => new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60 * 1000, // 1 minute
        retry: 1,
      },
    },
  }));

  return (
    <SessionProvider session={session}>
      <QueryClientProvider client={queryClient}>
        <ConfirmProvider>
          {children}
        </ConfirmProvider>
      </QueryClientProvider>
    </SessionProvider>
  );
}
