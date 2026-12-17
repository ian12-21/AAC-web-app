import { afterEach, describe, expect, it, vi } from 'vitest';
import { recorderSupported, recordingErrorMessage, toAudioInput } from './recorder';

afterEach(() => vi.unstubAllGlobals());

describe('recorder', () => {
  it('prepoznaje format snimke (Safari mp4, ostali webm)', async () => {
    const data = new Uint8Array([104, 105]); // "hi"
    expect(await toAudioInput(new Blob([data], { type: 'audio/mp4;codecs=mp4a' }))).toEqual({
      base64: 'aGk=',
      contentType: 'audio/mp4',
    });
    expect((await toAudioInput(new Blob([data], { type: 'audio/webm;codecs=opus' }))).contentType).toBe('audio/webm');
    expect((await toAudioInput(new Blob([data]))).contentType).toBe('audio/webm');
  });

  it('greške mikrofona objasni na hrvatskom', () => {
    expect(recordingErrorMessage(new DOMException('', 'NotAllowedError'))).toBe(
      'Pristup mikrofonu nije dopušten. Dopustite ga u postavkama preglednika.',
    );
    expect(recordingErrorMessage(new DOMException('', 'NotFoundError'))).toBe('Mikrofon nije pronađen.');
    expect(recordingErrorMessage(new Error('x'))).toBe('Snimanje nije uspjelo.');
  });

  it('bez MediaRecordera snimanje nije podržano', () => {
    vi.stubGlobal('navigator', { mediaDevices: { getUserMedia: () => undefined } });
    vi.stubGlobal('MediaRecorder', undefined);
    expect(recorderSupported()).toBe(false);
    vi.stubGlobal('MediaRecorder', class {});
    expect(recorderSupported()).toBe(true);
    vi.stubGlobal('navigator', {});
    expect(recorderSupported()).toBe(false);
  });
});
