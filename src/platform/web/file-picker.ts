import type { FileService } from '../platform.ts';

/**
 * The browser's file picker (US-703): an input that is never on screen. The file is read in
 * the page and never sent anywhere.
 */
export function createFilePicker(document: Document): FileService {
  return {
    open(accept) {
      return new Promise((resolve, reject) => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = accept.join(',');
        input.addEventListener('cancel', () => resolve(undefined));
        input.addEventListener('change', () => {
          const file = input.files?.[0];
          if (file === undefined) {
            resolve(undefined);
            return;
          }
          file
            .arrayBuffer()
            .then((buffer) => resolve({ name: file.name, bytes: new Uint8Array(buffer) }), reject);
        });
        input.click();
      });
    },
  };
}
