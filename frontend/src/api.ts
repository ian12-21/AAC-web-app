import type { ApiError, Board, Me } from '@shared/api';
import { auth } from './firebase';

type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE';

const GENERIC_ERROR = 'Nešto je pošlo po zlu. Pokušajte ponovno.';
const NETWORK_ERROR = 'Nema veze s poslužiteljem. Provjerite internet.';

// <T> = tip odgovora; svaki poziv ispod kaže što očekuje
async function request<T>(method: Method, path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    const token = await auth.currentUser?.getIdToken(); // sam osvježi token kad istekne
    res = await fetch(`/api${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error(NETWORK_ERROR); // preglednik bi inače javio "Failed to fetch"
  }

  if (res.status === 204) return undefined as T;

  // Kad backend ne radi, odgovor nije JSON (npr. HTML stranica ili prazno)
  const data: unknown = await res.json().catch(() => null);
  if (!res.ok) throw new Error((data as ApiError | null)?.error ?? GENERIC_ERROR);
  if (data === null) throw new Error(GENERIC_ERROR);
  return data as T;
}

export const api = {
  getMe: () => request<Me>('GET', '/me'),
  getBoard: () => request<Board>('GET', '/board'),
};
