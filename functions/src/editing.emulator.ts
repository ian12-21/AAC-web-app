// Testovi uređivanja s emulatorima (npm run test:emulator): kategorije, kartice, slike, izolacija.
import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, before, describe, it } from 'node:test';
import app from './app.js';
import { auth, bucket, db } from './firebase.js';
import { createInstitution } from './services/institutions.js';
import { saveImage, withNewFiles } from './services/storage.js';
import type { Board, Card, Category, ImageInput } from './types/api.js';
import type { CardDoc, CategoryDoc } from './types/db.js';

const PASSWORD = 'tajna-lozinka';
const PNG: ImageInput = {
  type: 'upload',
  contentType: 'image/png',
  base64: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==',
};

let server: Server;
let base: string;
let zora: string; // ustanova koja uređuje
let tokenZora: string;
let tokenRijeka: string;

async function login(email: string): Promise<string> {
  const { uid } = await auth.getUserByEmail(email);
  await auth.updateUser(uid, { password: PASSWORD });
  const res = await fetch(
    `http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=test`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: PASSWORD, returnSecureToken: true }),
    },
  );
  const { idToken } = (await res.json()) as { idToken: string };
  assert.ok(idToken);
  return idToken;
}

const call = (token: string, method: string, path: string, body?: unknown) =>
  fetch(`${base}/api${path}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

async function json<T>(res: Response, status: number): Promise<T> {
  assert.equal(res.status, status, await res.clone().text());
  return (await res.json()) as T;
}

const fileExists = async (path: string | null) => !!path && (await bucket().file(path).exists())[0];
const cardDoc = async (id: string) => (await db.doc(`institutions/${zora}/cards/${id}`).get()).data() as CardDoc;
const getBoard = async (token: string) => json<Board>(await call(token, 'GET', '/board'), 200);

before(async () => {
  assert.ok(process.env.FIREBASE_STORAGE_EMULATOR_HOST, 'Storage emulator mora raditi');
  server = app.listen(0);
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  zora = (await createInstitution(auth, db, { name: 'Vrtić Zora', email: 'eva@zora.hr' })).institutionId;
  await createInstitution(auth, db, { name: 'Centar Rijeka', email: 'iva@rijeka.hr' });
  tokenZora = await login('eva@zora.hr');
  tokenRijeka = await login('iva@rijeka.hr');
});

after(() => {
  server.close();
});

describe('uređivanje', () => {
  it('nova kategorija s 3 kartice pojavi se na ploči, redom i sa slikama', async () => {
    const category = await json<Category>(
      await call(tokenZora, 'POST', '/categories', { name: ' Igre ', image: PNG }),
      201,
    );
    assert.equal(category.name, 'Igre');
    assert.equal(category.order, 3); // iza tri početne kategorije

    for (const label of ['Lopta', 'Kocke', 'Slagalica']) {
      await json<Card>(await call(tokenZora, 'POST', '/cards', { categoryId: category.id, label, image: PNG }), 201);
    }
    const board = await getBoard(tokenZora);
    const cards = board.cards.filter(c => c.categoryId === category.id);
    assert.deepEqual(cards.map(c => [c.label, c.order]), [['Lopta', 0], ['Kocke', 1], ['Slagalica', 2]]);
    for (const card of cards) {
      assert.ok(card.imageUrl.includes('token='), card.imageUrl);
      assert.ok(await fileExists((await cardDoc(card.id)).imagePath));
    }
    const img = await fetch(cards[0]!.imageUrl);
    assert.equal(img.status, 200);
    assert.equal(img.headers.get('content-type'), 'image/png');
  });

  it('nova slika kartice briše staru datoteku', async () => {
    const [category] = (await getBoard(tokenZora)).categories;
    const card = await json<Card>(
      await call(tokenZora, 'POST', '/cards', { categoryId: category!.id, label: 'Auto', image: PNG }),
      201,
    );
    const oldPath = (await cardDoc(card.id)).imagePath;
    const updated = await json<Card>(
      await call(tokenZora, 'PATCH', `/cards/${card.id}`, { image: PNG, speakText: 'Želim auto' }),
      200,
    );
    assert.equal(updated.speakText, 'Želim auto');
    assert.notEqual(updated.imageUrl, card.imageUrl);
    assert.equal(await fileExists(oldPath), false);
    assert.ok(await fileExists((await cardDoc(card.id)).imagePath));

    const cleared = await json<Card>(await call(tokenZora, 'PATCH', `/cards/${card.id}`, { speakText: '' }), 200);
    assert.equal(cleared.speakText, null);
  });

  it('brisanje kategorije briše i njezine kartice i datoteke', async () => {
    const category = await json<Category>(await call(tokenZora, 'POST', '/categories', { name: 'Brisanje', image: PNG }), 201);
    const card = await json<Card>(
      await call(tokenZora, 'POST', '/cards', { categoryId: category.id, label: 'X', image: PNG }),
      201,
    );
    const paths = [
      (await db.doc(`institutions/${zora}/categories/${category.id}`).get()).get('imagePath') as string,
      (await cardDoc(card.id)).imagePath,
    ];
    assert.equal((await call(tokenZora, 'DELETE', `/categories/${category.id}`)).status, 204);
    const board = await getBoard(tokenZora);
    assert.ok(!board.categories.some(c => c.id === category.id));
    assert.ok(!board.cards.some(c => c.id === card.id));
    for (const path of paths) assert.equal(await fileExists(path), false);
  });

  it('brisanje kartice s početnom emoji slikom radi', async () => {
    const card = (await getBoard(tokenZora)).cards.find(c => c.label === 'Sok')!;
    assert.equal((await call(tokenZora, 'DELETE', `/cards/${card.id}`)).status, 204);
    assert.equal((await call(tokenZora, 'DELETE', `/cards/${card.id}`)).status, 404);
  });

  it('redoslijed kategorija i kartica', async () => {
    const board = await getBoard(tokenZora);
    const ids = board.categories.map(c => c.id).reverse();
    assert.equal((await call(tokenZora, 'PUT', '/categories/order', { ids })).status, 204);
    assert.deepEqual((await getBoard(tokenZora)).categories.map(c => c.id), ids);

    const cards = board.cards.filter(c => c.categoryId === board.categories[0]!.id).map(c => c.id);
    const swapped = [cards[1]!, cards[0]!, ...cards.slice(2)];
    assert.equal((await call(tokenZora, 'PUT', '/cards/order', { ids: swapped })).status, 204);
    const after = (await getBoard(tokenZora)).cards.filter(c => c.categoryId === board.categories[0]!.id);
    assert.deepEqual(after.map(c => c.id), swapped);
  });

  it('nepotpun ili ponovljen popis za redoslijed vraća 400', async () => {
    const ids = (await getBoard(tokenZora)).categories.map(c => c.id);
    assert.equal((await call(tokenZora, 'PUT', '/categories/order', { ids: ids.slice(1) })).status, 400);
    assert.equal((await call(tokenZora, 'PUT', '/categories/order', { ids: [...ids, ids[0]] })).status, 400);
  });

  it('kartica u nepostojećoj kategoriji ili s krivom slikom vraća grešku', async () => {
    const res = await call(tokenZora, 'POST', '/cards', { categoryId: 'nema', label: 'X', image: PNG });
    assert.equal(res.status, 404);
    const [category] = (await getBoard(tokenZora)).categories;
    const fake = { ...PNG, base64: Buffer.from('nije slika').toString('base64') };
    const bad = await call(tokenZora, 'POST', '/cards', { categoryId: category!.id, label: 'X', image: fake });
    assert.deepEqual(await json(bad, 400), { error: 'Datoteka nije ispravna slika' });
  });
});

describe('greške pri spremanju', () => {
  it('ako upis u bazu ne uspije, nova slika se obriše', async () => {
    const image = await saveImage(zora, PNG);
    assert.ok(await fileExists(image.path));
    await assert.rejects(
      withNewFiles([image], async () => {
        throw new Error('baza ne radi');
      }),
      /baza ne radi/,
    );
    assert.equal(await fileExists(image.path), false);
  });

  it('izmjena bez ijednog polja vraća 400', async () => {
    const [card] = (await getBoard(tokenZora)).cards;
    const res = await call(tokenZora, 'PATCH', `/cards/${card!.id}`, {});
    assert.deepEqual(await json(res, 400), { error: 'Nema promjena za spremanje' });
    const [category] = (await getBoard(tokenZora)).categories;
    const res2 = await call(tokenZora, 'PATCH', `/categories/${category!.id}`, {});
    assert.deepEqual(await json(res2, 400), { error: 'Nema promjena za spremanje' });
  });
});

describe('izolacija uređivanja', () => {
  it('tuđe kartice i kategorije: 404 i ništa se ne promijeni', async () => {
    const before = await getBoard(tokenZora);
    const category = before.categories[0]!;
    const card = before.cards[0]!;

    const attempts: [string, string, unknown][] = [
      ['PATCH', `/cards/${card.id}`, { label: 'Hakirano' }],
      ['DELETE', `/cards/${card.id}`, undefined],
      ['PATCH', `/categories/${category.id}`, { name: 'Hakirano' }],
      ['DELETE', `/categories/${category.id}`, undefined],
      ['PUT', '/categories/order', { ids: before.categories.map(c => c.id) }],
      ['PUT', '/cards/order', { ids: [card.id] }],
      ['POST', '/cards', { categoryId: category.id, label: 'Uljez', image: PNG }],
    ];
    for (const [method, path, body] of attempts) {
      const res = await call(tokenRijeka, method, path, body);
      assert.equal(res.status, 404, `${method} ${path}`);
    }
    assert.deepEqual(await getBoard(tokenZora), before);
  });
});

describe('piktogrami', () => {
  it('odabrani ARASAAC piktogram sprema se kod nas kao PNG', async () => {
    const png = Buffer.from(PNG.type === 'upload' ? PNG.base64 : '', 'base64');
    const urls: string[] = [];
    const fakeArasaac = (async (input: string | URL | Request) => {
      urls.push(String(input));
      return new Response(png);
    }) as typeof fetch;

    const image = await saveImage(zora, { type: 'arasaac', id: 2248 }, fakeArasaac);
    assert.deepEqual(urls, ['https://api.arasaac.org/v1/pictograms/2248?download=false']);
    assert.match(image.path, new RegExp(`^institutions/${zora}/images/.+\\.png$`));
    assert.ok(await fileExists(image.path));
  });

  it('pretraga bez riječi vraća 400', async () => {
    const res = await call(tokenZora, 'GET', '/arasaac/search?q=%20');
    assert.deepEqual(await json(res, 400), { error: 'Neispravan podatak: q' });
  });
});
