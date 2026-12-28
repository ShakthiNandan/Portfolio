import { forwardRef, useEffect, useRef, useState } from 'react';
import { RAYS } from './content';
import type { SceneKind } from './engine';

interface Props {
  sel: number;
  onSection: (k: number) => void;
  onTop: () => void;
  gl: boolean;
  laserOn: boolean;
  onLaser: () => void;
  scene: SceneKind;
  onScene: (s: SceneKind) => void;
  onLegacy: () => void;
  tune?: { open: boolean; toggle: () => void };
}

const Icon = {
  power: (
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v8" /><path d="M6.4 6.6a8 8 0 1 0 11.2 0" /></svg>
  ),
  download: (
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11" /><path d="m7 10.5 5 5 5-5" /><path d="M5 20h14" /></svg>
  ),
  menu: (
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h16" /><path d="M4 16h16" /></svg>
  ),
  close: (
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12" /><path d="M18 6 6 18" /></svg>
  ),
  classic: (
    <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="2.5" /><path d="M3.5 9h17" /></svg>
  ),
};

/* the site's navigation bar: name on the left, the seven paths, and the controls on the right.
   Narrow screens fold the paths (and on phones the view and resume too) into one menu. */
const TopNav = forwardRef<HTMLElement, Props>(function TopNav(p, ref) {
  const [open, setOpen] = useState(false);
  const sheet = useRef<HTMLDivElement>(null);
  const moreBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        moreBtn.current?.focus();
      }
    };
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!sheet.current?.contains(t) && !moreBtn.current?.contains(t)) setOpen(false);
    };
    addEventListener('keydown', onKey);
    addEventListener('pointerdown', onDown);
    return () => {
      removeEventListener('keydown', onKey);
      removeEventListener('pointerdown', onDown);
    };
  }, [open]);

  const pick = (k: number) => {
    setOpen(false);
    p.onSection(k);
  };

  const segment = (cls: string) =>
    p.gl && (
      <div className={`pw-seg ${cls}`} role="group" aria-label="Background">
        {(['space', 'lab', 'forest'] as SceneKind[]).map((s) => (
          <button key={s} type="button" aria-pressed={p.scene === s} onClick={() => p.onScene(s)}>
            {s === 'space' ? 'Space' : s === 'lab' ? 'Lab' : 'Dusk'}
          </button>
        ))}
      </div>
    );

  return (
    <header ref={ref} className={`pw-nav${open ? ' pw-open' : ''}`}>
      <div className="pw-navin">
        <button type="button" className="pw-brand" onClick={p.onTop} aria-label="Shakthi Nandan, back to the top">
          <span className="pw-glyph" aria-hidden="true" />
          <span>Shakthi Nandan</span>
        </button>

        <nav className="pw-links" aria-label="Sections">
          {RAYS.map((r, k) => (
            <button
              key={r.id}
              type="button"
              className="pw-link"
              style={{ ['--lc' as string]: r.color }}
              aria-current={k === p.sel ? 'true' : undefined}
              onClick={() => pick(k)}
            >
              {r.name}
            </button>
          ))}
        </nav>

        <div className="pw-tools">
          {p.gl && (
            <button type="button" role="switch" aria-checked={p.laserOn} className="pw-tool pw-laser" onClick={p.onLaser} title="Laser">
              {Icon.power}
              <span className="pw-tl">Laser</span>
              <span className="pw-sw" aria-hidden="true" />
            </button>
          )}
          {segment('pw-onbar')}
          {p.tune && (
            <button type="button" className="pw-tool" aria-expanded={p.tune.open} onClick={p.tune.toggle}>
              Tune
            </button>
          )}
          <a className="pw-tool pw-cta pw-onbar" href="/resume.pdf" download="Shakthi_Nandan_Resume.pdf">
            {Icon.download}
            <span>Resume</span>
          </a>
          <button
            ref={moreBtn}
            type="button"
            className="pw-tool pw-more"
            aria-expanded={open}
            aria-controls="pw-sheet"
            aria-label={open ? 'Close menu' : 'Menu'}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? Icon.close : Icon.menu}
          </button>
        </div>
      </div>

      {open && (
        <div id="pw-sheet" className="pw-sheet" ref={sheet}>
          <div className="pw-sgroup pw-sections">
            <p className="pw-slabel">Sections</p>
            {RAYS.map((r, k) => (
              <button
                key={r.id}
                type="button"
                className="pw-sitem"
                style={{ ['--lc' as string]: r.color }}
                aria-current={k === p.sel ? 'true' : undefined}
                onClick={() => pick(k)}
              >
                <span className="pw-dot" aria-hidden="true" />
                {r.name}
              </button>
            ))}
          </div>
          <div className="pw-sgroup pw-phoneonly">
            {p.gl && <p className="pw-slabel">Background</p>}
            {segment('pw-insheet')}
            <a className="pw-tool pw-cta pw-full" href="/resume.pdf" download="Shakthi_Nandan_Resume.pdf" onClick={() => setOpen(false)}>
              {Icon.download}
              <span>Download resume</span>
            </a>
          </div>
          <div className="pw-sgroup">
            <button
              type="button"
              className="pw-sitem"
              onClick={() => {
                setOpen(false);
                p.onLegacy();
              }}
            >
              {Icon.classic}
              <span>
                Classic site
                <small>The earlier design of this portfolio</small>
              </span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
});

export default TopNav;
