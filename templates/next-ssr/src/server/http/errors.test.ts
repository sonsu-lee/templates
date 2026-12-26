import { inspect } from 'node:util';

import { DrizzleQueryError } from 'drizzle-orm';
import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { afterEach, expect, test, vi } from 'vitest';
import { z } from 'zod';

import { AppError } from '../errors';
import { handleError, handleNotFound } from './errors';
import { validate } from './validate';

const itemSchema = z.object({ name: z.string('Enter a name.') });

const app = new Hono()
  .post('/items', validate('json', itemSchema), (c) => c.json({}, 201))
  .post('/upload', bodyLimit({ maxSize: 1 }), (c) => c.json({}, 201))
  .get('/taken', () => {
    throw new AppError('CONFLICT', 'This one already exists.');
  })
  .get('/broken', () => {
    throw new Error('connection string with a password');
  })
  .notFound(handleNotFound)
  .onError(handleError);

const postItem = (body: string) =>
  app.request('/items', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
  });

afterEach(() => {
  vi.restoreAllMocks();
});

test('turns an AppError into its HTTP status', async () => {
  const response = await app.request('/taken');

  expect(response.status).toBe(409);
  expect(await response.json()).toEqual({
    error: { code: 'CONFLICT', message: 'This one already exists.' },
  });
});

test('answers invalid input with the message from the schema', async () => {
  const response = await postItem('{}');

  expect(response.status).toBe(400);
  expect(await response.json()).toEqual({
    error: { code: 'INVALID_INPUT', message: 'Enter a name.' },
  });
});

test.each([
  ['malformed JSON', 400, async () => postItem('{')],
  [
    'a body over the limit',
    413,
    async () => app.request('/upload', { method: 'POST', body: '12' }),
  ],
])('keeps the status Hono gives to %s', async (_case, status, send) => {
  const response = await send();

  expect(response.status).toBe(status);
  expect(await response.json()).toMatchObject({ error: { code: 'REJECTED' } });
});

test('answers unknown paths with the same body', async () => {
  const response = await app.request('/missing');

  expect(response.status).toBe(404);
  expect(await response.json()).toMatchObject({ error: { code: 'NOT_FOUND' } });
});

test('logs an unexpected error with its request, without showing it to the client', async () => {
  const log = vi.spyOn(console, 'error').mockReturnValue();

  const response = await app.request('/broken');

  expect(response.status).toBe(500);
  expect(await response.text()).not.toContain('password');
  expect(log).toHaveBeenCalledExactlyOnceWith('GET /broken', expect.any(Error));
});

const EMAIL = 'kim@example.com';

test.each([
  [
    '23505',
    Object.assign(new Error('duplicate key value violates unique constraint "users_email"'), {
      severity: 'ERROR',
      code: '23505',
      detail: `Key (email)=(${EMAIL}) already exists.`,
    }),
  ],
  [
    '22P02',
    Object.assign(new Error(`invalid input syntax for type uuid: "${EMAIL}"`), {
      severity: 'ERROR',
      code: '22P02',
    }),
  ],
  // The database did not answer, so there is no code.
  ['Connection terminated', new Error('Connection terminated')],
])('logs a failed query with its reason %s, but without its values', async (reason, cause) => {
  const log = vi.spyOn(console, 'error').mockReturnValue();
  const failing = new Hono()
    .get('/', () => {
      throw new DrizzleQueryError('insert into users values ($1)', [EMAIL], cause);
    })
    .onError(handleError);

  await failing.request('/');

  const logged = inspect(log.mock.calls);
  expect(logged).toContain(reason);
  expect(logged).not.toContain(EMAIL);
});
