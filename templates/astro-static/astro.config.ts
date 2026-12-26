import sitemap from '@astrojs/sitemap';
import { defineConfig } from 'astro/config';

import { site } from './src/site';

export default defineConfig({
  site: site.url,
  // The build makes a folder for each page, so every address ends with a slash.
  trailingSlash: 'always',
  // The build makes a large image in several widths, and the browser picks one by the width of the
  // screen. Without this, a phone would load a photo in a post at its full size.
  image: { layout: 'constrained' },
  integrations: [sitemap()],
});
