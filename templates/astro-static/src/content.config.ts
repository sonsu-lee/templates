import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { defineCollection } from 'astro:content';

const DAY = 24 * 60 * 60 * 1000;

// Coercing would turn a date that was left empty into January 1, 1970.
const day = z
  .date('Write the date without quotes, such as 2026-12-24.')
  .refine((date) => date.valueOf() % DAY === 0, 'Write the date without a time.');

/** `src/content/posts/<id>.md` is published at `/posts/<id>/`. */
const posts = defineCollection({
  loader: glob({ base: './src/content/posts', pattern: '**/*.md' }),
  // Strict, so a misspelled field fails the build and is not ignored.
  schema: z.strictObject({
    title: z.string().min(1),
    description: z.string().min(1),
    date: day,
  }),
});

export const collections = { posts };
