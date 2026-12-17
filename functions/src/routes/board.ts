import { Router } from 'express';
import { institutionCol } from '../firebase.js';
import { toCard, toCategory } from '../mappers.js';
import type { Board } from '../types/api.js';
import type { CardDoc, CategoryDoc } from '../types/db.js';

const router = Router();

router.get('/', async (req, res) => {
  const [categories, cards] = await Promise.all([
    institutionCol(req, 'categories').orderBy('order').get(),
    institutionCol(req, 'cards').orderBy('order').get(),
  ]);

  // Firestore ne zna naše tipove, pa mu s `as` kažemo što očekujemo.
  // To je sigurno jer u bazu upisuje samo backend.
  const board: Board = {
    categories: categories.docs.map(doc => toCategory(doc.id, doc.data() as CategoryDoc)),
    cards: cards.docs.map(doc => toCard(doc.id, doc.data() as CardDoc)),
  };
  res.json(board);
});

export default router;
