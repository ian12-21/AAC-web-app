import express, { type NextFunction, type Request, type Response } from 'express';
import type { ApiError, HealthResponse } from './types/api.js';
import { HttpError } from './http.js';

const app = express();
app.use(express.json({ limit: '5mb' })); // base64 slike i zvuk

// Javna ruta: mora ostati IZNAD `app.use('/api', requireAuth)` koji dolazi u fazi 2
app.get('/api/health', (_req, res: Response<HealthResponse>) => {
  res.json({ status: 'ok' });
});

// Nepostojeća /api ruta: JSON greška umjesto Expressove HTML stranice
app.use('/api', () => {
  throw new HttpError(404, 'Ruta ne postoji');
});

// Centralno hvatanje grešaka: Express 5 ovdje šalje i greške iz async ruta
app.use((err: unknown, _req: Request, res: Response<ApiError>, _next: NextFunction) => {
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: err.message });
    return;
  }
  console.error(err);
  res.status(500).json({ error: 'Greška na serveru' });
});

export default app;
