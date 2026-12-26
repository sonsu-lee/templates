/** Next.js calls this once, before the server takes requests. */
export async function register() {
  // Next.js also builds this file for the edge runtime, which has no `process.exit`.
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    await import('./instrumentation-node');
  }
}
