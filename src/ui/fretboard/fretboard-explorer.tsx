import { useId, useState } from 'react';
import type { InstrumentDefinition } from '../../core/instrument/index.ts';
import { chromaticInterval } from '../../core/interval/index.ts';
import { formatDegree, formatNote } from '../../core/notation/index.ts';
import { chromaticNotes, noteToString, parseNote, type Note } from '../../core/pitch/index.ts';
import { t } from '../strings.ts';
import styles from './fretboard-explorer.module.css';
import { Fretboard } from './fretboard.tsx';

const LABEL_MODES = ['name', 'degree', 'none'] as const;
type LabelMode = (typeof LABEL_MODES)[number];

interface FretboardExplorerProps {
  readonly instruments: readonly InstrumentDefinition[];
  readonly initialInstrumentId: string;
}

/** The fretboard with its controls: instrument, what to write on the notes, and the root. */
export function FretboardExplorer({ instruments, initialInstrumentId }: FretboardExplorerProps) {
  const [instrumentId, setInstrumentId] = useState(initialInstrumentId);
  const [labelMode, setLabelMode] = useState<LabelMode>('name');
  const [rootName, setRootName] = useState('C');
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

        <div className={styles.field}>
          <label htmlFor={`${id}-root`}>{t('root.label')}</label>
          <select
            id={`${id}-root`}
            value={rootName}
            onChange={(event) => setRootName(event.target.value)}
          >
            {chromaticNotes().map((note) => (
              <option key={noteToString(note)} value={noteToString(note)}>
                {formatNote(note)}
              </option>
            ))}
          </select>
        </div>
      </div>

      <Fretboard instrument={instrument} labelFor={labelFunction(labelMode, root)} root={root} />
    </section>
  );
}

function labelFunction(mode: LabelMode, root: Note): ((note: Note) => string) | undefined {
  switch (mode) {
    case 'name':
      return formatNote;
    case 'degree':
      return (note) => formatDegree(chromaticInterval(root, note));
    case 'none':
      return undefined;
  }
}
