import { useEffect, useRef, useState } from 'react';
import { MidiError, type MidiService } from '../../platform/index.ts';

export type MidiState = 'off' | 'opening' | 'on';

/**
 * The keys pressed on a MIDI keyboard (US-1105): `start` begins listening, `onNote` gets each
 * key's MIDI number, and `devices` names the keyboards connected. Stops when unmounted.
 */
export function useMidiNotes(midi: MidiService | undefined, onNote: (midi: number) => void) {
  const [state, setState] = useState<MidiState>('off');
  const [devices, setDevices] = useState<readonly string[]>([]);
  const [problem, setProblem] = useState<MidiError['reason']>();
  const stopRef = useRef<() => void>(undefined);
  const onNoteRef = useRef(onNote);
  useEffect(() => {
    onNoteRef.current = onNote;
  }, [onNote]);

  useEffect(() => () => stopRef.current?.(), []);

  function stop() {
    stopRef.current?.();
    stopRef.current = undefined;
    setState('off');
  }

  function start() {
    if (midi === undefined) return;
    setProblem(undefined);
    setState('opening');
    let stopped = false;
    let close = () => {};
    stopRef.current = () => {
      stopped = true;
      close();
    };
    midi
      .open((note) => onNoteRef.current(note), setDevices)
      .then(
        (connection) => {
          if (stopped) {
            connection.close();
            return;
          }
          close = () => connection.close();
          setState('on');
        },
        (error: unknown) => {
          if (!(error instanceof MidiError)) throw error;
          stopRef.current = undefined;
          setProblem(error.reason);
          setState('off');
        },
      );
  }

  return { state, devices, problem, start, stop };
}
