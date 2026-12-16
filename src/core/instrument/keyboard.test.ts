import { describe, expect, it } from 'vitest';
import { parsePitch, pitchToString } from '../pitch/index.ts';
import { isBlackKey, keyboardKeys, keyPitch, type KeyboardDefinition } from './keyboard.ts';

const piano: KeyboardDefinition = {
  id: 'piano-88',
  name: 'Piano',
  family: 'keyboard',
  lowest: parsePitch('A0'),
  highest: parsePitch('C8'),
};

describe('keyboard (US-204)', () => {
  it('has every key of its range, 52 white and 36 black on a piano', () => {
    const keys = keyboardKeys(piano);
    expect(keys).toHaveLength(88);
    expect(keys.filter(({ black }) => !black)).toHaveLength(52);
    expect(pitchToString(keyPitch(keys[0]!.midi))).toBe('A0');
    expect(pitchToString(keyPitch(keys.at(-1)!.midi))).toBe('C8');
  });

  it('knows the black keys', () => {
    expect([60, 61, 62, 63, 64, 65, 66].map(isBlackKey)).toEqual([
      false,
      true,
      false,
      true,
      false,
      false,
      true,
    ]);
  });
});
