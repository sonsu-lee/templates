import { getCollection, type CollectionEntry } from 'astro:content';

import { site } from '@/site';

export type Post = CollectionEntry<'posts'>;

/** Every post, newest first. */
export async function listPosts(): Promise<Post[]> {
  const posts = await getCollection('posts');
  return posts.toSorted((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

export function postPath(post: Post): string {
  return `/posts/${post.id}/`;
}

// The date of a post is midnight in UTC. In another time zone it could show the day before.
const dateFormat = new Intl.DateTimeFormat(site.language, { dateStyle: 'long', timeZone: 'UTC' });

export function formatDate(date: Date): string {
  return dateFormat.format(date);
}
