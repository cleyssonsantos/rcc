import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// O HTML que fica no Forumeiros aponta para nomes FIXOS (cfo-app.js / cfo-app.css),
// então a entrada nunca recebe hash. As telas carregadas sob demanda viram chunks
// com hash em assets/, resolvidos relativos ao próprio script (base './').
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  server: { port: 5173 },
  preview: { port: 4173, cors: true },
  build: {
    target: 'es2022',
    cssCodeSplit: false,
    rolldownOptions: {
      output: {
        entryFileNames: 'cfo-app.js',
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: (asset) => {
          const name = asset.names?.[0] ?? '';
          return name.endsWith('.css') ? 'cfo-app.css' : 'assets/[name]-[hash][extname]';
        },
      },
    },
  },
});
