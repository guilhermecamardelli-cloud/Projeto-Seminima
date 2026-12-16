import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { AudioEngine } from '../../audio/index.ts';
import {
  earChord,
  earInterval,
  findNote,
  identifyChord,
  identifyInterval,
  identifyScale,
  metronomeDrill,
  type ExerciseContext,
  type IdentifyExercise,
} from '../../exercises/index.ts';
import { sameTuning } from '../../core/instrument/index.ts';
import { loadInstruments } from '../../lessons/instruments.ts';
import { loadCurriculum, type LessonExercise } from '../../lessons/lessons.ts';
import { loadVoicings } from '../../lessons/voicings.ts';
import { LessonVisual } from './lesson-visual.tsx';

/**
 * The check of US-502 and US-505: every lesson in content/lessons works on every instrument of the app.
 * Its drawing fits on the neck, and its exercises always have a question with an answer.
 */
const allInstruments = loadInstruments();
const voicings = loadVoicings(allInstruments);
// The lessons are written for six strings in standard tuning; the others show them on the
// guitar (US-205, decision 93).
const guitar = allInstruments.find(({ id }) => id === 'guitar-6-standard')!;
const instruments = allInstruments.filter((instrument) => sameTuning(instrument, guitar));
const { lessons } = loadCurriculum();
const QUESTIONS = 60;

const IDENTIFY: Readonly<Record<string, IdentifyExercise<string>>> = {
  'identify-interval': identifyInterval,
  'identify-scale': identifyScale,
  'identify-chord': identifyChord,
  'ear-interval': earInterval,
  'ear-chord': earChord,
};

function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return state / 2147483648;
  };
}

/** Many questions in a row; each one must have a right answer to find. */
function askMany(exercise: LessonExercise, context: ExerciseContext) {
  if (exercise.type === 'find-note') {
    let previous;
    for (let step = 0; step < QUESTIONS; step += 1) {
      previous = findNote.generate(exercise.params, context, previous);
      expect(findNote.explain(previous, context).positions.length).toBeGreaterThan(0);
    }
    return;
  }
  if (exercise.type === 'metronome-drill') {
    const { params } = exercise;
    expect(metronomeDrill.firstRound(params).measures).toBeGreaterThan(0);
    expect(params.frets?.[1] ?? 0).toBeLessThanOrEqual(context.instrument.frets);
    return;
  }
  const engine = IDENTIFY[exercise.type]!;
  let previous;
  for (let step = 0; step < QUESTIONS; step += 1) {
    previous = engine.generate(exercise.params, context, previous);
    expect(previous.options).toContain(previous.answer);
  }
}

describe.each(instruments.map((instrument) => [instrument.name, instrument] as const))(
  'the lessons on %s',
  (_name, instrument) => {
    it.each(lessons.map((lesson) => [lesson.id, lesson] as const))('%s works', (_id, lesson) => {
      if (lesson.visualization) {
        render(
          <LessonVisual
            visualization={lesson.visualization}
            instrument={instrument}
            voicings={voicings}
            notation="letters"
            audio={{ playTogether: () => {} } as unknown as AudioEngine}
          />,
        );
        const hasNotes = () => {
          const neck = screen.getByRole('region', { name: /Braço/ });
          expect(within(neck).getAllByRole('button').length).toBeGreaterThan(0);
        };
        hasNotes();
        for (const chord of screen.queryAllByRole('radio')) {
          fireEvent.click(chord);
          hasNotes();
        }
        cleanup();
      }
      for (const exercise of lesson.exercises) {
        askMany(exercise, { instrument, random: seeded(lesson.order) });
      }
    });
  },
);

describe('the beginner lessons of US-502', () => {
  it('cover modules 1 to 3 of the curriculum, 12 lessons, each with an exercise', () => {
    const firstModules = lessons.filter(
      (lesson) => lesson.level === 'beginner' && lesson.module <= 3,
    );
    expect(firstModules).toHaveLength(12);
    expect(firstModules.every((lesson) => lesson.exercises.length > 0)).toBe(true);
    expect(firstModules.every((lesson) => lesson.visualization !== undefined)).toBe(true);
  });
});

describe('the intermediate lessons of US-503', () => {
  it('cover the pentatonic boxes, modes, harmonic field and arpeggios, each drawn and practised', () => {
    const intermediate = lessons.filter((lesson) => lesson.level === 'intermediate');
    expect(new Set(intermediate.map((lesson) => lesson.module))).toEqual(new Set([1, 2, 3, 4]));
    expect(intermediate).toHaveLength(8);
    expect(intermediate.every((lesson) => lesson.exercises.length > 0)).toBe(true);
    const types = new Set(intermediate.map((lesson) => lesson.visualization?.type));
    expect(types).toEqual(new Set(['scale', 'mode', 'chords', 'arpeggio']));
  });
});

describe('the beginner lessons of US-505', () => {
  const lastModules = lessons.filter(
    (lesson) => lesson.level === 'beginner' && (lesson.module === 4 || lesson.module === 5),
  );
  const typesIn = (module: number) =>
    lastModules
      .filter((lesson) => lesson.module === module)
      .flatMap((lesson) => lesson.exercises.map(({ type }) => type));

  it('cover modules 4 and 5 of the curriculum, 9 lessons, each with an exercise', () => {
    expect(lastModules).toHaveLength(9);
    expect(lastModules.every((lesson) => lesson.exercises.length > 0)).toBe(true);
    expect(lastModules.every((lesson) => lesson.visualization !== undefined)).toBe(true);
  });

  it('practise chords by name and rhythm with the metronome', () => {
    expect(typesIn(4)).toContain('identify-chord');
    expect(new Set(typesIn(5))).toEqual(new Set(['metronome-drill']));
  });

  it('show every open chord of the curriculum, each with its voicing', () => {
    const { visualization } = lessons.find(({ id }) => id === 'beginner-open-chords')!;
    expect(visualization).toMatchObject({ type: 'chords', labels: 'finger' });
    expect(visualization?.type === 'chords' && visualization.chords).toHaveLength(9);
  });
});
