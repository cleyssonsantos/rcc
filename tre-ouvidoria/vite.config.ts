import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// O HTML que fica no Forumeiros aponta para nomes FIXOS (tre-ouvidoria-app.js / tre-ouvidoria-app.css),
// então a entrada nunca recebe hash. Os pedaços carregados sob demanda viram chunks com hash
// em assets/, resolvidos relativos ao próprio script (base './').
//
// `--mode demo` gera a DEMONSTRAÇÃO (dist-demo/): entra sem login e intercepta a postagem.
// O código da demo só existe nesse build; o tre-ouvidoria-app.js do fórum não o contém.
export default defineConfig(({ mode }) => ({
  base: './',
  // constante trocada no build: `if (__DEMO__)` some do bundle do fórum
  define: { __DEMO__: JSON.stringify(mode === 'demo') },
  plugins: [react(), tailwindcss()],
  server: { port: 5176 },
  preview: { port: 4178, cors: true },
  build: {
    outDir: mode === 'demo' ? 'dist-demo' : 'dist',
    target: 'es2022',
    cssCodeSplit: false,
    assetsInlineLimit: 0,
    rolldownOptions: {
      output: {
        entryFileNames: 'tre-ouvidoria-app.js',
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: (asset) => {
          const name = asset.names?.[0] ?? '';
          return name.endsWith('.css') ? 'tre-ouvidoria-app.css' : 'assets/[name]-[hash][extname]';
        },
      },
    },
  },
}));
