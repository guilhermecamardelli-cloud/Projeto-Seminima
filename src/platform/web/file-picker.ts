import type { FileService } from '../platform.ts';

/**
 * The browser's file picker (US-703): an input that is never on screen. The file is read in
 * the page and never sent anywhere. Saving (US-1103) is a download made in the page.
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

    save(file) {
      const url = URL.createObjectURL(new Blob([file.text], { type: file.type }));
      const link = document.createElement('a');
      link.href = url;
      link.download = file.name;
      link.click();
      // Later, or some browsers cancel the download that just started.
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
      return Promise.resolve();
    },
  };
}
