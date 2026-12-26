import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { Hono } from 'hono';
import { afterAll, expect, test } from 'vitest';

import { createSite } from './site';

const root = mkdtempSync(join(tmpdir(), 'site-'));
mkdirSync(join(root, 'assets'));
writeFileSync(join(root, 'index.html'), 'page');
writeFileSync(join(root, 'assets/index-1a2b.js'), 'code');

const api = new Hono().basePath('/api').get('/health', (c) => c.text('api'));
const site = createSite(api, root);

afterAll(() => {
  rmSync(root, { recursive: true });
});

test.each(['/', '/notes/1'])(
  'sends the page for the screen at %s and has it checked',
  async (path) => {
    const response = await site.request(path);

    expect(await response.text()).toBe('page');
    expect(response.headers.get('Cache-Control')).toBe('no-cache');
  },
);

test('lets the browser keep the files that the page loads', async () => {
  const response = await site.request('/assets/index-1a2b.js');

  expect(await response.text()).toBe('code');
  expect(response.headers.get('Cache-Control')).toContain('immutable');
});

test.each(['/assets/index-old.js', '/api/missing'])(
  'does not send the page for %s',
  async (path) => {
    const response = await site.request(path);

    expect(response.status).toBe(404);
  },
);

test('hands /api to the API', async () => {
  const response = await site.request('/api/health');

  expect(await response.text()).toBe('api');
});
