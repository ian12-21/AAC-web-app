// Snimanje vlastitog glasa za karticu (mikrofon radi samo na HTTPS-u ili localhostu)
import type { AudioInput } from '@shared/api';
import { blobToBase64 } from './image';

export const MAX_RECORDING_MS = 10_000; // riječ ili kratka rečenica; drži zahtjev malim

export const recorderSupported = (): boolean =>
  typeof navigator !== 'undefined' &&
  typeof navigator.mediaDevices?.getUserMedia === 'function' &&
  typeof MediaRecorder !== 'undefined';

// Pokreni snimanje; vraća funkciju koja ga zaustavlja i daje snimku.
// Nakon MAX_RECORDING_MS snimanje stane samo i snimka stigne kroz onAutoStop.
export async function startRecording(onAutoStop: (blob: Blob) => void): Promise<() => Promise<Blob>> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  let recorder: MediaRecorder;
  try {
    recorder = new MediaRecorder(stream);
  } catch (err) {
    stream.getTracks().forEach(track => track.stop());
    throw err;
  }
  const chunks: Blob[] = [];
  recorder.ondataavailable = event => chunks.push(event.data);

  const finished = new Promise<Blob>(resolve => {
    recorder.onstop = () => {
      stream.getTracks().forEach(track => track.stop()); // ugasi mikrofon (i ikonu u pregledniku)
      resolve(new Blob(chunks, { type: recorder.mimeType }));
    };
  });

  const stop = (): Promise<Blob> => {
    clearTimeout(timer);
    if (recorder.state !== 'inactive') recorder.stop();
    return finished;
  };
  const timer = setTimeout(() => void stop().then(onAutoStop), MAX_RECORDING_MS);

  recorder.start();
  return stop;
}

// Chrome i Edge snimaju u webm, Safari u mp4; učitana datoteka je već pretvorena u wav
export async function toAudioInput(blob: Blob): Promise<AudioInput> {
  const contentType = blob.type.startsWith('audio/mp4')
    ? 'audio/mp4'
    : blob.type === 'audio/wav'
      ? 'audio/wav'
      : 'audio/webm';
  return { base64: await blobToBase64(blob), contentType };
}

export function recordingErrorMessage(err: unknown): string {
  const name = (err as { name?: unknown } | null)?.name;
  if (name === 'NotAllowedError') return 'Pristup mikrofonu nije dopušten. Dopustite ga u postavkama preglednika.';
  if (name === 'NotFoundError') return 'Mikrofon nije pronađen.';
  return 'Snimanje nije uspjelo.';
}

// Jedno snimanje u isto vrijeme, i nikad mikrofon koji ostane upaljen nakon zatvaranja forme
export interface RecorderControl {
  start(onDone: (blob: Blob) => void): Promise<boolean>; // false: već snima/pali se, ili je zatvoreno
  stop(): Promise<void>;
  dispose(): void; // forma se zatvorila: ugasi mikrofon, snimku odbaci
}

export function createRecorderControl(start = startRecording): RecorderControl {
  let starting = false;
  let stopFn: (() => Promise<Blob>) | null = null;
  let disposed = false;
  let done: ((blob: Blob) => void) | null = null;

  const finish = (blob: Blob) => {
    stopFn = null;
    if (!disposed) done?.(blob);
  };

  return {
    async start(onDone) {
      if (starting || stopFn || disposed) return false;
      starting = true;
      done = onDone;
      try {
        const stop = await start(finish);
        if (disposed) {
          void stop(); // forma je zatvorena dok je preglednik palio mikrofon
          return false;
        }
        stopFn = stop;
        return true;
      } finally {
        starting = false;
      }
    },
    async stop() {
      const stop = stopFn;
      if (stop) finish(await stop());
    },
    dispose() {
      disposed = true;
      void stopFn?.();
      stopFn = null;
    },
  };
}
