import {
  CHORD_FORMULAS,
  CHORD_TYPES,
  createChord,
  findInChord,
  type ChordType,
} from '../core/chord/index.ts';
import {
  pitchAt,
  positionsOf,
  type FretPosition,
  type InstrumentDefinition,
} from '../core/instrument/index.ts';
import {
  intervalSemitones,
  parseInterval,
  transposeNote,
  type Interval,
} from '../core/interval/index.ts';
import {
  areEnharmonic,
  LETTERS,
  pitchAtOrAbove,
  pitchToMidi,
  ROOT_NOTES,
  SEMITONES_PER_OCTAVE,
  type Note,
  type Pitch,
} from '../core/pitch/index.ts';
import {
  createScale,
  findInScale,
  SCALE_FORMULAS,
  SCALE_TYPES,
  type ScaleType,
} from '../core/scale/index.ts';
import type { ExerciseType } from './exercise.ts';

/** How many answers the user chooses from (US-602). */
export const OPTION_COUNT = 4;

interface IdentifyParams<Id extends string> {
  /** The names the answer and the wrong options come from: at least four, all different. */
  readonly pool: readonly Id[];
  /** Roots on natural notes only (the default), or also on sharps and flats. */
  readonly roots?: 'natural' | 'all' | undefined;
  /** The root is between the open string and this fret. 12 when missing. */
  readonly maxFret?: number | undefined;
}

export type IdentifyIntervalParams = IdentifyParams<string>;
export type IdentifyScaleParams = IdentifyParams<ScaleType>;
export type IdentifyChordParams = IdentifyParams<ChordType>;

/** A note shown on the neck, with its distance from the root. */
export interface ShownNote {
  readonly position: FretPosition;
  /** Spelled as in the answer: the Bb of F major, not A#. */
  readonly note: Note;
  readonly interval: Interval;
}

/** "What is this?", with the notes on the neck and four names to choose from. */
export interface IdentifyQuestion<Id extends string> {
  readonly answer: Id;
  /** OPTION_COUNT different names, the answer among them, in random order. */
  readonly options: readonly Id[];
  readonly root: Note;
  readonly shown: readonly ShownNote[];
  /** What to hear, from low to high. */
  readonly sound: readonly Pitch[];
  /** One note after the other (interval, scale) or all at once (chord). */
  readonly play: 'melodic' | 'harmonic';
}

export interface IdentifyResult {
  readonly correct: boolean;
}

/** The answer, note by note: "C, E, G (1, 3, 5)". */
export interface IdentifySolution<Id extends string> {
  readonly answer: Id;
  readonly notes: readonly Note[];
  readonly intervals: readonly Interval[];
}

export type IdentifyExercise<Id extends string> = ExerciseType<
  IdentifyParams<Id>,
  IdentifyQuestion<Id>,
  Id,
  IdentifyResult,
  IdentifySolution<Id>
>;

const DEFAULT_MAX_FRET = 12;
const NATURAL_NOTES: readonly Note[] = LETTERS.map((letter) => ({ letter, accidental: 0 }));
/** Frets around the root where the notes of a scale or chord are shown: one hand position. */
const REACH_BELOW = 1;
const REACH_ABOVE = 3;
/** For an interval, the second note may be one fret further, as with a stretched finger. */
const INTERVAL_REACH_ABOVE = 4;

/** What changes from one type to another; generate, check and explain are the same. */
interface IdentifySpec<Id extends string> {
  readonly id: string;
  readonly isKnown: (name: string) => boolean;
  readonly formula: (name: Id) => readonly Interval[];
  readonly play: IdentifyQuestion<Id>['play'];
  /** The strings the root may be on. */
  readonly rootStrings: (instrument: InstrumentDefinition) => readonly number[];
  /** The notes to show around a root, or undefined when they do not fit on the neck there. */
  readonly show: (
    name: Id,
    root: Note,
    position: FretPosition,
    instrument: InstrumentDefinition,
  ) => Pick<IdentifyQuestion<Id>, 'shown' | 'sound'> | undefined;
}

