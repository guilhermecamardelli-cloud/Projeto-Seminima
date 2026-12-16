// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { createFilePicker } from './file-picker.ts';

/** Catches the input the picker makes, instead of opening the browser's dialog. */
function pickerWith(choose: (input: HTMLInputElement) => void) {
  const click = vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(function (
    this: HTMLInputElement,
  ) {
    choose(this);
  });
  return { picker: createFilePicker(document), click };
}

describe('createFilePicker', () => {
  it('offers the extensions and reads the chosen file whole', async () => {
    let accept = '';
    const { picker, click } = pickerWith((input) => {
      accept = input.accept;
      const file = new File([new Uint8Array([1, 2, 3])], 'riff.gp');
      Object.defineProperty(input, 'files', { value: [file] });
      input.dispatchEvent(new Event('change'));
    });
    await expect(picker.open(['.gp', '.musicxml'])).resolves.toEqual({
      name: 'riff.gp',
      bytes: new Uint8Array([1, 2, 3]),
    });
    expect(accept).toBe('.gp,.musicxml');
    click.mockRestore();
  });

  it('gives nothing when the user cancels or picks no file', async () => {
    const cancel = pickerWith((input) => input.dispatchEvent(new Event('cancel')));
    await expect(cancel.picker.open(['.gp'])).resolves.toBeUndefined();
    cancel.click.mockRestore();

    const none = pickerWith((input) => {
      Object.defineProperty(input, 'files', { value: [] });
      input.dispatchEvent(new Event('change'));
    });
    await expect(none.picker.open(['.gp'])).resolves.toBeUndefined();
    none.click.mockRestore();
  });

  it('saves a file as a download made in the page (US-1103)', async () => {
    vi.useFakeTimers();
    const blobs: Blob[] = [];
    URL.createObjectURL = vi.fn((blob: Blob) => {
      blobs.push(blob);
      return 'blob:progress';
    });
    const revoke = vi.fn<(url: string) => void>();
    URL.revokeObjectURL = revoke;
    const links: HTMLAnchorElement[] = [];
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      links.push(this);
    });
    await createFilePicker(document).save({
      name: 'seminima-progresso-2026-12-16.json',
      text: '{"a":1}',
      type: 'application/json',
    });
    const clicked = links[0];
    expect(clicked?.download).toBe('seminima-progresso-2026-12-16.json');
    expect(clicked?.href).toBe('blob:progress');
    expect(blobs[0]?.type).toBe('application/json');
    await expect(blobs[0]?.text()).resolves.toBe('{"a":1}');
    expect(revoke).not.toHaveBeenCalled();
    vi.advanceTimersByTime(60_000);
    expect(revoke).toHaveBeenCalledWith('blob:progress');
    click.mockRestore();
    vi.useRealTimers();
  });
});
