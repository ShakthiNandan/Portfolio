import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import './prism.css';
import { RAYS, type Action, type Item, type Pane } from './content';
import { createPrismEngine, webglAvailable, type PrismEngine } from './engine';
import { DEFAULT_SETTINGS, loadSettings, saveSettings, TUNE_GROUPS, type PrismSettings } from './settings';

const ModelViewer = lazy(() => import('../components/ModelViewer'));

interface Props {
  onLegacy: () => void;
}

const COLORS = RAYS.map((r) => ({ name: r.name, color: r.color }));
const START = 0; // the prism starts pointed at About

function PaneCard({ pane, color }: { pane: Pane; color: string }) {
  return (
    <div className="pw-pane" style={{ ['--pc' as string]: color }}>
      {pane.image && <img src={pane.image} alt={`Screenshot of ${pane.title}`} loading="lazy" />}
      <b>{pane.title}</b>
      <p>{pane.text}</p>
      {pane.tags && pane.tags.length > 0 && (
        <div className="pw-tags">
          {pane.tags.map((t) => (
            <span key={t}>{t}</span>
          ))}
        </div>
      )}
      {pane.links && pane.links.length > 0 && (
        <div className="pw-plinks">
          {pane.links.map((l) => (
            <a key={l.href} href={l.href} target="_blank" rel="noreferrer">
              {l.label} ↗
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

function ItemView({ item, sel, onOpen }: { item: Item; sel: number; onOpen: (a: Action) => void }) {
  if (item.kind === 'prism') {
    return (
      <div className="pw-item pz" data-kind="prism">
        <div className="pw-pzt">
          <h3>{item.title}</h3>
          <p>{item.text}</p>
        </div>
        <div className="pw-pzspace" />
        <ul className="pw-cols">
          {item.panes.map((p, k) => (
            <li key={p.title}>
              <PaneCard pane={p} color={COLORS[(sel + k) % 7].color} />
            </li>
          ))}
        </ul>
      </div>
    );
  }
  if (item.kind === 'split') {
    return (
      <div className="pw-item" data-kind="split">
        <h3>{item.title}</h3>
        <p className="pw-meta">{item.meta}</p>
        <p className="pw-text">{item.text}</p>
        <div className="pw-two">
          {item.split.map((s) => (
            <div key={s.title}>
              <h4>{s.title}</h4>
              <p className="pw-meta">{s.meta}</p>
              <p>{s.text}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className="pw-item" data-kind="text">
      <h3>{item.title}</h3>
      <p className="pw-meta">{item.meta}</p>
      <p className="pw-text">{item.text}</p>
      {item.list && (
        <ul className="pw-list">
          {item.list.map((e) => (
            <li key={e.title + (e.note ?? '')}>
              {e.href ? (
                <a href={e.href} target="_blank" rel="noreferrer">
                  {e.title}
                </a>
              ) : (
                e.title
              )}
              {e.note && <small>{e.note}</small>}
            </li>
          ))}
        </ul>
      )}
      {item.tagGroups && (
        <div className="pw-groups">
          {item.tagGroups.map((g) => (
            <div key={g.title}>
              <h4>{g.title}</h4>
              <div className="pw-tags">
                {g.items.map((t) => (
                  <span key={t}>{t}</span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
      {(item.links || item.action) && (
        <div className="pw-links">
          {item.action && (
            <button type="button" className="pw-btn" onClick={() => onOpen(item.action!)}>
              {item.action.kind === 'game' ? '▶ ' : '◆ '}
              {item.action.label}
            </button>
          )}
          {item.links?.map((l) => (
            <a key={l.href} className="pw-btn" href={l.href} target={l.href.startsWith('mailto:') ? undefined : '_blank'} rel="noreferrer">
              {l.label}
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

function Viewer({ action, onClose }: { action: Action; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);
  return (
    <div className="pw-modal" role="dialog" aria-modal="true" aria-label={action.title} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="pw-modal-box">
        <div className="pw-modal-bar">
          <strong>{action.title}</strong>
          <button ref={closeRef} type="button" className="pw-btn" onClick={onClose}>
            Close
          </button>
        </div>
        <div className="pw-modal-body">
          {action.kind === 'game' ? (
            <iframe src={action.src} title={action.title} allow="autoplay; fullscreen; gamepad" />
          ) : (
            <Suspense fallback={<p style={{ padding: 20 }}>Loading the model…</p>}>
              <ModelViewer modelPath={action.src} height="100%" backgroundColor="#0c0b17" />
            </Suspense>
          )}
        </div>
      </div>
    </div>
  );
}

function TunePanel({ settings, onChange }: { settings: PrismSettings; onChange: (s: PrismSettings, relayout: boolean) => void }) {
  const [copied, setCopied] = useState('');
  return (
    <div className="pw-tune" role="region" aria-label="Prism World settings">
      <strong>Prism World settings</strong>
      {TUNE_GROUPS.map((g) => (
        <div key={g.title}>
          <h4>{g.title}</h4>
          {g.controls.map((c) => (
            <label key={c.key}>
              {c.label}
              <output>{+settings[c.key].toFixed(3)}</output>
              <input
                type="range"
                min={c.min}
                max={c.max}
                step={c.step}
                value={settings[c.key]}
                onChange={(e) => onChange({ ...settings, [c.key]: Number(e.target.value) }, c.apply === 'relayout')}
              />
            </label>
          ))}
        </div>
      ))}
      <div className="pw-row">
        <button
          type="button"
          className="pw-btn"
          onClick={() => {
            const txt = JSON.stringify(settings, null, 2);
            navigator.clipboard?.writeText(txt).then(
              () => setCopied('Copied. Paste these over DEFAULT_SETTINGS in src/prism/settings.ts.'),
              () => setCopied(txt),
            );
          }}
        >
          Copy settings
        </button>
        <button type="button" className="pw-btn" onClick={() => onChange({ ...DEFAULT_SETTINGS }, true)}>
          Reset
        </button>
      </div>
      {copied && <p style={{ color: 'var(--dim)', whiteSpace: 'pre-wrap', marginBottom: 0 }}>{copied}</p>}
    </div>
  );
}

export default function PrismWorld({ onLegacy }: Props) {
  const tuneMode = typeof location !== 'undefined' && new URLSearchParams(location.search).has('tune');
  const [sel, setSel] = useState(START);
  const [on, setOn] = useState(false);
  const [gl] = useState(webglAvailable);
  const [viewing, setViewing] = useState<Action | null>(null);
  const [settings, setSettings] = useState(() => loadSettings(tuneMode));
  const [tuneOpen, setTuneOpen] = useState(false);

  const canvas = useRef<HTMLCanvasElement>(null);
  const hero = useRef<HTMLElement>(null);
  const prismSection = useRef<HTMLElement>(null);
  const prismButton = useRef<HTMLButtonElement>(null);
  const labels = useRef<HTMLDivElement>(null);
  const world = useRef<HTMLElement>(null);
  const engine = useRef<PrismEngine | null>(null);
  const relayoutTimer = useRef(0);

  const ray = RAYS[sel];
  const next = RAYS[(sel + 1) % 7];
  const turn = useCallback((d: number) => setSel((s) => (s + d + 7) % 7), []);

  // scroll back up to the prism, then turn it, so you see it swing to the next colour
  const backToPrism = () => {
    const target = prismSection.current;
    if (!target) return turn(1);
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    let done = false;
    const go = () => {
      if (done) return;
      done = true;
      removeEventListener('scrollend', go);
      turn(1);
      prismButton.current?.focus({ preventScroll: true });
    };
    if (reduce) return go();
    addEventListener('scrollend', go, { once: true });
    window.setTimeout(go, 1400);
  };

  useEffect(() => {
    document.documentElement.classList.add('pw-mode');
    const prevTitle = document.title;
    document.title = "Nandan's Prism · Shakthi Nandan";
    return () => {
      document.documentElement.classList.remove('pw-mode');
      document.title = prevTitle;
    };
  }, []);

  useEffect(() => {
    if (!gl || !canvas.current) return;
    let e: PrismEngine | null = null;
    try {
      e = createPrismEngine(
        {
          canvas: canvas.current,
          hero: hero.current!,
          prismSection: prismSection.current!,
          prismButton: prismButton.current!,
          labels: labels.current!,
          world: world.current!,
        },
        { colors: COLORS, selected: sel, settings, onPick: (k) => setSel(k) },
      );
    } catch (err) {
      console.error('Prism World could not start its 3D view', err);
    }
    engine.current = e;
    return () => {
      e?.dispose();
      engine.current = null;
    };
    // the engine is created once; later changes go through its methods
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl]);

  useLayoutEffect(() => {
    engine.current?.setSelected(sel);
    document.documentElement.style.setProperty('--c', RAYS[sel].color);
    const w = world.current;
    if (w && w.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      w.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600, easing: 'ease-out' });
    }
  }, [sel]);

  useEffect(() => {
    engine.current?.setPower(on);
  }, [on]);

  const changeSettings = (s: PrismSettings, relayout: boolean) => {
    setSettings(s);
    saveSettings(s);
    if (relayout) {
      clearTimeout(relayoutTimer.current);
      relayoutTimer.current = window.setTimeout(() => engine.current?.applySettings(s, true), 200);
    } else engine.current?.applySettings(s, false);
  };

  return (
    <div className="pw-root" style={{ ['--c' as string]: ray.color }}>
      <canvas ref={canvas} className="pw-gl" aria-hidden="true" />
      <div className="pw-top">
        {tuneMode && (
          <button type="button" className="pw-btn" aria-expanded={tuneOpen} onClick={() => setTuneOpen((v) => !v)}>
            Tune
          </button>
        )}
        <button type="button" className="pw-btn" onClick={onLegacy}>
          Switch to legacy
        </button>
      </div>
      {tuneMode && tuneOpen && <TunePanel settings={settings} onChange={changeSettings} />}

      <main className="pw-doc">
        <section className="pw-hero" ref={hero}>
          {gl && (
            <button type="button" className="pw-btn pw-pwr" aria-pressed={on} onClick={() => setOn((v) => !v)}>
              {on ? 'Laser on' : 'Laser off'}
            </button>
          )}
          <div className="pw-txt">
            <h1>Nandan's Prism</h1>
            <p className="pw-lead">
              I'm Shakthi Nandan, a software development engineer in Coimbatore.
              {gl
                ? ' Switch the laser on and scroll to follow the light through seven paths of my work and life.'
                : ' Scroll down to explore seven paths of my work and life.'}
            </p>
          </div>
          <div className="pw-cue" aria-hidden="true">
            Scroll <span>↓</span>
          </div>
        </section>

        <section className="pw-prismsec" ref={prismSection} aria-label="Choose a path">
          <div className="pw-ptxt">
            <h2>Seven paths</h2>
            <p className="pw-sub">
              The prism splits the light into seven colours, and each one is a different part of my world. Click the prism to turn it
              toward the next colour, or pick a colour by name.
            </p>
          </div>
          <button
            ref={prismButton}
            type="button"
            className="pw-pbtn"
            aria-label={`Turn the prism to the next colour. Now showing ${ray.name}.`}
            onClick={() => turn(1)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
                e.preventDefault();
                turn(-1);
              }
              if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
                e.preventDefault();
                turn(1);
              }
            }}
          />
          <div ref={labels} />
          {!gl && (
            <div className="pw-picker">
              {RAYS.map((r, k) => (
                <button key={r.id} type="button" className="pw-btn" style={{ color: r.color }} aria-pressed={k === sel} onClick={() => setSel(k)}>
                  {r.name}
                </button>
              ))}
            </div>
          )}
        </section>

        <p className="pw-sr" aria-live="polite">Now showing {ray.name}.</p>
        <section className="pw-world" ref={world} aria-label={ray.title}>
          <h2>{ray.title}</h2>
          <p className="pw-sub">{ray.intro}</p>
          {ray.items.map((it) => (
            <ItemView key={it.title} item={it} sel={sel} onOpen={setViewing} />
          ))}
        </section>

        <div className="pw-next">
          <button type="button" className="pw-nextbtn" style={{ ['--nc' as string]: next.color }} onClick={backToPrism}>
            <span className="pw-nextup">↑ Back to the prism</span>
            <span className="pw-nextname">
              Next path: <b>{next.name}</b>
            </span>
          </button>
          <p className="pw-sub">The prism turns to the next colour once you're back at it, and the light runs down again.</p>
        </div>

        <footer className="pw-foot">
          <p>
            © {new Date().getFullYear()} Shakthi Nandan · Built with React and three.js ·{' '}
            <button type="button" onClick={onLegacy}>
              See the classic design
            </button>
          </p>
        </footer>
      </main>

      {!gl && <div className="pw-nogl">Your browser can't draw the 3D light here, so you're seeing the text version. Everything is still here.</div>}
      {viewing && <Viewer action={viewing} onClose={() => setViewing(null)} />}
    </div>
  );
}
