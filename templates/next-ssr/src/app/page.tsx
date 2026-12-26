import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import { Suspense } from 'react';

import { serverClient } from '@/api/server-client';
import { notesQuery } from '@/queries/notes';
import { createQueryClient } from '@/queries/query-client';
import { HomeScreen } from '@/screens/home-screen';

/** Reads the notes on the server, so the page arrives with them. */
async function Home() {
  const queryClient = createQueryClient();
  // If this fails, the browser asks again and the screen shows that error.
  await queryClient.query(notesQuery(await serverClient())).catch(() => undefined);
  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <HomeScreen />
    </HydrationBoundary>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <Home />
    </Suspense>
  );
}
