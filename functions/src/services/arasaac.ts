// ARASAAC: besplatni AAC piktogrami (https://arasaac.org, licenca CC BY-NC-SA)
import { HttpError } from '../http.js';
import type { ArasaacResult } from '../types/api.js';

type Fetch = typeof fetch;

const API = 'https://api.arasaac.org/v1/pictograms';
const MAX_RESULTS = 30;
const TIMEOUT_MS = 8000; // ARASAAC koji visi ne smije zadržati spremanje kartice do isteka funkcije
const unavailable = () => new HttpError(502, 'ARASAAC trenutno nije dostupan');

// fetchFn se može zamijeniti u testovima, da ne ovise o mreži
async function get(url: string, fetchFn: Fetch): Promise<Response> {
  try {
    return await fetchFn(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch {
    throw unavailable();
  }
}

export async function searchPictograms(q: string, fetchFn: Fetch = fetch): Promise<ArasaacResult[]> {
  const res = await get(`${API}/hr/search/${encodeURIComponent(q)}`, fetchFn);
  if (res.status === 404) return []; // ARASAAC tako javlja da nema rezultata
  if (!res.ok) throw unavailable();

  const hits = (await res.json().catch(() => null)) as { _id: number }[] | null;
  if (!Array.isArray(hits)) throw unavailable();
  return hits.slice(0, MAX_RESULTS).map(({ _id: id }) => ({
    id,
    imageUrl: `https://static.arasaac.org/pictograms/${id}/${id}_300.png`,
  }));
}

export async function fetchPictogram(id: number, fetchFn: Fetch = fetch): Promise<Buffer> {
  const res = await get(`${API}/${id}?download=false`, fetchFn);
  if (res.status === 404) throw new HttpError(404, 'Piktogram nije pronađen');
  if (!res.ok) throw unavailable();
  try {
    return Buffer.from(await res.arrayBuffer()); // i čitanje slike pada pod rok iz get()
  } catch {
    throw unavailable();
  }
}
