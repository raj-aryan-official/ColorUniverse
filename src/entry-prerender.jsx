import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import { AppContent } from './App.jsx';

export function renderHomeHtml() {
  return renderToString(
    <StaticRouter location="/">
      <AppContent />
    </StaticRouter>,
  );
}
