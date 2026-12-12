import { lazy, Suspense, useCallback, useState, type CSSProperties } from 'react';

// Two designs live side by side: Prism World (the default) and the classic one, kept as "legacy".
// The choice is remembered in this browser; ?legacy or ?prism in the address forces one.
const App = lazy(() => import('./App'));
const PrismWorld = lazy(() => import('./prism/PrismWorld'));

type Mode = 'prism' | 'legacy';
const KEY = 'siteDesign';

function initialMode(): Mode {
  const q = new URLSearchParams(location.search);
  if (q.has('legacy')) return 'legacy';
  if (q.has('prism')) return 'prism';
  try {
    return localStorage.getItem(KEY) === 'legacy' ? 'legacy' : 'prism';
  } catch {
    return 'prism';
  }
}

const backStyle: CSSProperties = {
  position: 'fixed',
  left: 16,
  bottom: 16,
  zIndex: 2000,
  font: '600 14px Inter, system-ui, sans-serif',
  color: '#efedf7',
  background: 'linear-gradient(120deg, rgba(160,107,255,.9), rgba(47,134,255,.9), rgba(35,209,106,.9))',
  border: '1px solid rgba(255,255,255,.35)',
  borderRadius: 999,
  padding: '10px 16px',
  minHeight: 44,
  cursor: 'pointer',
  boxShadow: '0 6px 24px rgba(0,0,0,.35)',
};

export default function Root() {
  const [mode, setMode] = useState<Mode>(initialMode);
  const choose = useCallback((m: Mode) => {
    try {
      localStorage.setItem(KEY, m);
    } catch {
      /* ignore */
    }
    const url = new URL(location.href);
    url.searchParams.delete('legacy');
    url.searchParams.delete('prism');
    history.replaceState(null, '', url.toString());
    setMode(m);
    scrollTo(0, 0);
  }, []);

  return (
    <Suspense fallback={<div style={{ minHeight: '100vh', background: mode === 'prism' ? '#04040a' : undefined }} />}>
      {mode === 'prism' ? (
        <PrismWorld onLegacy={() => choose('legacy')} />
      ) : (
        <>
          <App />
          <button type="button" style={backStyle} onClick={() => choose('prism')}>
            Switch to Prism World
          </button>
        </>
      )}
    </Suspense>
  );
}
