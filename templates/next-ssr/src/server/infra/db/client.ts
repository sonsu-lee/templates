import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';

export type Database = NodePgDatabase;

/** Connects at the first query. */
export function openDatabase(url: string): Database {
  const pool = new Pool({
    connectionString: url,
    // Shorter than the limit for a request in http/app.ts, so the log names the reason. Do not add
    // a `query_timeout`: Drizzle would give a connection with an open transaction back to the pool,
    // and the next request would lose what it saves.
    connectionTimeoutMillis: 5000,
  });
  // Without these listeners, losing a connection would end the process. The pool opens a new one.
  pool.on('connect', (client) => {
    client.on('error', (error) => {
      console.error(error);
    });
  });
  // The pool repeats the error if nothing was using the connection.
  pool.on('error', () => undefined);
  return drizzle(pool);
}
