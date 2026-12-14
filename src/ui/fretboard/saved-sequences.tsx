import { useId, useState, type FormEvent } from 'react';
import { sameSequence, type NoteSequence } from '../../core/sequence/index.ts';
import { MAX_SEQUENCE_NAME, sequenceName, type SavedSequence } from '../../progress/index.ts';
import { t } from '../strings.ts';
import styles from './sequence-panel.module.css';

/** The sequences kept in the progress, and the changes to them. The App saves them. */
export interface SequenceLibrary {
  readonly saved: readonly SavedSequence[];
  readonly save: (name: string, steps: NoteSequence) => string;
  readonly replace: (id: string, steps: NoteSequence) => void;
  readonly rename: (id: string, name: string) => void;
  readonly remove: (id: string) => void;
}

interface SavedSequencesProps {
  readonly library: SequenceLibrary;
  /** The steps being put together. */
  readonly sequence: NoteSequence;
  readonly onOpen: (steps: NoteSequence) => void;
}

/** Only one of these at a time, on one sequence. */
type Asking = { readonly kind: 'rename' | 'delete' | 'open'; readonly id: string };

/** Save the sequence with a name, and see, open, rename and delete the saved ones (US-311). */
export function SavedSequences({ library, sequence, onOpen }: SavedSequencesProps) {
  const { saved } = library;
  const [name, setName] = useState('');
  const [openId, setOpenId] = useState<string | undefined>(undefined);
  const [asking, setAsking] = useState<Asking | undefined>(undefined);
  const [newName, setNewName] = useState('');
  const id = useId();
  // Deleted, here or in another tab, it is not open any more.
  const open = saved.find((candidate) => candidate.id === openId);
  const hasSteps = sequence.length > 0;
  const validName = sequenceName(name);
  // Steps that are not in any saved sequence would be lost by opening another (US-312).
  const unsaved = hasSteps && !saved.some((item) => sameSequence(item.steps, sequence));

  function openSaved(target: SavedSequence) {
    setOpenId(target.id);
    setAsking(undefined);
    onOpen(target.steps);
  }

  function saveNew(event: FormEvent) {
    event.preventDefault();
    if (validName === undefined || !hasSteps) return;
    setOpenId(library.save(validName, sequence));
    setName('');
  }

  function rename(event: FormEvent, target: SavedSequence) {
    event.preventDefault();
    const checked = sequenceName(newName);
    if (checked === undefined) return;
    library.rename(target.id, checked);
    setAsking(undefined);
  }

  return (
    <section className={styles.library} aria-labelledby={`${id}-title`}>
      <h3 id={`${id}-title`} className={styles.subtitle}>
        {t('saved.title')}
      </h3>

      <form className={styles.row} onSubmit={saveNew}>
        <div className={`${styles.field} ${styles.grow}`}>
          <label htmlFor={`${id}-name`}>{t('saved.name')}</label>
          <input
            id={`${id}-name`}
            className={styles.text}
            value={name}
            maxLength={MAX_SEQUENCE_NAME}
            onChange={(event) => setName(event.target.value)}
          />
        </div>
        <button
          type="submit"
          className={styles.keep}
          disabled={validName === undefined || !hasSteps}
        >
          {t('saved.saveNew')}
        </button>
      </form>
      {!hasSteps && <p className={styles.empty}>{t('saved.noSteps')}</p>}

      {open && (
        <p className={styles.open}>
          <span>{t('saved.open', { name: open.name })}</span>
          <button
            type="button"
            className={styles.button}
            disabled={!hasSteps}
            onClick={() => library.replace(open.id, sequence)}
          >
            {t('saved.saveChanges')}
          </button>
        </p>
      )}

      {saved.length === 0 ? (
        <p className={styles.empty}>{t('saved.none')}</p>
      ) : (
        <ul className={styles.steps} aria-label={t('saved.list')}>
          {saved.map((item) => {
            const isAsked = asking?.id === item.id;
            return (
              <li key={item.id} className={styles.saved}>
                {isAsked && asking.kind === 'rename' ? (
                  <form className={styles.inline} onSubmit={(event) => rename(event, item)}>
                    <input
                      className={styles.text}
                      aria-label={t('saved.newName', { name: item.name })}
                      value={newName}
                      maxLength={MAX_SEQUENCE_NAME}
                      // The user just asked to rename it: the cursor goes there.
                      autoFocus
                      onChange={(event) => setNewName(event.target.value)}
                    />
                    <span className={styles.actions}>
                      <button
                        type="submit"
                        className={styles.button}
                        disabled={sequenceName(newName) === undefined}
                      >
                        {t('saved.saveName')}
                      </button>
                      <button
                        type="button"
                        className={styles.button}
                        onClick={() => setAsking(undefined)}
                      >
                        {t('sequence.cancel')}
                      </button>
                    </span>
                  </form>
                ) : isAsked && asking.kind === 'open' ? (
                  <div className={styles.inline} role="group" aria-label={item.name}>
                    <span className={styles.what}>
                      {t('saved.confirmOpen', { name: item.name })}
                    </span>
                    <span className={styles.actions}>
                      <button
                        type="button"
                        className={styles.danger}
                        onClick={() => openSaved(item)}
                      >
                        {t('saved.discardAndOpen')}
                      </button>
                      <button
                        type="button"
                        className={styles.button}
                        onClick={() => setAsking(undefined)}
                      >
                        {t('sequence.cancel')}
                      </button>
                    </span>
                  </div>
                ) : isAsked && asking.kind === 'delete' ? (
                  <div className={styles.inline} role="group" aria-label={item.name}>
                    <span className={styles.what}>
                      {t('saved.confirmDelete', { name: item.name })}
                    </span>
                    <span className={styles.actions}>
                      <button
                        type="button"
                        className={styles.danger}
                        onClick={() => {
                          library.remove(item.id);
                          setAsking(undefined);
                        }}
                      >
                        {t('saved.delete')}
                      </button>
                      <button
                        type="button"
                        className={styles.button}
                        onClick={() => setAsking(undefined)}
                      >
                        {t('sequence.cancel')}
                      </button>
                    </span>
                  </div>
                ) : (
                  <>
                    <span className={styles.what}>
                      <strong>{item.name}</strong>{' '}
                      <span className={styles.count}>
                        {t(item.steps.length === 1 ? 'saved.oneStep' : 'saved.steps', {
                          count: item.steps.length,
                        })}
                      </span>
                    </span>
                    <span className={styles.actions}>
                      <button
                        type="button"
                        className={styles.button}
                        aria-label={t('saved.openNamed', { name: item.name })}
                        onClick={() =>
                          unsaved ? setAsking({ kind: 'open', id: item.id }) : openSaved(item)
                        }
                      >
                        {t('saved.openButton')}
                      </button>
                      <button
                        type="button"
                        className={styles.button}
                        aria-label={t('saved.renameNamed', { name: item.name })}
                        onClick={() => {
                          setNewName(item.name);
                          setAsking({ kind: 'rename', id: item.id });
                        }}
                      >
                        {t('saved.rename')}
                      </button>
                      <button
                        type="button"
                        className={styles.button}
                        aria-label={t('saved.deleteNamed', { name: item.name })}
                        onClick={() => setAsking({ kind: 'delete', id: item.id })}
                      >
                        {t('saved.delete')}
                      </button>
                    </span>
                  </>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
