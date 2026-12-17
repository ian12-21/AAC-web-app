// Testovi s emulatorima (npm run test:emulator): dvije ustanove, svaka vidi samo svoje.
import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, before, describe, it } from 'node:test';
import app from './app.js';
import { auth, db } from './firebase.js';
import { createInstitution } from './services/institutions.js';
import type { Board, Me } from './types/api.js';

const PASSWORD = 'tajna-lozinka';
let server: Server;
let base: string;
let sunce: string;
let mjesec: string;

async function login(email: string): Promise<string> {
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

async function setPassword(email: string): Promise<void> {
  const { uid } = await auth.getUserByEmail(email);
  await auth.updateUser(uid, { password: PASSWORD });
}

const get = (path: string, token: string) =>
  fetch(`${base}/api${path}`, { headers: { Authorization: `Bearer ${token}` } });

before(async () => {
  assert.ok(process.env.FIRESTORE_EMULATOR_HOST && process.env.FIREBASE_AUTH_EMULATOR_HOST);
  server = app.listen(0);
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

  sunce = (await createInstitution(auth, db, { name: 'Vrtić Sunce', email: 'Ana@Sunce.hr' })).institutionId;
  mjesec = (await createInstitution(auth, db, { name: 'Škola Mjesec', email: 'ivo@mjesec.hr' })).institutionId;
  await setPassword('ana@sunce.hr');
  await setPassword('ivo@mjesec.hr');

  // Kartica koju ima samo Mjesec
  const category = (await db.collection(`institutions/${mjesec}/categories`).limit(1).get()).docs[0];
  await db.collection(`institutions/${mjesec}/cards`).add({
    categoryId: category?.id,
    label: 'Samo Mjesec',
    speakText: null,
    imageUrl: '',
    imagePath: null,
    audioUrl: null,
    audioPath: null,
    order: 99,
  });
});

after(() => {
  server.close();
});

describe('ustanove', () => {
  it('GET /api/me vraća vlastitu ustanovu i ulogu', async () => {
    const me = (await (await get('/me', await login('ana@sunce.hr'))).json()) as Me;
    assert.deepEqual(me, {
      email: 'ana@sunce.hr',
      role: 'admin',
      institution: { id: sunce, name: 'Vrtić Sunce' },
    });
  });

  it('nova ustanova ima početnu ploču, bez internih polja', async () => {
    const board = (await (await get('/board', await login('ana@sunce.hr'))).json()) as Board;
    assert.deepEqual(board.categories.map(c => c.name), ['Osnovno', 'Hrana i piće', 'Osjećaji']);
    assert.equal(board.cards.length, 14);
    const basic = board.cards.filter(c => c.categoryId === board.categories[0]?.id);
    assert.deepEqual(basic.map(c => c.label), ['Da', 'Ne', 'Voda', 'Hrana', 'Boli me', 'WC']);
    for (const item of [...board.categories, ...board.cards]) {
      assert.ok(!('imagePath' in item) && !('createdAt' in item));
    }
  });

  it('svaka ustanova vidi samo svoju ploču', async () => {
    const a = (await (await get('/board', await login('ana@sunce.hr'))).json()) as Board;
    const b = (await (await get('/board', await login('ivo@mjesec.hr'))).json()) as Board;
    assert.ok(!a.cards.some(c => c.label === 'Samo Mjesec'));
    assert.ok(b.cards.some(c => c.label === 'Samo Mjesec'));
    const ids = new Set([...a.categories, ...a.cards].map(x => x.id));
    assert.ok(![...b.categories, ...b.cards].some(x => ids.has(x.id)));
  });

  it('tuđi ID ustanove u zahtjevu ne mijenja ništa', async () => {
    const res = await get(`/me?institutionId=${mjesec}`, await login('ana@sunce.hr'));
    assert.equal(((await res.json()) as Me).institution.id, sunce);
  });

  it('račun bez ustanove dobije 403', async () => {
    await auth.createUser({ email: 'nitko@test.hr', password: PASSWORD });
    const res = await get('/board', await login('nitko@test.hr'));
    assert.equal(res.status, 403);
    assert.deepEqual(await res.json(), { error: 'Račun nije povezan ni s jednom ustanovom' });
  });

  it('prijavljenom korisniku nepostojeća ruta vraća JSON 404', async () => {
    const res = await get('/nope', await login('ana@sunce.hr'));
    assert.equal(res.status, 404);
    assert.deepEqual(await res.json(), { error: 'Ruta ne postoji' });
  });

  it('postojeći email ne ostavlja praznu ustanovu ni ne dira postojeći račun', async () => {
    await assert.rejects(createInstitution(auth, db, { name: 'Duplikat', email: 'ana@sunce.hr' }));
    const names = (await db.collection('institutions').get()).docs.map(doc => doc.get('name') as string);
    assert.ok(!names.includes('Duplikat'));
    assert.equal((await auth.getUserByEmail('ana@sunce.hr')).customClaims?.institutionId, sunce);
  });

  it('ako upis u bazu ne uspije, korisnik se obriše', async () => {
    const broken = Object.create(db) as typeof db;
    broken.batch = () => {
      throw new Error('baza ne radi');
    };
    await assert.rejects(createInstitution(auth, broken, { name: 'Pad', email: 'pad@test.hr' }), /baza ne radi/);
    await assert.rejects(auth.getUserByEmail('pad@test.hr'));
  });
});
