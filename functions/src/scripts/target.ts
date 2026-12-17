// Gdje skripta piše: u emulatore ili u pravi projekt. Pravi projekt treba izričito zatražiti.
export function checkTarget(
  env: Record<string, string | undefined>,
  production: boolean,
): 'emulator' | 'production' {
  const firestore = Boolean(env.FIRESTORE_EMULATOR_HOST);
  const auth = Boolean(env.FIREBASE_AUTH_EMULATOR_HOST);

  if (production) {
    if (firestore || auth) {
      throw new Error('Uz --production ne smiju biti postavljene varijable za emulatore (unset).');
    }
    return 'production';
  }
  if (!firestore || !auth) {
    throw new Error(
      'Postavite FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 i FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099,\n' +
        'ili dodajte --production ako stvarno želite pisati u PRAVI projekt.',
    );
  }
  return 'emulator';
}
