/** A file in content/ is broken. The message names the file and what is wrong. */
export class InvalidContentError extends Error {
  override readonly name = 'InvalidContentError';
}
