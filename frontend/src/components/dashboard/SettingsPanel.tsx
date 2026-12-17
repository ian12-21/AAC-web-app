import { useEffect, useState, type FormEvent } from 'react';
import { isValidPin, MAX_COLUMNS, MIN_COLUMNS, type Settings } from '../../settings';
import { getVoices, onVoicesChanged, speak } from '../../speech';
import VoiceWarning from './VoiceWarning';

interface SettingsPanelProps {
  settings: Settings;
  onChange: (settings: Settings) => void;
}

const COLUMN_OPTIONS = Array.from({ length: MAX_COLUMNS - MIN_COLUMNS + 1 }, (_, i) => MIN_COLUMNS + i);

export default function SettingsPanel({ settings, onChange }: SettingsPanelProps) {
  const [voices, setVoices] = useState(getVoices);
  const [newPin, setNewPin] = useState('');
  const [pinMessage, setPinMessage] = useState<string | null>(null);

  // Preglednik glasove učitava naknadno
  useEffect(() => onVoicesChanged(() => setVoices(getVoices())), []);

  const update = (changes: Partial<Settings>) => onChange({ ...settings, ...changes });

  function handlePin(event: FormEvent): void {
    event.preventDefault();
    if (!isValidPin(newPin)) {
      setPinMessage('PIN mora imati točno 4 znamenke.');
      return;
    }
    update({ pin: newPin });
    setNewPin('');
    setPinMessage('PIN je spremljen.');
  }

  return (
    <section className="section">
      <h2>Postavke</h2>
      <p className="hint">Postavke vrijede samo za ovo računalo ili tablet.</p>
      <VoiceWarning />

      <fieldset className="choices">
        <legend>Broj stupaca na ploči</legend>
        {COLUMN_OPTIONS.map(n => (
          <label key={n} className="choice">
            <input
              type="radio"
              name="columns"
              checked={settings.columns === n}
              onChange={() => update({ columns: n })}
            />
            {n}
          </label>
        ))}
      </fieldset>

      <label className="field">
        Brzina govora: {settings.rate.toFixed(1).replace('.', ',')}
        <input
          type="range"
          min={0.5}
          max={1.5}
          step={0.1}
          value={settings.rate}
          onChange={e => update({ rate: Number(e.target.value) })}
        />
      </label>

      <label className="field">
        Glas
        <select value={settings.voiceURI ?? ''} onChange={e => update({ voiceURI: e.target.value || null })}>
          <option value="">Automatski (hrvatski ako postoji)</option>
          {voices.map(voice => (
            <option key={voice.voiceURI} value={voice.voiceURI}>
              {voice.name} ({voice.lang})
            </option>
          ))}
        </select>
      </label>
      <button
        type="button"
        className="button"
        onClick={() => speak('Dobar dan, ovako zvuči ploča.', settings.rate, settings.voiceURI)}
      >
        Poslušaj
      </button>

      <h3>PIN za izlaz iz ploče</h3>
      <p className="hint">
        {settings.pin
          ? 'PIN je postavljen. Ako ga zaboravite, na ekranu za PIN odaberite "Zaboravljen PIN? Odjava" i ponovno se prijavite.'
          : 'Bez PIN-a se iz ploče izlazi samo držanjem gumba ✕ 3 sekunde.'}
      </p>
      <form className="row" onSubmit={handlePin}>
        <label className="field">
          {settings.pin ? 'Novi PIN' : 'PIN'} (4 znamenke)
          <input
            type="password"
            inputMode="numeric"
            autoComplete="off"
            maxLength={4}
            value={newPin}
            onChange={e => setNewPin(e.target.value.replace(/\D/g, ''))}
          />
        </label>
        <button type="submit" className="button primary">
          Spremi PIN
        </button>
        {settings.pin && (
          <button
            type="button"
            className="button"
            onClick={() => {
              update({ pin: null });
              setPinMessage('PIN je uklonjen.');
            }}
          >
            Ukloni PIN
          </button>
        )}
      </form>
      <p className="message" role="status">{pinMessage}</p>
    </section>
  );
}
