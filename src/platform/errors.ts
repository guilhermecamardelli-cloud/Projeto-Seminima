/** Storage is blocked or full. The original error is in `cause`. */
export class StorageError extends Error {
  override readonly name = 'StorageError';
}
