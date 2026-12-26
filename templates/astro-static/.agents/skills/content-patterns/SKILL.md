---
name: content-patterns
description: Author Astro Markdown posts and content collections under src/content/. Use when adding post files, frontmatter fields, drafts, tags, images, MDX, or collection references, or when posts are missing or unexpectedly published.
---

# Content patterns

Base example: `src/content/posts/` and `src/content.config.ts`. Apply these rules for cases the example does not cover.

## Post files

- Name post files with lowercase letters, digits, and `-` (caseless scripts such as Korean also work); Astro strips `.` and normalizes spaces/case, and slug collisions silently drop a post.
- Keep published filenames stable; renaming a file changes its URL.
- Hide unpublished posts with a `draft` field, not a leading `_`; files starting with `_` are still published.
- To enable `.mdx`, run `pnpm add @astrojs/mdx`, add `mdx()` to `integrations` in `astro.config.ts`, and change `pattern` in `src/content.config.ts` to `**/*.{md,mdx}`; Astro silently ignores `.mdx` otherwise. Do not run `astro add`, which fails on releases newer than 3 days.

## Frontmatter fields

Define every new field in `src/content.config.ts` first; `z.strictObject()` fails the build on unknown fields.

```ts
schema: ({ image }) =>
  z.strictObject({
    title: z.string().min(1),
    description: z.string().min(1),
    date: day,
    updated: day.optional(),
    draft: z.boolean().default(false),
    tags: z
      .array(z.string().regex(/^[\p{Ll}\p{Lo}\p{N}-]+$/u, 'Use only lowercase, digits, and -.'))
      .default([]),
    cover: image().optional(),
  }),
```

- **Drafts**: Filter drafts only inside `listPosts()` in `src/lib/posts.ts` so lists, post pages, and RSS stay consistent (`pnpm dev` still shows drafts). Do not attach private images to a draft; images in drafts are still emitted to `dist/_astro/`.

```ts
const posts = await getCollection('posts', ({ data }) => import.meta.env.DEV || !data.draft);
```

- **Tags**: Restrict allowed characters in the schema; tags become URLs (`C#` and `CI/CD` break paths, and `Astro` collides with `astro` on macOS).
- **Dates**: Reuse `day` for date fields such as `updated`; `z.coerce.date()` turns an empty date into `1970-01-01`.

## Images

- Store images in `src/assets/`, reference them via relative paths, and type them with `image()` (not `z.string()`) so missing files fail the build and `<Image>` optimizes them; `public/` files ship unoptimized.
- Pass `width` matching the maximum rendered width on `<Image>` (`astro:assets`); omitting it serves full-resolution originals. Markdown images (`![Alt text](../../assets/cover.png)`) pick variants by viewport width rather than article width, so large screens may receive full-size images.

```astro
{post.data.cover && <Image src={post.data.cover} alt="" width={640} />}
```

- Remove unused frontmatter image references; referenced but unrendered images still ship unmodified with EXIF metadata.
- Resize photos before committing (1280px wide is enough for a 640px slot); committed binaries stay in Git history even after deletion.

## Cross-collection references

Use `reference('authors')` for separate collections such as authors or series, and verify the target exists in page code; Astro logs an error for broken references but still exits with a passing build.

```ts
const author = await getEntry(post.data.author);
if (author === undefined) {
  throw new Error(`${post.id} names an author that does not exist.`);
}
```

## Verification

Run `pnpm build` and inspect `dist/posts/` to confirm only published posts were emitted (`pnpm dev` includes drafts).
