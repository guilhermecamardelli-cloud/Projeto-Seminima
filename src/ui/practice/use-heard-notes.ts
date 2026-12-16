import { useEffect, useRef, useState } from 'react';
import { detectFrequency, steadyNote } from '../../core/tuning/index.ts';
import { MicrophoneError, type Microphone } from '../../platform/index.ts';

/** As often as the tuner reads the sound. */
const READ_EVERY_MS = 80;
const FRAME_SIZE = 4096;
/** After an answer, the sound that is still ringing does not answer the next question. */
const WAIT_AFTER_ANSWER_MS = 1200;

export type ListenState = 'off' | 'opening' | 'on';

/**
 * Hears the notes played on the instrument, for the exercises (US-403). Each note played is
 * told once, when it has settled; the same note counts again only after a silence. The sound
 * only passes through memory, as in the tuner (ADR-0012).
 */
export function useHeardNotes(microphone: Microphone | undefined, onNote: (midi: number) => void) {
  const [state, setState] = useState<ListenState>('off');
  const [problem, setProblem] = useState<MicrophoneError['reason']>();
  const stopRef = useRef<() => void>(undefined);
  const onNoteRef = useRef(onNote);
  useEffect(() => {
    onNoteRef.current = onNote;
  }, [onNote]);
  /** Until when what is heard is ignored, in Date.now() time. */
  const quietUntilRef = useRef(0);

  // Leaving the exercise turns the microphone off.
  useEffect(() => () => stopRef.current?.(), []);

  function stop() {
    stopRef.current?.();
    stopRef.current = undefined;
    setState('off');
  }

  /** Opens the microphone in the tap itself, as the tuner does (#119). */
  function start() {
    if (microphone === undefined) return;
    setProblem(undefined);
    setState('opening');
    let stopped = false;
    let stopListening = () => {};
    stopRef.current = () => {
      stopped = true;
      stopListening();
    };
    microphone.open().then(
      (input) => {
        if (stopped) {
          input.close();
          return;
        }
        setState('on');
        const frame = new Float32Array(FRAME_SIZE);
        let recent: number[] = [];
        let told: number | undefined;
        const timer = setInterval(() => {
          input.read(frame);
          const frequency = detectFrequency(frame, input.sampleRate);
          if (frequency === undefined || Date.now() < quietUntilRef.current) {
            // A silence: the same note may be played again.
            recent = [];
            told = undefined;
            return;
          }
          recent = [...recent, frequency].slice(-8);
          const midi = steadyNote(recent);
          if (midi === undefined || midi === told) return;
          told = midi;
          onNoteRef.current(midi);
          // The note just answered rings on: it must not answer the next question too.
          quietUntilRef.current = Date.now() + WAIT_AFTER_ANSWER_MS;
        }, READ_EVERY_MS);
        stopListening = () => {
          clearInterval(timer);
          input.close();
        };
      },
      (error: unknown) => {
        if (stopped) return;
        stopRef.current = undefined;
        setState('off');
        setProblem(error instanceof MicrophoneError ? error.reason : 'unavailable');
      },
    );
  }

  /** Ignores what is heard for a moment: the note of the last answer is still ringing. */
  function wait() {
    quietUntilRef.current = Date.now() + WAIT_AFTER_ANSWER_MS;
  }

  return { state, problem, start, stop, wait };
}
