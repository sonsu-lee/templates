import { defineConfig } from 'oxfmt';

export default defineConfig({
  // Markdown keeps its tables as written. Drizzle Kit and TanStack Router generate the others.
  ignorePatterns: ['**/*.md', 'drizzle/**', 'src/routeTree.gen.ts'],
  singleQuote: true,
  sortImports: true,
});
