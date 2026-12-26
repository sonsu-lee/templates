import { preset } from '@sonsu-lee/oxlint-config';
import { defineConfig, type OxlintOverride } from 'oxlint';

import manifest from './package.json' with { type: 'json' };

// The rules follow the installed packages: removing xstate also lifts the useState ban.
const installed = new Set(Object.keys(manifest.dependencies));

// The default export would give access to every hook.
const bannedHooks = ['default', 'useEffect', 'useLayoutEffect', 'useInsertionEffect'];
let hookAdvice = 'An effect is for a system outside React. Disable this rule there and say why.';
if (installed.has('xstate')) {
  bannedHooks.push('useState', 'useReducer');
  hookAdvice = `Keep state in a machine in src/machines. ${hookAdvice}`;
}
const paths = [{ name: 'react', importNames: bannedHooks, message: hookAdvice }];

const folders = ['api', 'features', 'machines', 'queries', 'routes', 'screens', 'server', 'shared'];

/** Every way to import from the folder: by alias, or relative from up to four folders down. */
function importsOf(folder: string): string[] {
  const bases = ['@', '..', '../..', '../../..', '../../../..'];
  return bases.flatMap((base) => [`${base}/${folder}`, `${base}/${folder}/**`]);
}

interface Pattern {
  group: string[];
  message: string;
  allowTypeImports?: boolean;
}

const drizzle = {
  group: ['drizzle-orm', 'drizzle-orm/**', 'pg'],
  message: 'Keep queries in src/server/infra/db.',
};

/** Lets the files in `src/<folder>` import only the listed folders, and never the database. */
function limit(folder: string, allowed: string[], ...patterns: Pattern[]): OxlintOverride {
  const banned = folders.filter((other) => other !== folder && !allowed.includes(other));
  const group = banned.flatMap((other) => importsOf(other));
  const message = `src/${folder} does not use this folder. AGENTS.md shows how the folders connect.`;
  return {
    files: [`src/${folder}/**`],
    rules: {
      'no-restricted-imports': [
        'error',
        { paths, patterns: [{ group, message }, drizzle, ...patterns] },
      ],
    },
  };
}

const hono = { group: ['hono', 'hono/**'], message: 'Call the server through src/api.' };

export default defineConfig(
  preset(
    {
      react: true,
      browser: true,
      tanstackRouter: true,
      stylex: true,
      vitest: true,
      tanstackQuery: installed.has('@tanstack/react-query'),
      xstate: installed.has('xstate'),
      ignores: ['src/routeTree.gen.ts'],
    },
    {
      rules: {
        'no-restricted-imports': ['error', { paths }],
        // The router expects `throw redirect(…)` and `throw notFound()`. Neither is an Error.
        'typescript/only-throw-error': [
          'error',
          {
            allow: [
              {
                from: 'package',
                package: '@tanstack/router-core',
                name: ['NotFoundError', 'Redirect'],
              },
            ],
          },
        ],
      },
      overrides: [
        limit('routes', ['queries', 'screens', 'shared'], hono),
        limit('screens', ['features', 'machines', 'queries', 'shared'], hono),
        limit('features', ['shared'], hono, {
          // Another feature, by its full path or relative to this one. An exception (`!`) also
          // lifts the other bans on the same import, so it names only the common folder.
          group: [
            '../[!.]*/**',
            '**/features/*',
            '**/features/*/**',
            '!**/features/common/**',
            '!../common/**',
          ],
          message: 'Move what two features share to src/features/common.',
        }),
        limit('machines', ['shared'], hono),
        limit('queries', ['api', 'shared'], hono),
        limit('api', ['server', 'shared'], {
          group: importsOf('server'),
          allowTypeImports: true,
          message: 'This would put the server into the browser. Import types only.',
        }),
        limit('shared', [], hono),
      ],
    },
  ),
);
