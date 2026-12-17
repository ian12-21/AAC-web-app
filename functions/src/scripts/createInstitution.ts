// Pokretanje: npm run create-institution -- "Dječji vrtić Sunce" ana@vrtic-sunce.hr
// Za pravi projekt na kraj dodati --production (vidi README)
import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { createInstitution } from '../services/institutions.js';
import { checkTarget } from './target.js';

async function main(): Promise<void> {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { production: { type: 'boolean', default: false } },
  });
  const [name, email] = positionals.map(value => value.trim());
  if (!name || !email || positionals.length !== 2) {
    throw new Error('Upotreba: npm run create-institution -- "<naziv>" <email-admina> [--production]');
  }
  const target = checkTarget(process.env, values.production);

  const rc = JSON.parse(readFileSync(new URL('../../../.firebaserc', import.meta.url), 'utf8')) as {
    projects: { default: string };
  };
  const projectId = rc.projects.default;
  initializeApp({ projectId });
  const auth = getAuth();

  const { institutionId } = await createInstitution(auth, getFirestore(), { name, email });
  console.log(`Ustanova "${name}" kreirana (ID: ${institutionId}, ${target}, projekt ${projectId}).`);

  const link = await auth.generatePasswordResetLink(email);
  console.log('Pošaljite adminu ovaj link za postavljanje lozinke:');
  console.log(link);
  if (target === 'emulator') {
    console.log('(U emulatoru na kraj linka dodajte &newPassword=<lozinka> i otvorite ga u pregledniku.)');
  }
}

main().catch((err: unknown) => {
  const code = (err as { code?: string }).code;
  if (code === 'auth/email-already-exists') console.error('Korisnik s tim emailom već postoji.');
  else console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
