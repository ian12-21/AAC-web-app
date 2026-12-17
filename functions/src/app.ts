import express, { type NextFunction, type Request, type Response } from 'express';
import type { ApiError, HealthResponse } from './types/api.js';
import { bodyParserError, HttpError } from './http.js';
import { requireAuth, requireRole } from './middleware/auth.js';
import arasaacRouter from './routes/arasaac.js';
import boardRouter from './routes/board.js';
import cardsRouter from './routes/cards.js';
import categoriesRouter from './routes/categories.js';
import meRouter from './routes/me.js';
import membersRouter from './routes/members.js';

const app = express();
app.use(express.json({ limit: '5mb' })); // base64 slike i zvuk

// Javna ruta: mora ostati IZNAD `app.use('/api', requireAuth)` 
app.get('/api/health', (_req, res: Response<HealthResponse>) => {
  res.json({ status: 'ok' });
});

app.use('/api', requireAuth); // sve ispod traži prijavu
app.use('/api/me', meRouter);
app.use('/api/board', boardRouter);
app.use('/api/categories', categoriesRouter);
app.use('/api/cards', cardsRouter);
app.use('/api/arasaac', arasaacRouter);
app.use('/api/members', requireRole('admin'), membersRouter); // samo admin

// Nepostojeća /api ruta: JSON greška umjesto Expressove HTML stranice
app.use('/api', () => {
  throw new HttpError(404, 'Ruta ne postoji');
});

// Centralno hvatanje grešaka: Express 5 ovdje šalje i greške iz async ruta
app.use((thrown: unknown, _req: Request, res: Response<ApiError>, _next: NextFunction) => {
  const err = bodyParserError(thrown) ?? thrown;
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: err.message });
    return;
  }
  console.error(err);
  res.status(500).json({ error: 'Greška na serveru' });
});

export default app;
