import { Router } from 'express';
import { parseBody } from '../http.js';
import { arasaacQuerySchema } from '../schemas.js';
import { searchPictograms } from '../services/arasaac.js';
import type { ArasaacResult } from '../types/api.js';

const router = Router();

router.get('/search', async (req, res) => {
  const { q } = parseBody(arasaacQuerySchema, req.query);
  const results: ArasaacResult[] = await searchPictograms(q);
  res.json(results);
});

export default router;
