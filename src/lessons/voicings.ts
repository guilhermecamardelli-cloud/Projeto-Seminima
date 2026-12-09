import { z } from 'zod';
import { CHORD_TYPES } from '../core/chord/index.ts';
import { voicingProblem, type ChordVoicing } from '../core/fretboard/index.ts';
import type { InstrumentDefinition } from '../core/instrument/index.ts';
import { InvalidNoteError, parseNote, type Note } from '../core/pitch/index.ts';
import { InvalidContentError } from './errors.ts';

const noteSchema = z.string().transform((text, context): Note => {
  try {
    return parseNote(text);
  } catch (error) {
    if (!(error instanceof InvalidNoteError)) throw error;
    context.addIssue({ code: 'custom', message: error.message });
    return z.NEVER;
  }
});

const voicingSchema = z
  .strictObject({
    id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'must be in kebab-case'),
    chord: z.strictObject({ root: noteSchema, type: z.enum(CHORD_TYPES) }),
    instruments: z.array(z.string()).min(1),
    frets: z.array(z.int().nonnegative().nullable()).min(1),
    fingers: z.array(z.int().min(1).max(4).nullable()),
  })
  .refine(
    ({ frets, fingers }) => fingers.every((finger, index) => finger === null || frets[index]),
    {
      path: ['fingers'],
      message: 'only fretted strings take a finger',
    },
  );

/**
 * Validates one voicing file against the chord and every instrument it names (US-303):
 * all its notes belong to the chord and the root is there.
 */
export function parseVoicing(
  path: string,
  data: unknown,
  instruments: readonly InstrumentDefinition[],
): ChordVoicing {
  const result = voicingSchema.safeParse(data);
  if (!result.success) {
    throw new InvalidContentError(`${path}: ${z.prettifyError(result.error)}`);
  }
  const voicing = result.data;
  if (!path.endsWith(`/${voicing.id}.json`)) {
    throw new InvalidContentError(`${path}: the file name must match the id "${voicing.id}"`);
  }
  for (const id of voicing.instruments) {
    const instrument = instruments.find((candidate) => candidate.id === id);
    if (instrument === undefined) throw new InvalidContentError(`${path}: no instrument "${id}"`);
    const problem = voicingProblem(instrument, voicing);
    if (problem !== undefined) throw new InvalidContentError(`${path}: on "${id}", ${problem}`);
  }
  return voicing;
}

/** Every voicing in content/voicings. Adding a file there is enough. */
export function loadVoicings(
  instruments: readonly InstrumentDefinition[],
): readonly ChordVoicing[] {
  const files = import.meta.glob<unknown>('../../content/voicings/*.json', {
    eager: true,
    import: 'default',
  });
  return Object.entries(files).map(([path, data]) => parseVoicing(path, data, instruments));
}
