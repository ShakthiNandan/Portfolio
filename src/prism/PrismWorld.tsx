import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import './prism.css';
import { RAYS, type Action, type Item, type Pane } from './content';
import { createPrismEngine, webglAvailable, type PrismEngine, type SceneKind } from './engine';
import { DEFAULT_SETTINGS, loadSettings, saveSettings, TUNE_GROUPS, type PrismSettings } from './settings';

const InlineModel = lazy(() => import('./InlineModel'));

interface Props {
  onLegacy: () => void;
}

const COLORS = RAYS.map((r) => ({ name: r.name, color: r.color }));
const START = 0; // the prism starts pointed at About
// the site always opens in space; the lab is only behind its button, or ?lab for a direct link
function initialScene(): SceneKind {
  if (typeof location === 'undefined') return 'space';
  return new URLSearchParams(location.search).has('lab') ? 'lab' : 'space';
}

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

function GameStage({ action }: { action: Action }) {
  const box = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [full, setFull] = useState(false);
  useEffect(() => {
    const onFs = () => setFull(document.fullscreenElement === box.current);
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);
  const stop = () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    setPlaying(false);
    setLoaded(false);
  };
  const fullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else box.current?.requestFullscreen?.().catch(() => {});
  };
  return (
    <div className="pw-stage pw-game" ref={box}>
      {playing ? (
        <>
          <iframe src={action.src} title={action.title} allow="autoplay; fullscreen; gamepad" onLoad={() => setLoaded(true)} />
          {!loaded && <div className="pw-stage-msg">Starting {action.title}…</div>}
          <div className="pw-stagebar">
            <button type="button" className="pw-btn" onClick={fullscreen}>
              {full ? 'Exit full screen' : 'Full screen'}
            </button>
            <button type="button" className="pw-btn" onClick={stop}>
              Stop
            </button>
          </div>
        </>
      ) : (
        <div className="pw-poster" style={action.poster ? { backgroundImage: `url("${action.poster}")` } : undefined}>
          <button type="button" className="pw-btn pw-primary pw-play" onClick={() => setPlaying(true)}>
            ▶ {action.label}
          </button>
        </div>
      )}
    </div>
  );
}

function Stage({ action }: { action: Action }) {
  if (action.kind === 'game') return <GameStage action={action} />;
  return (
    <Suspense fallback={<div className="pw-stage pw-model"><div className="pw-stage-msg">Loading the model…</div></div>}>
      <InlineModel src={action.src} title={action.title} />
    </Suspense>
  );
}

