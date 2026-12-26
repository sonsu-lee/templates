import { join } from 'node:path';

import { readConfig } from './config';
import { startServer } from './http/server';
import { createSite } from './http/site';
import { createApi } from './index';

// `pnpm build` puts this file in dist/server and the screens in dist/client.
const screens = join(import.meta.dirname, '../client');

startServer(createSite(createApi(process.env), screens), readConfig(process.env).PORT);
