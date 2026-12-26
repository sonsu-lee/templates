import { QueryClient } from '@tanstack/react-query';

import { ApiError } from '@/api/client';

/** Asks again after a failure that may pass. A request the API refused stays refused. */
function shouldRetry(failures: number, error: Error): boolean {
  const isRefused = error instanceof ApiError && error.status >= 400 && error.status < 500;
  return !isRefused && failures < 3;
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // A route asks for its data before the screen opens. Without this the screen would ask for it
      // again at once.
      staleTime: 30_000,
      retry: shouldRetry,
    },
    // By default a save made offline waits for the connection, and its screen waits with it. This
    // way it fails at once and the user can try again.
    mutations: { networkMode: 'always' },
  },
});
