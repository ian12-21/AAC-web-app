// Učitana zvučna datoteka (mp3, m4a, wav, ogg...) → kratki mono wav koji svaki preglednik može pustiti
import { MAX_RECORDING_MS } from './recorder';

export const MAX_FILE_MB = 20; // veće datoteke ni ne otvaramo (pjesme, cijeli razgovori)
const SAMPLE_RATE = 22050;     // dovoljno za govor; 10 s ≈ 440 KB
const SILENCE = 0.01;          // tiše od ovoga je tišina
const PAD_SECONDS = 0.05;      // malo prostora oko zvuka, da tihi početak riječi ne bude odrezan

// Prvi i (zadnji + 1) uzorak koji nije tišina, u bilo kojem kanalu; null ako zvuka nema
export function soundBounds(channels: Float32Array[]): { start: number; end: number } | null {
  const length = channels[0]?.length ?? 0;
  const loud = (i: number) => channels.some(data => Math.abs(data[i]!) > SILENCE);
  let start = 0;
  while (start < length && !loud(start)) start++;
  if (start === length) return null;
  let end = length;
  while (end > start && !loud(end - 1)) end--;
  return { start, end };
}

// 16-bitni PCM wav, jedan kanal
export function encodeWav(samples: Float32Array, sampleRate: number): Blob {
  const view = new DataView(new ArrayBuffer(44 + samples.length * 2));
  const writeText = (offset: number, value: string) =>
    [...value].forEach((char, i) => view.setUint8(offset + i, char.charCodeAt(0)));

  writeText(0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  writeText(8, 'WAVE');
  writeText(12, 'fmt ');
  view.setUint32(16, 16, true);             // veličina fmt dijela
  view.setUint16(20, 1, true);              // PCM
  view.setUint16(22, 1, true);              // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // bajtova u sekundi
  view.setUint16(32, 2, true);              // bajtova po uzorku
  view.setUint16(34, 16, true);             // bitova po uzorku
  writeText(36, 'data');
  view.setUint32(40, samples.length * 2, true);

  samples.forEach((sample, i) => {
    const s = Math.max(-1, Math.min(1, sample));
    view.setInt16(44 + i * 2, Math.round(s < 0 ? s * 32768 : s * 32767), true);
  });
  return new Blob([view], { type: 'audio/wav' });
}

export interface ConvertedAudio {
  blob: Blob;
  cut: boolean; // zvuk je bio dulji od dopuštenog, pa je spremljen samo početak
}

export async function audioFileToWav(file: File, maxMs = MAX_RECORDING_MS): Promise<ConvertedAudio> {
  if (file.size > MAX_FILE_MB * 1024 * 1024) {
    throw new Error(`Datoteka je prevelika (najviše ${MAX_FILE_MB} MB).`);
  }

  let decoded: AudioBuffer;
  try {
    // Preglednik dekodira što zna (mp3, m4a, wav, ogg...) i odmah prebaci na SAMPLE_RATE
    decoded = await new OfflineAudioContext(1, 1, SAMPLE_RATE).decodeAudioData(await file.arrayBuffer());
  } catch {
    throw new Error('Ova datoteka se ne može otvoriti kao zvuk. Pokušajte s MP3, M4A ili WAV datotekom.');
  }

  const channels = Array.from({ length: decoded.numberOfChannels }, (_, i) => decoded.getChannelData(i));
  const bounds = soundBounds(channels);
  if (!bounds) throw new Error('U datoteci nema zvuka.');

  const pad = Math.round(PAD_SECONDS * SAMPLE_RATE);
  const maxFrames = Math.round((maxMs / 1000) * SAMPLE_RATE);
  const start = Math.max(0, bounds.start - pad);
  const end = Math.min(decoded.length, bounds.end + pad);
  const length = Math.min(end - start, maxFrames);

  // Stereo i više kanala: prosjek u jedan kanal
  const mono = new Float32Array(length);
  for (const data of channels) {
    for (let i = 0; i < length; i++) mono[i] = (mono[i] ?? 0) + (data[start + i] ?? 0) / channels.length;
  }
  return { blob: encodeWav(mono, SAMPLE_RATE), cut: end - start > maxFrames };
}
