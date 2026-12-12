// A 3D model drawn right inside its card. It loads when the card comes near the screen,
// pauses when the card is off screen, and frees its GPU memory once you have scrolled well past.
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

interface Props {
  src: string;
  title: string;
}

export default function InlineModel({ src, title }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [state, setState] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [pct, setPct] = useState(0);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: '700px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const el = box.current;
    if (!near || !el) return;
    let alive = true;
    let visible = true;
    let frame = 0;
    setState('loading');
    setPct(0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setClearColor(0x000000, 0);
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    const key = new THREE.DirectionalLight(0xffffff, 1.4);
    key.position.set(3, 4, 5);
    scene.add(key, new THREE.AmbientLight(0xffffff, 0.25));

    const camera = new THREE.PerspectiveCamera(32, 1, 0.01, 100);
    camera.position.set(0, 0.7, 4.4);

    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.enableZoom = false; // the mouse wheel keeps scrolling the page
    controls.enablePan = false;
    controls.autoRotate = !reduce;
    controls.autoRotateSpeed = 1.1;
    controls.minPolarAngle = 0.25;
    controls.maxPolarAngle = Math.PI - 0.25;
    // let a vertical swipe scroll the page on phones; a sideways drag turns the model
    renderer.domElement.style.touchAction = 'pan-y';
    let resume = 0;
    const onStart = () => {
      controls.autoRotate = false;
      clearTimeout(resume);
    };
    const onEnd = () => {
      if (!reduce) resume = window.setTimeout(() => (controls.autoRotate = true), 3500);
    };
    controls.addEventListener('start', onStart);
    controls.addEventListener('end', onEnd);

    const size = () => {
      const w = el.clientWidth, h = el.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(el);
    const vis = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    vis.observe(el);

    let model: THREE.Object3D | null = null;
    new GLTFLoader().load(
      src,
      (gltf) => {
        if (!alive) return;
        model = gltf.scene;
        const b = new THREE.Box3().setFromObject(model);
        const c = b.getCenter(new THREE.Vector3());
        const s = b.getSize(new THREE.Vector3());
        const k = 2 / Math.max(s.x, s.y, s.z || 1);
        model.scale.setScalar(k);
        model.position.copy(c.multiplyScalar(-k));
        scene.add(model);
        setState('ready');
      },
      (e) => e.total && setPct(Math.round((e.loaded / e.total) * 100)),
      () => alive && setState('error'),
    );

    const loop = () => {
      frame = requestAnimationFrame(loop);
      if (!visible) return;
      controls.update();
      renderer.render(scene, camera);
    };
    loop();

    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      clearTimeout(resume);
      ro.disconnect();
      vis.disconnect();
      controls.removeEventListener('start', onStart);
      controls.removeEventListener('end', onEnd);
      controls.dispose();
      model?.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh) return;
        m.geometry.dispose();
        for (const mat of ([] as THREE.Material[]).concat(m.material)) {
          Object.values(mat).forEach((v) => v instanceof THREE.Texture && v.dispose());
          mat.dispose();
        }
      });
      env.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }, [near, src]);

  return (
    <div className="pw-stage pw-model" ref={box} role="img" aria-label={`3D model: ${title}. Drag sideways to turn it.`}>
      {state !== 'ready' && (
        <div className="pw-stage-msg">
          {state === 'error' ? "This model couldn't load." : state === 'loading' && pct > 0 ? `Loading the model… ${pct}%` : 'Loading the model…'}
        </div>
      )}
      {state === 'ready' && <span className="pw-stage-hint">Drag to turn</span>}
    </div>
  );
}
