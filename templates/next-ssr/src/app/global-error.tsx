'use client';

import { ErrorScreen } from '@/screens/error-screen';

import './globals.css';

/** Next.js shows this in place of everything when the layout throws. */
export default function GlobalErrorPage({ retry }: { retry: () => void }) {
  return (
    <html lang="en-US">
      <body>
        <ErrorScreen onRetry={retry} />
      </body>
    </html>
  );
}
