---
name: machine-patterns
description: Model screen flows and UI state with XState instead of useState, useReducer, or useEffect. Use when building forms, save/edit/delete confirmations, conflict recovery, live subscriptions, or machine tests. Skip for one-click mutations or server data.
---

# Machine patterns

Base example: `src/machines/note-editor-machine.ts` and `src/machines/note-editor-machine.test.ts`. Apply these rules for cases the example does not cover.

## State placement

Place each piece of state in one owner before creating a machine:

| State | Owner |
| --- | --- |
| Server data | TanStack Query |
| Filters, search text, tabs, page numbers | URL search params (`page-patterns`) |
| Derived values | Compute during render |
| Menu / select / popover open state | React Aria component |
| Draft inputs, flow step, error message | XState machine |

- Call `mutation.mutate()` and display `mutation.error` directly for single-click mutations (such as toggling done) instead of adding a machine.
- Store only the selected ID in machine `context` and keep server data in TanStack Query; copying server data into `context` leaves it stale after refetches.

## Flow design

- Put mutually exclusive flows (such as editing and deleting the same item) in one machine; split concurrent flows into separate machines.
- Represent phases as states (`editing`, `saving`), not booleans (`isSaving`), so `saving` ignores duplicate `DRAFT.SUBMIT` events.
- Generate a new request ID only when the draft changes so retries send the same idempotency key.
- Return repeatable flows to a normal state such as `closed` instead of a `final` state (finished machines drop all future events).
- Move a draft dialog and its machine into a dedicated component in `src/screens/` when paired with a long list so typing does not re-render the list.
- Pass screen values through events instead of machine `input`; `useMachine` reads `input` only once on mount.

```tsx
onPress={() => {
  send({ type: 'EDIT.START', title: note.data.title, version: note.data.version });
}}
```

- **Delete confirmation**: Add a `confirming` state before invoking `remove`. Move `toMessage()` to `src/machines/to-message.ts` once shared by two or more machines.

```ts
viewing: { on: { 'REMOVE.ASK': 'confirming' } },
confirming: { on: { 'REMOVE.CONFIRM': 'removing', 'REMOVE.CANCEL': 'viewing' } },
removing: {
  invoke: {
    src: 'remove',
    onDone: { target: 'viewing', actions: 'leave' },
    onError: {
      target: 'viewing',
      actions: assign({ error: ({ event }) => toMessage(event.error) }),
    },
  },
},
```

- **Stale edit conflict (`OUTDATED`)**:
  1. Store the starting `version` in `context` with the draft; keep it fixed across background refetches.
  2. Refetch the item in the mutation's `onError` when the server returns `OUTDATED` (`db-patterns`).
  3. Show the latest server content alongside the draft when versions differ.
  4. Accept `EDIT.START` inside `editing` so overwriting with the latest version is not silently ignored.

- **Subscriptions and cleanup**: Use `fromCallback` instead of `useEffect`; its returned cleanup runs on state exit and unmount.

```ts
listen: fromCallback<{ type: 'LIVE.MESSAGE'; text: string }>(({ sendBack }) => {
  const source = new EventSource('/api/live');
  source.addEventListener('message', (event: MessageEvent<string>) => {
    sendBack({ type: 'LIVE.MESSAGE', text: event.data });
  });
  return () => {
    source.close();
  };
}),
```

## Wiring to screens

Keep persistence and navigation out of the machine; declare stub actors/actions in `setup()` and inject real implementations via `provide()` directly inside `useMachine()`.

```ts
// machine
actors: {
  remove: fromPromise<unknown>(() => Promise.reject(new Error('Provide `remove`.'))),
},
actions: { leave: () => undefined },
```

```tsx
// screen
const [flow, send] = useMachine(
  noteScreenMachine.provide({
    actors: { remove: fromPromise<unknown>(async () => removeNote(id)) },
    actions: { leave: goToList },
  }),
);
```

- Call `machine.provide(...)` inline inside `useMachine()` (without `useMemo`) so injected closures stay fresh across renders.
- Read machine state inside provided actions with `({ context }) => …`.
- Annotate input-less actors explicitly (`fromPromise<unknown>(…)`) to avoid unreadable type errors.

## Verification

Test machines standalone without a DOM (`note-editor-machine.test.ts`): inject stubs with `provide()`, send events, and assert states/context. Use `new SimulatedClock()` with `createActor(machine, { clock })` and `clock.increment(300)` for `after` delays. Replace any `window`-using actor with `provide()` so `pnpm test` stays Node-safe.
