import { describe, expect, it } from 'vitest';
import { encodeWav, soundBounds } from './audioFile';

const text = (view: DataView, offset: number, length: number) =>
  String.fromCharCode(...Array.from({ length }, (_, i) => view.getUint8(offset + i)));

describe('učitana zvučna datoteka', () => {
  it('wav ima ispravno zaglavlje (mono, 16 bit) i uzorke', async () => {
    const blob = encodeWav(new Float32Array([0, 1, -1, 0.5]), 22050);
    expect(blob.type).toBe('audio/wav');
    const view = new DataView(await blob.arrayBuffer());
    expect(view.byteLength).toBe(44 + 4 * 2);
    expect(text(view, 0, 4)).toBe('RIFF');
    expect(view.getUint32(4, true)).toBe(36 + 8);
    expect(text(view, 8, 8)).toBe('WAVEfmt ');
    expect(view.getUint16(20, true)).toBe(1); // PCM
    expect(view.getUint16(22, true)).toBe(1); // mono
    expect(view.getUint32(24, true)).toBe(22050);
    expect(view.getUint32(28, true)).toBe(22050 * 2);
    expect(view.getUint16(34, true)).toBe(16);
    expect(text(view, 36, 4)).toBe('data');
    expect(view.getUint32(40, true)).toBe(8);
    expect([0, 1, 2, 3].map(i => view.getInt16(44 + i * 2, true))).toEqual([0, 32767, -32768, 16384]);
  });

  it('preskoči tišinu na početku i kraju, pazeći na sve kanale', () => {
    const left = new Float32Array([0, 0, 0, 0.5, 0, 0]);
    const right = new Float32Array([0, 0.3, 0, 0, 0.4, 0]);
    expect(soundBounds([left, right])).toEqual({ start: 1, end: 5 });
    expect(soundBounds([left])).toEqual({ start: 3, end: 4 });
  });

  it('datoteka bez zvuka nema granica', () => {
    expect(soundBounds([new Float32Array([0, 0.001, -0.001])])).toBeNull();
  });
});
