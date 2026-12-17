import { Router } from 'express';
import { db } from '../firebase.js';
import { HttpError } from '../http.js';
import type { Me } from '../types/api.js';
import type { InstitutionDoc } from '../types/db.js';

const router = Router();

router.get('/', async (req, res) => {
  const snapshot = await db.doc(`institutions/${req.user.institutionId}`).get();
  if (!snapshot.exists) throw new HttpError(404, 'Ustanova ne postoji');
  const institution = snapshot.data() as InstitutionDoc;

  const me: Me = {
    email: req.user.email,
    role: req.user.role,
    institution: { id: snapshot.id, name: institution.name },
  };
  res.json(me);
});

export default router;
