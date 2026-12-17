import { Router } from 'express';
import { FieldValue } from 'firebase-admin/firestore';
import { institutionCol } from '../firebase.js';
import { HttpError, parseBody, requireChanges } from '../http.js';
import { toCard } from '../mappers.js';
import { createCardSchema, reorderSchema, updateCardSchema } from '../schemas.js';
import { applyOrder, nextOrder } from '../services/ordering.js';
import { deleteFilesQuietly, saveAudio, saveImage, withNewFiles } from '../services/storage.js';
import type { CardDoc } from '../types/db.js';

const router = Router();

// Kategorija mora postojati i pripadati OVOJ ustanovi
async function requireCategory(req: Parameters<typeof institutionCol>[0], id: string): Promise<void> {
  const category = await institutionCol(req, 'categories').doc(id).get();
  if (!category.exists) throw new HttpError(404, 'Kategorija ne postoji');
}

router.post('/', async (req, res) => {
  const { institutionId } = req.user;
  const body = parseBody(createCardSchema, req.body); // provjera + tip u jednom koraku
  await requireCategory(req, body.categoryId);

  const col = institutionCol(req, 'cards');
  const order = body.order ?? (await nextOrder(col.where('categoryId', '==', body.categoryId)));
  const image = await saveImage(institutionId, body.image);
  const audio = await withNewFiles([image], async () =>
    body.audio ? saveAudio(institutionId, body.audio) : null,
  );

  const card = {
    categoryId: body.categoryId,
    label: body.label,
    speakText: body.speakText || null,
    order,
    imageUrl: image.url,
    imagePath: image.path,
    audioUrl: audio?.url ?? null,
    audioPath: audio?.path ?? null,
    createdAt: FieldValue.serverTimestamp(),
  };
  const ref = await withNewFiles([image, audio], () => col.add(card));
  res.status(201).json(toCard(ref.id, card));
});

// Redoslijed kartica jedne kategorije: `ids` su sve njezine kartice
router.put('/order', async (req, res) => {
  const { ids } = parseBody(reorderSchema, req.body);
  const col = institutionCol(req, 'cards');
  const first = await col.doc(ids[0] ?? '').get();
  if (!first.exists) throw new HttpError(404, 'Kartica ne postoji');

  const categoryId = (first.data() as CardDoc).categoryId;
  await applyOrder(col, col.where('categoryId', '==', categoryId), ids, 'Kartica ne postoji');
  res.status(204).end();
});

router.patch('/:id', async (req, res) => {
  const { institutionId } = req.user;
  const body = parseBody(updateCardSchema, req.body);
  requireChanges(body);
  const col = institutionCol(req, 'cards');
  const ref = col.doc(req.params.id);
  const snapshot = await ref.get();
  if (!snapshot.exists) throw new HttpError(404, 'Kartica ne postoji');
  const old = snapshot.data() as CardDoc;

  const moved = body.categoryId !== undefined && body.categoryId !== old.categoryId;
  if (moved) await requireCategory(req, body.categoryId!);
  // Premještena kartica bez zadanog mjesta ide na kraj nove kategorije
  const order = body.order ?? (moved ? await nextOrder(col.where('categoryId', '==', body.categoryId)) : undefined);

  const image = body.image ? await saveImage(institutionId, body.image) : null;
  const audio = await withNewFiles([image], async () =>
    body.audio ? saveAudio(institutionId, body.audio) : null,
  );

  const changes: Partial<CardDoc> = {
    ...(moved && { categoryId: body.categoryId }),
    ...(body.label !== undefined && { label: body.label }),
    ...(body.speakText !== undefined && { speakText: body.speakText || null }),
    ...(order !== undefined && { order }),
    ...(image && { imageUrl: image.url, imagePath: image.path }),
    ...(audio && { audioUrl: audio.url, audioPath: audio.path }),
    ...(body.audio === null && { audioUrl: null, audioPath: null }), // null = ukloni snimku
  };
  await withNewFiles([image, audio], () => ref.update(changes));

  // Stare datoteke tek kad su nove upisane
  await deleteFilesQuietly([
    image ? old.imagePath : null,
    body.audio !== undefined ? old.audioPath : null,
  ]);
  res.json(toCard(ref.id, { ...old, ...changes }));
});

router.delete('/:id', async (req, res) => {
  // Tražimo unutar ustanove: tuđi ID jednostavno ne postoji
  const ref = institutionCol(req, 'cards').doc(req.params.id);
  const snapshot = await ref.get();
  if (!snapshot.exists) throw new HttpError(404, 'Kartica ne postoji');

  const card = snapshot.data() as CardDoc;
  await ref.delete();
  await deleteFilesQuietly([card.imagePath, card.audioPath]);
  res.status(204).end();
});

export default router;
