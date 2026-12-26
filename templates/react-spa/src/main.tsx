import { QueryClientProvider } from '@tanstack/react-query';
import { createRouter, RouterProvider } from '@tanstack/react-router';
import { StrictMode } from 'react';
import { I18nProvider } from 'react-aria-components';
import { createRoot } from 'react-dom/client';

import { queryClient } from './queries/query-client';
import { routeTree } from './routeTree.gen';
import { ErrorScreen } from './screens/error-screen';

import './global.css';

const router = createRouter({
  routeTree,
  context: { queryClient },
  // Loads a screen and its data when the user points at a link to it. Query decides whether the
  // data is still fresh.
  defaultPreload: 'intent',
  defaultPreloadStaleTime: 0,
  // Going back opens a screen where the user left it. The browser also tries, but too early for a
  // route that waits, such as for a login check.
  scrollRestoration: true,
  // Another parameter opens a new screen. Otherwise `/notes/2` would keep the draft of `/notes/1`.
  defaultRemountDeps: ({ params }) => params,
  // A new page also gets the current files when a deployment has replaced the old ones.
  defaultErrorComponent: () => (
    <ErrorScreen
      onRetry={() => {
        window.location.reload();
      }}
    />
  ),
});

// Checks the addresses, parameters, and search values of every link against src/routes.
declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}

const root = document.querySelector('#root');
if (root === null) {
  throw new Error('index.html has no #root element.');
}
createRoot(root).render(
  <StrictMode>
    <I18nProvider locale={document.documentElement.lang}>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </I18nProvider>
  </StrictMode>,
);
