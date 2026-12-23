import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// No desenvolvimento, o Vite faz o papel da borda do Cloudflare e repassa /api para o servidor local.
// O endereco e o segredo chegam de scripts/desenvolver.mjs
const { FINFLOW_API, FINFLOW_EDGE_SECRET } = process.env;

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
    proxy: FINFLOW_API && FINFLOW_EDGE_SECRET
      ? { '/api': { target: FINFLOW_API, headers: { 'X-Edge-Secret': FINFLOW_EDGE_SECRET, 'X-Client-IP': '127.0.0.1' } } }
      : undefined
  },
  test: {
    include: ['src/**/*.test.ts', 'edge/**/*.test.ts']
  }
});
