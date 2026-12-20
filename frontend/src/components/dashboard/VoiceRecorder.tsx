import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { audioFileToWav } from '../../audioFile';
import type { AudioState } from '../../audioChange';
import {
  createRecorderControl,
  MAX_RECORDING_MS,
  recorderSupported,
  recordingErrorMessage,
  type RecorderControl,
} from '../../recorder';

interface VoiceRecorderProps {
  audioUrl: string | null; // snimka koja je već spremljena
  state: AudioState;
  onChange: (state: AudioState) => void;
}

const MAX_SECONDS = MAX_RECORDING_MS / 1000;

// Vlastiti glas za karticu: snimanje ili učitana datoteka; spremi se tek s cijelom formom
export default function VoiceRecorder({ audioUrl, state, onChange }: VoiceRecorderProps) {
  const [recording, setRecording] = useState(false);
  const [starting, setStarting] = useState(false); // preglednik pali mikrofon (ili pita za dozvolu)
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [converting, setConverting] = useState(false); // učitana datoteka se pretvara
  const [note, setNote] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const control = useRef<RecorderControl | null>(null);

  // Nastaje u efektu (ne u renderu), da ga React-ov dvostruki mount u razvoju ne ostavi ugašenog.
  // Zatvaranje forme, i usred snimanja ili dok se mikrofon pali: mikrofon se gasi.
  useEffect(() => {
    const current = createRecorderControl();
    control.current = current;
    return () => current.dispose();
  }, []);

  // Nova snimka još nije na serveru, pa je za slušanje treba lokalni URL
  const [newUrl, setNewUrl] = useState<string | null>(null);
  useEffect(() => {
    if (state.kind !== 'new') return;
    const url = URL.createObjectURL(state.blob);
    // oxlint-disable-next-line react/set-state-in-effect
    setNewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [state]);

  // Brojač sekundi dok traje snimanje
  useEffect(() => {
    if (!recording) return;
    const timer = setInterval(() => setSeconds(s => s + 1), 1000);
    return () => clearInterval(timer);
  }, [recording]);

  const playable = state.kind === 'new' ? newUrl : state.kind === 'keep' ? audioUrl : null;

  const canRecord = recorderSupported();
  const busy = recording || starting || converting;

  function finish(blob: Blob): void {
    setRecording(false);
    if (blob.size > 0) onChange({ kind: 'new', blob });
  }

  async function upload(event: ChangeEvent<HTMLInputElement>): Promise<void> {
    const file = event.target.files?.[0];
    event.target.value = ''; // ista datoteka se smije odabrati ponovno
    if (!file) return;
    setError(null);
    setNote(null);
    setConverting(true);
    try {
      const { blob, cut } = await audioFileToWav(file);
      onChange({ kind: 'new', blob });
      if (cut) setNote(`Datoteka je dulja od ${MAX_SECONDS} s, pa je spremljen samo početak. Poslušajte je.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Datoteka se ne može učitati.');
    } finally {
      setConverting(false);
    }
  }

  async function start(): Promise<void> {
    setError(null);
    setNote(null);
    setStarting(true);
    try {
      if (await control.current?.start(finish)) {
        setSeconds(0);
        setRecording(true);
      }
    } catch (err) {
      setError(recordingErrorMessage(err));
    } finally {
      setStarting(false);
    }
  }

  async function stop(): Promise<void> {
    await control.current?.stop();
  }

  function play(url: string): void {
    new Audio(url).play().catch(() => setError('Snimka se ne može pustiti.'));
  }

  const description =
    state.kind === 'new'
      ? 'Novi zvuk: spremit će se kad kliknete Spremi.'
      : playable
        ? 'Kartica ima snimljeni glas.'
        : 'Nema snimke: kartica koristi sintetizator.';

  return (
    <fieldset className="choices recorder">
      <legend>Vlastiti glas</legend>
      <p className="hint">
        {recording
          ? `Snimam... ${seconds} s (najviše ${MAX_SECONDS} s)`
          : converting
            ? 'Učitavam datoteku...'
            : description}
      </p>
      {!canRecord && <p className="hint">Ovaj preglednik ne može snimati, ali možete učitati zvučnu datoteku.</p>}
      <div className="row">
        {recording ? (
          <button type="button" className="button primary" onClick={() => void stop()}>
            Zaustavi
          </button>
        ) : (
          canRecord && (
            <button type="button" className="button" disabled={busy} onClick={() => void start()}>
              {playable ? 'Snimi ponovno' : 'Snimaj'}
            </button>
          )
        )}
        {!recording && (
          <button type="button" className="button" disabled={busy} onClick={() => fileInput.current?.click()}>
            Učitaj datoteku
          </button>
        )}
        <input ref={fileInput} type="file" accept="audio/*" hidden onChange={e => void upload(e)} />
        {playable && !busy && (
          <>
            <button type="button" className="button" onClick={() => play(playable)}>
              Poslušaj snimku
            </button>
            <button
              type="button"
              className="button danger"
              onClick={() => {
                setNote(null);
                onChange({ kind: 'remove' });
              }}
            >
              Ukloni snimku
            </button>
          </>
        )}
      </div>
      {note && <p className="hint">{note}</p>}
      {error && <p className="message error" role="alert">{error}</p>}
    </fieldset>
  );
}
