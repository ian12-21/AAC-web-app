import { describe, expect, it } from 'vitest';
import { authErrorMessage } from './authErrors';

describe('authErrorMessage', () => {
  it('ne otkriva postoji li račun', () => {
    const message = 'Pogrešan email ili lozinka.';
    expect(authErrorMessage({ code: 'auth/user-not-found' })).toBe(message);
    expect(authErrorMessage({ code: 'auth/wrong-password' })).toBe(message);
    expect(authErrorMessage({ code: 'auth/invalid-credential' })).toBe(message);
  });

  it('nepoznata greška ima općenitu poruku', () => {
    for (const err of [null, undefined, 'x', new Error('boom')]) {
      expect(authErrorMessage(err)).toBe('Nešto je pošlo po zlu. Pokušajte ponovno.');
    }
  });
});
