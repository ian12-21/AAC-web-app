import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { HttpError, parseBody } from './http.js';
import { arasaacQuerySchema, createCardSchema, reorderSchema, updateCardSchema } from './schemas.js';

const image = { type: 'upload', base64: 'aGk=', contentType: 'image/jpeg' };
const card = { categoryId: 'c1', label: 'Voda', image };

const rejectsWith = (fn: () => unknown, message: string) =>
  assert.throws(fn, (err: unknown) => err instanceof HttpError && err.status === 400 && err.message === message);

describe('sheme', () => {
  it('ispravna kartica prolazi, natpis se obreže', () => {
    assert.deepEqual(parseBody(createCardSchema, { ...card, label: '  Voda ' }), card);
  });

  it('greška kaže koje polje ne valja', () => {
    rejectsWith(() => parseBody(createCardSchema, { ...card, label: 'x'.repeat(51) }), 'Neispravan podatak: label');
    rejectsWith(() => parseBody(createCardSchema, { ...card, label: '   ' }), 'Neispravan podatak: label');
    rejectsWith(
      () => parseBody(createCardSchema, { ...card, image: { ...image, contentType: 'image/gif' } }),
      'Neispravan podatak: image.contentType',
    );
    rejectsWith(() => parseBody(createCardSchema, { categoryId: 'c1', label: 'Voda' }), 'Neispravan podatak: image');
    rejectsWith(() => parseBody(createCardSchema, null), 'Neispravan podatak: tijelo zahtjeva');
  });

  it('zvuk smije biti snimka (webm, mp4) ili učitana datoteka (wav), ništa drugo', () => {
    for (const contentType of ['audio/webm', 'audio/mp4', 'audio/wav']) {
      const audio = { base64: 'aGk=', contentType };
      assert.deepEqual(parseBody(updateCardSchema, { audio }), { audio });
    }
    rejectsWith(
      () => parseBody(updateCardSchema, { audio: { base64: 'aGk=', contentType: 'audio/mpeg' } }),
      'Neispravan podatak: audio.contentType',
    );
  });

  it('izmjena smije sadržavati samo dio polja', () => {
    assert.deepEqual(parseBody(updateCardSchema, { label: 'Sok' }), { label: 'Sok' });
  });

  it('redoslijed ne smije imati ponovljene ni prazne popise', () => {
    rejectsWith(() => parseBody(reorderSchema, { ids: ['a', 'a'] }), 'Neispravan podatak: ids');
    rejectsWith(() => parseBody(reorderSchema, { ids: [] }), 'Neispravan podatak: ids');
  });

  it('ARASAAC pretraga traži riječ do 100 znakova', () => {
    assert.deepEqual(parseBody(arasaacQuerySchema, { q: ' boli me ' }), { q: 'boli me' });
    rejectsWith(() => parseBody(arasaacQuerySchema, { q: '  ' }), 'Neispravan podatak: q');
    rejectsWith(() => parseBody(arasaacQuerySchema, {}), 'Neispravan podatak: q');
    rejectsWith(() => parseBody(arasaacQuerySchema, { q: 'x'.repeat(101) }), 'Neispravan podatak: q');
    rejectsWith(() => parseBody(arasaacQuerySchema, { q: ['a', 'b'] }), 'Neispravan podatak: q');
  });
});
