import { useState } from 'react';
import type { AudioEngine } from '../../audio/index.ts';
import { createChord, type Chord } from '../../core/chord/index.ts';
import {
  mutedStrings,
  voicingNotes,
  type ChordVoicing,
  type VoicingNote,
} from '../../core/fretboard/index.ts';
import { oneFourFive } from '../../core/harmony/index.ts';
import type { InstrumentDefinition } from '../../core/instrument/index.ts';
import {
  formatChord,
  formatDegree,
  formatNote,
  type NotationStyle,
} from '../../core/notation/index.ts';
import { noteToString } from '../../core/pitch/index.ts';
import type { Visualization } from '../../lessons/lessons.ts';
import { Segments } from '../fretboard/segments.tsx';
import { t } from '../strings.ts';
import { LessonNeck, type Drawing } from './lesson-neck.tsx';
import styles from './lessons.module.css';

export type ChordsVisualization = Extract<Visualization, { type: 'chords' | 'progression' }>;

interface LessonChordsProps {
  readonly visualization: ChordsVisualization;
  readonly instrument: InstrumentDefinition;
  readonly voicings: readonly ChordVoicing[];
  readonly notation: NotationStyle;
  readonly audio: AudioEngine;
}

/** A chord to choose, and what its button says. */
interface Choice {
  readonly chord: Chord;
  readonly text: string;
}

/**
 * The voicings of one or more chords, one at a time. Choosing a chord also plays it, so that a
 * progression can be heard chord by chord.
 */
export function LessonChords(props: LessonChordsProps) {
  const { visualization, instrument, voicings, notation, audio } = props;
  const [chosen, setChosen] = useState(0);
  const isProgression = visualization.type === 'progression';
  const choices = choicesOf(visualization, notation);
  const { chord } = choices[chosen]!;
  const voicing = findVoicing(chord);

  function findVoicing({ root, type }: Chord): ChordVoicing | undefined {
    return voicings.find(
      (candidate) =>
        candidate.instruments.includes(instrument.id) &&
        candidate.chord.type === type &&
        noteToString(candidate.chord.root) === noteToString(root),
    );
  }

  function choose(index: number) {
    setChosen(index);
    const next = findVoicing(choices[index]!.chord);
    if (next) audio.playTogether(voicingNotes(instrument, next).map(({ pitch }) => pitch));
    else audio.stop();
  }

  return (
    <div className={styles.visual}>
      {choices.length > 1 && (
        <Segments
          className={styles.chords}
          legend={t(isProgression ? 'lesson.progression' : 'lesson.chords')}
          options={choices.map((_, index) => String(index))}
          textOf={(index) => choices[Number(index)]!.text}
          value={String(chosen)}
          onChange={(index) => choose(Number(index))}
        />
      )}
      {voicing ? (
        <LessonNeck
          drawing={drawVoicing(instrument, voicing, labelOf)}
          instrument={instrument}
          audio={audio}
        />
      ) : (
        <p className={styles.missing}>{t('chord.none', { chord: formatChord(chord, notation) })}</p>
      )}
    </div>
  );

  function labelOf({ note, interval, finger }: VoicingNote): string {
    switch (isProgression ? 'name' : visualization.labels) {
      case 'name':
        return formatNote(note, notation);
      case 'degree':
        return formatDegree(interval);
      case 'finger':
        return String(finger ?? ''); // An open string has none.
    }
  }
}

function choicesOf(visualization: ChordsVisualization, notation: NotationStyle): readonly Choice[] {
  if (visualization.type === 'progression') {
    return oneFourFive(visualization.tonic).map(({ numeral, chord }) => ({
      chord,
      text: t('lesson.degreeChord', { numeral, chord: formatChord(chord, notation) }),
    }));
  }
  return visualization.chords.map(({ root, chord: type }) => {
    const chord = createChord(root, type);
    return { chord, text: formatChord(chord, notation) };
  });
}

function drawVoicing(
  instrument: InstrumentDefinition,
  voicing: ChordVoicing,
  labelOf: (note: VoicingNote) => string,
): Drawing {
  const notes = voicingNotes(instrument, voicing);
  const frets = notes.map(({ position }) => position.fret);
  return {
    markFor: (_sound, { string, fret }) => {
      const found = notes.find(
        ({ position }) => position.string === string && position.fret === fret,
      );
      return (
        found && { label: labelOf(found), role: found.interval.number === 1 ? 'root' : 'chord' }
      );
    },
    sound: { kind: 'chord', pitches: notes.map(({ pitch }) => pitch) },
    muted: mutedStrings(voicing),
    center: (Math.min(...frets) + Math.max(...frets)) / 2,
  };
}
