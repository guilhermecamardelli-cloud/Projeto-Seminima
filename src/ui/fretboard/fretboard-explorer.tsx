import { useEffect, useId, useState } from 'react';
import type { AudioEngine } from '../../audio/index.ts';
import { firstPentatonicBox, type ScaleBox } from '../../core/fretboard/index.ts';
import {
  lowestPitch,
  type FretPosition,
  type InstrumentDefinition,
} from '../../core/instrument/index.ts';
import { chromaticInterval, type Interval } from '../../core/interval/index.ts';
import { formatDegree, formatNote, type NotationStyle } from '../../core/notation/index.ts';
import {
  noteToString,
  parseNote,
  respellForRoot,
  ROOT_NOTES,
  type Note,
} from '../../core/pitch/index.ts';
import {
  createScale,
  findInScale,
  relativeScale,
  scaleUpAndDown,
  SCALE_TYPES,
  type Scale,
  type ScaleType,
} from '../../core/scale/index.ts';
import { t } from '../strings.ts';
import styles from './fretboard-explorer.module.css';
import { Fretboard, type NoteMark } from './fretboard.tsx';
import { Segments } from './segments.tsx';
import { SoundBar } from './sound-bar.tsx';

const LABEL_MODES = ['name', 'degree', 'none'] as const;
type LabelMode = (typeof LABEL_MODES)[number];

/** Shows every note instead of a scale. */
const ALL_NOTES = 'all';
type ScaleChoice = ScaleType | typeof ALL_NOTES;
const SCALE_CHOICES: readonly ScaleChoice[] = [ALL_NOTES, ...SCALE_TYPES];

/** The whole neck, or only box 1 of the pentatonic. */
const REGIONS = ['neck', 'box'] as const;
type Region = (typeof REGIONS)[number];

interface FretboardExplorerProps {
  readonly instruments: readonly InstrumentDefinition[];
  readonly initialInstrumentId: string;
  readonly notation: NotationStyle;
  readonly audio: AudioEngine;
}

/** The fretboard with its controls: instrument, root, scale and what to write on the notes. */
export function FretboardExplorer(props: FretboardExplorerProps) {
  const { instruments, initialInstrumentId, notation, audio } = props;
  const [instrumentId, setInstrumentId] = useState(initialInstrumentId);
  const [labelMode, setLabelMode] = useState<LabelMode>('name');
  const [rootName, setRootName] = useState('C');
  const [scaleChoice, setScaleChoice] = useState<ScaleChoice>(ALL_NOTES);
  const [region, setRegion] = useState<Region>('neck');
  const id = useId();
  const root = parseNote(rootName);

  const instrument = instruments.find((candidate) => candidate.id === instrumentId);
  if (instrument === undefined) {
    throw new Error(`Unknown instrument: "${instrumentId}"`);
  }

  const scale = scaleChoice === ALL_NOTES ? undefined : createScale(root, scaleChoice);
  const box = scale && firstPentatonicBox(instrument, scale);
  const shownBox = region === 'box' ? box : undefined;

  // What is playing no longer matches the neck when one of these changes.
  useEffect(() => () => audio.stop(), [audio, instrumentId, rootName, scaleChoice, region]);

  const labelOf: LabelFunction = (note, interval) => {
    switch (labelMode) {
      case 'name':
        return formatNote(note, notation);
      case 'degree':
        return formatDegree(interval);
      case 'none':
        return '';
    }
  };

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
                {formatNote(note, notation)}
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

        <Segments
          className={styles.labels}
          legend={t('labels.legend')}
          options={LABEL_MODES}
          textOf={(mode) => t(`labels.${mode}`)}
          value={labelMode}
          onChange={setLabelMode}
        />
      </div>

      {scale && box && (
        <div className={styles.region}>
          <Segments
            legend={t('region.legend')}
            options={REGIONS}
            textOf={(option) => t(`region.${option}`)}
            value={region}
            onChange={setRegion}
          />
          <p className={styles.hint} aria-live="polite">
            {shownBox && describeBox(shownBox, scale, notation)}
          </p>
        </div>
      )}

      <Fretboard
        instrument={instrument}
        markFor={markFunction(root, scale, shownBox, labelOf)}
        centerFret={shownBox && (shownBox.firstFret + shownBox.lastFret) / 2}
        onPlay={(pitch) => audio.playTogether([pitch])}
      />

      <SoundBar
        audio={audio}
        scalePitches={scale && scaleUpAndDown(scale, lowestPitch(instrument, shownBox?.firstFret))}
      />
    </section>
  );
}

/** What to write on a note. Empty shows the position without giving the answer. */
type LabelFunction = (note: Note, interval: Interval) => string;

function markFunction(
  root: Note,
  scale: Scale | undefined,
  box: ScaleBox | undefined,
  labelOf: LabelFunction,
): (sound: Note, position: FretPosition) => NoteMark | undefined {
  if (scale === undefined) {
    return (sound) => {
      const interval = chromaticInterval(root, sound);
      const label = labelOf(respellForRoot(sound, root), interval);
      // Without a scale and without labels there is nothing to show: the neck stays empty.
      if (label === '') return undefined;
      return { label, role: isUnison(interval) ? 'root' : 'plain' };
    };
  }
  return (sound, position) => {
    if (box && !isInBox(box, position)) return undefined;
    const found = findInScale(scale, sound);
    return (
      found && {
        label: labelOf(found.note, found.interval),
        role: isUnison(found.interval) ? 'root' : 'scale',
      }
    );
  };
}

function isInBox(box: ScaleBox, { string, fret }: FretPosition): boolean {
  return box.positions.some((position) => position.string === string && position.fret === fret);
}

function describeBox(box: ScaleBox, scale: Scale, notation: NotationStyle): string {
  const frets = t('box.frets', { first: box.firstFret, last: box.lastFret });
  const relative = relativeScale(scale);
  if (relative === undefined) return frets;
  const key = relative.type === 'major-pentatonic' ? 'box.sameAsMajor' : 'box.sameAsMinor';
  return `${frets} ${t(key, { root: formatNote(relative.root, notation) })}`;
}

function isUnison(interval: Interval): boolean {
  return interval.number === 1;
}
