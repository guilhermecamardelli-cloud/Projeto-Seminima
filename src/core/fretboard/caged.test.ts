import { describe, expect, it } from 'vitest';
import type { InstrumentDefinition } from '../instrument/index.ts';
import { parseNote, parsePitch } from '../pitch/index.ts';
import { cagedVoicings, moveVoicing } from './caged.ts';
import { voicingNotes, type ChordVoicing } from './voicing.ts';

const guitar: InstrumentDefinition = {
  id: 'guitar',
  name: 'Guitarra',
  family: 'fretted',
  strings: ['E4', 'B3', 'G3', 'D3', 'A2', 'E2'].map((open, index) => ({
    index: index + 1,
    open: parsePitch(open),
  })),
  frets: 22,
  markers: [],
};

/** Open voicings, frets from string 1 on. */
function open(
  root: string,
  frets: (number | null)[],
  type: ChordVoicing['chord']['type'] = 'major',
): ChordVoicing {
  return {
    id: `${root.toLowerCase()}-${type}-open`,
    chord: { root: parseNote(root), type },
    instruments: ['guitar'],
    frets,
    fingers: frets.map(() => null),
  };
}

const voicings = [
  open('C', [0, 1, 0, 2, 3, null]),
  open('A', [0, 2, 2, 2, 0, null]),
  open('G', [3, 0, 0, 0, 2, 3]),
  open('E', [0, 0, 1, 2, 2, 0]),
  open('D', [2, 3, 2, 0, null, null]),
];

describe('moveVoicing', () => {
  it('moves every fret by the distance between the roots, and drops the fingers', () => {
    const moved = moveVoicing(open('E', [0, 0, 1, 2, 2, 0]), parseNote('G'));
    expect(moved.frets).toEqual([3, 3, 4, 5, 5, 3]);
    expect(moved.chord.root).toEqual(parseNote('G'));
    expect(moved.fingers).toEqual([null, null, null, null, null, null]);
    expect(moved.id).toBe('e-major-open-on-g');
    expect(moveVoicing(open('A', [0, 2, 2, 2, 0, null]), parseNote('F#')).id).toBe(
      'a-major-open-on-fsharp',
    );
  });
});

describe('cagedVoicings (US-304)', () => {
  it('gives the five forms of C major, in order up the neck', () => {
    const forms = cagedVoicings(voicings, guitar, parseNote('C'));
    expect(
      forms.map(({ form, firstFret, lastFret }) => `${form} ${firstFret}-${lastFret}`),
    ).toEqual(['C 0-3', 'A 3-5', 'G 5-8', 'E 8-10', 'D 10-13']);
    for (const { voicing } of forms) {
      expect(voicingNotes(guitar, voicing).length).toBeGreaterThan(0);
    }
  });

  it('gives the five forms of a minor chord from the open minor voicings (US-313)', () => {
    const minor = [
      open('C', [3, 1, 0, 1, 3, null], 'minor'),
      open('A', [0, 1, 2, 2, 0, null], 'minor'),
      open('G', [3, 3, 0, 0, 1, 3], 'minor'),
      open('E', [0, 0, 0, 2, 2, 0], 'minor'),
      open('D', [1, 3, 2, 0, null, null], 'minor'),
    ];
    const forms = cagedVoicings([...voicings, ...minor], guitar, parseNote('A'), 'minor');
    expect(
      forms.map(({ form, firstFret, lastFret }) => `${form} ${firstFret}-${lastFret}`),
    ).toEqual(['A 0-2', 'G 2-5', 'E 5-7', 'D 7-10', 'C 9-12']);
    for (const { voicing } of forms) {
      expect(voicing.chord.type).toBe('minor');
      // Throws when a note is not in the minor chord.
      expect(voicingNotes(guitar, voicing).length).toBeGreaterThan(0);
    }
  });

  it('leaves out a form without an open voicing on the instrument', () => {
    const forms = cagedVoicings(voicings.slice(1), guitar, parseNote('D'));
    expect(forms.map(({ form }) => form)).toEqual(['D', 'A', 'G', 'E']);
    expect(cagedVoicings(voicings, { ...guitar, id: 'bass' }, parseNote('D'))).toEqual([]);
  });
});
