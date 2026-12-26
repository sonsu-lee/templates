'use client';

import { environmentManager, QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { I18nProvider } from 'react-aria-components';

import { createQueryClient } from '@/queries/query-client';

let browserClient: QueryClient | undefined;

/** One client per tab in the browser, and one per request on the server so users share no cache. */
function getQueryClient(): QueryClient {
  if (environmentManager.isServer()) {
    return createQueryClient();
  }
  browserClient ??= createQueryClient();
  return browserClient;
}

interface ProvidersProps {
  /** React Aria would use the language of the browser, which the server cannot see. */
  locale: string;
  children: ReactNode;
}

export function Providers({ locale, children }: ProvidersProps) {
  return (
    <I18nProvider locale={locale}>
      <QueryClientProvider client={getQueryClient()}>{children}</QueryClientProvider>
    </I18nProvider>
  );
}
