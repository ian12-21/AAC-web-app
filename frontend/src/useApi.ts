import { useCallback, useEffect, useState } from 'react';

export interface ApiState<T> {
  data: T | null; // null dok se ne učita; kod ponovnog učitavanja ostaju stari podaci
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
}

// Generički hook: radi za bilo koji poziv API-ja, a tip podataka zna sam.
// `fetcher` mora biti stabilna funkcija (npr. api.getBoard), a ne nova
// arrow funkcija u svakom renderu, inače bi se podaci učitavali beskonačno.
export function useApi<T>(fetcher: () => Promise<T>): ApiState<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await fetcher());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Nešto je pošlo po zlu');
    } finally {
      setLoading(false);
    }
  }, [fetcher]);

  useEffect(() => {
    // Prvo učitavanje: stanje je već { loading: true, error: null }, pa nema dodatnog rendera
    // oxlint-disable-next-line react/set-state-in-effect
    void reload();
  }, [reload]);

  return { data, loading, error, reload };
}
