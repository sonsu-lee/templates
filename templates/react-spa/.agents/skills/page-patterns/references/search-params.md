# URL search parameters and IME-safe search

## Route schema and navigation

Store filters, tabs, and page numbers in route search params with Zod `.default().catch()` on every field (omitting `.default()` forces every link to pass it; omitting `.catch()` crashes on bad user-edited URLs).

```tsx
const searchSchema = z.object({
  page: z.number().int().positive().default(1).catch(1),
  search: z.coerce.string<string>().default('').catch(''),
});

export const Route = createFileRoute('/')({
  validateSearch: searchSchema,
  search: { middlewares: [stripSearchParams({ page: 1, search: '' })] },
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) => {
    context.queryClient.query(notesQuery(deps)).catch(() => undefined);
  },
  component: HomeScreen,
});
```

- Use `z.coerce.string<string>()` for text params because TanStack Router parses `?search=2024` as a number.
- Use `z.array(z.string()).default([]).catch([])` for multi-select params (serialized as JSON such as `tags=["a"]`).
- Strip default values from URLs with `stripSearchParams(...)`.
- Update params with `navigate()`: always pass `resetScroll: false`, and pass `replace: true` only for typed inputs (not tabs or tags, so Back undoes selections).

## IME-safe search input

Hold text input drafts in an XState machine while focused instead of binding directly to `useSearch()` (breaks Korean/Japanese IME composition) or `useOptimistic()` (drops bursts of keystrokes on slow devices). Write to the URL immediately on change so delayed writes cannot cancel link clicks, and let `query-patterns` debounce fetching.

```ts
// src/machines/search-machine.ts
/** Holds what the user types until the field is left. Otherwise the field shows the address. */
export const searchMachine = setup({
  types,
  actions: { apply: () => undefined },
  actors: {
    // Going back changes the address while the field may still have the focus.
    history: fromCallback<{ type: 'SEARCH.BLUR' }>(({ sendBack }) => {
      const stop = () => {
        sendBack({ type: 'SEARCH.BLUR' });
      };
      window.addEventListener('popstate', stop);
      return () => {
        window.removeEventListener('popstate', stop);
      };
    }),
  },
}).createMachine({
  id: 'search',
  context: { text: '' },
  initial: 'idle',
  on: {
    'SEARCH.CHANGE': {
      target: '.typing',
      actions: [assign({ text: ({ event }) => event.text }), 'apply'],
    },
  },
  states: {
    idle: {},
    typing: { invoke: { src: 'history' }, on: { 'SEARCH.BLUR': 'idle' } },
  },
});
```

```tsx
// src/screens/home-search.tsx
export function HomeSearch() {
  const { search } = route.useSearch();
  const navigate = route.useNavigate();
  const [field, send] = useMachine(
    searchMachine.provide({
      actions: {
        apply: ({ context }) => {
          navigate({
            search: (previous) => ({ ...previous, search: context.text }),
            replace: true,
            resetScroll: false,
          }).catch(console.error);
        },
      },
    }),
  );
  let text = search;
  if (field.matches('typing')) {
    text = field.context.text;
  }
  return (
    <NoteSearch
      text={text}
      onChange={(changed) => {
        send({ type: 'SEARCH.CHANGE', text: changed });
      }}
      onBlur={() => {
        send({ type: 'SEARCH.BLUR' });
      }}
    />
  );
}
```
