import { afterEach, describe, expect, it, vi } from 'vitest';

const { getIdToken } = vi.hoisted(() => ({ getIdToken: vi.fn(async () => 'token123') }));
const { signOut } = vi.hoisted(() => ({ signOut: vi.fn(async () => undefined) }));
vi.mock('./firebase', () => ({ auth: { currentUser: { getIdToken } } }));
vi.mock('firebase/auth', () => ({ signOut }));

import { api } from './api';

function mockFetch(impl: () => Promise<Response>) {
  const fetchMock = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(impl);
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
  signOut.mockClear();
  getIdToken.mockReset();
  getIdToken.mockImplementation(async () => 'token123');
});

const firebaseError = (code: string) => Object.assign(new Error(code), { code });

describe('api', () => {
  it('šalje token i vraća podatke', async () => {
    const board = { categories: [], cards: [] };
    const fetchMock = mockFetch(async () => Response.json(board));
    expect(await api.getBoard()).toEqual(board);
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe('/api/board');
    expect(init.headers).toMatchObject({ Authorization: 'Bearer token123' });
  });

  it('prenosi poruku backenda', async () => {
    mockFetch(async () => Response.json({ error: 'Niste prijavljeni' }, { status: 401 }));
    await expect(api.getMe()).rejects.toThrow('Niste prijavljeni');
  });

  it('bez mreže daje poruku na hrvatskom', async () => {
    mockFetch(async () => {
      throw new TypeError('Failed to fetch');
    });
    await expect(api.getBoard()).rejects.toThrow('Provjerite internet');
  });

  it('podnosi odgovor koji nije JSON', async () => {
    mockFetch(async () => new Response('<h1>Bad gateway</h1>', { status: 502 }));
    await expect(api.getBoard()).rejects.toThrow('Nešto je pošlo po zlu');
    mockFetch(async () => new Response('<html></html>', { status: 200 }));
    await expect(api.getBoard()).rejects.toThrow('Nešto je pošlo po zlu');
  });

  it('izmjene idu na prave rute', async () => {
    const fetchMock = mockFetch(async () => new Response(null, { status: 204 }));
    await api.deleteCard('a/b');
    await api.reorderCards(['x', 'y']);
    await api.updateCategory('c1', { name: 'Igre' });
    const calls = fetchMock.mock.calls.map(([url, init]) => [init.method, url, init.body]);
    expect(calls).toEqual([
      ['DELETE', '/api/cards/a%2Fb', undefined],
      ['PUT', '/api/cards/order', '{"ids":["x","y"]}'],
      ['PATCH', '/api/categories/c1', '{"name":"Igre"}'],
    ]);
  });

  it('piktogrami i članovi idu na prave rute', async () => {
    const fetchMock = mockFetch(async () => new Response(null, { status: 204 }));
    await api.searchArasaac('boli me');
    await api.getMembers();
    await api.addMember({ email: 'ana@vrtic.hr', role: 'member' });
    await api.removeMember('u/1');
    const calls = fetchMock.mock.calls.map(([url, init]) => [init.method, url, init.body]);
    expect(calls).toEqual([
      ['GET', '/api/arasaac/search?q=boli%20me', undefined],
      ['GET', '/api/members', undefined],
      ['POST', '/api/members', '{"email":"ana@vrtic.hr","role":"member"}'],
      ['DELETE', '/api/members/u%2F1', undefined],
    ]);
  });

  it('odbijena prijava (npr. uklonjen član) odjavljuje korisnika', async () => {
    mockFetch(async () => Response.json({ error: 'Neispravan ili istekao token' }, { status: 401 }));
    await expect(api.getBoard()).rejects.toThrow('Neispravan ili istekao token');
    expect(signOut).toHaveBeenCalledTimes(1);
  });

  it('ostale greške ne odjavljuju', async () => {
    mockFetch(async () => Response.json({ error: 'Nemate ovlasti za ovu radnju' }, { status: 403 }));
    await expect(api.getMembers()).rejects.toThrow('Nemate ovlasti');
    expect(signOut).not.toHaveBeenCalled();
  });

  it('odbijena spremljena prijava odjavljuje, a ne javlja grešku mreže', async () => {
    getIdToken.mockRejectedValue(firebaseError('auth/internal-error')); // INVALID_REFRESH_TOKEN
    const fetchMock = mockFetch(async () => Response.json({}));
    await expect(api.getBoard()).rejects.toThrow('Prijava je istekla');
    expect(signOut).toHaveBeenCalledTimes(1);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('bez mreže pri osvježavanju prijave ostaje prijavljen', async () => {
    getIdToken.mockRejectedValue(firebaseError('auth/network-request-failed'));
    mockFetch(async () => Response.json({}));
    await expect(api.getBoard()).rejects.toThrow('Provjerite internet');
    expect(signOut).not.toHaveBeenCalled();
  });
});
