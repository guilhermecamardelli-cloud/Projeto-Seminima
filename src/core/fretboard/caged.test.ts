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

/** Open major voicings, frets from string 1 on. */
function open(root: string, frets: (number | null)[]): ChordVoicing {
  return {
    id: `${root.toLowerCase()}-major-open`,
    chord: { root: parseNote(root), type: 'major' },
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

  it('leaves out a form without an open voicing on the instrument', () => {
    const forms = cagedVoicings(voicings.slice(1), guitar, parseNote('D'));
    expect(forms.map(({ form }) => form)).toEqual(['D', 'A', 'G', 'E']);
    expect(cagedVoicings(voicings, { ...guitar, id: 'bass' }, parseNote('D'))).toEqual([]);
  });
});
