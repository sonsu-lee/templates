import { defineConfig } from 'oxfmt';

export default defineConfig({
  // Markdown keeps its tables as written. Drizzle Kit generates the migrations.
  ignorePatterns: ['**/*.md', 'drizzle/**'],
  singleQuote: true,
  sortImports: true,
});
