// Kako dokumenti izgledaju u Firestoreu (samo backend ih vidi).
import type { Timestamp } from 'firebase-admin/firestore';
import type { Card, Category, Role } from './api.js';

export interface InstitutionDoc {
  name: string;
  createdAt: Timestamp;
}

export interface MemberDoc {
  email: string;
  role: Role;
  createdAt: Timestamp;
}

// Isto što i API tip, plus interna polja koja frontend ne treba
export type CategoryDoc = Omit<Category, 'id'> & {
  imagePath: string | null; // putanja u Storageu, za brisanje; null = početna emoji slika
  createdAt: Timestamp;
};

export type CardDoc = Omit<Card, 'id'> & {
  imagePath: string | null;
  audioPath: string | null;
  createdAt: Timestamp;
};
