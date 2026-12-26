import { defineConfig } from 'oxfmt';

export default defineConfig({
  // Markdown keeps its tables as written.
  ignorePatterns: ['**/*.md'],
  singleQuote: true,
  sortImports: true,
});
