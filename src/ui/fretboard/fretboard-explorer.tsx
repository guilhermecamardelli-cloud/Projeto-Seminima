import { useId, useState } from 'react';
import type { InstrumentDefinition } from '../../core/instrument/index.ts';
import { chromaticInterval, type Interval } from '../../core/interval/index.ts';
import { formatDegree, formatNote } from '../../core/notation/index.ts';
import {
  noteToString,
  parseNote,
  respellForRoot,
  ROOT_NOTES,
  type Note,
} from '../../core/pitch/index.ts';
import { createScale, findInScale, SCALE_TYPES, type ScaleType } from '../../core/scale/index.ts';
import { t } from '../strings.ts';
import styles from './fretboard-explorer.module.css';
import { Fretboard, type NoteMark } from './fretboard.tsx';

const LABEL_MODES = ['name', 'degree', 'none'] as const;
type LabelMode = (typeof LABEL_MODES)[number];

/** Shows every note instead of a scale. */
const ALL_NOTES = 'all';
type ScaleChoice = ScaleType | typeof ALL_NOTES;
const SCALE_CHOICES: readonly ScaleChoice[] = [ALL_NOTES, ...SCALE_TYPES];

interface FretboardExplorerProps {
  readonly instruments: readonly InstrumentDefinition[];
  readonly initialInstrumentId: string;
}

/** The fretboard with its controls: instrument, root, scale and what to write on the notes. */
export function FretboardExplorer({ instruments, initialInstrumentId }: FretboardExplorerProps) {
  const [instrumentId, setInstrumentId] = useState(initialInstrumentId);
  const [labelMode, setLabelMode] = useState<LabelMode>('name');
  const [rootName, setRootName] = useState('C');
  const [scaleChoice, setScaleChoice] = useState<ScaleChoice>(ALL_NOTES);
  const id = useId();
  const root = parseNote(rootName);

  const instrument = instruments.find((candidate) => candidate.id === instrumentId);
  if (instrument === undefined) {
    throw new Error(`Unknown instrument: "${instrumentId}"`);
  }

  return (
    <section>
      <div className={styles.controls}>
        <div className={`${styles.field} ${styles.instrument}`}>
          <label htmlFor={`${id}-instrument`}>{t('instrument.label')}</label>
          <select
            id={`${id}-instrument`}
            value={instrumentId}
            onChange={(event) => setInstrumentId(event.target.value)}
          >
            {instruments.map((option) => (
              <option key={option.id} value={option.id}>
                {option.name}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.field}>
          <label htmlFor={`${id}-root`}>{t('root.label')}</label>
          <select
            id={`${id}-root`}
            value={rootName}
            onChange={(event) => setRootName(event.target.value)}
          >
            {ROOT_NOTES.map((note) => (
              <option key={noteToString(note)} value={noteToString(note)}>
                {formatNote(note)}
              </option>
            ))}
          </select>
        </div>

        <div className={`${styles.field} ${styles.scale}`}>
          <label htmlFor={`${id}-scale`}>{t('scale.label')}</label>
          <select
            id={`${id}-scale`}
            value={scaleChoice}
            onChange={(event) => setScaleChoice(event.target.value as ScaleChoice)}
          >
            {SCALE_CHOICES.map((choice) => (
              <option key={choice} value={choice}>
                {t(`scale.${choice}`)}
              </option>
            ))}
          </select>
        </div>

        <fieldset className={`${styles.field} ${styles.labels}`}>
          <legend>{t('labels.legend')}</legend>
          <div className={styles.segments}>
            {LABEL_MODES.map((mode) => (
              <label key={mode}>
                <input
                  type="radio"
                  name={`${id}-labels`}
                  checked={labelMode === mode}
                  onChange={() => setLabelMode(mode)}
                />
                <span>{t(`labels.${mode}`)}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      <Fretboard instrument={instrument} markFor={markFunction(root, scaleChoice, labelMode)} />
    </section>
  );
}

function markFunction(
  root: Note,
  scaleChoice: ScaleChoice,
  labelMode: LabelMode,
): (sound: Note) => NoteMark | undefined {
  if (scaleChoice === ALL_NOTES) {
    return (sound) => {
      // Without a scale there is nothing left to show: the neck stays empty.
      if (labelMode === 'none') return undefined;
      const interval = chromaticInterval(root, sound);
      const label = labelOf(respellForRoot(sound, root), interval, labelMode);
      return { label, role: isUnison(interval) ? 'root' : 'plain' };
    };
  }
  const scale = createScale(root, scaleChoice);
  return (sound) => {
    const found = findInScale(scale, sound);
    return (
      found && {
        label: labelOf(found.note, found.interval, labelMode),
        role: isUnison(found.interval) ? 'root' : 'scale',
      }
    );
  };
}

function labelOf(note: Note, interval: Interval, mode: LabelMode): string {
  switch (mode) {
    case 'name':
      return formatNote(note);
    case 'degree':
      return formatDegree(interval);
    case 'none':
      return '';
  }
}

function isUnison(interval: Interval): boolean {
  return interval.number === 1;
}
