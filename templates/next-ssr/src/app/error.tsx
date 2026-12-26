'use client';

import { ErrorScreen } from '@/screens/error-screen';

/** Next.js shows this when a page throws. */
export default function ErrorPage({ retry }: { retry: () => void }) {
  return <ErrorScreen onRetry={retry} />;
}
