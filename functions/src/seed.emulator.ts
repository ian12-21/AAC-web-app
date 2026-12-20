// Testovi skripte s testnim podacima (npm run test:emulator)
import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, before, describe, it } from 'node:test';
import app from './app.js';
import { auth, db } from './firebase.js';
import { SEED_INSTITUTION, SEED_PASSWORD, SEED_USERS, seedTestInstitution } from './services/seed.js';
import type { Board } from './types/api.js';

let server: Server;
let base: string;

// Prijava s lozinkom iz skripte (ne postavljamo je u testu: skripta to mora sama)
async function signIn(email: string): Promise<string> {
  const res = await fetch(
    `http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=test`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: SEED_PASSWORD, returnSecureToken: true }),
    },
  );
  const body = (await res.json()) as { idToken?: string };
  assert.ok(body.idToken, `prijava ${email}: ${JSON.stringify(body)}`);
  return body.idToken;
}

before(() => {
  server = app.listen(0);
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
after(() => server.close());

// Broji samo ono što skripta dira: ostale datoteke testova istovremeno pišu u isti emulator
async function seedState(): Promise<{ institutions: number; users: number }> {
  const institutions = await db.collection('institutions').where('name', '==', SEED_INSTITUTION).count().get();
  const { users } = await auth.getUsers(SEED_USERS.map(({ email }) => ({ email })));
  return { institutions: institutions.data().count, users: users.length };
}

describe('testni podaci', () => {
  let institutionId: string;

  it('ako pukne na pola, sve vrati i može se ponoviti', async () => {
    // Auth kojem createUser pukne na drugom članu
    const failing = new Proxy(auth, {
      get(target, prop) {
        if (prop === 'createUser') {
          return (props: { email?: string }) =>
            props.email === 'clan2@t.hr' ? Promise.reject(new Error('simulirani kvar')) : target.createUser(props);
        }
        const value = Reflect.get(target, prop) as unknown;
        return typeof value === 'function' ? value.bind(target) : value;
      },
    });
    await assert.rejects(seedTestInstitution(failing, db), /simulirani kvar/);
    assert.deepEqual(await seedState(), { institutions: 0, users: 0 });
  });

  it('kreira ustanovu, tri prijave i dodatne kategorije', async () => {
    ({ institutionId } = await seedTestInstitution(auth, db));

    const institution = await db.doc(`institutions/${institutionId}`).get();
    assert.equal(institution.data()?.name, SEED_INSTITUTION);
    assert.deepEqual(
      SEED_USERS.map(u => [u.email, u.role]),
      [['admin@t.hr', 'admin'], ['clan@t.hr', 'member'], ['clan2@t.hr', 'member']],
    );

    for (const { email, role } of SEED_USERS) {
      const user = await auth.getUserByEmail(email);
      assert.deepEqual(user.customClaims, { institutionId, role });
      const member = await db.doc(`institutions/${institutionId}/members/${user.uid}`).get();
      assert.equal(member.data()?.role, role);
      assert.equal(member.data()?.email, email);

      // Svatko se prijavi lozinkom 123456 i vidi cijelu ploču
      const token = await signIn(email);
      const res = await fetch(`${base}/api/board`, { headers: { Authorization: `Bearer ${token}` } });
      assert.equal(res.status, 200);
      const board = (await res.json()) as Board;
      assert.deepEqual(
        board.categories.map(c => c.name),
        ['Osnovno', 'Hrana i piće', 'Osjećaji', 'Igra', 'Ljudi', 'Mjesta', 'Odjeća'],
      );
      assert.ok(board.cards.length >= 34, `samo ${board.cards.length} kartica`);
    }

    const cats = await db.collection(`institutions/${institutionId}/categories`).orderBy('order').get();
    assert.deepEqual(cats.docs.map(d => d.data().order), [0, 1, 2, 3, 4, 5, 6]);
    const cards = await db.collection(`institutions/${institutionId}/cards`).get();
    for (const cat of cats.docs.slice(3)) {
      const own = cards.docs.filter(d => d.data().categoryId === cat.id);
      assert.ok(own.length >= 5 && own.length <= 6, `${cat.data().name}: ${own.length} kartica`);
      assert.deepEqual(own.map(d => d.data().order).sort(), own.map((_, i) => i));
    }
    assert.ok(cards.docs.some(d => d.data().speakText && d.data().speakText !== d.data().label));
  });

  it('drugo pokretanje baci grešku i ništa ne upiše', async () => {
    await assert.rejects(seedTestInstitution(auth, db), /već postoj/);
    assert.deepEqual(await seedState(), { institutions: 1, users: 3 });
  });
});
