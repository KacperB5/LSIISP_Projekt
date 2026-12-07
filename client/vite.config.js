import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      // zapytania /api idą do serwera na porcie 3000 (gdy VITE_API=true)
      '/api': 'http://localhost:3000',
    },
  },
});
