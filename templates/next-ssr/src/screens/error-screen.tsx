import * as stylex from '@stylexjs/stylex';
import { Button } from 'react-aria-components';

import { classes, controls } from '@/features/common/styles';

const styles = stylex.create({
  page: { maxWidth: 640, marginInline: 'auto', padding: 24 },
});

/** Takes the place of a screen that broke while it was drawn. */
export function ErrorScreen({ onRetry }: { onRetry: () => void }) {
  return (
    <main {...stylex.props(styles.page)}>
      <p role="alert">Could not show this screen.</p>
      <Button onPress={onRetry} className={classes(controls.button)}>
        Try again
      </Button>
    </main>
  );
}
