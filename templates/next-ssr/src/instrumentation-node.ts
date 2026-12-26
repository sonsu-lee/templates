import { readConfig } from './server/config';

// Next.js itself keeps a server without its variables running, and every request fails.
try {
  readConfig(process.env);
} catch (error) {
  console.error(error);
  process.exit(1);
}
