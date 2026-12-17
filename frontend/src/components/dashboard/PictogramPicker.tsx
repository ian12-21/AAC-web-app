import { useState, type KeyboardEvent } from 'react';
import type { ArasaacResult } from '@shared/api';
import { api } from '../../api';
import ArasaacCredit from './ArasaacCredit';

interface PictogramPickerProps {
  initialQuery: string;
  selectedId: number | null;
  onPick: (result: ArasaacResult) => void;
}

// Pretraga ARASAAC piktograma (na hrvatskom) i odabir jednog
export default function PictogramPicker({ initialQuery, selectedId, onPick }: PictogramPickerProps) {
  const [query, setQuery] = useState(initialQuery);
  const [searched, setSearched] = useState('');
  const [results, setResults] = useState<ArasaacResult[]>([]);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function search(): Promise<void> {
    const q = query.trim();
    if (!q) {
      setStatus('Upišite riječ za pretragu.');
      return;
    }
    setBusy(true);
    setStatus('Tražim...');
    try {
      const found = await api.searchArasaac(q);
      setResults(found);
      setSearched(q);
      setStatus(found.length === 0 ? `Nema piktograma za "${q}". Pokušajte drugu riječ.` : null);
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Pretraga nije uspjela.');
    } finally {
      setBusy(false);
    }
  }

  // Enter u polju bi inače poslao cijelu formu kartice
  function handleKey(event: KeyboardEvent<HTMLInputElement>): void {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    void search();
  }

  return (
    <div className="picker">
      <div className="row">
        <label className="field">
          Traži piktogram
          <input value={query} maxLength={100} onChange={e => setQuery(e.target.value)} onKeyDown={handleKey} />
        </label>
        <button type="button" className="button" disabled={busy} onClick={() => void search()}>
          Traži
        </button>
      </div>
      <p className="message" role="status">{status}</p>
      {results.length > 0 && (
        <div className="picker-grid">
          {results.map((result, i) => (
            <button
              key={result.id}
              type="button"
              className={result.id === selectedId ? 'picker-item selected' : 'picker-item'}
              aria-label={`${searched}, piktogram ${i + 1}`}
              aria-pressed={result.id === selectedId}
              onClick={() => onPick(result)}
            >
              <img src={result.imageUrl} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      )}
      <ArasaacCredit />
    </div>
  );
}
