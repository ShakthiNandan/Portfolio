import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Loads one .glb into a resizable, orbitable scene. Disposes everything on change.
const ModelViewer = ({ path }: { path: string }) => {
  const box = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    setState('loading');
    const small = el.clientWidth < 560;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#14100e');
    const camera = new THREE.PerspectiveCamera(small ? 68 : 58, el.clientWidth / el.clientHeight, 0.1, 1000);
    camera.position.set(2, 1.4, 2.2);
    const renderer = new THREE.WebGLRenderer({ antialias: !small });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(el.clientWidth, el.clientHeight);
    el.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.minDistance = 1.4;
    controls.maxDistance = 5;
    controls.enablePan = !small;
    controls.autoRotate = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    controls.autoRotateSpeed = 0.8;
    controls.addEventListener('start', () => (controls.autoRotate = false));

    scene.add(new THREE.HemisphereLight(0xfff1ec, 0x1c1512, 0.9));
    const sun = new THREE.DirectionalLight(0xffffff, 1.2);
    sun.position.set(3, 4, 2);
    scene.add(sun);

    let model: THREE.Object3D | null = null;
    let alive = true;
    new GLTFLoader().load(
      path,
      (gltf) => {
        if (!alive) return;
        model = gltf.scene;
        const b = new THREE.Box3().setFromObject(model);
        const size = b.getSize(new THREE.Vector3());
        const scale = 2 / Math.max(size.x, size.y, size.z);
        model.scale.setScalar(scale);
        model.position.sub(b.getCenter(new THREE.Vector3()).multiplyScalar(scale));
        scene.add(model);
        setState('ready');
      },
      undefined,
      () => alive && setState('error'),
    );

    let frame = 0;
    const tick = () => {
      frame = requestAnimationFrame(tick);
      controls.update();
      renderer.render(scene, camera);
    };
    tick();

    const ro = new ResizeObserver(() => {
      camera.aspect = el.clientWidth / el.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(el.clientWidth, el.clientHeight);
    });
    ro.observe(el);

    return () => {
      alive = false;
      ro.disconnect();
      cancelAnimationFrame(frame);
      controls.dispose();
      model?.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose();
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          mats.forEach((m: THREE.Material) => m.dispose());
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [path]);

  return (
    <div className="viewer" ref={box}>
      {state !== 'ready' && (
        <div className="veil">{state === 'loading' ? 'Loading model…' : 'This model could not be loaded.'}</div>
      )}
    </div>
  );
};

export default ModelViewer;
