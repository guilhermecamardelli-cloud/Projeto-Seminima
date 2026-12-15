import { z } from 'zod';
import { CHORD_TYPES } from '../core/chord/index.ts';
import { MODES, SCALE_TYPES } from '../core/scale/index.ts';
import { InvalidContentError } from './errors.ts';
import { exerciseSchema, fretRange, intervalName, kebabId, noteName } from './exercise-spec.ts';
import { InvalidLessonTextError, parseLessonText, type Block } from './lesson-text.ts';

export const LEVELS = ['beginner', 'intermediate', 'advanced'] as const;
export type Level = (typeof LEVELS)[number];

/** What to write on the notes: their names, or their degrees from the root. */
const labels = z.enum(['name', 'degree']);

/** What the neck shows next to the text. */
const visualizationSchema = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.literal('scale'),
    root: noteName,
    scale: z.enum(SCALE_TYPES),
    labels: labels.default('name'),
    /** Only between these frets, both included: the scale in one position. */
    frets: fretRange.optional(),
    /** Only one box of a pentatonic scale: true is box 1 (US-305), or 1 to 5 (US-304). */
    box: z.union([z.literal(true), z.int().min(1).max(5)]).optional(),
  }),
  /** A mode (US-105), as a scale of its own root (US-503). */
  z.strictObject({
    type: z.literal('mode'),
    root: noteName,
    mode: z.enum(MODES),
    labels: labels.default('degree'),
    frets: fretRange.optional(),
  }),
  /** The notes of a chord over the neck, one after the other (US-503). */
  z.strictObject({
    type: z.literal('arpeggio'),
    root: noteName,
    chord: z.enum(CHORD_TYPES),
    labels: labels.default('degree'),
    frets: fretRange.optional(),
  }),
  z.strictObject({
    type: z.literal('chords'),
    /** One or more, to switch between: each one as written in content/voicings. */
    chords: z.array(z.strictObject({ root: noteName, chord: z.enum(CHORD_TYPES) })).min(1),
    /** On a chord, also the finger of the left hand, from 1 to 4. */
    labels: z.enum([...labels.options, 'finger']).default('name'),
  }),
  /** The I, IV and V of a major key. */
  z.strictObject({ type: z.literal('progression'), tonic: noteName }),
  z.strictObject({
    type: z.literal('notes'),
    notes: z.enum(['natural', 'all']),
    strings: z.array(z.int().positive()).min(1).optional(),
    maxFret: z.int().nonnegative().optional(),
  }),
  z.strictObject({
    type: z.literal('intervals'),
    /** Where the root is; the other notes fall under the same hand. */
    root: z.strictObject({ string: z.int().positive(), fret: z.int().nonnegative() }),
    intervals: z.array(intervalName).min(1),
    labels: labels.default('degree'),
  }),
]);

export type Visualization = z.infer<typeof visualizationSchema>;

const lessonSchema = z.strictObject({
  id: kebabId,
  level: z.enum(LEVELS),
  module: z.int().positive(),
  /** The place in the whole curriculum: unique, from 1 up. */
  order: z.int().positive(),
  title: z.string().min(1),
  /** One sentence: what the user can do after the lesson. */
  goal: z.string().min(1),
  /** Suggested before this one (decided in US-501: they do not lock the lesson). */
  prerequisites: z.array(kebabId).default([]),
  /** The text, a Markdown file in content/lessons/, like "markdown/beginner-alphabet.md". */
  body: z.string().regex(/^markdown\/[a-z0-9-]+\.md$/, 'must be like "markdown/<name>.md"'),
  visualization: visualizationSchema.optional(),
  exercises: z
    .array(z.intersection(z.object({ title: z.string().min(1) }), exerciseSchema))
    .default([]),
});

type LessonData = z.infer<typeof lessonSchema>;

/** A lesson ready for the ui: the text already read, with its markers as data. */
export interface Lesson extends Omit<LessonData, 'body'> {
  readonly text: readonly Block[];
}

export type LessonExercise = Lesson['exercises'][number];

const moduleSchema = z.strictObject({
  level: z.enum(LEVELS),
  number: z.int().positive(),
  title: z.string().min(1),
});

/** A group of lessons on one subject, like "Módulo 1 — Som e notas". */
export type LessonModule = z.infer<typeof moduleSchema>;

export interface Curriculum {
  readonly modules: readonly LessonModule[];
  /** In their order. */
  readonly lessons: readonly Lesson[];
}

/** One lesson file, with the texts it may point to, keyed by their path in content/lessons. */
export function parseLesson(
  path: string,
  data: unknown,
  texts: Readonly<Record<string, string>>,
): Lesson {
  const result = lessonSchema.safeParse(data);
  if (!result.success) {
    throw new InvalidContentError(`${path}: ${z.prettifyError(result.error)}`);
  }
  const { body, ...lesson } = result.data;
  if (!path.endsWith(`/${lesson.id}.json`)) {
    throw new InvalidContentError(`${path}: the file name must match the id "${lesson.id}"`);
  }
  const markdown = texts[body];
  if (markdown === undefined) throw new InvalidContentError(`${path}: no text at "${body}"`);
  try {
    return { ...lesson, text: parseLessonText(markdown) };
  } catch (error) {
    if (error instanceof InvalidLessonTextError) {
      throw new InvalidContentError(`${path} (${body}): ${error.message}`);
    }
    throw error;
  }
}

export function parseModules(path: string, data: unknown): readonly LessonModule[] {
  const result = z.array(moduleSchema).safeParse(data);
  if (!result.success) {
    throw new InvalidContentError(`${path}: ${z.prettifyError(result.error)}`);
  }
  return result.data;
}

/**
 * The lessons in order, after checking that they fit together: each one in a known module,
 * one lesson per place in the order, and prerequisites that exist and come before.
 */
export function buildCurriculum(
  modules: readonly LessonModule[],
  lessons: readonly Lesson[],
): Curriculum {
  const sorted = [...lessons].sort((a, b) => a.order - b.order);
  sorted.forEach((lesson, index) => {
    const where = `lesson "${lesson.id}"`;
    const previous = sorted[index - 1];
    if (previous?.order === lesson.order) {
      throw new InvalidContentError(`${where}: order ${lesson.order} is also "${previous.id}"`);
    }
    const known = modules.some(
      ({ level, number }) => level === lesson.level && number === lesson.module,
    );
    if (!known) {
      throw new InvalidContentError(`${where}: no module ${lesson.module} of "${lesson.level}"`);
    }
    for (const id of lesson.prerequisites) {
      if (!sorted.slice(0, index).some((before) => before.id === id)) {
        throw new InvalidContentError(`${where}: prerequisite "${id}" is not an earlier lesson`);
      }
    }
  });
  return { modules, lessons: sorted };
}

/** Every lesson in content/lessons. Adding a JSON file and its text is enough. */
export function loadCurriculum(): Curriculum {
  const files = import.meta.glob<unknown>('../../content/lessons/*.json', {
    eager: true,
    import: 'default',
  });
  const markdown = import.meta.glob<string>('../../content/lessons/markdown/*.md', {
    eager: true,
    import: 'default',
    query: '?raw',
  });
  const texts = Object.fromEntries(
    Object.entries(markdown).map(([path, text]) => [path.replace(/^.*\/lessons\//, ''), text]),
  );
  const modulesPath = '../../content/lessons/modules.json';
  const modules = parseModules(modulesPath, files[modulesPath]);
  const lessons = Object.entries(files)
    .filter(([path]) => path !== modulesPath)
    .map(([path, data]) => parseLesson(path, data, texts));
  return buildCurriculum(modules, lessons);
}
