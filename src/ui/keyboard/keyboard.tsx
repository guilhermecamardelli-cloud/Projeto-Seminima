import { keyboardKeys, type KeyboardDefinition } from '../../core/instrument/index.ts';
import styles from './keyboard.module.css';

/** What a marked key shows: its text, and whether it is the root. */
export interface KeyMark {
  readonly label: string;
  readonly root: boolean;
}

interface KeyboardProps {
  readonly keyboard: KeyboardDefinition;
  /** The marked keys, by MIDI number. */
  readonly marks: ReadonlyMap<number, KeyMark>;
  /** The accessible name of a key, such as "C4". */
  readonly nameOf: (midi: number) => string;
  readonly onPlay: (midi: number) => void;
}

/**
 * The keys of a keyboard (US-204), from the lowest to the highest, in a row that scrolls
 * sideways. The black keys sit over the white ones; marked keys show their label.
 */
export function Keyboard({ keyboard, marks, nameOf, onPlay }: KeyboardProps) {
  const keys = keyboardKeys(keyboard);
  // How many white keys come before each key, up to and including it: a black key sits on
  // the line between the last of them and the next.
  const whitesUpTo = keys.map((_, index) =>
    keys.slice(0, index + 1).reduce((count, { black }) => count + (black ? 0 : 1), 0),
  );
  return (
    <div className={styles.scroller}>
      <div
        className={styles.keys}
        style={{ width: `calc(var(--white-key) * ${keys.filter(({ black }) => !black).length})` }}
      >
        {keys.map(({ midi, black }, index) => {
          const whites = whitesUpTo[index] ?? 0;
          const mark = marks.get(midi);
          const name = nameOf(midi);
          return (
            <button
              key={midi}
              type="button"
              className={`${black ? styles.black : styles.white} ${mark ? styles.marked : ''} ${mark?.root ? styles.root : ''}`}
              style={
                black ? { left: `calc(var(--white-key) * ${whites} - var(--black-key) / 2)` } : {}
              }
              aria-label={mark && mark.label !== '' ? `${name}, ${mark.label}` : name}
              onClick={() => onPlay(midi)}
            >
              {mark && <span className={styles.label}>{mark.label}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
