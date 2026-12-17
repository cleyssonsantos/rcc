import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter/wght.css';
import '@fontsource/oswald/latin-500.css';
import '@fontsource/oswald/latin-600.css';
import '@fontsource/oswald/latin-700.css';
import '@fontsource/merriweather/latin-700-italic.css';
import './styles/index.css';
import App from './App';

// Em desenvolvimento e na demonstração: login fake e interceptação de MP/postagem/planilha.
// (comparações literais: no build do fórum viram `false` e o shim nem entra no bundle)
if (import.meta.env.DEV || import.meta.env.MODE === 'demo') await import('./dev/devShim');

// Se uma tela da versão anterior sumiu do servidor depois de um deploy, recarrega uma vez.
window.addEventListener('vite:preloadError', (event) => {
  if (sessionStorage.getItem('cfo_reloaded_after_deploy')) return;
  sessionStorage.setItem('cfo_reloaded_after_deploy', '1');
  event.preventDefault();
  window.location.reload();
});
// Carregou bem: libera a recarga automática para um próximo deploy na mesma aba.
window.setTimeout(() => sessionStorage.removeItem('cfo_reloaded_after_deploy'), 30_000);

const container = document.getElementById('cfo-root') ?? document.getElementById('root');
if (!container) throw new Error('Elemento #cfo-root não encontrado na página.');
createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
