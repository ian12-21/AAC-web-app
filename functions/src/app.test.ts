import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, before, describe, it } from 'node:test';
import app from './app.js';

let server: Server;
let base: string;

before(() => {
  process.env.GOOGLE_CLOUD_PROJECT = 'demo-aac-test'; // inače firebase-admin dugo traži ID projekta na mreži
  server = app.listen(0);
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

after(() => {
  server.close();
});

describe('API', () => {
  it('GET /api/health vraća status ok', async () => {
    const res = await fetch(`${base}/api/health`);
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { status: 'ok' });
  });

  it('bez prijave svaka druga ruta vraća JSON 401', async () => {
    for (const path of ['/api/me', '/api/board', '/api/nope']) {
      const res = await fetch(`${base}${path}`);
      assert.equal(res.status, 401);
      assert.deepEqual(await res.json(), { error: 'Niste prijavljeni' });
    }
  });

  it('izmišljeni token vraća 401', async () => {
    const res = await fetch(`${base}/api/board`, { headers: { Authorization: 'Bearer izmisljeno' } });
    assert.equal(res.status, 401);
    assert.deepEqual(await res.json(), { error: 'Neispravan ili istekao token' });
  });

  it('neispravan JSON vraća JSON 400, a prevelik zahtjev 413', async () => {
    const post = (body: string) =>
      fetch(`${base}/api/cards`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });
    const broken = await post('{"label": ');
    assert.equal(broken.status, 400);
    assert.deepEqual(await broken.json(), { error: 'Neispravan podatak: tijelo zahtjeva' });
    const huge = await post(JSON.stringify({ base64: 'a'.repeat(6 * 1024 * 1024) }));
    assert.equal(huge.status, 413);
    assert.deepEqual(await huge.json(), { error: 'Datoteka je prevelika' });
  });
});
