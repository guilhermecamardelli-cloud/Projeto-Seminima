import { describe, expect, it } from 'vitest';
import { noteToString } from '../core/pitch/index.ts';
import { InvalidLessonTextError, parseInline, parseLessonText } from './lesson-text.ts';

describe('parseLessonText', () => {
  it('reads paragraphs, headings and lists', () => {
    const blocks = parseLessonText(
      [
        'A first line',
        'and its second line.',
        '',
        '## What to know',
        '- one',
        '- two',
        '1. first',
        '2. second',
        'After the list.',
      ].join('\n'),
    );
    expect(blocks).toEqual([
      {
        kind: 'paragraph',
        children: [{ kind: 'text', text: 'A first line and its second line.' }],
      },
      { kind: 'heading', children: [{ kind: 'text', text: 'What to know' }] },
      {
        kind: 'list',
        ordered: false,
        items: [[{ kind: 'text', text: 'one' }], [{ kind: 'text', text: 'two' }]],
      },
      {
        kind: 'list',
        ordered: true,
        items: [[{ kind: 'text', text: 'first' }], [{ kind: 'text', text: 'second' }]],
      },
      { kind: 'paragraph', children: [{ kind: 'text', text: 'After the list.' }] },
    ]);
  });

  it('gives nothing for an empty text', () => {
    expect(parseLessonText('\n\n')).toEqual([]);
  });

  it('keeps HTML as plain text', () => {
    expect(parseLessonText('<b>no</b>')).toEqual([
      { kind: 'paragraph', children: [{ kind: 'text', text: '<b>no</b>' }] },
    ]);
  });
});

describe('parseInline', () => {
  it('reads bold, italic and both nested', () => {
    expect(parseInline('a **b *c* e** d')).toEqual([
      { kind: 'text', text: 'a ' },
      {
        kind: 'strong',
        children: [
          { kind: 'text', text: 'b ' },
          { kind: 'emphasis', children: [{ kind: 'text', text: 'c' }] },
          { kind: 'text', text: ' e' },
        ],
      },
      { kind: 'text', text: ' d' },
    ]);
  });

  it('reads note and chord markers as data', () => {
    const [note, , chord] = parseInline('{note:F#} and {chord:A:m7}');
    expect(note?.kind === 'note' && noteToString(note.note)).toBe('F#');
    expect(chord?.kind === 'chord' && [noteToString(chord.root), chord.type]).toEqual(['A', 'm7']);
  });

  it.each([
    ['an unclosed bold', 'a **b', /never closes/],
    ['an unclosed italic', 'a *b', /never closes/],
    ['an unknown marker', '{scale:C}', /Unknown marker/],
    ['a bad note', '{note:H}', /Bad marker \{note:H\}/],
    ['a bad chord type', '{chord:A:sus9}', /Unknown chord type "sus9"/],
    ['a chord without type', '{chord:A}', /Unknown chord type ""/],
  ])('rejects %s', (_case, text, message) => {
    expect(() => parseInline(text)).toThrow(InvalidLessonTextError);
    expect(() => parseInline(text)).toThrow(message);
  });
});
