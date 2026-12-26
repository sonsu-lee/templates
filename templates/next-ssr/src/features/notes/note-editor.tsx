import * as stylex from '@stylexjs/stylex';
import {
  Button,
  Dialog,
  FieldError,
  Heading,
  Input,
  Label,
  Modal,
  ModalOverlay,
  TextField,
} from 'react-aria-components';

import { NOTE_TITLE_MAX, type NoteDraft } from '@/shared/notes';

import { classes, controls } from '../common/styles';

const styles = stylex.create({
  overlay: {
    position: 'fixed',
    inset: 0,
    display: 'grid',
    placeItems: 'center',
    padding: 16,
    backgroundColor: '#0008',
  },
  modal: {
    width: '100%',
    maxWidth: 480,
    maxHeight: '100%',
    overflow: 'auto',
    borderRadius: 16,
    backgroundColor: 'white',
  },
  dialog: { padding: 24, outline: 'none' },
  form: { display: 'grid', gap: 16 },
  // The last row is for the error, also while there is none. Leaving the input clears the error, and
  // the button below would move away from the pointer that is pressing it.
  field: { display: 'grid', gridTemplateRows: 'auto auto minmax(1.5em, auto)', gap: 4 },
  error: { margin: 0, color: 'firebrick' },
  actions: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 },
});

interface NoteEditorProps {
  isOpen: boolean;
  isSaving: boolean;
  draft: NoteDraft;
  error: string;
  onChange: (draft: NoteDraft) => void;
  onSubmit: () => void;
  onClose: () => void;
}

export function NoteEditor({
  isOpen,
  isSaving,
  draft,
  error,
  onChange,
  onSubmit,
  onClose,
}: NoteEditorProps) {
  return (
    <ModalOverlay
      isOpen={isOpen}
      isDismissable
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
      className={classes(styles.overlay)}
    >
      <Modal className={classes(styles.modal)}>
        <Dialog className={classes(styles.dialog)}>
          <Heading slot="title">New note</Heading>
          <form
            {...stylex.props(styles.form)}
            onSubmit={(event) => {
              event.preventDefault();
              onSubmit();
            }}
          >
            <TextField
              value={draft.title}
              onChange={(title) => {
                onChange({ title });
              }}
              maxLength={NOTE_TITLE_MAX}
              isRequired
              isReadOnly={isSaving}
              autoFocus
              className={classes(styles.field)}
            >
              <Label>Title</Label>
              <Input className={classes(controls.input)} />
              {/* Without this text the browser would answer in its own language. */}
              <FieldError className={classes(styles.error)}>Enter a title.</FieldError>
            </TextField>
            {error.length > 0 && (
              <p role="alert" {...stylex.props(styles.error)}>
                {error}
              </p>
            )}
            <div {...stylex.props(styles.actions)}>
              <Button slot="close" isDisabled={isSaving} className={classes(controls.button)}>
                Cancel
              </Button>
              <Button type="submit" isPending={isSaving} className={classes(controls.button)}>
                Save
              </Button>
            </div>
          </form>
        </Dialog>
      </Modal>
    </ModalOverlay>
  );
}
