import { z } from 'zod';
import { NOTE_VALUES } from '../core/rhythm/index.ts';
import type { NoteSequence } from '../core/sequence/index.ts';

/** Long enough for "Riff de power chords em Ré, versão lenta", short enough for one line. */
export const MAX_SEQUENCE_NAME = 60;

const stepSchema = z.strictObject({
  notes: z
    .array(z.strictObject({ string: z.int().positive(), fret: z.int().nonnegative() }))
    .readonly(),
  value: z.enum(NOTE_VALUES),
});

const nameSchema = z.string().trim().min(1).max(MAX_SEQUENCE_NAME);

/** A sequence the user saved with a name (US-311). */
export const savedSequenceSchema = z.looseObject({
  id: z.string().min(1),
  name: nameSchema,
  steps: z.array(stepSchema).readonly(),
});

export type SavedSequence = Readonly<z.infer<typeof savedSequenceSchema>>;

/**
 * How the list is kept in the progress: each item as it was read. One that this version cannot
 * read stays as it is, so that saving does not erase it and the others are not lost with it.
 */
export const sequencesSchema = z.array(z.unknown()).readonly();

/** The part of the progress these functions change; progress.ts imports this file. */
interface WithSequences {
  readonly sequences?: readonly unknown[] | undefined;
}

/** The sequences that can be read, in the order they were saved. */
export function readSequences(progress: WithSequences): readonly SavedSequence[] {
  return (progress.sequences ?? []).flatMap((item) => {
    const read = savedSequenceSchema.safeParse(item);
    return read.success ? [read.data] : [];
  });
}

/** Undefined when it is not a name: empty, or too long. The spaces around it go away. */
export function sequenceName(text: string): string | undefined {
  const read = nameSchema.safeParse(text);
  return read.success ? read.data : undefined;
}

/** The id comes from the caller: the change runs twice, on screen and on what is saved. */
export function saveSequence<P extends WithSequences>(
  progress: P,
  id: string,
  name: string,
  steps: NoteSequence,
): P {
  const saved: SavedSequence = { id, name: checkName(name), steps };
  return { ...progress, sequences: [...(progress.sequences ?? []), saved] };
}

/** Puts these steps in the saved sequence. Nothing changes when it is not there any more. */
export function replaceSequenceSteps<P extends WithSequences>(
  progress: P,
  id: string,
  steps: NoteSequence,
): P {
  return changeSequence(progress, id, (saved) => ({ ...saved, steps }));
}

export function renameSequence<P extends WithSequences>(progress: P, id: string, name: string): P {
  const checked = checkName(name);
  return changeSequence(progress, id, (saved) => ({ ...saved, name: checked }));
}

export function deleteSequence<P extends WithSequences>(progress: P, id: string): P {
  const sequences = progress.sequences ?? [];
  const kept = sequences.filter((item) => idOf(item) !== id);
  return kept.length === sequences.length ? progress : { ...progress, sequences: kept };
}

function changeSequence<P extends WithSequences>(
  progress: P,
  id: string,
  change: (saved: SavedSequence) => SavedSequence,
): P {
  const sequences = progress.sequences ?? [];
  let changed = false;
  const next = sequences.map((item) => {
    const read = savedSequenceSchema.safeParse(item);
    if (!read.success || read.data.id !== id) return item;
    changed = true;
    return change(read.data);
  });
  return changed ? { ...progress, sequences: next } : progress;
}

function checkName(name: string): string {
  const checked = sequenceName(name);
  if (checked === undefined) throw new RangeError(`Not a name for a sequence: "${name}"`);
  return checked;
}

function idOf(item: unknown): unknown {
  return typeof item === 'object' && item !== null && 'id' in item ? item.id : undefined;
}
