import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { HttpError } from '../http.js';
import { fetchPictogram, searchPictograms } from './arasaac.js';

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]);

// Lažni fetch: pamti zatraženi URL i vraća zadani odgovor
function stub(response: () => Response) {
  const urls: string[] = [];
  const fetchFn = (async (input: string | URL | Request) => {
    urls.push(String(input));
    return response();
  }) as typeof fetch;
  return { fetchFn, urls };
}

const hits = (n: number) => Response.json(Array.from({ length: n }, (_, i) => ({ _id: i + 1 })));
const status = (code: number) => () => new Response('', { status: code });

const rejectsWith = (promise: Promise<unknown>, code: number) =>
  assert.rejects(promise, (err: unknown) => err instanceof HttpError && err.status === code);

describe('searchPictograms', () => {
  it('traži na hrvatskom i kodira riječ u URL-u', async () => {
    for (const [q, encoded] of [
      ['boli me', 'boli%20me'],
      ['a/b', 'a%2Fb'],
      ['čaša', '%C4%8Da%C5%A1a'],
    ]) {
      const { fetchFn, urls } = stub(() => hits(1));
      await searchPictograms(q!, fetchFn);
      assert.equal(urls[0], `https://api.arasaac.org/v1/pictograms/hr/search/${encoded}`);
    }
  });

  it('vraća najviše 30 rezultata s linkom na sliku', async () => {
    const { fetchFn } = stub(() => hits(40));
    const results = await searchPictograms('voda', fetchFn);
    assert.equal(results.length, 30);

    const one = stub(() => Response.json([{ _id: 2248, keywords: [] }]));
    assert.deepEqual(await searchPictograms('voda', one.fetchFn), [
      { id: 2248, imageUrl: 'https://static.arasaac.org/pictograms/2248/2248_300.png' },
    ]);
  });

  it('bez rezultata (ARASAAC vrati 404) daje prazan popis', async () => {
    assert.deepEqual(await searchPictograms('xyz', stub(status(404)).fetchFn), []);
  });

  it('kad ARASAAC ne radi, javlja 502', async () => {
    await rejectsWith(searchPictograms('voda', stub(status(500)).fetchFn), 502);
    const broken = (async () => {
      throw new TypeError('fetch failed');
    }) as typeof fetch;
    await rejectsWith(searchPictograms('voda', broken), 502);
  });
});

describe('fetchPictogram', () => {
  it('nepostojeći piktogram javlja 404', async () => {
    await rejectsWith(fetchPictogram(7, stub(status(404)).fetchFn), 404);
  });

  it('vraća bajtove slike', async () => {
    const { fetchFn, urls } = stub(() => new Response(PNG));
    assert.deepEqual(await fetchPictogram(7, fetchFn), PNG);
    assert.equal(urls[0], 'https://api.arasaac.org/v1/pictograms/7?download=false');
  });

  it('kad ARASAAC ne radi, javlja 502', async () => {
    await rejectsWith(fetchPictogram(7, stub(status(503)).fetchFn), 502);
  });
});

describe('ARASAAC koji ne odgovara', () => {
  it('zahtjev ima rok, a istek roka javlja 502', async () => {
    const signals: unknown[] = [];
    const hanging = (async (_url: string | URL | Request, init?: RequestInit) => {
      signals.push(init?.signal);
      throw new DOMException('Isteklo', 'TimeoutError');
    }) as typeof fetch;
    await rejectsWith(searchPictograms('voda', hanging), 502);
    await rejectsWith(fetchPictogram(7, hanging), 502);
    assert.equal(signals.length, 2);
    assert.ok(signals.every(signal => signal instanceof AbortSignal), 'fetch mora dobiti signal s rokom');
  });

  it('prekid usred preuzimanja slike također javlja 502', async () => {
    const broken = new ReadableStream({
      pull(controller) {
        controller.error(new DOMException('Isteklo', 'TimeoutError'));
      },
    });
    await rejectsWith(fetchPictogram(7, stub(() => new Response(broken)).fetchFn), 502);
  });
});
