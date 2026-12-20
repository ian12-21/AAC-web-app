import { randomUUID } from 'node:crypto';
import { bucket } from '../firebase.js';
import { HttpError } from '../http.js';
import type { AudioInput, ImageInput } from '../types/api.js';
import { fetchPictogram } from './arasaac.js';

const EXTENSIONS = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'audio/webm': 'webm',
  'audio/mp4': 'm4a',
  'audio/wav': 'wav',
} as const;
type ContentType = keyof typeof EXTENSIONS;

// Prvi bajtovi datoteke: da se pod "slikom" ili "zvukom" ne spremi nešto drugo
const SIGNATURES: Partial<Record<ContentType, number[]>> = {
  'image/jpeg': [0xff, 0xd8, 0xff],
  'image/png': [0x89, 0x50, 0x4e, 0x47],
  'audio/wav': [0x52, 0x49, 0x46, 0x46], // "RIFF"
};

export interface SavedFile {
  path: string; // za brisanje
  url: string;  // za prikaz
}

export async function saveFile(
  institutionId: string,
  folder: 'images' | 'audio',
  buffer: Buffer,
  contentType: ContentType,
): Promise<SavedFile> {
  const signature = SIGNATURES[contentType];
  if (buffer.length === 0 || (signature && !signature.every((byte, i) => buffer[i] === byte))) {
    throw new HttpError(400, folder === 'audio' ? 'Datoteka nije ispravan zvuk' : 'Datoteka nije ispravna slika');
  }

  const path = `institutions/${institutionId}/${folder}/${randomUUID()}.${EXTENSIONS[contentType]}`;
  const file = bucket().file(path);
  const token = randomUUID();
  await file.save(buffer, {
    contentType,
    metadata: {
      // Datoteka se nikad ne mijenja (svaka nova dobije novo ime), pa je preglednik smije pamtiti
      cacheControl: 'private, max-age=31536000',
      // Token za download URL; datoteke spremljene preko firebase-admin ga inače nemaju
      metadata: { firebaseStorageDownloadTokens: token },
    },
  });

  return { path, url: downloadUrl(file.bucket.name, path, token) };
}

// Isti oblik kao getDownloadURL iz firebase-admin, ali bez dodatnog čitanja metapodataka
// (koje Storage emulator odbije). Link radi samo uz tajni token, nije javno pretraživ.
export function downloadUrl(bucketName: string, path: string, token: string): string {
  const emulator = process.env.FIREBASE_STORAGE_EMULATOR_HOST;
  const origin = emulator ? `http://${emulator}` : 'https://firebasestorage.googleapis.com';
  return `${origin}/v0/b/${bucketName}/o/${encodeURIComponent(path)}?alt=media&token=${token}`;
}

export async function deleteFile(path: string | null): Promise<void> {
  if (!path) return;
  await bucket().file(path).delete({ ignoreNotFound: true });
}

// Brisanje "usput" (nakon što je baza već promijenjena): greška ne smije srušiti zahtjev
export async function deleteFilesQuietly(paths: (string | null)[]): Promise<void> {
  const results = await Promise.allSettled(paths.map(deleteFile));
  for (const result of results) {
    if (result.status === 'rejected') console.error('Brisanje datoteke nije uspjelo', result.reason);
  }
}

// fetchFn: samo testovi ga mijenjaju, da ne ovise o ARASAAC-u
export async function saveImage(
  institutionId: string,
  image: ImageInput,
  fetchFn: typeof fetch = fetch,
): Promise<SavedFile> {
  if (image.type === 'arasaac') {
    // Piktogram spremamo kod sebe, da ploča ne ovisi o dostupnosti ARASAAC-a
    return saveFile(institutionId, 'images', await fetchPictogram(image.id, fetchFn), 'image/png');
  }
  return saveFile(institutionId, 'images', Buffer.from(image.base64, 'base64'), image.contentType);
}

export const saveAudio = (institutionId: string, audio: AudioInput): Promise<SavedFile> =>
  saveFile(institutionId, 'audio', Buffer.from(audio.base64, 'base64'), audio.contentType);

// Spremi nove datoteke, pa upiši u bazu; ako upis ne uspije, nove datoteke se obrišu
export async function withNewFiles<T>(files: (SavedFile | null)[], write: () => Promise<T>): Promise<T> {
  try {
    return await write();
  } catch (err) {
    await deleteFilesQuietly(files.map(file => file?.path ?? null));
    throw err;
  }
}
