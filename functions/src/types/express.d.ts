import type { Role } from './api.js';

// Dodajemo polje `user` na Expressov Request
declare global {
  namespace Express {
    interface Request {
      /** Postavlja ga requireAuth, pa postoji na svim /api rutama osim /api/health. */
      user: { uid: string; email: string; institutionId: string; role: Role };
    }
  }
}

export {};
