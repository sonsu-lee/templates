import { plugins } from './babel.config.js';

// Collects the styles that Babel compiles and writes them where globals.css says `@stylex`.
export default {
  plugins: {
    '@stylexjs/postcss-plugin': {
      include: ['src/**/*.{ts,tsx}'],
      babelConfig: {
        babelrc: false,
        configFile: false,
        parserOpts: { plugins: ['typescript', 'jsx'] },
        plugins,
      },
      useCSSLayers: true,
    },
  },
};
