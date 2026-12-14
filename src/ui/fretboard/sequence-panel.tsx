import { useId, useState } from 'react';
import type { AudioEngine } from '../../audio/index.ts';
import { freeNotesOn, type FreeNotes } from '../../core/fretboard/index.ts';
import type { InstrumentDefinition } from '../../core/instrument/index.ts';
import { formatNote, type NotationStyle } from '../../core/notation/index.ts';
import { MAX_BPM, MIN_BPM, NOTE_VALUES, type NoteValue } from '../../core/rhythm/index.ts';
import {
  addStep,
  duplicateStep,
  isRest,
  moveStep,
  removeStep,
  replaceStep,
  timeSteps,
  type NoteSequence,
  type SequenceStep,
} from '../../core/sequence/index.ts';
import type { CreateScoreRenderer } from '../score/score-renderer.ts';
import type { Theme } from '../theme/theme.ts';
import { Tablature } from '../score/tablature.tsx';
import { t } from '../strings.ts';
import { SavedSequences, type SequenceLibrary } from './saved-sequences.tsx';
import styles from './sequence-panel.module.css';

const DEFAULT_BPM = 80;

interface SequencePanelProps {
  readonly instrument: InstrumentDefinition;
  readonly notation: NotationStyle;
  readonly audio: AudioEngine;
  /** Kept by the explorer, so that it stays while the user looks at a scale or a chord. */
  readonly sequence: NoteSequence;
  readonly onSequenceChange: (sequence: NoteSequence) => void;
  /** The notes marked on the neck: the next step, or the one being edited. */
  readonly marks: FreeNotes;
  readonly onMarksChange: (marks: FreeNotes) => void;
  /** The step that sounds, to show it on the neck; undefined when nothing plays. */
  readonly onPlayingStep: (index: number | undefined) => void;
  /** The saved sequences (US-311). */
  readonly library: SequenceLibrary;
  /** Draws the sequence as tablature (US-701). */
  readonly createScore: CreateScoreRenderer;
  readonly theme: Theme;
}

/**
 * Steps made of the marked notes (US-310): each with its figure, a rest when nothing is marked.
 * They play one after the other at a tempo, once or again and again, with clicks if wanted.
 */
