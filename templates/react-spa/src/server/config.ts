import { z } from 'zod';

const configSchema = z.object({
  DATABASE_URL: z.url(),
  // An empty value would become 0, which means any free port.
  PORT: z.coerce.number().int().min(1).default(3000),
});

/** The files that `pnpm dev` reads, the strongest first. */
export const ENV_FILES = ['.env.development.local', '.env.development', '.env.local', '.env'];

/** Checks the environment variables of the server. Throws and names the ones that are missing. */
export function readConfig(env: Record<string, string | undefined>) {
  return configSchema.parse(env);
}