function ItemView({ item, sel }: { item: Item; sel: number }) {
  if (item.kind === 'prism') {
    return (
      <div className="pw-item pz" data-kind="prism">
        <div className="pw-pzt pw-card">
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
        <article className="pw-card">
          <header className="pw-card-head">
            <p className="pw-meta">{item.meta}</p>
            <h3>{item.title}</h3>
          </header>
          <div className="pw-card-body">
            <p className="pw-text">{item.text}</p>
          </div>
          <div className="pw-two">
            {item.split.map((s) => (
              <div key={s.title}>
                <p className="pw-meta">{s.meta}</p>
                <h4>{s.title}</h4>
                <p>{s.text}</p>
              </div>
            ))}
          </div>
        </article>
      </div>
    );
  }
  return (
    <div className="pw-item" data-kind="text">
      <article className="pw-card">
        <header className="pw-card-head">
          <p className="pw-meta">{item.meta}</p>
          <h3>{item.title}</h3>
        </header>
        <div className="pw-card-body">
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
                    <span>{e.title}</span>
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
          {item.links && (
            <div className="pw-links">
              {item.links.map((l) => (
                <a key={l.href} className="pw-btn" href={l.href} target={l.href.startsWith('mailto:') ? undefined : '_blank'} rel="noreferrer">
                  {l.label}
                </a>
              ))}
            </div>
          )}
        </div>
        {item.action && <Stage action={item.action} />}
      </article>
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
  const [settings, setSettings] = useState(() => loadSettings(tuneMode));
  const [tuneOpen, setTuneOpen] = useState(false);
  const [sceneKind, setSceneKind] = useState<SceneKind>(initialScene);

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
        { colors: COLORS, selected: sel, settings, onPick: (k) => setSel(k), scene: sceneKind },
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

  useEffect(() => {
    engine.current?.setScene(sceneKind);
  }, [sceneKind]);

  const topBar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onScroll = () => topBar.current?.classList.toggle('pw-scrolled', window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const changeSettings = (s: PrismSettings, relayout: boolean) => {
    setSettings(s);
    saveSettings(s);
    if (relayout) {
      clearTimeout(relayoutTimer.current);
      relayoutTimer.current = window.setTimeout(() => engine.current?.applySettings(s, true), 200);
    } else engine.current?.applySettings(s, false);
  };

  return (
    <div className={`pw-root${sceneKind === 'lab' ? ' pw-lab' : ''}`} style={{ ['--c' as string]: ray.color }}>
      <canvas ref={canvas} className="pw-gl" aria-hidden="true" />
      <div className="pw-top" ref={topBar}>
        {gl && (
          <button type="button" className="pw-btn pw-pwr" aria-pressed={on} onClick={() => setOn((v) => !v)}>
            {on ? 'Laser on' : 'Laser off'}
          </button>
        )}
        {tuneMode && (
          <button type="button" className="pw-btn" aria-expanded={tuneOpen} onClick={() => setTuneOpen((v) => !v)}>
            Tune
          </button>
        )}
        {gl && (
          <button
            type="button"
            className="pw-btn"
            aria-pressed={sceneKind === 'lab'}
            onClick={() => setSceneKind((k) => (k === 'lab' ? 'space' : 'lab'))}
          >
            {sceneKind === 'lab' ? 'Space view' : 'Lab view'}
          </button>
        )}
        <a className="pw-btn pw-wide" href="/resume.pdf" download="Shakthi_Nandan_Resume.pdf">
          Resume
        </a>
        <button type="button" className="pw-btn" onClick={onLegacy}>
          Switch to legacy
        </button>
      </div>
      {tuneMode && tuneOpen && <TunePanel settings={settings} onChange={changeSettings} />}

      <main className="pw-doc">
        <section className="pw-hero" ref={hero}>
          <div className="pw-txt pw-card">
            <h1>Nandan's Prism</h1>
            <p className="pw-lead">
              I'm Shakthi Nandan, a software development engineer in Coimbatore. I build software for physical security products,
              along with Android apps, games and 3D art.
            </p>
            <div className="pw-actions">
              <a className="pw-btn pw-primary" href="/resume.pdf" download="Shakthi_Nandan_Resume.pdf">
                Download resume
              </a>
            </div>
            <p className="pw-hint">{gl ? 'Turn on the laser and scroll to begin.' : 'Scroll to begin.'}</p>
          </div>
          <div className="pw-cue" aria-hidden="true">
            Scroll <span>↓</span>
          </div>
        </section>

        <section className="pw-prismsec" ref={prismSection} aria-label="Choose a path">
          <div className="pw-ptxt pw-card">
            <h2>Seven paths</h2>
            <p className="pw-sub">Seven parts of my work and life, one for each colour.</p>
            <p className="pw-hint">Tap the prism to turn it to the next colour, or choose one by name.</p>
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

        <section className="pw-world" ref={world} aria-label={ray.title}>
          <header className="pw-head">
            <p className="pw-eyebrow">{ray.name}</p>
            <h2>{ray.title}</h2>
            <p className="pw-sub">{ray.intro}</p>
          </header>
          {ray.items.map((it) => (
            <ItemView key={it.title} item={it} sel={sel} />
          ))}
        </section>

        <div className="pw-next">
          <button type="button" className="pw-nextbtn" style={{ ['--nc' as string]: next.color }} onClick={backToPrism}>
            <span className="pw-nextup">↑ Back to the prism</span>
            <span className="pw-nextname">
              Next path: <b>{next.name}</b>
            </span>
          </button>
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
    </div>
  );
}
