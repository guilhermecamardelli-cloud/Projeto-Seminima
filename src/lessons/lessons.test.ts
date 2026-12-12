import { describe, expect, it } from 'vitest';
import { InvalidContentError } from './errors.ts';
import {
  buildCurriculum,
  loadCurriculum,
  parseLesson,
  parseModules,
  type Lesson,
  type LessonModule,
} from './lessons.ts';

const PATH = 'content/lessons/beginner-scale.json';
const TEXTS = { 'markdown/beginner-scale.md': 'The **major** scale of {note:C}.' };

const lesson = {
  id: 'beginner-scale',
  level: 'beginner',
  module: 3,
  order: 12,
  title: 'Escala maior',
  goal: 'Tocar a escala maior.',
  prerequisites: ['beginner-tones'],
  body: 'markdown/beginner-scale.md',
  visualization: { type: 'scale', root: 'C', scale: 'major' },
  exercises: [
    {
      title: 'Qual escala?',
      type: 'identify-scale',
      params: { pool: ['major', 'natural-minor', 'blues', 'minor-pentatonic'] },
    },
  ],
};

const modules: LessonModule[] = [
  { level: 'beginner', number: 1, title: 'Som e notas' },
  { level: 'beginner', number: 3, title: 'Escalas' },
];

function stub(id: string, order: number, prerequisites: string[] = [], module = 1): Lesson {
  return {
    id,
    order,
    prerequisites,
    module,
    level: 'beginner',
    title: id,
    goal: id,
    exercises: [],
    text: [],
  };
}

describe('loadCurriculum', () => {
  it('loads the modules and the lessons of content/lessons, in order', () => {
    const { modules: loaded, lessons } = loadCurriculum();
    expect(loaded.map(({ title }) => title)).toContain('Som e notas');
    expect(lessons[0]?.id).toBe('beginner-musical-alphabet');
    expect(lessons.map(({ order }) => order)).toEqual(
      [...lessons.map(({ order }) => order)].sort((a, b) => a - b),
    );
  });
});

describe('parseLesson', () => {
  it('reads the lesson and its text, with the markers as data', () => {
    const parsed = parseLesson(PATH, lesson, TEXTS);
    expect(parsed.text).toHaveLength(1);
    expect(parsed.visualization).toEqual({
      type: 'scale',
      root: { letter: 'C', accidental: 0 },
      scale: 'major',
      labels: 'name',
    });
    expect(parsed.exercises[0]?.title).toBe('Qual escala?');
  });

  it('takes no prerequisites and no exercises when the file has none', () => {
    const bare: Record<string, unknown> = { ...lesson };
    delete bare.prerequisites;
    delete bare.exercises;
    delete bare.visualization;
    const parsed = parseLesson(PATH, bare, TEXTS);
    expect(parsed.prerequisites).toEqual([]);
    expect(parsed.exercises).toEqual([]);
    expect(parsed.visualization).toBeUndefined();
  });

  it.each([
    ['an unknown level', { level: 'expert' }, /level/],
    [
      'a bad root',
      { visualization: { type: 'scale', root: 'H', scale: 'major' } },
      /"H" is not a note/,
    ],
    ['an unknown visualization', { visualization: { type: 'tab' } }, /visualization/],
    [
      'frets in the wrong order',
      { visualization: { type: 'scale', root: 'C', scale: 'major', frets: [9, 5] } },
      /first fret must not be after the last/,
    ],
    [
      'an interval past the octave',
      { visualization: { type: 'intervals', root: { string: 5, fret: 3 }, intervals: ['M9'] } },
      /m2 to P8/,
    ],
    ['chords without any', { visualization: { type: 'chords', chords: [] } }, /chords/],
    [
      'a progression without a key',
      { visualization: { type: 'progression', tonic: 'I' } },
      /"I" is not a note/,
    ],
    ['a bad exercise', { exercises: [{ title: 'x', type: 'find-note', params: {} }] }, /notes/],
    [
      'an exercise without title',
      { exercises: [{ type: 'find-note', params: { notes: 'all' } }] },
      /title/,
    ],
    ['a body outside markdown/', { body: '../secret.md' }, /markdown\/<name>\.md/],
    ['a missing text', { body: 'markdown/other.md' }, /no text at "markdown\/other\.md"/],
    ['an id different from the file name', { id: 'other' }, /file name must match/],
    ['an unknown field', { author: 'me' }, /author/],
  ])('rejects %s', (_case, change, message) => {
    const parse = () => parseLesson(PATH, { ...lesson, ...change }, TEXTS);
    expect(parse).toThrow(InvalidContentError);
    expect(parse).toThrow(message);
  });

  it('names the file and the text when a marker is wrong', () => {
    const texts = { 'markdown/beginner-scale.md': 'Play {note:X}.' };
    expect(() => parseLesson(PATH, lesson, texts)).toThrow(
      /beginner-scale\.json \(markdown\/beginner-scale\.md\): Bad marker/,
    );
  });
});

describe('parseModules', () => {
  it('rejects a module without title', () => {
    expect(() => parseModules('modules.json', [{ level: 'beginner', number: 1 }])).toThrow(
      /modules\.json/,
    );
  });
});

describe('buildCurriculum', () => {
  it('puts the lessons in order', () => {
    const { lessons } = buildCurriculum(modules, [stub('b', 2, ['a']), stub('a', 1)]);
    expect(lessons.map(({ id }) => id)).toEqual(['a', 'b']);
  });

  it.each([
    ['two lessons in the same place', [stub('a', 1), stub('b', 1)], /order 1 is also "a"/],
    ['an unknown module', [stub('a', 1, [], 2)], /no module 2 of "beginner"/],
    ['a prerequisite that does not exist', [stub('a', 1, ['z'])], /prerequisite "z"/],
    ['a prerequisite that comes later', [stub('a', 1, ['b']), stub('b', 2)], /prerequisite "b"/],
  ])('rejects %s', (_case, lessons, message) => {
    expect(() => buildCurriculum(modules, lessons)).toThrow(message);
  });
});
