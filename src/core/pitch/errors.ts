/** The text or value does not describe a note (letter plus optional accidental). */
export class InvalidNoteError extends Error {
  override readonly name = 'InvalidNoteError';
}

/** The text or value does not describe a pitch (note plus octave) in the supported range. */
export class InvalidPitchError extends Error {
  override readonly name = 'InvalidPitchError';
}
