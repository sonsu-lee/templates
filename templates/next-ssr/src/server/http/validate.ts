import { zValidator } from '@hono/zod-validator';
import type { ValidationTargets } from 'hono';
import type { ZodType } from 'zod';

import { AppError } from '../errors';

/**
 * Checks one part of a request, such as `validate('json', schema)`. The client gets the message of the
 * first problem, so write the messages in the schema for the user.
 */
export function validate<Target extends keyof ValidationTargets, Schema extends ZodType>(
  target: Target,
  schema: Schema,
) {
  return zValidator(target, schema, (result) => {
    if (!result.success) {
      const message = result.error.issues[0]?.message ?? 'Check what you entered.';
      throw new AppError('INVALID_INPUT', message);
    }
  });
}
