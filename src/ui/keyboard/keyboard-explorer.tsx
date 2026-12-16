import { useEffect, useId, useState } from 'react';
import type { AudioEngine } from '../../audio/index.ts';
import { CHORD_TYPES, createChord, type ChordType } from '../../core/chord/index.ts';
import type { InstrumentDefinition, KeyboardDefinition } from '../../core/instrument/index.ts';
import { keyPitch } from '../../core/instrument/index.ts';
import { intervalBetweenNotes } from '../../core/interval/index.ts';
import { formatDegree, formatNote, type NotationStyle } from '../../core/notation/index.ts';
import {
  noteToString,
  parseNote,
  pitchClassOf,
  pitchToMidi,
  pitchToString,
  ROOT_NOTES,
  SEMITONES_PER_OCTAVE,
  type Note,
} from '../../core/pitch/index.ts';
import { createScale, SCALE_TYPES, type ScaleType } from '../../core/scale/index.ts';
import styles from '../fretboard/fretboard-explorer.module.css';
import { Segments } from '../fretboard/segments.tsx';
import { t } from '../strings.ts';
import { Keyboard, type KeyMark } from './keyboard.tsx';

const SHOW_OPTIONS = ['scale', 'chord'] as const;
type Show = (typeof SHOW_OPTIONS)[number];
const LABEL_MODES = ['name', 'degree', 'none'] as const;
type LabelMode = (typeof LABEL_MODES)[number];

interface KeyboardExplorerProps {
  /** Every instrument, for the choice: the fretted ones and the keyboards. */
  readonly instruments: readonly InstrumentDefinition[];
  readonly keyboards: readonly KeyboardDefinition[];
  readonly keyboardId: string;
  readonly onInstrumentChange: (id: string) => void;
  readonly notation: NotationStyle;
  readonly audio: AudioEngine;
}

/**
 * The Explore tab on a keyboard (US-204): a scale or a chord on the keys, with the names or
 * the degrees. Pressing a key plays it. What belongs to strings (boxes, CAGED, voicings,
 * sequences on the neck) is not here.
 */
export function KeyboardExplorer(props: KeyboardExplorerProps) {
  const { instruments, keyboards, keyboardId, onInstrumentChange, notation, audio } = props;
  const [show, setShow] = useState<Show>('scale');
  const [rootName, setRootName] = useState('C');
  const [scaleType, setScaleType] = useState<ScaleType>('major');
  const [chordType, setChordType] = useState<ChordType>('major');
  const [labelMode, setLabelMode] = useState<LabelMode>('name');
  const id = useId();
  const keyboard = keyboards.find((candidate) => candidate.id === keyboardId) ?? keyboards[0];

  // What is playing no longer matches the keys when one of these changes.
  useEffect(() => () => audio.stop(), [audio, keyboardId, show, rootName, scaleType, chordType]);
  if (keyboard === undefined) return null;

  const root = parseNote(rootName);
  const isChord = show === 'chord';
  const notes: readonly Note[] = isChord
    ? createChord(root, chordType).notes
    : createScale(root, scaleType).notes;
  const byClass = new Map(notes.map((note) => [pitchClassOf(note), note]));

  const marks = new Map<number, KeyMark>();
  const low = pitchToMidi(keyboard.lowest);
  const high = pitchToMidi(keyboard.highest);
  for (let midi = low; midi <= high; midi += 1) {
    const note = byClass.get(midi % SEMITONES_PER_OCTAVE);
    if (note === undefined) continue;
    const label =
      labelMode === 'name'
        ? formatNote(note, notation)
        : labelMode === 'degree'
          ? formatDegree(intervalBetweenNotes(root, note))
          : '';
    marks.set(midi, { label, root: pitchClassOf(note) === pitchClassOf(root) });
  }

  return (
    <section>
      <div className={styles.controls}>
        <div className={`${styles.field} ${styles.instrument}`}>
          <label htmlFor={`${id}-instrument`}>{t('instrument.label')}</label>
          <select
            id={`${id}-instrument`}
            value={keyboard.id}
            onChange={(event) => onInstrumentChange(event.target.value)}
          >
            {[...instruments, ...keyboards].map((option) => (
              <option key={option.id} value={option.id}>
                {option.name}
              </option>
            ))}
          </select>
        </div>

        <Segments
          className={styles.show}
          legend={t('show.legend')}
          options={SHOW_OPTIONS}
          textOf={(option) => t(`show.${option}`)}
          value={show}
          onChange={setShow}
        />

        <div className={styles.field}>
          <label htmlFor={`${id}-root`}>{t(isChord ? 'chordRoot.label' : 'root.label')}</label>
          <select
            id={`${id}-root`}
            value={rootName}
            onChange={(event) => setRootName(event.target.value)}
          >
            {ROOT_NOTES.map((note) => (
              <option key={noteToString(note)} value={noteToString(note)}>
                {formatNote(note, notation)}
              </option>
            ))}
          </select>
        </div>

        {isChord ? (
          <div className={`${styles.field} ${styles.scale}`}>
            <label htmlFor={`${id}-chord`}>{t('chord.label')}</label>
            <select
              id={`${id}-chord`}
              value={chordType}
              onChange={(event) => setChordType(event.target.value as ChordType)}
            >
              {CHORD_TYPES.map((type) => (
                <option key={type} value={type}>
                  {t(`chord.${type}`)}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <div className={`${styles.field} ${styles.scale}`}>
            <label htmlFor={`${id}-scale`}>{t('scale.label')}</label>
            <select
              id={`${id}-scale`}
              value={scaleType}
              onChange={(event) => setScaleType(event.target.value as ScaleType)}
            >
              {SCALE_TYPES.map((type) => (
                <option key={type} value={type}>
                  {t(`scale.${type}`)}
                </option>
              ))}
            </select>
          </div>
        )}

        <Segments
          className={styles.labels}
          legend={t('labels.legend')}
          options={LABEL_MODES}
          textOf={(mode) => t(`labels.${mode}`)}
          value={labelMode}
          onChange={setLabelMode}
        />
      </div>

      <p className={styles.neckHint}>{t('keyboard.hint')}</p>
      <Keyboard
        keyboard={keyboard}
        marks={marks}
        nameOf={(midi) => pitchToString(keyPitch(midi))}
        onPlay={(midi) => audio.playTogether([keyPitch(midi)])}
      />
    </section>
  );
}
