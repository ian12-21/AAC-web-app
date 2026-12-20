/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      // /api/... ide na lokalni backend (npm run dev u functions/), pa u kodu uvijek pišemo samo /api/...
      '/api': 'http://localhost:3000',
    },
  },
  test: {
    environment: 'node',
  },
});
