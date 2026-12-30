#!/usr/bin/env node
// `pnpm create @sonsu-lee/templates` runs this file, so it stands for `templates create`.
process.argv.splice(2, 0, 'create');
await import('./cli.js');
