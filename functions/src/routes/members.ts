import { Router } from 'express';
import type { UserRecord } from 'firebase-admin/auth';
import { FieldValue } from 'firebase-admin/firestore';
import { auth, institutionCol } from '../firebase.js';
import { HttpError, parseBody } from '../http.js';
import { addMemberSchema } from '../schemas.js';
import type { Member } from '../types/api.js';
import type { MemberDoc } from '../types/db.js';

// Sve rute ovdje su iza requireRole('admin') (vidi app.ts)
const router = Router();

router.get('/', async (req, res) => {
  const snapshot = await institutionCol(req, 'members').orderBy('createdAt').get();
  const members: Member[] = snapshot.docs.map(doc => {
    const data = doc.data() as MemberDoc;
    return { uid: doc.id, email: data.email, role: data.role };
  });
  res.json(members);
});

router.post('/', async (req, res) => {
  const body = parseBody(addMemberSchema, req.body);
  const email = body.email.toLowerCase();

  let user: UserRecord;
  try {
    user = await auth.createUser({ email }); // bez lozinke, član je postavlja sam (email s linkom)
  } catch (err) {
    if ((err as { code?: string }).code === 'auth/email-already-exists') {
      throw new HttpError(409, 'Korisnik s tim emailom već postoji');
    }
    throw err;
  }

  try {
    // Novi član dobiva ustanovu ADMINA koji ga dodaje, nikad onu iz zahtjeva
    await auth.setCustomUserClaims(user.uid, { institutionId: req.user.institutionId, role: body.role });
    await institutionCol(req, 'members').doc(user.uid).set({
      email,
      role: body.role,
      createdAt: FieldValue.serverTimestamp(),
    });
  } catch (err) {
    // Da ne ostane račun bez ustanove, koji bi blokirao ponovno dodavanje istog emaila
    await auth.deleteUser(user.uid).catch(() => undefined);
    throw err;
  }

  const member: Member = { uid: user.uid, email, role: body.role };
  res.status(201).json(member);
});

router.delete('/:uid', async (req, res) => {
  if (req.params.uid === req.user.uid) throw new HttpError(400, 'Ne možete ukloniti sami sebe');

  // Član mora biti baš OVE ustanove, inače bi admin mogao obrisati tuđeg korisnika
  const ref = institutionCol(req, 'members').doc(req.params.uid);
  if (!(await ref.get()).exists) throw new HttpError(404, 'Član ne postoji');

  // Prvo račun (time član odmah gubi pristup), pa zapis; ako je račun već obrisan, samo počisti zapis
  await auth.deleteUser(req.params.uid).catch((err: unknown) => {
    if ((err as { code?: string }).code !== 'auth/user-not-found') throw err;
  });
  await ref.delete();
  res.status(204).end();
});

export default router;
