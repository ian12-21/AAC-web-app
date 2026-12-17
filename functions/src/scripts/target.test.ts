import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { checkTarget } from './target.js';

const FIRESTORE_EMULATOR_HOST = '127.0.0.1:8080';
const FIREBASE_AUTH_EMULATOR_HOST = '127.0.0.1:9099';

describe('checkTarget', () => {
  it('s obje varijable piše u emulator', () => {
    assert.equal(checkTarget({ FIRESTORE_EMULATOR_HOST, FIREBASE_AUTH_EMULATOR_HOST }, false), 'emulator');
  });

  it('bez varijabli ili sa samo jednom staje', () => {
    assert.throws(() => checkTarget({}, false));
    assert.throws(() => checkTarget({ FIRESTORE_EMULATOR_HOST }, false));
    assert.throws(() => checkTarget({ FIREBASE_AUTH_EMULATOR_HOST }, false));
  });

  it('pravi projekt traži --production i nijednu varijablu za emulatore', () => {
    assert.equal(checkTarget({}, true), 'production');
    assert.throws(() => checkTarget({ FIRESTORE_EMULATOR_HOST }, true));
  });
});
