import { z } from 'zod';
import type { InstrumentDefinition } from '../core/instrument/index.ts';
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

/** Validates one instrument file. The file is named after the id, which keeps ids unique. */
export function parseInstrument(path: string, data: unknown): InstrumentDefinition {
  const result = instrumentSchema.safeParse(data);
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
  const files = import.meta.glob<unknown>('../../content/instruments/*.json', {
    eager: true,
    import: 'default',
  });
  return Object.entries(files)
    .map(([path, data]) => parseInstrument(path, data))
    .sort((a, b) => b.strings.length - a.strings.length || a.name.localeCompare(b.name, 'pt-BR'));
}
