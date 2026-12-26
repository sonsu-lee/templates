// Oxlint cannot read .astro files, so ESLint checks them.
import { preset } from '@sonsu-lee/eslint-config';
import { astro } from '@sonsu-lee/eslint-config/astro';

export default [{ ignores: ['.astro/'] }, ...preset(), ...astro()];
