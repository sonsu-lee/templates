import { hc } from 'hono/client';
import { headers } from 'next/headers';
import { connection } from 'next/server';

import { createApi } from '@/server';
import type { AppType } from '@/server/http/app';

import type { Api } from './client';

let api: AppType | undefined;

/**
 * The API itself. It is created at the first call and not at import, because `next build` imports
 * this file without the environment variables of the server.
 *
 * Next.js bundles pages and `/api` separately, so one process can hold two of them. Share state
 * through the database and not through variables.
 */
export function getApi(): AppType {
  api ??= createApi(process.env);
  return api;
}

/** The API for server components. It runs in this process, with the cookies of the user's request. */
export async function serverClient(): Promise<Api> {
  // Next.js also renders a page at build time, and once more per visit to prepare for links to it.
  // Those renders stop here, so only a visit reads the database, and only once.
  await connection();
  const cookie = (await headers()).get('cookie') ?? '';
  return hc<AppType>('http://localhost', {
    headers: { cookie },
    fetch: async (input: RequestInfo | URL, init?: RequestInit) => getApi().request(input, init),
  }).api;
}
