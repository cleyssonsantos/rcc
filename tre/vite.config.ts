import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// O HTML que fica no Forumeiros aponta para nomes FIXOS (tre-app.js / tre-app.css),
// então a entrada nunca recebe hash. As telas carregadas sob demanda viram chunks
// com hash em assets/, resolvidos relativos ao próprio script (base './').
//
// `--mode demo` gera a DEMONSTRAÇÃO (dist-demo/): entra sem login e intercepta todos
// os envios. O código da demo só existe nesse build; o tre-app.js do fórum não o contém.
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react(), tailwindcss()],
  server: { port: 5174 },
  preview: { port: 4175, cors: true },
  build: {
    outDir: mode === 'demo' ? 'dist-demo' : 'dist',
    target: 'es2022',
    cssCodeSplit: false,
    assetsInlineLimit: 0,
    rolldownOptions: {
      output: {
        entryFileNames: 'tre-app.js',
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: (asset) => {
          const name = asset.names?.[0] ?? '';
          return name.endsWith('.css') ? 'tre-app.css' : 'assets/[name]-[hash][extname]';
        },
      },
    },
  },
}));
