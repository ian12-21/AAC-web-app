import type { CollectionReference, Query } from 'firebase-admin/firestore';
import { db } from '../firebase.js';
import { HttpError } from '../http.js';

// Sljedeći slobodni `order` (na kraj popisa). Računa se u kodu, bez indeksa u Firestoreu.
export async function nextOrder(query: Query): Promise<number> {
  const snapshot = await query.get();
  return snapshot.docs.reduce((max, doc) => Math.max(max, (doc.get('order') as number) + 1), 0);
}

// Novi redoslijed: `ids` mora sadržavati točno sve dokumente iz `query`, svaki jednom
export async function applyOrder(
  col: CollectionReference,
  query: Query,
  ids: string[],
  notFound: string,
): Promise<void> {
  const existing = new Set((await query.get()).docs.map(doc => doc.id));
  if (ids.some(id => !existing.has(id))) throw new HttpError(404, notFound);
  if (ids.length !== existing.size) throw new HttpError(400, 'Popis za redoslijed nije potpun');

  const batch = db.batch();
  ids.forEach((id, order) => batch.update(col.doc(id), { order }));
  await batch.commit();
}
