---
name: ui-patterns
description: Build accessible, lightweight React Aria components and StyleX styles. Use when styling component states, color tokens, dark mode, forms, validation errors, confirmation dialogs, collection lists, or formatted dates.
---

# UI patterns

Base example: `src/features/common/styles.ts` and `src/features/notes/note-editor.tsx`. Apply these rules for cases the example does not cover.

## Accessibility and shared-environment hygiene

- Use semantic React Aria primitives (`Button`, `Dialog`, `ListBox`, `TextField`) following WAI-ARIA APG instead of clickable `<div>`/`<span>` elements.
- Give every interactive control, icon-only button, list, and dialog an accessible name (`<Label>`, `aria-label`, or `<Heading slot="title">`).
- Use React Aria's auto-linked IDs (`<TextField><Label /><Input /></TextField>`) or React `useId()` instead of hardcoded DOM `id` attributes in reusable `src/features/` components so multiple instances on one page never collide.
- Keep components minimal by avoiding extra UI packages or wrapper abstractions for one-off controls.

## Styles

- Style React Aria states with `data-*` attributes instead of `:hover` or `:focus-visible` (`:hover` sticks after touch). Check valid selectors under `@selector` in `node_modules/react-aria-components/dist/types/src/<Component>.d.ts`; typos fail silently. Use `:hover` and `:focus-visible` only on plain HTML elements.
- Make overlapping state selectors mutually exclusive with `:not()`; declaration order in StyleX does not control precedence.

```ts
borderColor: {
  default: 'gray',
  ':is([data-invalid])': 'firebrick',
  ':is([data-focused]):not([data-invalid])': 'royalblue',
},
```

- Prefer static StyleX rules for zero-runtime CSS; define dynamic runtime values as StyleX style functions and spread `stylex.props(...)` (not `classes()`) so inline `style` is applied.

```tsx
const styles = stylex.create({
  bar: (width: number) => ({ width }),
});

<Button {...stylex.props(controls.button, styles.bar(width))}>…</Button>;
```

- Put only elements StyleX cannot target (`body`, `:root`) in global CSS; global rules on `button` or `h1` leak across components and always override StyleX.

## Color tokens and dark mode

Once colors are finalized, define tokens in a `*.stylex.ts` file that exports only `defineVars()`, and replace hardcoded color literals (such as `gray` or `white`).

```ts
// src/features/common/tokens.stylex.ts
import * as stylex from '@stylexjs/stylex';

export const colors = stylex.defineVars({
  surface: 'light-dark(white, #1c1c1e)',
  text: 'light-dark(#1c1c1e, white)',
});
```

- Add `:root { color-scheme: light dark; }` to global CSS when using `light-dark()`; without it, colors vanish after build.

## Forms

- Always put explicit text inside `<FieldError>` for browser-validated rules (`isRequired`, etc.); empty `<FieldError>` falls back to the browser's locale message.
- Reserve vertical space for `<FieldError>` even when empty (`field` in `note-editor.tsx`) so blur on submit does not shift the submit button under the pointer.
- Render server save errors in a `<p role="alert">` instead of `isInvalid` (which locks the field invalid and blocks resubmission).
- Set `type="submit"` on form submit buttons; React Aria `Button` defaults to `type="button"`.
- Use `isPending` (not `isDisabled`) while saving so the button keeps focus.

## Confirmation dialogs

Attach enter/exit animations to `ModalOverlay` or `Modal` (React Aria waits for those animations before unmounting, but ignores animations on inner children), and honor `prefers-reduced-motion`. Put `autoFocus` on the cancel button for destructive actions.

```tsx
const fade = stylex.keyframes({ from: { opacity: 0 }, to: { opacity: 1 } });

const styles = stylex.create({
  overlay: {
    position: 'fixed',
    inset: 0,
    display: 'grid',
    placeItems: 'center',
    backgroundColor: '#0008',
    animationName: { default: null, ':is([data-entering], [data-exiting])': fade },
    animationDirection: { default: 'normal', ':is([data-exiting])': 'reverse' },
    animationDuration: { default: '150ms', '@media (prefers-reduced-motion: reduce)': '1ms' },
  },
  modal: { padding: 24, borderRadius: 16, backgroundColor: 'white' },
});

<ModalOverlay isOpen={isOpen} onOpenChange={onOpenChange} className={classes(styles.overlay)}>
  <Modal className={classes(styles.modal)}>
    <Dialog role="alertdialog">
      <Heading slot="title">Delete this note?</Heading>
      <Button slot="close" autoFocus>
        Cancel
      </Button>
      <Button onPress={onConfirm}>Delete</Button>
    </Dialog>
  </Modal>
</ModalOverlay>;
```

## Lists

Pass external reactive values via `dependencies` on `items`-based collection components (`ListBox`, `Table`) so memoized items re-render when those values change.

```tsx
<ListBox aria-label="Notes" items={notes} dependencies={[selectedId]}>
  {(note) => (
    <ListBoxItem textValue={note.title}>
      {note.title}
      {note.id === selectedId && ' (selected)'}
    </ListBoxItem>
  )}
</ListBox>
```

## Dates

Always pass both locale and `timeZone` explicitly so SSR and browser renders match across environments and users.

```ts
const dateFormat = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium',
  timeZone: 'America/New_York',
});

dateFormat.format(new Date(note.createdAt));
```
