import * as stylex from '@stylexjs/stylex';
import type { StaticStyles } from '@stylexjs/stylex';

/** Combines styles into the class name that React Aria components take. */
export function classes(...styles: (StaticStyles | false)[]): string {
  return stylex.props(...styles).className ?? '';
}

// React Aria reports the state of a component in `data-*` attributes.
export const controls = stylex.create({
  button: {
    paddingBlock: 8,
    paddingInline: 16,
    borderWidth: 1,
    borderStyle: 'solid',
    borderColor: 'gray',
    borderRadius: 8,
    backgroundColor: { default: 'white', ':is([data-hovered])': 'whitesmoke' },
    fontSize: 16,
    opacity: { default: 1, ':is([data-disabled], [data-pending])': 0.5 },
    outline: { default: 'none', ':is([data-focus-visible])': '2px solid royalblue' },
    outlineOffset: 2,
  },
  input: {
    padding: 8,
    borderWidth: 1,
    borderStyle: 'solid',
    borderColor: { default: 'gray', ':is([data-invalid])': 'firebrick' },
    borderRadius: 8,
    fontSize: 16,
    outline: { default: 'none', ':is([data-focused])': '2px solid royalblue' },
    outlineOffset: 2,
  },
});
