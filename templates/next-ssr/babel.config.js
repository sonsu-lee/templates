// Compiles StyleX. While this file exists, Turbopack runs Babel in addition to its own compiler.
export const plugins = [
  [
    '@stylexjs/babel-plugin',
    {
      dev: process.env.NODE_ENV !== 'production',
      // Both are for design tokens: they let a `*.stylex.ts` file be imported with `@/`.
      aliases: { '@/*': [`${import.meta.dirname}/src/*`] },
      unstable_moduleResolution: { type: 'commonJS' },
    },
  ],
];

const config = { presets: ['next/babel'], plugins };

// Next.js loads this file with `require()`, which returns the export of this name.
export { config as 'module.exports' };
