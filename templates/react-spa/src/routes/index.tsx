import { createFileRoute } from '@tanstack/react-router';

import { notesQuery } from '@/queries/notes';
import { HomeScreen } from '@/screens/home-screen';

export const Route = createFileRoute('/')({
  // Asks for the notes while the code of the screen still loads. The screen shows the wait and the
  // error.
  loader: ({ context }) => {
    context.queryClient.query(notesQuery()).catch(() => undefined);
  },
  component: HomeScreen,
});
