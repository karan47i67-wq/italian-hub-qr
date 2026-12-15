import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Ultra-fast static build. Served by any static host or `npm run preview`.
export default defineConfig({
  plugins: [react()],
  server: { host: true, port: 5173 },
  preview: { host: true, port: 4173 },
  build: { target: 'es2018', sourcemap: false, chunkSizeWarningLimit: 1200 },
});
