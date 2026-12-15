/** Storage is blocked or full. The original error is in `cause`. */
export class StorageError extends Error {
  override readonly name = 'StorageError';
}

/**
 * The microphone could not be opened (US-405): there is none, or the user or the browser
 * refused it. The original error is in `cause`.
 */
export class MicrophoneError extends Error {
  override readonly name = 'MicrophoneError';
  readonly reason: 'unavailable' | 'denied';
  constructor(reason: 'unavailable' | 'denied', options?: ErrorOptions) {
    super(`microphone ${reason}`, options);
    this.reason = reason;
  }
}
