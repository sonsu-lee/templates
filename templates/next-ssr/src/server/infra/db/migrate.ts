import { hash } from 'node:crypto';
import { glob, readdir, readFile } from 'node:fs/promises';

import { sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';

import { ENV_FILES, readConfig } from '../../config.ts';

// Run by `pnpm db:migrate`. `drizzle-kit migrate` hides why a migration failed.

// The settings of `pnpm dev`. A variable that is already set wins, so a server uses its own.
const files = await readdir('.');
for (const file of ENV_FILES.filter((name) => files.includes(name))) {
  process.loadEnvFile(file);
}

const url = readConfig(process.env).DATABASE_URL;
const { host, pathname } = new URL(url);
console.log(`Migrating ${host}${pathname}`);

const db = drizzle(url);
await migrate(db, { migrationsFolder: 'drizzle' });

// Drizzle skips some files without a word: one that was edited after it ran, one with an older date
// from another branch, and one that a merge left out of the list in drizzle/meta.
const { rows } = await db.execute(sql`select hash from drizzle.__drizzle_migrations`);
const applied = new Set(rows.map((row) => row['hash']));
const skipped: string[] = [];
for await (const file of glob('drizzle/*.sql')) {
  if (!applied.has(hash('sha256', await readFile(file)))) {
    skipped.push(file);
  }
}
if (skipped.length > 0) {
  throw new Error(`These migrations did not run, or changed after they ran: ${skipped.join(', ')}`);
}

await db.$client.end();
console.log('The database is up to date.');
