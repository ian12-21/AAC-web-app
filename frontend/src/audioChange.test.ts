import { describe, expect, it } from 'vitest';
import { audioChange } from './audioChange';

describe('audioChange', () => {
  it('nepromijenjena snimka: polje audio se ne šalje, pa snimka ostaje', async () => {
    expect('audio' in (await audioChange({ kind: 'keep' }))).toBe(false);
  });

  it('uklonjena snimka šalje null', async () => {
    expect(await audioChange({ kind: 'remove' })).toEqual({ audio: null });
  });

  it('nova snimka šalje base64', async () => {
    const blob = new Blob([new Uint8Array([104, 105])], { type: 'audio/webm' });
    expect(await audioChange({ kind: 'new', blob })).toEqual({
      audio: { base64: 'aGk=', contentType: 'audio/webm' },
    });
  });
});
