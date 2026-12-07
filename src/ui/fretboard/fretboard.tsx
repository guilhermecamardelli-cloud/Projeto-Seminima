import type { CSSProperties } from 'react';
import { pitchAt, type InstrumentDefinition } from '../../core/instrument/index.ts';
import { areEnharmonic, SEMITONES_PER_OCTAVE, type Note } from '../../core/pitch/index.ts';
import { t } from '../strings.ts';
import styles from './fretboard.module.css';

interface FretboardProps {
  readonly instrument: InstrumentDefinition;
  /** What to write on each note. Without it the neck is shown empty. */
  readonly labelFor?: ((note: Note) => string) | undefined;
  /** Stands out wherever it sounds, whatever the spelling. */
  readonly root: Note;
}

/**
 * The neck as a table, strings by frets, so that screen readers can walk through it.
 * String 1 is on top, as in tablature. It scrolls sideways when it does not fit.
 */
export function Fretboard({ instrument, labelFor, root }: FretboardProps) {
  const frets = Array.from({ length: instrument.frets + 1 }, (_, fret) => fret);
  const caption = `${t('fretboard.caption')} ${instrument.name}`;

  return (
    // Focusable so that the keyboard can scroll it.
    <div className={styles.scroller} role="region" aria-label={caption} tabIndex={0}>
      <table className={styles.fretboard}>
        <caption className="visually-hidden">{caption}</caption>
        <thead>
          <tr>
            <td className={styles.corner} />
            {frets.map((fret) => {
              const isMarker = instrument.markers.includes(fret);
              return (
                <th
                  key={fret}
                  scope="col"
                  className={isMarker ? styles.markerFret : undefined}
                  style={{ '--fret': fret } as CSSProperties}
                >
                  <span className="visually-hidden">{t('fretboard.fret')}</span> {fret}
                  {isMarker && (
                    <>
                      {' '}
                      <span className="visually-hidden">{t('fretboard.marker')}</span>
                    </>
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {instrument.strings.map((string) => (
            <tr key={string.index} style={{ '--string': string.index } as CSSProperties}>
              <th scope="row">
                <span className="visually-hidden">{t('fretboard.string')}</span> {string.index}
              </th>
              {frets.map((fret) => {
                const { note } = pitchAt(instrument, { string: string.index, fret });
                return (
                  <td key={fret} className={cellClass(instrument, fret)}>
                    {hasInlayBelow(instrument, string.index, fret) && (
                      <span className={styles.inlay} aria-hidden="true" />
                    )}
                    {labelFor && (
                      <NoteLabel text={labelFor(note)} isRoot={areEnharmonic(note, root)} />
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function cellClass(instrument: InstrumentDefinition, fret: number): string | undefined {
  if (fret === 0) return styles.open;
  return instrument.markers.includes(fret) ? styles.markerCell : undefined;
}

interface NoteLabelProps {
  readonly text: string;
  readonly isRoot: boolean;
}

/** Labels with ♯ or ♭ look different from the others, to tell them apart at a glance. */
function NoteLabel({ text, isRoot }: NoteLabelProps) {
  const kind = /[♯♭]/.test(text) ? styles.altered : styles.natural;
  return (
    <span className={`${styles.note} ${isRoot ? styles.root : kind}`}>
      {text}
      {isRoot && (
        <>
          {' '}
          <span className="visually-hidden">({t('root.label')})</span>
        </>
      )}
    </span>
  );
}

/** One dot in the middle of the neck, or two at the octave, drawn between two strings. */
function hasInlayBelow(instrument: InstrumentDefinition, string: number, fret: number): boolean {
  if (!instrument.markers.includes(fret)) return false;
  const distance = Math.abs(string - Math.floor(instrument.strings.length / 2));
  return fret % SEMITONES_PER_OCTAVE === 0 ? distance === 1 : distance === 0;
}
