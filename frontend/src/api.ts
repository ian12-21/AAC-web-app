import type {
  AddMemberRequest,
  ApiError,
  ArasaacResult,
  Board,
  Card,
  Category,
  CreateCardRequest,
  CreateCategoryRequest,
  Me,
  Member,
  UpdateCardRequest,
  UpdateCategoryRequest,
} from '@shared/api';
import { signOut } from 'firebase/auth';
import { authErrorCode } from './authErrors';
import { auth } from './firebase';

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

const GENERIC_ERROR = 'Nešto je pošlo po zlu. Pokušajte ponovno.';
const NETWORK_ERROR = 'Nema veze s poslužiteljem. Provjerite internet.';
const SESSION_EXPIRED = 'Prijava je istekla. Prijavite se ponovno.';

// <T> = tip odgovora; svaki poziv ispod kaže što očekuje
async function request<T>(method: Method, path: string, body?: unknown): Promise<T> {
  let token: string | undefined;
  try {
    token = await auth.currentUser?.getIdToken(); // sam osvježi token kad istekne
  } catch (err) {
    if (authErrorCode(err) === 'auth/network-request-failed') throw new Error(NETWORK_ERROR);
    // Spremljena prijava više ne vrijedi (npr. stara prijava iz emulatora, obrisan račun).
    // Odjava vodi na ekran za prijavu; inače bi korisnik zapeo na "nema veze".
    await signOut(auth).catch(() => undefined);
    throw new Error(SESSION_EXPIRED);
  }

  let res: Response;
  try {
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
  // 401: prijava više ne vrijedi (uklonjen član, promijenjena lozinka). Odjava vodi na ekran
  // za prijavu, umjesto da dashboard ostane otvoren i javlja samo greške.
  if (res.status === 401) await signOut(auth).catch(() => undefined);
  if (!res.ok) throw new Error((data as ApiError | null)?.error ?? GENERIC_ERROR);
  if (data === null) throw new Error(GENERIC_ERROR);
  return data as T;
}

export const api = {
  getMe: () => request<Me>('GET', '/me'),
  getBoard: () => request<Board>('GET', '/board'),

  createCategory: (category: CreateCategoryRequest) => request<Category>('POST', '/categories', category),
  updateCategory: (id: string, changes: UpdateCategoryRequest) =>
    request<Category>('PATCH', `/categories/${encodeURIComponent(id)}`, changes),
  deleteCategory: (id: string) => request<void>('DELETE', `/categories/${encodeURIComponent(id)}`),
  reorderCategories: (ids: string[]) => request<void>('PUT', '/categories/order', { ids }),

  createCard: (card: CreateCardRequest) => request<Card>('POST', '/cards', card),
  updateCard: (id: string, changes: UpdateCardRequest) =>
    request<Card>('PATCH', `/cards/${encodeURIComponent(id)}`, changes),
  deleteCard: (id: string) => request<void>('DELETE', `/cards/${encodeURIComponent(id)}`),
  reorderCards: (ids: string[]) => request<void>('PUT', '/cards/order', { ids }), // sve kartice jedne kategorije

  searchArasaac: (q: string) => request<ArasaacResult[]>('GET', `/arasaac/search?q=${encodeURIComponent(q)}`),

  // Samo admin (backend ostalima vraća 403)
  getMembers: () => request<Member[]>('GET', '/members'),
  addMember: (member: AddMemberRequest) => request<Member>('POST', '/members', member),
  removeMember: (uid: string) => request<void>('DELETE', `/members/${encodeURIComponent(uid)}`),
};