function identifyExercise<Id extends string>(spec: IdentifySpec<Id>): IdentifyExercise<Id> {
  return {
    id: spec.id,

    generate(params, { instrument, random }, previous) {
      const pool = checkPool(spec, params.pool);
      const maxFret = Math.min(params.maxFret ?? DEFAULT_MAX_FRET, instrument.frets);
      const roots = params.roots === 'all' ? ROOT_NOTES : NATURAL_NOTES;
      const fresh = (name: Id, root: Note) =>
        previous === undefined || name !== previous.answer || !areEnharmonic(root, previous.root);

      const choices = pool.flatMap((name) =>
        roots.filter((root) => fresh(name, root)).map((root) => ({ name, root })),
      );
      // Try the choices in random order until one fits on the neck: almost always the first.
      for (const { name, root } of shuffle(choices, random)) {
        const places = spec
          .rootStrings(instrument)
          .flatMap((string) => placesOf(instrument, root, string, maxFret));
        for (const position of shuffle(places, random)) {
          const shown = spec.show(name, root, position, instrument);
          if (shown === undefined) continue;
          const others = shuffle(
            pool.filter((other) => other !== name),
            random,
          ).slice(0, OPTION_COUNT - 1);
          const options = shuffle([name, ...others], random);
          return { answer: name, options, root, play: spec.play, ...shown };
        }
      }
      throw new RangeError(`No question of "${spec.id}" fits on "${instrument.id}"`);
    },

    check(question, answer) {
      return { correct: answer === question.answer };
    },

    explain(question) {
      const intervals = spec.formula(question.answer);
      const notes = intervals.map((interval) => transposeNote(question.root, interval));
      return { answer: question.answer, notes, intervals };
    },
  };
}

function checkPool<Id extends string>(spec: IdentifySpec<Id>, pool: readonly Id[]): readonly Id[] {
  const unknown = pool.find((name) => !spec.isKnown(name));
  if (unknown !== undefined) throw new RangeError(`Unknown name in "${spec.id}": "${unknown}"`);
  const distinct = [...new Set(pool)];
  if (distinct.length < OPTION_COUNT) {
    throw new RangeError(`"${spec.id}" needs ${OPTION_COUNT} different names in its pool`);
  }
  return distinct;
}

/** The frets of a note on one string, up to maxFret. */
function placesOf(
  instrument: InstrumentDefinition,
  note: Note,
  string: number,
  maxFret: number,
): readonly FretPosition[] {
  return Array.from({ length: maxFret + 1 }, (_, fret) => ({ string, fret })).filter((position) =>
    areEnharmonic(pitchAt(instrument, position).note, note),
  );
}

/** The two thickest strings: where scale and chord shapes usually start. */
function thickestStrings(instrument: InstrumentDefinition): readonly number[] {
  return instrument.strings
    .map(({ index }) => index)
    .sort((a, b) => b - a)
    .slice(0, 2);
}

/** Every string but the thinnest: there must be room for the second note above. */
function allButThinnest(instrument: InstrumentDefinition): readonly number[] {
  const thinnest = Math.min(...instrument.strings.map(({ index }) => index));
  return instrument.strings.map(({ index }) => index).filter((index) => index !== thinnest);
}

/** The pitch of a position, spelled as the root asks for. */
function rootPitch(instrument: InstrumentDefinition, root: Note, position: FretPosition): Pitch {
  return pitchAtOrAbove(root, pitchToMidi(pitchAt(instrument, position)));
}

