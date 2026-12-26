import { z } from 'zod';

const configSchema = z.object({
  DATABASE_URL: z.url(),
});

/** The files that `pnpm dev` reads, the strongest first. */
export const ENV_FILES = ['.env.development.local', '.env.local', '.env.development', '.env'];

/** Checks the environment variables of the server. Throws and names the ones that are missing. */
export function readConfig(env: Record<string, string | undefined>) {
  return configSchema.parse(env);
}
