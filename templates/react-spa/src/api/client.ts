import { hc, type ClientResponse } from 'hono/client';
import { z } from 'zod';

import type { AppType } from '@/server/http/app';

/** The API for the browser. */
export const client = hc<AppType>('/').api;

export type Api = typeof client;

const errorSchema = z.object({ error: z.object({ code: z.string(), message: z.string() }) });

/** A failed request. Branch on `code` or `status`; `message` can be shown to the user. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

async function toApiError(response: Pick<Response, 'json' | 'status'>): Promise<ApiError> {
  const body = errorSchema.safeParse(await response.json().catch(() => undefined));
  if (!body.success) {
    // Not from the API, such as a proxy's error page.
    return new ApiError(response.status, 'UNKNOWN', `The request failed (${response.status}).`);
  }
  return new ApiError(response.status, body.data.error.code, body.data.error.message);
}

/** Returns the body of a call such as `client.notes.$get()`, or throws an ApiError. */
export async function request<T>(call: Promise<ClientResponse<T, number, 'json'>>): Promise<T> {
  const response = await call.catch((cause: unknown) => {
    throw new ApiError(0, 'NETWORK', 'Could not reach the server.', { cause });
  });
  if (!response.ok) {
    throw await toApiError(response);
  }
  return response.json().catch((cause: unknown) => {
    // The connection broke off, or something other than the API answered.
    throw new ApiError(response.status, 'UNKNOWN', 'Could not read the response.', {
      cause,
    });
  });
}
