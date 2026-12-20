// Pokretanje: npm run create-institution -- "Dječji vrtić Sunce" ana@vrtic-sunce.hr
// Piše u PRAVI Firebase projekt (ključ iz functions/.env.local, vidi README)
import { projectId } from '../dev/env.js'; // mora biti prvi import
import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { createInstitution } from '../services/institutions.js';

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const [name, email] = args.map(value => value.trim());
  if (!name || !email || args.length !== 2) {
    throw new Error('Upotreba: npm run create-institution -- "<naziv>" <email-admina>');
  }
  initializeApp({ projectId });
  const auth = getAuth();

  const { institutionId } = await createInstitution(auth, getFirestore(), { name, email });
  console.log(`Ustanova "${name}" kreirana (ID: ${institutionId}, projekt ${projectId}).`);

  const link = await auth.generatePasswordResetLink(email);
  console.log('Pošaljite adminu ovaj link za postavljanje lozinke:');
  console.log(link);
}

main().catch((err: unknown) => {
  const code = (err as { code?: string }).code;
  if (code === 'auth/email-already-exists') console.error('Korisnik s tim emailom već postoji.');
  else console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
