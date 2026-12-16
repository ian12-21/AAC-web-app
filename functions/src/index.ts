import { onRequest } from 'firebase-functions/v2/https';
import app from './app.js'; // NodeNext: u importu .js, iako je datoteka .ts

export const api = onRequest({ region: 'us-central1' }, app);
