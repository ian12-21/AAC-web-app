// Pokretanje: npm run seed
// Piše u PRAVI Firebase projekt (ključ iz functions/.env.local, vidi README). Podaci ostaju i nakon testiranja.
import { projectId } from '../dev/env.js'; // mora biti prvi import
import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { SEED_INSTITUTION, SEED_PASSWORD, SEED_USERS, seedTestInstitution } from '../services/seed.js';

async function main(): Promise<void> {
  initializeApp({ projectId });
  const { institutionId } = await seedTestInstitution(getAuth(), getFirestore());

  console.log(`Ustanova "${SEED_INSTITUTION}" kreirana (ID: ${institutionId}, projekt ${projectId}).`);
  console.log(`Prijave (lozinka za sve: ${SEED_PASSWORD}):`);
  for (const { email, role } of SEED_USERS) console.log(`  ${email.padEnd(12)} ${role}`);
  console.log('Prije pravih korisnika promijenite lozinke ili obrišite ove račune (konzola → Authentication).');
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