/** The notes of a scale or chord in one hand position around the root. */
function showAround(
  instrument: InstrumentDefinition,
  position: FretPosition,
  find: (sound: Note) => { readonly note: Note; readonly interval: Interval } | undefined,
): readonly ShownNote[] {
  const low = Math.max(0, position.fret - REACH_BELOW);
  const high = Math.min(instrument.frets, position.fret + REACH_ABOVE);
  return instrument.strings.flatMap(({ index }) =>
    Array.from({ length: high - low + 1 }, (_, step) => ({
      string: index,
      fret: low + step,
    })).flatMap((place) => {
      const found = find(pitchAt(instrument, place).note);
      return found ? [{ position: place, ...found }] : [];
    }),
  );
}

/** From the root up, one pitch per interval of the formula. */
function soundOf(root: Pitch, formula: readonly Interval[]): readonly Pitch[] {
  const midi = pitchToMidi(root);
  return formula.map((interval) =>
    pitchAtOrAbove(transposeNote(root.note, interval), midi + intervalSemitones(interval)),
  );
}

/** Fisher–Yates, with the context's chance. */
function shuffle<Item>(items: readonly Item[], random: () => number): Item[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const other = Math.min(index, Math.floor(random() * (index + 1)));
    [result[index], result[other]] = [result[other]!, result[index]!];
  }
  return result;
}

const UNISON = parseInterval('P1');

function isIntervalName(name: string): boolean {
  try {
    const semitones = intervalSemitones(parseInterval(name));
    return semitones > 0 && semitones <= SEMITONES_PER_OCTAVE;
  } catch {
    return false;
  }
}

/** Two notes on the neck, the root and another one up to an octave above (US-602). */
export const identifyInterval: IdentifyExercise<string> = identifyExercise({
  id: 'identify-interval',
  isKnown: isIntervalName,
  formula: (name) => [UNISON, parseInterval(name)],
  play: 'melodic',
  rootStrings: allButThinnest,
  show(name, root, position, instrument) {
    const interval = parseInterval(name);
    const low = rootPitch(instrument, root, position);
    const [, high] = soundOf(low, [UNISON, interval]);
    // The nearest place of the second note on the same string or a thinner one, within reach.
    const target = positionsOf(instrument, high!)
      .filter(({ string }) => string <= position.string)
      .filter(
        ({ fret }) =>
          fret >= position.fret - REACH_BELOW && fret <= position.fret + INTERVAL_REACH_ABOVE,
      )
      .filter(({ string, fret }) => string !== position.string || fret > position.fret)
      .sort((a, b) => b.string - a.string)[0];
    if (target === undefined) return undefined;
    return {
      shown: [
        { position, note: low.note, interval: UNISON },
        { position: target, note: high!.note, interval },
      ],
      sound: [low, high!],
    };
  },
});

/** The notes of a scale in one hand position, the root marked (US-602). */
export const identifyScale: IdentifyExercise<ScaleType> = identifyExercise({
  id: 'identify-scale',
  isKnown: (name) => (SCALE_TYPES as readonly string[]).includes(name),
  formula: (name) => SCALE_FORMULAS[name],
  play: 'melodic',
  rootStrings: thickestStrings,
  show(name, root, position, instrument) {
    const scale = createScale(root, name);
    const low = rootPitch(instrument, root, position);
    return {
      shown: showAround(instrument, position, (sound) => findInScale(scale, sound)),
      sound: [...soundOf(low, SCALE_FORMULAS[name]), pitchAtOrAbove(root, pitchToMidi(low) + 1)],
    };
  },
});

/** The notes of a chord in one hand position, the root marked (US-602). */
export const identifyChord: IdentifyExercise<ChordType> = identifyExercise({
  id: 'identify-chord',
  isKnown: (name) => (CHORD_TYPES as readonly string[]).includes(name),
  formula: (name) => CHORD_FORMULAS[name],
  play: 'harmonic',
  rootStrings: thickestStrings,
  show(name, root, position, instrument) {
    const chord = createChord(root, name);
    return {
      shown: showAround(instrument, position, (sound) => findInChord(chord, sound)),
      sound: soundOf(rootPitch(instrument, root, position), CHORD_FORMULAS[name]),
    };
  },
});
