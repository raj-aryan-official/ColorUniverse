import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import '@fontsource-variable/fraunces';
import '@fontsource-variable/instrument-sans';
import '@fontsource-variable/jetbrains-mono';
import './index.css';
import './jelly.css';
import './polish.css';
import './interactions.css';
import App from './App.jsx';

const rootEl = document.getElementById('root');
const tree = (
  <StrictMode>
    <App />
  </StrictMode>
);

const canHydrate =
  rootEl.hasChildNodes() &&
  window.location.pathname === '/' &&
  !window.location.search &&
  !document.documentElement.classList.contains('dark') &&
  !localStorage.getItem('cu3d-site-primary');

if (canHydrate) {
  hydrateRoot(rootEl, tree);
} else {
  createRoot(rootEl).render(tree);
}

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}
