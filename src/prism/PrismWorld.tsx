import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import './prism.css';
import { RAYS, type Action, type Item, type Pane } from './content';
import { createPrismEngine, webglAvailable, type PrismEngine, type SceneKind } from './engine';
import TopNav from './TopNav';
import { DEFAULT_SETTINGS, loadSettings, saveSettings, TUNE_GROUPS, type PrismSettings } from './settings';

const InlineModel = lazy(() => import('./InlineModel'));

interface Props {
  onLegacy: () => void;
}

const COLORS = RAYS.map((r) => ({ name: r.name, color: r.color }));
const START = 0; // the prism starts pointed at About
// the site always opens in space; the lab and the golden hour valley are behind their buttons,
// or ?lab and ?dusk (also #lab and #dusk) for a direct link
function initialScene(): SceneKind {
  if (typeof location === 'undefined') return 'space';
  const q = new URLSearchParams(location.search);
  const h = location.hash;
  return q.has('lab') || h === '#lab' ? 'lab' : q.has('dusk') || h === '#dusk' ? 'forest' : 'space';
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
  const prev = RAYS[(sel + 6) % 7];
  const turn = useCallback((d: number) => setSel((s) => (s + d + 7) % 7), []);
  const travelling = useRef(false);

  // scroll back up to the prism, then turn it, so you see it swing to the next colour
  const backToPrism = (d = 1) => {
    if (travelling.current) return;
    travelling.current = true;
    const target = prismSection.current;
    if (!target) {
      travelling.current = false;
      return turn(d);
    }
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    let done = false;
    const go = () => {
      if (done) return;
      done = true;
      removeEventListener('scrollend', go);
      turn(d);
      prismButton.current?.focus({ preventScroll: true });
      window.setTimeout(() => (travelling.current = false), 700);
    };
    if (reduce) return go();
    addEventListener('scrollend', go, { once: true });
    window.setTimeout(go, 1400);
  };

  // a section in the top bar: point the prism at it, then go to its path
  const goToSection = (k: number) => {
    setSel(k);
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    requestAnimationFrame(() => world.current?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }));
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

  const topBar = useRef<HTMLElement>(null);
  const sideNav = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // on phones the bar slides away while you scroll down to read, and comes back as soon as you scroll up
    let lastY = window.scrollY;
    const onScroll = () => {
      const bar = topBar.current;
      if (!bar) return;
      const y = window.scrollY, dy = y - lastY;
      bar.classList.toggle('pw-scrolled', y > 24);
      if (window.innerWidth < 700 && Math.abs(dy) > 6) bar.classList.toggle('pw-away', dy > 0 && y > 160 && !bar.classList.contains('pw-open'));
      if (y <= 160) bar.classList.remove('pw-away');
      sideNav.current?.classList.toggle('pw-away', bar.classList.contains('pw-away'));
      if (Math.abs(dy) > 6) lastY = y;
      const ps = prismSection.current;
      const inPath = !!ps && y > ps.offsetTop + ps.offsetHeight * 0.6;
      sideNav.current?.classList.toggle('pw-show', inPath);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // keep scrolling down past the end of a path and it carries you up to the prism and on to the next colour
  const advance = useRef<(d?: number) => void>(backToPrism);
  advance.current = backToPrism;
  useEffect(() => {
    const atEnd = () => {
      const ps = prismSection.current;
      return !!ps && window.scrollY > ps.offsetTop + ps.offsetHeight && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
    };
    let pull = 0;
    let lastY = 0;
    const fire = () => {
      pull = 0;
      advance.current(1);
    };
    const onWheel = (e: WheelEvent) => {
      if (!atEnd() || e.deltaY <= 0) {
        pull = 0;
        return;
      }
      pull += e.deltaY;
      if (pull > 240) fire();
    };
    const onTouchStart = (e: TouchEvent) => {
      lastY = e.touches[0].clientY;
      pull = 0;
    };
    const onTouchMove = (e: TouchEvent) => {
      const y = e.touches[0].clientY;
      if (atEnd() && y < lastY) {
        pull += lastY - y;
        if (pull > 140) fire();
      } else pull = 0;
      lastY = y;
    };
    addEventListener('wheel', onWheel, { passive: true });
    addEventListener('touchstart', onTouchStart, { passive: true });
    addEventListener('touchmove', onTouchMove, { passive: true });
    return () => {
      removeEventListener('wheel', onWheel);
      removeEventListener('touchstart', onTouchStart);
      removeEventListener('touchmove', onTouchMove);
    };
  }, []);

  // swipe sideways to turn the prism: left for the next colour, right for the previous one
  useEffect(() => {
    let x0 = 0;
    let y0 = 0;
    let t0 = 0;
    let ignore = false;
    const onStart = (e: TouchEvent) => {
      const t = e.touches[0];
      x0 = t.clientX;
      y0 = t.clientY;
      t0 = Date.now();
      // don't hijack swipes meant for the 3D models, games or form fields
      ignore = e.touches.length > 1 || !!(e.target as Element | null)?.closest?.('.pw-stage, canvas.pw-model, input, textarea, select');
    };
    const onEnd = (e: TouchEvent) => {
      if (ignore) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - x0;
      const dy = t.clientY - y0;
      if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5 || Date.now() - t0 > 800) return;
      const ps = prismSection.current;
      if (!ps || window.scrollY < ps.offsetTop - window.innerHeight * 0.5) return;
      const d = dx < 0 ? 1 : -1;
      if (window.scrollY > ps.offsetTop + ps.offsetHeight * 0.6) advance.current(d);
      else turn(d);
    };
    addEventListener('touchstart', onStart, { passive: true });
    addEventListener('touchend', onEnd, { passive: true });
    return () => {
      removeEventListener('touchstart', onStart);
      removeEventListener('touchend', onEnd);
    };
  }, [turn]);

  const changeSettings = (s: PrismSettings, relayout: boolean) => {
    setSettings(s);
    saveSettings(s);
    if (relayout) {
      clearTimeout(relayoutTimer.current);
      relayoutTimer.current = window.setTimeout(() => engine.current?.applySettings(s, true), 200);
    } else engine.current?.applySettings(s, false);
  };

  return (
    <div className={`pw-root${sceneKind === 'lab' ? ' pw-lab' : sceneKind === 'forest' ? ' pw-dusk' : ''}`} style={{ ['--c' as string]: ray.color }}>
      <canvas ref={canvas} className="pw-gl" aria-hidden="true" />
      <TopNav
        ref={topBar}
        sel={sel}
        onSection={goToSection}
        onTop={() => window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })}
        gl={gl}
        laserOn={on}
        onLaser={() => setOn((v) => !v)}
        scene={sceneKind}
        onScene={setSceneKind}
        onLegacy={onLegacy}
        tune={tuneMode ? { open: tuneOpen, toggle: () => setTuneOpen((v) => !v) } : undefined}
      />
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
          {/* the end of the path: the light runs into this button */}
          <div className="pw-pathend">
            <button type="button" className="pw-endbtn" style={{ ['--nc' as string]: next.color }} onClick={() => backToPrism(1)}>
              <span>Next path</span>
              <b>{next.name}</b>
              <span aria-hidden="true">→</span>
            </button>
            <p>or keep scrolling</p>
          </div>
        </section>

        <footer className="pw-foot">
          <p>
            © {new Date().getFullYear()} Shakthi Nandan · Built with React and three.js ·{' '}
            <button type="button" onClick={onLegacy}>
              See the classic design
            </button>
          </p>
        </footer>
      </main>

      <div className="pw-side" ref={sideNav}>
        <button type="button" className="pw-sidebtn pw-sideL" style={{ ['--nc' as string]: prev.color }} onClick={() => backToPrism(-1)} aria-label={`Previous path: ${prev.name}`}>
          <span aria-hidden="true">←</span>
          <b>{prev.name}</b>
        </button>
        <button type="button" className="pw-sidebtn pw-sideR" style={{ ['--nc' as string]: next.color }} onClick={() => backToPrism(1)} aria-label={`Next path: ${next.name}`}>
          <span aria-hidden="true">→</span>
          <b>{next.name}</b>
        </button>
      </div>

      {!gl && <div className="pw-nogl">Your browser can't draw the 3D light here, so you're seeing the text version. Everything is still here.</div>}
    </div>
  );
}
