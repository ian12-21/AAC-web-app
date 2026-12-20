// Backend lokalno: npm run dev (u functions/). Na produkciji ga pokreće Cloud Functions (index.ts).
import { projectId } from './env.js'; // prvo env, pa tek onda app (i firebase.ts)
import app from '../app.js';

const port = Number(process.env.PORT ?? 3000);
app.listen(port, () => {
  console.log(`Backend radi na http://localhost:${port}/api/health (Firebase projekt ${projectId})`);
});
