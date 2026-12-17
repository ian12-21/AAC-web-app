// Testovi članova s emulatorima (npm run test:emulator): samo admin, samo vlastita ustanova.
import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, before, describe, it } from 'node:test';
import app from './app.js';
import { auth, db } from './firebase.js';
import { createInstitution } from './services/institutions.js';
import { callApi, json, login } from './testing/emulator.js';
import type { Member } from './types/api.js';

let server: Server;
let base: string;
let lipa: string;
let tokenLipa: string; // admin Lipe
let tokenHrast: string; // admin druge ustanove

const call = (token: string, method: string, path: string, body?: unknown) =>
  callApi(base, token, method, path, body);
const members = async (token: string) => json<Member[]>(await call(token, 'GET', '/members'), 200);

before(async () => {
  server = app.listen(0);
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  lipa = (await createInstitution(auth, db, { name: 'Vrtić Lipa', email: 'mia@lipa.hr' })).institutionId;
  await createInstitution(auth, db, { name: 'Centar Hrast', email: 'tin@hrast.hr' });
  tokenLipa = await login('mia@lipa.hr');
  tokenHrast = await login('tin@hrast.hr');
});

after(() => {
  server.close();
});

describe('članovi', () => {
  it('admin vidi sebe na popisu', async () => {
    const list = await members(tokenLipa);
    assert.equal(list.length, 1);
    assert.equal(list[0]!.email, 'mia@lipa.hr');
    assert.equal(list[0]!.role, 'admin');
  });

  it('admin dodaje člana: email malim slovima, uloga i ustanova u tokenu', async () => {
    const member = await json<Member>(
      await call(tokenLipa, 'POST', '/members', { email: ' Nova@Lipa.hr ', role: 'member' }),
      201,
    );
    assert.equal(member.email, 'nova@lipa.hr');
    assert.equal(member.role, 'member');
    const user = await auth.getUser(member.uid);
    assert.deepEqual(user.customClaims, { institutionId: lipa, role: 'member' });
    assert.equal((await members(tokenLipa)).length, 2);
  });

  it('isti email ponovno: 409; neispravan email: 400', async () => {
    const again = await call(tokenLipa, 'POST', '/members', { email: 'nova@lipa.hr', role: 'member' });
    assert.deepEqual(await json(again, 409), { error: 'Korisnik s tim emailom već postoji' });
    const bad = await call(tokenLipa, 'POST', '/members', { email: 'nije-email', role: 'member' });
    assert.deepEqual(await json(bad, 400), { error: 'Neispravan podatak: email' });
    const role = await call(tokenLipa, 'POST', '/members', { email: 'x@lipa.hr', role: 'vlasnik' });
    assert.deepEqual(await json(role, 400), { error: 'Neispravan podatak: role' });
  });

  it('član koji nije admin dobiva 403 na svim rutama članova', async () => {
    const tokenNova = await login('nova@lipa.hr');
    const attempts: [string, string, unknown][] = [
      ['GET', '/members', undefined],
      ['POST', '/members', { email: 'uljez@lipa.hr', role: 'admin' }],
      ['DELETE', `/members/${(await auth.getUserByEmail('mia@lipa.hr')).uid}`, undefined],
    ];
    for (const [method, path, body] of attempts) {
      const res = await call(tokenNova, method, path, body);
      assert.deepEqual(await json(res, 403), { error: 'Nemate ovlasti za ovu radnju' }, `${method} ${path}`);
    }
  });

  it('admin druge ustanove ne može ukloniti tuđeg člana', async () => {
    const { uid } = await auth.getUserByEmail('nova@lipa.hr');
    const res = await call(tokenHrast, 'DELETE', `/members/${uid}`);
    assert.deepEqual(await json(res, 404), { error: 'Član ne postoji' });
    assert.equal((await auth.getUser(uid)).email, 'nova@lipa.hr');
  });

  it('admin ne može ukloniti sam sebe', async () => {
    const { uid } = await auth.getUserByEmail('mia@lipa.hr');
    const res = await call(tokenLipa, 'DELETE', `/members/${uid}`);
    assert.deepEqual(await json(res, 400), { error: 'Ne možete ukloniti sami sebe' });
  });

  it('uklonjeni član odmah gubi pristup, iako mu token još nije istekao', async () => {
    const tokenNova = await login('nova@lipa.hr');
    assert.equal((await call(tokenNova, 'GET', '/me')).status, 200);

    const { uid } = await auth.getUserByEmail('nova@lipa.hr');
    assert.equal((await call(tokenLipa, 'DELETE', `/members/${uid}`)).status, 204);

    const res = await call(tokenNova, 'GET', '/me');
    assert.deepEqual(await json(res, 401), { error: 'Neispravan ili istekao token' });
    assert.equal((await members(tokenLipa)).length, 1);
  });
});
