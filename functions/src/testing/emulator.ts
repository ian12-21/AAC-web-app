// Pomoćnici za testove s emulatorima (nisu dio backenda, tsconfig ih ne kompajlira)
import assert from 'node:assert/strict';
import { auth } from '../firebase.js';

const PASSWORD = 'tajna-lozinka';

// Postavi lozinku i prijavi se kroz Auth emulator; vraća ID token
export async function login(email: string): Promise<string> {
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

export const callApi = (base: string, token: string, method: string, path: string, body?: unknown) =>
  fetch(`${base}/api${path}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

export async function json<T>(res: Response, status: number): Promise<T> {
  assert.equal(res.status, status, await res.clone().text());
  return (await res.json()) as T;
}
