import { environmentManager, QueryClient } from '@tanstack/react-query';

import { ApiError } from '@/api/client';

/**
 * Asks again after a failure that may pass. A request the API refused stays refused, and a server
 * that reads for a page leaves the second try to the browser.
 */
function shouldRetry(failures: number, error: Error): boolean {
  const isRefused = error instanceof ApiError && error.status >= 400 && error.status < 500;
  return !isRefused && !environmentManager.isServer() && failures < 3;
}

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // A page arrives with data that the server has just read. Without this the browser would
        // ask for it again at once.
        staleTime: 30_000,
        retry: shouldRetry,
      },
      // By default a save made offline waits for the connection, and its screen waits with it. This
      // way it fails at once and the user can try again.
      mutations: { networkMode: 'always' },
    },
  });
}
