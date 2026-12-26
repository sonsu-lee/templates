# Browser scripts and subpath hosting

## Browser scripts

- Keep pages JS-free by default; add a UI framework (such as React) only when multiple interdependent values update on one screen, and hydrate only that component (for example, `client:visible`).
- Put browser code in a sibling `.ts` file and load it with `<script src="./...">` (with no extra attributes such as `defer`) so Oxlint checks it and Astro bundles it; extra attributes make Astro skip bundling silently.
- Use a custom element and `data-*` attributes when a component can appear multiple times on a page; Astro runs each script only once per page. Attach listeners with an `AbortController` aborted in `disconnectedCallback()` so DOM reconnects never leak listeners, and guard `customElements.define()` against duplicate registration.

```astro
---
// src/components/CopyButton.astro
interface Props {
  text: string;
}

const { text } = Astro.props;
---

<copy-button data-text={text}>
  <button type="button">Copy</button>
  <span role="status"></span>
</copy-button>

<script src="./copy-button.ts"></script>
```

```ts
// src/components/copy-button.ts
class CopyButton extends HTMLElement {
  #events?: AbortController;

  connectedCallback() {
    this.#events?.abort();
    this.#events = new AbortController();
    this.querySelector('button')?.addEventListener(
      'click',
      () => {
        this.#copy().catch(() => {
          this.#report('Could not copy.');
        });
      },
      { signal: this.#events.signal },
    );
  }

  disconnectedCallback() {
    this.#events?.abort();
  }

  // A page on plain HTTP has no `navigator.clipboard`. In an async method that error is caught too.
  async #copy() {
    await navigator.clipboard.writeText(this.dataset['text'] ?? '');
    this.#report('Copied.');
  }

  #report(message: string) {
    const status = this.querySelector('[role="status"]');
    if (status !== null) {
      status.textContent = message;
    }
  }
}

if (customElements.get('copy-button') === undefined) {
  customElements.define('copy-button', CopyButton);
}
```

## Subpath hosting

For subpath hosting (such as `example.com/docs/`):

1. Set `base` in `astro.config.ts`.
2. Prefix every hand-written root link with `import.meta.env.BASE_URL` (which ends with `/`, for example `` `${import.meta.env.BASE_URL}posts/` ``). `page.url`, `<Image>`, and `getImage()` already include `base`.
3. Update `site` in `src/pages/rss.xml.ts` to `new URL(import.meta.env.BASE_URL, site.url)`.
4. Write links inside Markdown posts as relative paths (such as `../second-post/`).
