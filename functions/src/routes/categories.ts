import { Router } from 'express';
import { FieldValue } from 'firebase-admin/firestore';
import { db, institutionCol } from '../firebase.js';
import { HttpError, parseBody, requireChanges } from '../http.js';
import { toCategory } from '../mappers.js';
import { createCategorySchema, reorderSchema, updateCategorySchema } from '../schemas.js';
import { applyOrder, nextOrder } from '../services/ordering.js';
import { deleteFilesQuietly, saveImage, withNewFiles } from '../services/storage.js';
import type { CardDoc, CategoryDoc } from '../types/db.js';

const router = Router();

router.post('/', async (req, res) => {
  const body = parseBody(createCategorySchema, req.body);
  const col = institutionCol(req, 'categories');

  const order = body.order ?? (await nextOrder(col));
  const image = await saveImage(req.user.institutionId, body.image);
  const category = {
    name: body.name,
    order,
    imageUrl: image.url,
    imagePath: image.path,
    createdAt: FieldValue.serverTimestamp(),
  };
  const ref = await withNewFiles([image], () => col.add(category));
  res.status(201).json(toCategory(ref.id, category));
});

// Mora biti prije '/:id' u čitanju koda; metoda je ionako različita (PUT)
router.put('/order', async (req, res) => {
  const { ids } = parseBody(reorderSchema, req.body);
  const col = institutionCol(req, 'categories');
  await applyOrder(col, col, ids, 'Kategorija ne postoji');
  res.status(204).end();
});

router.patch('/:id', async (req, res) => {
  const body = parseBody(updateCategorySchema, req.body);
  requireChanges(body);
  // Tražimo unutar ustanove: tuđi ID jednostavno ne postoji
  const ref = institutionCol(req, 'categories').doc(req.params.id);
  const snapshot = await ref.get();
  if (!snapshot.exists) throw new HttpError(404, 'Kategorija ne postoji');
  const old = snapshot.data() as CategoryDoc;

  const image = body.image ? await saveImage(req.user.institutionId, body.image) : null;
  const changes: Partial<CategoryDoc> = {
    ...(body.name !== undefined && { name: body.name }),
    ...(body.order !== undefined && { order: body.order }),
    ...(image && { imageUrl: image.url, imagePath: image.path }),
  };
  await withNewFiles([image], () => ref.update(changes));
  if (image) await deleteFilesQuietly([old.imagePath]); // stara slika tek kad je nova upisana

  res.json(toCategory(ref.id, { ...old, ...changes }));
});

// Briše kategoriju i sve njezine kartice
router.delete('/:id', async (req, res) => {
  const ref = institutionCol(req, 'categories').doc(req.params.id);
  const snapshot = await ref.get();
  if (!snapshot.exists) throw new HttpError(404, 'Kategorija ne postoji');

  const cards = await institutionCol(req, 'cards').where('categoryId', '==', ref.id).get();
  const batch = db.batch();
  cards.docs.forEach(card => batch.delete(card.ref));
  batch.delete(ref);
  await batch.commit(); // sve ili ništa

  // Datoteke tek nakon baze: bolje zaostala datoteka nego kartica bez slike
  const paths = cards.docs.flatMap(card => {
    const data = card.data() as CardDoc;
    return [data.imagePath, data.audioPath];
  });
  await deleteFilesQuietly([(snapshot.data() as CategoryDoc).imagePath, ...paths]);
  res.status(204).end();
});

export default router;
