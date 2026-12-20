import { afterEach, describe, expect, it, vi } from 'vitest';
import { createRecorderControl, recorderSupported, recordingErrorMessage, toAudioInput } from './recorder';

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
    expect((await toAudioInput(new Blob([data], { type: 'audio/wav' }))).contentType).toBe('audio/wav');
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

describe('createRecorderControl', () => {
  // Lažno pokretanje mikrofona koje završi tek kad ga test pusti
  function fakeStart() {
    const calls: { resolve: (stop: () => Promise<Blob>) => void; stopped: boolean }[] = [];
    const start = (_onAutoStop: (blob: Blob) => void) =>
      new Promise<() => Promise<Blob>>(resolve => {
        const call = { resolve, stopped: false };
        calls.push(call);
      });
    const stopFor = (i: number) => async () => {
      calls[i]!.stopped = true;
      return new Blob(['x']);
    };
    return { start, calls, stopFor };
  }

  it('dvostruki klik na Snimaj pokreće mikrofon samo jednom', async () => {
    const fake = fakeStart();
    const control = createRecorderControl(fake.start);
    const first = control.start(() => {});
    const second = await control.start(() => {});
    expect(second).toBe(false);
    expect(fake.calls).toHaveLength(1);
    fake.calls[0]!.resolve(fake.stopFor(0));
    expect(await first).toBe(true);
  });

  it('zatvorena forma dok se mikrofon pali: mikrofon se odmah gasi, snimka se odbacuje', async () => {
    const fake = fakeStart();
    const control = createRecorderControl(fake.start);
    const onDone = vi.fn();
    const started = control.start(onDone);
    control.dispose();
    fake.calls[0]!.resolve(fake.stopFor(0));
    expect(await started).toBe(false);
    await Promise.resolve();
    expect(fake.calls[0]!.stopped).toBe(true);
    expect(onDone).not.toHaveBeenCalled();
  });

  it('zaustavljanje daje snimku kroz onDone', async () => {
    const fake = fakeStart();
    const control = createRecorderControl(fake.start);
    const onDone = vi.fn();
    const started = control.start(onDone);
    fake.calls[0]!.resolve(fake.stopFor(0));
    await started;
    await control.stop();
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(fake.calls[0]!.stopped).toBe(true);
  });
});
