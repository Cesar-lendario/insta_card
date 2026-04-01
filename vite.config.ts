import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
// Variáveis prefixadas com VITE_ no .env são expostas automaticamente via import.meta.env
export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'dist',
  }
});