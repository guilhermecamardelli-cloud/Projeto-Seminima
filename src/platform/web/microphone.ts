import { MicrophoneError } from '../errors.ts';
import type { Microphone, MicrophoneInput } from '../platform.ts';

/** Enough samples for the lowest guitar string (ADR-0012). */
const FRAME_SIZE = 4096;
/** Above the highest fundamental the tuner looks for. */
const LOW_PASS_HZ = 1500;

/**
 * The browser's microphone (US-405): getUserMedia and an AnalyserNode that keeps only the last
 * frame. The browser's voice processing is off, so that it does not bend the sound of the string.
 */
/** Call open() inside the user's tap, not after an await or in an effect. */
export function createWebMicrophone(
  devices: Pick<MediaDevices, 'getUserMedia'> | undefined,
  createContext: () => AudioContext,
): Microphone {
  return {
    open: async (): Promise<MicrophoneInput> => {
      if (devices === undefined) throw new MicrophoneError('unavailable');
      // Before any await, while the tap that called open() still counts as a user gesture:
      // Safari keeps a context started later paused, and it hears only silence (#119).
      const context = createContext();
      void context.resume();
      let stream: MediaStream;
      try {
        stream = await devices.getUserMedia({
          audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
        });
      } catch (cause) {
        const denied = cause instanceof DOMException && cause.name === 'NotAllowedError';
        void context.close();
        throw new MicrophoneError(denied ? 'denied' : 'unavailable', { cause });
      }
      if (context.state !== 'running') void context.resume();
      // Strings sound below ~1.4 kHz: cutting the hiss above helps hear a quiet string (#122).
      const lowPass = context.createBiquadFilter();
      lowPass.type = 'lowpass';
      lowPass.frequency.value = LOW_PASS_HZ;
      const analyser = context.createAnalyser();
      analyser.fftSize = FRAME_SIZE;
      context.createMediaStreamSource(stream).connect(lowPass).connect(analyser);
      let open = true;
      return {
        sampleRate: context.sampleRate,
        read: (frame) => {
          if (open) analyser.getFloatTimeDomainData(frame);
        },
        close: () => {
          if (!open) return;
          open = false;
          for (const track of stream.getTracks()) track.stop();
          void context.close();
        },
      };
    },
  };
}
