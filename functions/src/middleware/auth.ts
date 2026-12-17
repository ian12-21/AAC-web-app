import type { RequestHandler } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { auth } from '../firebase.js';
import { HttpError } from '../http.js';
import type { Role } from '../types/api.js';

const isRole = (value: unknown): value is Role => value === 'admin' || value === 'member';

export const requireAuth: RequestHandler = async (req, _res, next) => {
  const token = req.headers.authorization?.split('Bearer ')[1];
  if (!token) throw new HttpError(401, 'Niste prijavljeni');

  let decoded: DecodedIdToken;
  try {
    // true: odbij i token obrisanog ili blokiranog računa (npr. uklonjenog člana), iako nije istekao
    decoded = await auth.verifyIdToken(token, true);
  } catch {
    throw new HttpError(401, 'Neispravan ili istekao token');
  }

  // Custom claims su u tokenu bez tipa, pa ih provjeravamo
  const institutionId: unknown = decoded.institutionId;
  const role: unknown = decoded.role;
  if (typeof institutionId !== 'string' || !institutionId || !isRole(role)) {
    throw new HttpError(403, 'Račun nije povezan ni s jednom ustanovom');
  }

  req.user = { uid: decoded.uid, email: decoded.email ?? '', institutionId, role };
  next();
};

// Za rute koje smije samo određena uloga (npr. upravljanje članovima: samo admin)
export const requireRole =
  (role: Role): RequestHandler =>
  (req, _res, next) => {
    if (req.user.role !== role) throw new HttpError(403, 'Nemate ovlasti za ovu radnju');
    next();
  };