export function SequencePanel(props: SequencePanelProps) {
  const { instrument, notation, audio, sequence, onSequenceChange } = props;
  const { marks, onMarksChange, onPlayingStep, library, createScore, theme } = props;
  const [value, setValue] = useState<NoteValue>('quarter');
  const [editing, setEditing] = useState<number | undefined>(undefined);
  const [bpm, setBpm] = useState(DEFAULT_BPM);
  // What the user types: "1" on the way to "120" is not a tempo yet.
  const [bpmText, setBpmText] = useState(String(DEFAULT_BPM));
  const [loop, setLoop] = useState(false);
  const [withClick, setWithClick] = useState(false);
  const [playing, setPlaying] = useState<number | undefined>(undefined);
  const id = useId();
  const isPlaying = playing !== undefined;

  /** A change to the steps ends what plays and what is edited: the numbers may move. */
  function change(next: NoteSequence) {
    if (isPlaying) audio.stop();
    setEditing(undefined);
    onSequenceChange(next);
  }

  function keep() {
    const step: SequenceStep = { notes: marks, value };
    if (isPlaying) audio.stop();
    onSequenceChange(
      editing === undefined ? addStep(sequence, step) : replaceStep(sequence, editing, step),
    );
    setEditing(undefined);
    onMarksChange([]);
  }

  function edit(index: number) {
    const step = sequence[index]!;
    if (isPlaying) audio.stop();
    setEditing(index);
    setValue(step.value);
    onMarksChange(step.notes);
  }

  function cancel() {
    setEditing(undefined);
    onMarksChange([]);
  }

  const showStep = (index: number | undefined) => {
    setPlaying(index);
    onPlayingStep(index);
  };

  async function play() {
    showStep(0);
    try {
      await audio.playSteps(timeSteps(instrument, sequence, bpm), {
        loop,
        metronome: withClick ? { bpm, timeSignature: '4/4', subdivision: 1 } : undefined,
        onStep: showStep,
      });
    } finally {
      showStep(undefined);
    }
  }

  const describe = (step: SequenceStep) => {
    const figure = t(`figure.${step.value}`);
    if (isRest(step)) return t('sequence.rest', { figure });
    const notes = freeNotesOn(instrument, step.notes)
      .map(({ pitch }) => formatNote(pitch.note, notation))
      .join(' + ');
    return t('sequence.notes', { notes, figure });
  };

  const keepText =
    editing !== undefined
      ? t('sequence.save', { number: editing + 1 })
      : marks.length === 0
        ? t('sequence.addRest')
        : t('sequence.add');

  const typeBpm = (text: string) => {
    setBpmText(text);
    const next = Number(text);
    if (Number.isInteger(next) && next >= MIN_BPM && next <= MAX_BPM) setBpm(next);
  };

  return (
    <section className={styles.panel} aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className={styles.title}>
        {t('sequence.title')}
      </h2>
      <p className={styles.hint}>{t('sequence.hint')}</p>

      <div className={styles.row}>
        <div className={styles.field}>
          <label htmlFor={`${id}-figure`}>{t('sequence.figure')}</label>
          <select
            id={`${id}-figure`}
            value={value}
            onChange={(event) => setValue(event.target.value as NoteValue)}
          >
            {NOTE_VALUES.map((option) => (
              <option key={option} value={option}>
                {t(`figure.${option}`)}
              </option>
            ))}
          </select>
        </div>
        <button type="button" className={styles.keep} onClick={keep}>
          {keepText}
        </button>
        {editing !== undefined && (
          <button type="button" className={styles.button} onClick={cancel}>
            {t('sequence.cancel')}
          </button>
        )}
      </div>

      {sequence.length === 0 ? (
        <p className={styles.empty}>{t('sequence.empty')}</p>
      ) : (
        <ol className={styles.steps} aria-label={t('sequence.steps')}>
          {sequence.map((step, index) => {
            const number = index + 1;
            return (
              <li
                // The steps have no id of their own: the place is what the user sees.
                key={index}
                className={styles.step}
                aria-current={playing === index ? 'step' : undefined}
                data-editing={editing === index || undefined}
              >
                <span className={styles.number}>{number}</span>
                <span className={styles.what}>{describe(step)}</span>
                <span className={styles.actions}>
                  <button
                    type="button"
                    className={styles.button}
                    aria-label={t('sequence.editStep', { number })}
                    onClick={() => edit(index)}
                  >
                    {t('sequence.edit')}
                  </button>
                  <button
                    type="button"
                    className={`${styles.button} ${styles.arrow}`}
                    aria-label={t('sequence.upStep', { number })}
                    disabled={index === 0}
                    onClick={() => change(moveStep(sequence, index, -1))}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className={`${styles.button} ${styles.arrow}`}
                    aria-label={t('sequence.downStep', { number })}
                    disabled={index === sequence.length - 1}
                    onClick={() => change(moveStep(sequence, index, 1))}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    className={styles.button}
                    aria-label={t('sequence.duplicateStep', { number })}
                    onClick={() => change(duplicateStep(sequence, index))}
                  >
                    {t('sequence.duplicate')}
                  </button>
                  <button
                    type="button"
                    className={styles.button}
                    aria-label={t('sequence.removeStep', { number })}
                    onClick={() => change(removeStep(sequence, index))}
                  >
                    {t('sequence.remove')}
                  </button>
                </span>
              </li>
            );
          })}
        </ol>
      )}

      {sequence.length > 0 && (
        <Tablature
          instrument={instrument}
          sequence={sequence}
          playingStep={playing}
          createRenderer={createScore}
          theme={theme}
        />
      )}

      <div className={styles.row}>
        <div className={styles.field}>
          <label htmlFor={`${id}-bpm`}>{t('sequence.bpm')}</label>
          <input
            id={`${id}-bpm`}
            className={styles.bpm}
            type="number"
            inputMode="numeric"
            min={MIN_BPM}
            max={MAX_BPM}
            value={bpmText}
            disabled={isPlaying}
            onChange={(event) => typeBpm(event.target.value)}
            onBlur={() => setBpmText(String(bpm))}
          />
        </div>
        <label className={styles.check}>
          <input
            type="checkbox"
            checked={loop}
            disabled={isPlaying}
            onChange={(event) => setLoop(event.target.checked)}
          />
          {t('sequence.loop')}
        </label>
        <label className={styles.check}>
          <input
            type="checkbox"
            checked={withClick}
            disabled={isPlaying}
            onChange={(event) => setWithClick(event.target.checked)}
          />
          {t('sequence.withClick')}
        </label>
        <button
          type="button"
          className={styles.play}
          disabled={sequence.length === 0}
          onClick={() => (isPlaying ? audio.stop() : void play())}
        >
          {t(isPlaying ? 'sequence.stop' : 'sequence.play')}
        </button>
      </div>

      <SavedSequences library={library} sequence={sequence} onOpen={change} />
    </section>
  );
}
