import type { Context } from 'hono';
import { HTTPException } from 'hono/http-exception';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import { z } from 'zod';

import { AppError, type ErrorCode } from '../errors';

const STATUS = {
  INVALID_INPUT: 400,
  NOT_FOUND: 404,
  CONFLICT: 409,
} satisfies Record<ErrorCode, ContentfulStatusCode>;

/** The parts of a database error that never quote a value of the query. */
const refusalSchema = z.object({
  severity: z.string(),
  code: z.string(),
  table: z.string().optional(),
  column: z.string().optional(),
  constraint: z.string().optional(),
});

/** What to log. A failed query carries its values, such as an email address. */
function withoutValues(error: Error): unknown {
  if (!('query' in error && 'params' in error)) {
    return error;
  }
  const { query, cause } = error;
  const refusal = refusalSchema.safeParse(cause);
  if (!refusal.success) {
    // The database did not answer. The cause says why and quotes nothing.
    return cause;
  }
  return { query, ...refusal.data };
}

/** Every failed request gets this body. */
function respond(
  c: Context,
  status: ContentfulStatusCode,
  code: ErrorCode | 'REJECTED' | 'INTERNAL',
  message: string,
): Response {
  return c.json({ error: { code, message } }, status);
}

export function handleError(error: Error, c: Context): Response {
  if (error instanceof AppError) {
    return respond(c, STATUS[error.code], error.code, error.message);
  }
  // Thrown by Hono and its middleware, such as 400 for malformed JSON or 413 for a large body.
  if (error instanceof HTTPException && error.status < 500) {
    return respond(c, error.status, 'REJECTED', 'Could not handle this request.');
  }
  console.error(`${c.req.method} ${c.req.path}`, withoutValues(error));
  return respond(c, 500, 'INTERNAL', 'Something went wrong on the server.');
}

export function handleNotFound(c: Context): Response {
  return respond(c, 404, 'NOT_FOUND', 'There is nothing at this address.');
}
