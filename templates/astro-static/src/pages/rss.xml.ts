import rss from '@astrojs/rss';

import { listPosts, postPath } from '@/lib/posts';
import { site } from '@/site';

export async function GET() {
  const posts = await listPosts();
  return rss({
    title: site.title,
    description: site.description,
    site: site.url,
    items: posts.map((post) => ({
      title: post.data.title,
      description: post.data.description,
      pubDate: post.data.date,
      link: postPath(post),
    })),
    customData: `<language>${site.language}</language>`,
  });
}
