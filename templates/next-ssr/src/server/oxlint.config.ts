import { preset } from '@sonsu-lee/oxlint-config';
import { defineConfig, type OxlintOverride } from 'oxlint';

const outside = {
  group: [
    'next',
    'next/**',
    'react',
    '@/*',
    '@/*/**',
    '!@/shared/**',
    '{..,../..,../../..}/{api,app,features,machines,queries,screens}/**',
  ],
  message: 'The server knows neither Next.js nor the screens, so it can also run on its own.',
};
const hono = {
  group: ['hono', 'hono/**', '@hono/**'],
  message: 'Keep HTTP in src/server/http.',
};
const drizzle = {
  group: ['drizzle-orm', 'drizzle-orm/**', 'pg'],
  message: 'Keep queries in src/server/infra/db.',
};

/** Keeps files in `src/server/<folder>` from importing the given modules. */
function forbid(
  folder: string,
  ...patterns: { group: string[]; message: string }[]
): OxlintOverride {
  return {
    files: [`${folder}/**`],
    rules: { 'no-restricted-imports': ['error', { patterns: [outside, ...patterns] }] },
  };
}

// Oxlint accepts `options` only in the config at the root.
const { options: _, ...config } = preset(
  { node: true, server: true, vitest: true },
  {
    rules: { 'no-restricted-imports': ['error', { patterns: [outside, hono, drizzle] }] },
    overrides: [
      forbid('http', drizzle, {
        group: ['**/infra/**'],
        message: 'Call a service in src/server/domain instead.',
      }),
      forbid('domain', hono, drizzle, {
        group: ['**/http/**'],
        message: 'Throw an AppError. src/server/http turns it into a response.',
      }),
      forbid('infra', hono, {
        group: ['**/http/**', '**/domain/**'],
        message: 'Services call the repositories, not the other way around.',
      }),
      // Tests build the parts themselves.
      { files: ['**/*.test.ts'], rules: { 'no-restricted-imports': 'off' } },
    ],
  },
);

export default defineConfig(config);
