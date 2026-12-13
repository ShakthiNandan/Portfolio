import React from 'react';
import ReactDOM from 'react-dom/client';
import Root from './Root';

// The privacy pages are plain HTML files in public/privacy/. If a host serves
// the app instead (no trailing slash, or a dev server's fallback), load the file.
const priv = window.location.pathname.match(/^\/privacy(\/[a-z0-9-]+)?\/?$/);
if (priv) window.location.replace(`/privacy${priv[1] ?? ''}/index.html`);

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <Root />
  </React.StrictMode>
);
