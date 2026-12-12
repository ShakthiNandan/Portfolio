import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { models, games } from '../data/credentials';

// Three.js is split out and only fetched when the section comes near.
const ModelViewer = lazy(() => import('./ModelViewer'));

// The 3D viewer only starts once the section is near the screen, so the page stays light.
const useNear = () => {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || near) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: '300px' });
    io.observe(el);
    return () => io.disconnect();
  }, [near]);
  return { ref, near };
};

const Picker = <T extends { title: string; note: string }>({
  items, active, onPick, idPrefix,
}: { items: T[]; active: number; onPick: (i: number) => void; idPrefix: string }) => (
  <div className="picker" role="group">
    {items.map((m, i) => (
      <button key={m.title} id={`${idPrefix}-${i}`} aria-pressed={i === active} onClick={() => onPick(i)}>
        {m.title}
        <small>{m.note}</small>
      </button>
    ))}
  </div>
);

const Showcase = () => {
  const [model, setModel] = useState(0);
  const [game, setGame] = useState(0);
  const [playing, setPlaying] = useState(false);
  const { ref, near } = useNear();
  const frame = useRef<HTMLIFrameElement>(null);

  const pickGame = (i: number) => {
    setGame(i);
    setPlaying(false);
  };

  return (
    <section className="band alt" id="showcase">
      <div className="wrap" ref={ref}>
        <div className="section-head">
          <div>
            <h2>3D and games</h2>
            <p className="lede">I have been modelling in Blender since 2017 and making small games in Godot. Drag to turn a model, scroll or pinch to zoom.</p>
          </div>
        </div>

        <h3 className="stage-title">Blender models</h3>
        <div className="stage">
          {near ? (
            <Suspense fallback={<div className="viewer"><div className="veil">Loading viewer…</div></div>}>
              <ModelViewer path={models[model].path} />
            </Suspense>
          ) : (
            <div className="viewer" />
          )}
          <Picker items={models} active={model} onPick={setModel} idPrefix="model" />
        </div>

        <div className="stage">
          <div>
            <h3 className="stage-title">Godot games</h3>
            <div className="viewer">
              {playing ? (
                <iframe ref={frame} src={games[game].path} title={games[game].title} allow="autoplay; fullscreen" />
              ) : (
                <div className="veil">
                  <button className="btn primary" id="play-game" onClick={() => setPlaying(true)}>
                    Play {games[game].title}
                  </button>
                </div>
              )}
            </div>
            {playing && (
              <div style={{ display: 'flex', gap: 12, marginTop: 12, flexWrap: 'wrap' }}>
                <button className="btn" id="game-fullscreen" onClick={() => frame.current?.requestFullscreen?.()}>Full screen</button>
                <button className="btn" id="game-stop" onClick={() => setPlaying(false)}>Stop</button>
              </div>
            )}
          </div>
          <div style={{ paddingTop: 44 }}>
            <Picker items={games} active={game} onPick={pickGame} idPrefix="game" />
          </div>
        </div>
      </div>
    </section>
  );
};

export default Showcase;
