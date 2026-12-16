import { useEffect, useId, useState } from 'react';
import type { AudioEngine } from '../../audio/index.ts';
import { CHORD_TYPES, createChord, type ChordType } from '../../core/chord/index.ts';
import {
  cagedVoicings,
  isCagedChordType,
  pentatonicBoxes,
  type CagedForm,
  freeNotesOn,
  isMarked,
  mutedStrings,
  sharesString,
  toggleNote,
  voicingNotes,
  type ChordVoicing,
  type FreeNote,
  type FreeNotes,
  type ScaleBox,
  type VoicingNote,
} from '../../core/fretboard/index.ts';
import {
  lowestPitch,
  type FretPosition,
  type InstrumentDefinition,
  type KeyboardDefinition,
} from '../../core/instrument/index.ts';
import { chromaticInterval, type Interval } from '../../core/interval/index.ts';
import {
  formatChord,
  formatDegree,
  formatNote,
  type NotationStyle,
} from '../../core/notation/index.ts';
import {
  noteToString,
  parseNote,
  respellForRoot,
  ROOT_NOTES,
  type Note,
  type Pitch,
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
import type { NoteSequence } from '../../core/sequence/index.ts';
import { t } from '../strings.ts';
import styles from './fretboard-explorer.module.css';
import { Fretboard, type NoteMark } from './fretboard.tsx';
import { Segments } from './segments.tsx';
import type { SequenceLibrary } from './saved-sequences.tsx';
import type { CreateScoreRenderer } from '../score/score-renderer.ts';
import type { Theme } from '../theme/theme.ts';
import { SequencePanel } from './sequence-panel.tsx';
import { SoundBar, type Sound } from './sound-bar.tsx';

/** The finger is only written on a chord. */
const LABEL_MODES = ['name', 'degree', 'finger', 'none'] as const;
type LabelMode = (typeof LABEL_MODES)[number];
const SCALE_LABEL_MODES: readonly LabelMode[] = LABEL_MODES.filter((mode) => mode !== 'finger');

/** A scale over the whole neck, one way to play a chord (US-303) or notes of the user's own (US-309). */
const SHOW_OPTIONS = ['scale', 'chord', 'free'] as const;
type Show = (typeof SHOW_OPTIONS)[number];

/** Shows every note instead of a scale. */
const ALL_NOTES = 'all';
type ScaleChoice = ScaleType | typeof ALL_NOTES;
const SCALE_CHOICES: readonly ScaleChoice[] = [ALL_NOTES, ...SCALE_TYPES];

/** The whole neck, or one of the five boxes of the pentatonic (US-304). */
const REGIONS = ['neck', 'box-1', 'box-2', 'box-3', 'box-4', 'box-5'] as const;
type Region = (typeof REGIONS)[number];

/** The chosen voicing, or a form of the CAGED system (US-304). */
type ChordForm = 'voicing' | CagedForm;

interface FretboardExplorerProps {
  readonly instruments: readonly InstrumentDefinition[];
  readonly voicings: readonly ChordVoicing[];
  readonly initialInstrumentId: string;
  /** The keyboards (US-204), only for the choice: choosing one shows the KeyboardExplorer. */
  readonly keyboards?: readonly KeyboardDefinition[] | undefined;
  /** Told when the user picks another instrument, so that Practice uses the same. */
  readonly onInstrumentChange?: ((id: string) => void) | undefined;
  readonly notation: NotationStyle;
  readonly audio: AudioEngine;
  readonly volume: number;
  readonly onVolumeChange: (volume: number) => void;
  /** The sequences saved in the progress (US-311). */
  readonly library: SequenceLibrary;
  /** Draws a sequence as tablature (US-701). */
  readonly createScore: CreateScoreRenderer;
  /** The look, for the colors of the tablature (#84). */
  readonly theme: Theme;
}

/**
 * The fretboard with its controls: instrument, root, a scale or a chord, and what to write
 * on the notes. Or no choice at all: the user marks notes and hears them.
 */
export function FretboardExplorer(props: FretboardExplorerProps) {
  const { instruments, voicings, initialInstrumentId, onInstrumentChange, notation, audio } = props;
  const { volume, onVolumeChange, library, createScore, theme } = props;
  const [instrumentId, setInstrumentId] = useState(initialInstrumentId);
  const [show, setShow] = useState<Show>('scale');
  const [chosenLabelMode, setLabelMode] = useState<LabelMode>('name');
  const [chordType, setChordType] = useState<ChordType>('major');
  const [rootName, setRootName] = useState('C');
  const [scaleChoice, setScaleChoice] = useState<ScaleChoice>(ALL_NOTES);
  const [region, setRegion] = useState<Region>('neck');
  const [chordForm, setChordForm] = useState<ChordForm>('voicing');
  const [freeNotes, setFreeNotes] = useState<FreeNotes>([]);
  const [sequence, setSequence] = useState<NoteSequence>([]);
  const [playingStep, setPlayingStep] = useState<number | undefined>(undefined);
  const id = useId();
  const root = parseNote(rootName);

  const instrument = instruments.find((candidate) => candidate.id === instrumentId);
  if (instrument === undefined) {
    throw new Error(`Unknown instrument: "${instrumentId}"`);
  }

  const isChord = show === 'chord';
  const isFree = show === 'free';
  const labelModes: readonly LabelMode[] = isChord ? LABEL_MODES : SCALE_LABEL_MODES;
  const labelMode = labelModes.includes(chosenLabelMode) ? chosenLabelMode : 'name';

  const scale =
    show !== 'scale' || scaleChoice === ALL_NOTES ? undefined : createScale(root, scaleChoice);
  const boxes = scale ? pentatonicBoxes(instrument, scale) : [];
  const regions = REGIONS.slice(0, boxes.length + 1);
  const shownBox = region === 'neck' ? undefined : boxes[Number(region.slice(4)) - 1];

  const chord = isChord ? createChord(root, chordType) : undefined;
  const caged =
    chord && isCagedChordType(chordType)
      ? cagedVoicings(voicings, instrument, root, chordType)
      : [];
  const shownForm = caged.find(({ form }) => form === chordForm);
  const voicing =
    shownForm?.voicing ??
    (chord &&
      voicings.find(
        (candidate) =>
          candidate.instruments.includes(instrument.id) &&
          candidate.chord.type === chordType &&
          noteToString(candidate.chord.root) === rootName,
      ));
  const chordNotes = voicing && voicingNotes(instrument, voicing);

  const marked = freeNotesOn(instrument, freeNotes);
  // While a sequence plays, the neck shows its step instead of the marks, which wait.
  const shownStep = playingStep === undefined ? undefined : sequence[playingStep];

  function play(pitch: Pitch, position: FretPosition) {
    // Taking a mark away makes no sound, and silences what had that note in it.
    if (isFree && isMarked(freeNotes, position)) audio.stop();
    else audio.playTogether([pitch]);
    if (isFree) setFreeNotes((notes) => toggleNote(notes, position));
  }

  // What is playing no longer matches the neck when one of these changes.
  useEffect(
    () => () => audio.stop(),
    [audio, instrumentId, rootName, scaleChoice, region, show, chordType],
  );

  const labelOf: LabelFunction = (note, interval) => {
    switch (labelMode) {
      case 'name':
        return formatNote(note, notation);
      case 'degree':
        return formatDegree(interval);
      case 'finger':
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
            onChange={(event) => {
              setInstrumentId(event.target.value);
              onInstrumentChange?.(event.target.value);
            }}
          >
            {[...instruments, ...(props.keyboards ?? [])].map((option) => (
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

        {!isFree && (
          <>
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
            )}

            <Segments
              className={styles.labels}
              legend={t('labels.legend')}
              options={labelModes}
              textOf={(mode) => t(`labels.${mode}`)}
              value={labelMode}
              onChange={setLabelMode}
            />
          </>
        )}
      </div>

      {isFree && <p className={styles.neckHint}>{t('free.hint')}</p>}

      {scale && boxes.length > 0 && (
        <div className={styles.region}>
          <Segments
            legend={t('region.legend')}
            options={regions}
            textOf={(option) =>
              option === 'neck' ? t('region.neck') : t('region.box', { number: option.slice(4) })
            }
            value={shownBox ? region : 'neck'}
            onChange={setRegion}
          />
          <p className={styles.hint} aria-live="polite">
            {shownBox && describeBox(shownBox, scale, notation)}
          </p>
        </div>
      )}

      {caged.length > 0 && (
        <div className={styles.region}>
          <Segments
            legend={t('caged.legend')}
            options={['voicing', ...caged.map(({ form }) => form)] as ChordForm[]}
            textOf={(option) => (option === 'voicing' ? t('caged.voicing') : option)}
            value={shownForm ? chordForm : 'voicing'}
            onChange={setChordForm}
          />
          <p className={styles.hint} aria-live="polite">
            {shownForm &&
              t('caged.form', {
                form: shownForm.form,
                open: chordType === 'minor' ? `${shownForm.form}m` : shownForm.form,
                first: shownForm.firstFret,
                last: shownForm.lastFret,
              })}
          </p>
        </div>
      )}

      {chord && (
        <p className={styles.neckHint} aria-live="polite">
          {t(
            chordNotes
              ? voicing && mutedStrings(voicing).length > 0
                ? 'chord.muted'
                : 'chord.shown'
              : 'chord.none',
            {
              chord: formatChord(chord, notation),
            },
          )}
        </p>
      )}

      <Fretboard
        instrument={instrument}
        markFor={
          isFree
            ? freeMarkFunction(shownStep?.notes ?? freeNotes, notation)
            : isChord
              ? chordMarkFunction(chordNotes ?? [], labelMode, labelOf)
              : markFunction(root, scale, shownBox, labelOf)
        }
        centerFret={centerOf(shownBox, chordNotes)}
        mutedStrings={voicing && mutedStrings(voicing)}
        onPlay={play}
      />

      <SoundBar
        audio={audio}
        volume={volume}
        onVolumeChange={onVolumeChange}
        sounds={
          isFree
            ? freeSounds(marked)
            : [isChord ? chordSound(chordNotes) : scaleSound(instrument, scale, shownBox)]
        }
      >
        {isFree && (
          <button
            type="button"
            className={styles.clear}
            disabled={marked.length === 0}
            onClick={() => {
              audio.stop();
              setFreeNotes([]);
            }}
          >
            {t('free.clear')}
          </button>
        )}
      </SoundBar>

      {isFree && (
        <div className={styles.freeNotes} aria-live="polite">
          {marked.length > 0 && (
            <p>
              {t('free.marked', {
                notes: marked.map(({ pitch }) => formatNote(pitch.note, notation)).join(', '),
              })}
            </p>
          )}
          {sharesString(marked.map(({ position }) => position)) && <p>{t('free.sameString')}</p>}
        </div>
      )}

      {/* Hidden, not taken away: the tempo and the other choices stay while the user looks around. */}
      <div hidden={!isFree}>
        <SequencePanel
          instrument={instrument}
          notation={notation}
          audio={audio}
          sequence={sequence}
          onSequenceChange={setSequence}
          marks={freeNotes}
          onMarksChange={setFreeNotes}
          onPlayingStep={setPlayingStep}
          library={library}
          createScore={createScore}
          theme={theme}
        />
      </div>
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

function chordMarkFunction(
  notes: readonly VoicingNote[],
  labelMode: LabelMode,
  labelOf: LabelFunction,
): (sound: Note, position: FretPosition) => NoteMark | undefined {
  return (_sound, { string, fret }) => {
    const found = notes.find(
      ({ position }) => position.string === string && position.fret === fret,
    );
    if (found === undefined) return undefined;
    const label =
      labelMode === 'finger' ? String(found.finger ?? '') : labelOf(found.note, found.interval);
    return { label, role: isUnison(found.interval) ? 'root' : 'chord' };
  };
}

/** Every name in view, and the notes of the user on top (decision 47). */
function freeMarkFunction(
  notes: FreeNotes,
  notation: NotationStyle,
): (sound: Note, position: FretPosition) => NoteMark {
  return (sound, position) => ({
    label: formatNote(sound, notation),
    role: isMarked(notes, position) ? 'marked' : 'unmarked',
  });
}

function centerOf(
  box: ScaleBox | undefined,
  chordNotes: readonly VoicingNote[] | undefined,
): number | undefined {
  if (box) return (box.firstFret + box.lastFret) / 2;
  if (chordNotes === undefined || chordNotes.length === 0) return undefined;
  const frets = chordNotes.map(({ position }) => position.fret);
  return (Math.min(...frets) + Math.max(...frets)) / 2;
}

function chordSound(notes: readonly VoicingNote[] | undefined): Sound {
  const pitches = notes?.map(({ pitch }) => pitch) ?? [];
  return { text: t('sound.playChord'), order: 'together', pitches };
}

function scaleSound(
  instrument: InstrumentDefinition,
  scale: Scale | undefined,
  box: ScaleBox | undefined,
): Sound {
  const pitches = scale ? scaleUpAndDown(scale, lowestPitch(instrument, box?.firstFret)) : [];
  return { text: t('sound.playScale'), order: 'one-by-one', pitches };
}

function freeSounds(notes: readonly FreeNote[]): readonly Sound[] {
  const pitches = notes.map(({ pitch }) => pitch);
  return [
    { text: t('sound.playTogether'), order: 'together', pitches },
    { text: t('sound.playOneByOne'), order: 'one-by-one', pitches },
  ];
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
