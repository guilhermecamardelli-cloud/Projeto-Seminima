import { MicrophoneError } from '../errors.ts';
import type { Microphone, MicrophoneInput } from '../platform.ts';

/** Enough samples for the lowest guitar string (ADR-0012). */
const FRAME_SIZE = 4096;

/**
 * The browser's microphone (US-405): getUserMedia and an AnalyserNode that keeps only the last
 * frame. The browser's voice processing is off, so that it does not bend the sound of the string.
 */
export function createWebMicrophone(
  devices: Pick<MediaDevices, 'getUserMedia'> | undefined,
  createContext: () => AudioContext,
): Microphone {
  return {
    open: async (): Promise<MicrophoneInput> => {
      if (devices === undefined) throw new MicrophoneError('unavailable');
      let stream: MediaStream;
      try {
        stream = await devices.getUserMedia({
          audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
        });
      } catch (cause) {
        const denied = cause instanceof DOMException && cause.name === 'NotAllowedError';
        throw new MicrophoneError(denied ? 'denied' : 'unavailable', { cause });
      }
      const context = createContext();
      const analyser = context.createAnalyser();
      analyser.fftSize = FRAME_SIZE;
      context.createMediaStreamSource(stream).connect(analyser);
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
