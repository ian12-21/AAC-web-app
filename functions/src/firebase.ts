import type { Request } from 'express';
import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';

initializeApp(); // unutar Cloud Functions ne treba ništa proslijediti

export const auth = getAuth();
export const db = getFirestore();

// Funkcija, a ne konstanta: bez naziva bucketa (npr. u testovima bez emulatora)
// getStorage().bucket() baci grešku već pri uvozu
export const bucket = () => getStorage().bucket();

// Dopuštena imena kolekcija: tipfeler ('card' umjesto 'cards') je greška pri kompajliranju
type InstitutionCollection = 'categories' | 'cards' | 'members';

// Kolekcija ustanove prijavljenog korisnika; ustanova UVIJEK dolazi iz tokena
export const institutionCol = (req: Request, name: InstitutionCollection) =>
  db.collection(`institutions/${req.user.institutionId}/${name}`);
