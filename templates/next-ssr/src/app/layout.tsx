import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import { Providers } from './providers';

import './globals.css';

export const metadata: Metadata = {
  title: 'my-app',
};

const LOCALE = 'en-US';

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang={LOCALE}>
      <body>
        <Providers locale={LOCALE}>{children}</Providers>
      </body>
    </html>
  );
}
