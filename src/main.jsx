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
import { readStorage, SITE_PRIMARY_KEY, AUTO_PREF_KEY } from './store/themePersistence';

const rootEl = document.getElementById('root');
const tree = (
  <StrictMode>
    <App />
  </StrictMode>
);

// The static shell shows Auto enabled. React hydration leaves mismatched
// aria-checked and SVG attributes untouched when the client starts paused.
const canHydrate =
  rootEl.hasChildNodes() &&
  window.location.pathname === '/' &&
  !window.location.search &&
  !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
  readStorage(AUTO_PREF_KEY) !== '0' &&
  !readStorage(SITE_PRIMARY_KEY);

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
