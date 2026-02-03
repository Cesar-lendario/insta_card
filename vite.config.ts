import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  // Load env file based on mode
  const env = loadEnv(mode, process.cwd(), '');

  return {
    plugins: [react()],
    define: {
      // xAI/Grok API key (chat/texto)
      'process.env.XAI_API_KEY': JSON.stringify(env.XAI_API_KEY || ''),
      // OpenAI API key (imagens) - apenas em dev para chamadas diretas; em prod usa /api/generate-image
      'process.env.OPENAI_API_KEY': JSON.stringify(mode === 'development' ? (env.OPENAI_API_KEY || '') : '')
    },
    build: {
      outDir: 'dist',
      rollupOptions: {
        output: {
          manualChunks: {
            vendor: ['react', 'react-dom'],
            utils: ['html2canvas', 'lucide-react']
          }
        }
      }
    }
  };
});