/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Zamijenite pravim ID-om Firebase projekta (isti kao u .firebaserc)
const PROJECT_ID = 'demo-aac';

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      // /api/... ide na emulator funkcija, pa u kodu uvijek pišemo samo /api/...
      '/api': {
        target: 'http://127.0.0.1:5001',
        rewrite: path => `/${PROJECT_ID}/us-central1/api${path}`,
      },
    },
  },
  test: {
    environment: 'node',
  },
});
