import type { NextConfig } from 'next';

export default {
  // Sends the parts of a page that do not change at once, and streams the parts inside <Suspense>.
  cacheComponents: true,
  partialPrefetching: true,
  // `next dev` would otherwise add its own sections to AGENTS.md.
  agentRules: false,
  experimental: { agentUpgrade: false },
} satisfies NextConfig;
