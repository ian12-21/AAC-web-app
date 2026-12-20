// Lokalno pokretanje (backend i skripte) na PRAVOM Firebase projektu.
// Mora se uvesti PRIJE firebase.ts: initializeApp() čita FIREBASE_CONFIG.
import { existsSync, readFileSync } from 'node:fs';

const envFile = new URL('../../.env.local', import.meta.url); // functions/.env.local
if (existsSync(envFile)) process.loadEnvFile(envFile);

if (!process.env.GOOGLE_APPLICATION_CREDENTIALS) {
  throw new Error(
    'Nema GOOGLE_APPLICATION_CREDENTIALS. Kopirajte functions/.env.example u functions/.env.local\n' +
      'i upišite putanju do ključa servisnog računa (vidi README).',
  );
}

const rc = JSON.parse(readFileSync(new URL('../../../.firebaserc', import.meta.url), 'utf8')) as {
  projects: { default: string };
};
export const projectId = rc.projects.default;

process.env.GCLOUD_PROJECT ??= projectId;
process.env.FIREBASE_CONFIG ??= JSON.stringify({
  projectId,
  storageBucket: process.env.STORAGE_BUCKET ?? `${projectId}.firebasestorage.app`,
});
