import { useEffect, useRef, useState } from 'react';
import type { AudioState } from '../../audioChange';
import { MAX_RECORDING_MS, recorderSupported, recordingErrorMessage, startRecording } from '../../recorder';

interface VoiceRecorderProps {
  audioUrl: string | null; // snimka koja je već spremljena
  state: AudioState;
  onChange: (state: AudioState) => void;
}

const MAX_SECONDS = MAX_RECORDING_MS / 1000;

// Snimanje vlastitog glasa za karticu; snimka se spremi tek s cijelom formom
export default function VoiceRecorder({ audioUrl, state, onChange }: VoiceRecorderProps) {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const stopRef = useRef<(() => Promise<Blob>) | null>(null);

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

  // Izlazak iz forme usred snimanja: ugasi mikrofon
  useEffect(() => () => void stopRef.current?.(), []);

  const playable = state.kind === 'new' ? newUrl : state.kind === 'keep' ? audioUrl : null;

  if (!recorderSupported()) {
    return <p className="hint">Ovaj preglednik ne može snimati zvuk. Kartica će koristiti sintetizator.</p>;
  }

  function finish(blob: Blob): void {
    stopRef.current = null;
    setRecording(false);
    if (blob.size > 0) onChange({ kind: 'new', blob });
  }

  async function start(): Promise<void> {
    setError(null);
    try {
      stopRef.current = await startRecording(finish);
      setSeconds(0);
      setRecording(true);
    } catch (err) {
      setError(recordingErrorMessage(err));
    }
  }

  async function stop(): Promise<void> {
    const stopFn = stopRef.current;
    if (stopFn) finish(await stopFn());
  }

  function play(url: string): void {
    new Audio(url).play().catch(() => setError('Snimka se ne može pustiti.'));
  }

  const description =
    state.kind === 'new'
      ? 'Nova snimka: spremit će se kad kliknete Spremi.'
      : playable
        ? 'Kartica ima snimljeni glas.'
        : 'Nema snimke: kartica koristi sintetizator.';

  return (
    <fieldset className="choices recorder">
      <legend>Snimljeni glas</legend>
      <p className="hint">{recording ? `Snimam... ${seconds} s (najviše ${MAX_SECONDS} s)` : description}</p>
      <div className="row">
        {recording ? (
          <button type="button" className="button primary" onClick={() => void stop()}>
            Zaustavi
          </button>
        ) : (
          <button type="button" className="button" onClick={() => void start()}>
            {playable ? 'Snimi ponovno' : 'Snimaj'}
          </button>
        )}
        {playable && !recording && (
          <>
            <button type="button" className="button" onClick={() => play(playable)}>
              Poslušaj snimku
            </button>
            <button type="button" className="button danger" onClick={() => onChange({ kind: 'remove' })}>
              Ukloni snimku
            </button>
          </>
        )}
      </div>
      {error && <p className="message error" role="alert">{error}</p>}
    </fieldset>
  );
}
