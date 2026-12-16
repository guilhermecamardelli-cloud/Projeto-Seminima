import { z } from 'zod';
import type { InstrumentDefinition, KeyboardDefinition } from '../core/instrument/index.ts';
import { pitchToMidi } from '../core/pitch/index.ts';
import { InvalidPitchError, parsePitch, type Pitch } from '../core/pitch/index.ts';
import { InvalidContentError } from './errors.ts';

const pitchSchema = z.string().transform((text, context): Pitch => {
  try {
    return parsePitch(text);
  } catch (error) {
    if (!(error instanceof InvalidPitchError)) throw error;
    context.addIssue({ code: 'custom', message: error.message });
    return z.NEVER;
  }
});

const instrumentSchema = z
  .strictObject({
    id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'must be in kebab-case'),
    name: z.string().min(1),
    family: z.literal('fretted'),
    strings: z.array(z.strictObject({ index: z.int(), open: pitchSchema })).min(1),
    frets: z.int().positive(),
    markers: z.array(z.int().positive()),
  })
  .refine(({ strings }) => strings.every(({ index }, position) => index === position + 1), {
    path: ['strings'],
    message: 'must be numbered 1 to N, in order',
  })
  .refine(({ markers, frets }) => markers.every((marker) => marker <= frets), {
    path: ['markers'],
    message: 'must be frets that exist',
  });

const keyboardSchema = z
  .strictObject({
    id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'must be in kebab-case'),
    name: z.string().min(1),
    family: z.literal('keyboard'),
    lowest: pitchSchema,
    highest: pitchSchema,
  })
  .refine(({ lowest, highest }) => pitchToMidi(highest) - pitchToMidi(lowest) >= 12, {
    path: ['highest'],
    message: 'must be at least an octave above the lowest key',
  });

/** Validates one instrument file. The file is named after the id, which keeps ids unique. */
export function parseInstrument(
  path: string,
  data: unknown,
): InstrumentDefinition | KeyboardDefinition {
  const keyboard =
    typeof data === 'object' && data !== null && 'family' in data && data.family === 'keyboard';
  const result = (keyboard ? keyboardSchema : instrumentSchema).safeParse(data);
  if (!result.success) {
    throw new InvalidContentError(`${path}: ${z.prettifyError(result.error)}`);
  }
  if (!path.endsWith(`/${result.data.id}.json`)) {
    throw new InvalidContentError(`${path}: the file name must match the id "${result.data.id}"`);
  }
  return result.data;
}

/**
 * Every instrument in content/instruments, those with more strings first (guitars and acoustic
 * guitars before the basses, US-205), then by name. Adding a file there is enough (RNF-09).
 */
export function loadInstruments(): readonly InstrumentDefinition[] {
  return loadAll()
    .filter((instrument): instrument is InstrumentDefinition => instrument.family === 'fretted')
    .sort((a, b) => b.strings.length - a.strings.length || a.name.localeCompare(b.name, 'pt-BR'));
}

/** The keyboards in content/instruments (US-204), from the smallest range. */
export function loadKeyboards(): readonly KeyboardDefinition[] {
  const range = ({ lowest, highest }: KeyboardDefinition) =>
    pitchToMidi(highest) - pitchToMidi(lowest);
  return loadAll()
    .filter((instrument): instrument is KeyboardDefinition => instrument.family === 'keyboard')
    .sort((a, b) => range(a) - range(b));
}

function loadAll(): readonly (InstrumentDefinition | KeyboardDefinition)[] {
  const files = import.meta.glob<unknown>('../../content/instruments/*.json', {
    eager: true,
    import: 'default',
  });
  return Object.entries(files).map(([path, data]) => parseInstrument(path, data));
}
