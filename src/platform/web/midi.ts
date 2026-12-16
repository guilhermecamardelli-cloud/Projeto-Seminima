import { MidiError } from '../errors.ts';
import type { MidiService } from '../platform.ts';

const NOTE_ON = 0x90;
const STATUS_MASK = 0xf0;

/**
 * MidiService on Web MIDI (US-1105). `requestAccess` is navigator.requestMIDIAccess, bound, or
 * undefined where the browser has none (Safari, Firefox without the add-on).
 */
export function createWebMidi(requestAccess: (() => Promise<MIDIAccess>) | undefined): MidiService {
  return {
    async open(onNote, onDevices) {
      if (requestAccess === undefined) throw new MidiError('unavailable');
      let access: MIDIAccess;
      try {
        access = await requestAccess();
      } catch (error) {
        throw new MidiError('denied', { cause: error });
      }
      const listen = (event: MIDIMessageEvent) => {
        const [status = 0, note = 0, velocity = 0] = event.data ?? [];
        // A note on with no velocity is how many keyboards say a key was let go.
        if ((status & STATUS_MASK) === NOTE_ON && velocity > 0) onNote(note);
      };
      const attach = () => {
        const names: string[] = [];
        access.inputs.forEach((input) => {
          input.onmidimessage = listen;
          if (input.state === 'connected') names.push(input.name ?? input.id);
        });
        onDevices(names);
      };
      attach();
      access.onstatechange = attach;
      return {
        close() {
          access.onstatechange = null;
          access.inputs.forEach((input) => {
            input.onmidimessage = null;
          });
        },
      };
    },
  };
}
