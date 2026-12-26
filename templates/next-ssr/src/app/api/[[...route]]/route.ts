import { getApi } from '@/api/server-client';

// Next.js wraps the request in a Proxy, and Hono's middleware can only copy a real Request. Without
// the copy made here, a request that may have a body would fail when it does not announce its length,
// such as a DELETE from a browser.
const handler = (request: Request) => getApi().fetch(new Request(request.url, request));

export { handler as DELETE, handler as GET, handler as PATCH, handler as POST, handler as PUT };
