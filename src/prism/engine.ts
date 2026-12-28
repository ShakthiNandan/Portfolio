// The light, the glass and the mirrors of Prism World, drawn with three.js behind the page.
// The page itself is ordinary HTML; this file reads where things sit on it and lays the
// beam along them, so the light always runs beside the text and never over it.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { PrismSettings } from './settings';
import { createLandscape, type Landscape } from './landscape';

export interface EngineElements {
  canvas: HTMLCanvasElement;
  hero: HTMLElement;
  prismSection: HTMLElement;
  prismButton: HTMLElement;
  labels: HTMLElement;
  world: HTMLElement;
}

export interface EngineOptions {
  colors: { name: string; color: string }[];
  selected: number;
  settings: PrismSettings;
  /** a colour label under the prism was clicked */
  onPick: (index: number) => void;
  /** space: dark starfield; lab: a dimly lit lab with the laser and prism on a table; forest: a valley at golden hour */
  scene?: SceneKind;
}

export type SceneKind = 'space' | 'lab' | 'forest';

export interface PrismEngine {
  setPower(on: boolean): void;
  /** call after the page has rendered the new colour's content */
  setSelected(index: number): void;
  applySettings(s: PrismSettings, relayout: boolean): void;
  setScene(kind: SceneKind): void;
  dispose(): void;
}

type Beam = THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
type Obj = THREE.Object3D;
type Pt = [number, number];

export function webglAvailable(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

export function createPrismEngine(el: EngineElements, opts: EngineOptions): PrismEngine {
  const T = THREE;
  const COLORS = opts.colors;
  let S = { ...opts.settings };
  let sel = opts.selected;
  let on = false;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PI = Math.PI;

  // The look was tuned with plain (non colour-managed) output, so keep it that way here.
  const prevCM = T.ColorManagement.enabled;
  T.ColorManagement.enabled = false;

  const renderer = new T.WebGLRenderer({ canvas: el.canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = T.LinearSRGBColorSpace;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  const scene = new T.Scene();
  scene.background = new T.Color('#04040a');
  const pm = new T.PMREMGenerator(renderer);
  const envTex = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  const cam = new T.PerspectiveCamera(30, 1, 1, 4000);
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, cam));
  const bloom = new UnrealBloomPass(new T.Vector2(256, 256), 1.2, 0.55, 0.14);
  composer.addPass(bloom);

  let W = innerWidth, H = innerHeight, laneL = 30, laneR = 1000, beamX = 0, R = 300;
  const P = (x: number, y: number, z = 0) => new T.Vector3(x - W / 2, -y, z);

  // beams: additive, never hidden by glass, a bright core with a soft glow, revealed along their length
  const beamMat = (col: string, alpha = 1, fade = 0) =>
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: T.AdditiveBlending,
      uniforms: {
        uC: { value: new T.Color(col) },
        uFill: { value: 0 },
        uTail: { value: 0 },
        uA: { value: alpha },
        uFade: { value: fade },
        uT: { value: 0 },
      },
      vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 vU;uniform vec3 uC;uniform float uFill,uTail,uA,uFade,uT;
 void main(){if(vU.y>uFill||vU.y<uTail)discard;float tl=smoothstep(uTail,uTail+.015,vU.y);float x=(vU.x-.5)*2.;float core=exp(-x*x*90.);float glow=exp(-x*x*7.)*.38;
 float head=smoothstep(uFill,uFill-.012,vU.y);float f=mix(1.,1.-vU.y*vU.y,uFade);float sh=.92+.08*sin(vU.y*80.-uT*6.);
 vec3 c=mix(uC,vec3(1.),core*.75)*(core*2.2+glow)*sh;gl_FragColor=vec4(c*uA*f*head*tl,1.);}`,
    });
  const segGeo = new T.PlaneGeometry(1, 1).translate(0, 0.5, 0);
  function seg(a: THREE.Vector3, b: THREE.Vector3, col: string, width: number, alpha: number, fade: number, order = 5): Beam {
    const m = new T.Mesh(segGeo, beamMat(col, alpha, fade));
    const d = new T.Vector3().subVectors(b, a);
    m.position.copy(a);
    m.rotation.z = Math.atan2(d.y, d.x) - PI / 2;
    m.scale.set(width, d.length(), 1);
    m.renderOrder = order;
    m.frustumCulled = false;
    m.userData.a0 = alpha;
    scene.add(m);
    return m;
  }
  function setSeg(m: Obj, a: THREE.Vector3, b: THREE.Vector3) {
    const d = new T.Vector3().subVectors(b, a);
    m.position.copy(a);
    m.rotation.z = Math.atan2(d.y, d.x) - PI / 2;
    m.scale.y = d.length();
  }

  const gc = document.createElement('canvas');
  gc.width = gc.height = 128;
  {
    const gx = gc.getContext('2d')!;
    const gr = gx.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.25, 'rgba(255,255,255,.5)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    gx.fillStyle = gr;
    gx.fillRect(0, 0, 128, 128);
  }
  const glowTex = new T.CanvasTexture(gc);
  const glow = (col: string, s: number, op = 1) => {
    const sp = new T.Sprite(
      new T.SpriteMaterial({ map: glowTex, color: col, blending: T.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, opacity: op }),
    );
    sp.scale.set(s, s, 1);
    sp.renderOrder = 7;
    scene.add(sp);
    return sp;
  };

  // a faint starfield far behind everything
  const bc = document.createElement('canvas');
  bc.width = bc.height = 512;
  {
    const b = bc.getContext('2d')!;
    b.fillStyle = '#05050c';
    b.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 260; i++) {
      b.fillStyle = `rgba(200,195,255,${Math.random() * 0.45})`;
      b.fillRect(Math.random() * 512, Math.random() * 512, 1.2, 1.2);
    }
  }
  const backTex = new T.CanvasTexture(bc);
  backTex.wrapS = backTex.wrapT = T.RepeatWrapping;
  const back = new T.Mesh<THREE.PlaneGeometry, THREE.Material>(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: backTex }));
  back.position.z = -400;
  scene.add(back);
  const starMat = back.material as THREE.MeshBasicMaterial;

  // The lab: drawn in page coordinates straight from the screen, so walls, table and floor line up with the page exactly.
  // White plaster walls with dark corners, a wooden table under the prism, steel legs, and a grey floor below.
  const labMat = new T.ShaderMaterial({
    uniforms: {
      uDpr: { value: 1 },
      uRes: { value: new T.Vector2(1, 1) },
      uScroll: { value: 0 },
      uW: { value: 1 },
      uL: { value: 0.6 },
      uTable: { value: new T.Vector4() }, // x0, far edge, front edge, x1
      uFloor: { value: 0 },
      uPrism: { value: new T.Vector3() }, // centre x, base y, size
      uMount: { value: new T.Vector2() }, // laser x, top of the laser
      uSpot: { value: new T.Vector3() }, // where the light falls on the table, and its strength
      uSpotC: { value: new T.Color('#ffffff') },
    },
    depthWrite: false,
    vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float uDpr,uScroll,uW,uL,uFloor;uniform vec2 uRes,uMount;uniform vec4 uTable;uniform vec3 uPrism,uSpot,uSpotC;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float box(vec2 p,vec2 a,vec2 b,float r){vec2 c=(a+b)*.5,e=(b-a)*.5-r;vec2 q=abs(p-c)-e;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
void main(){
 vec2 p=vec2(gl_FragCoord.x/uDpr,uScroll+(uRes.y-gl_FragCoord.y)/uDpr);
 float x0=uTable.x,far=uTable.y,front=uTable.z,x1=uTable.w,face=front+36.;
 float side=min(p.x,uW-p.x);
 vec3 c;float ao=1.;
 if(p.y<uFloor){
  // plaster wall
  c=vec3(.93,.925,.91)*(.985+.03*n(p*.08)+.012*n(p*.9));
  ao*=mix(.42,1.,smoothstep(0.,uW*.17,side));        // the corners where the side walls meet
  ao*=mix(.45,1.,smoothstep(0.,240.,p.y));            // where the wall meets the ceiling
  ao*=mix(.62,1.,smoothstep(0.,70.,uFloor-p.y));      // just above the floor
  if(p.y>uFloor-16.)c=vec3(.8,.79,.77);               // skirting board
  // the table's shadow on the wall behind and below it
  float tb=box(p,vec2(x0,far),vec2(x1,face),16.);
  ao*=mix(.5,1.,smoothstep(0.,46.,tb));
  if(p.y>face){float sh=smoothstep(x0-40.,x0+30.,p.x)*smoothstep(x1+40.,x1-30.,p.x)*smoothstep(face+170.,face,p.y);ao*=1.-.42*sh;}
  // steel legs
  for(int i=0;i<2;i++){float lx=i==0?x0+46.:x1-72.;if(p.x>lx&&p.x<lx+26.&&p.y>face&&p.y<uFloor-4.){float u=(p.x-lx)/26.;c=vec3(.55,.57,.6)*(.55+.6*sin(u*3.1416))+.12*pow(sin(u*3.1416),18.);ao=1.;}}
 }else{
  // the floor, seen from above: pale grey tiles
  vec2 t=mod(p,vec2(140.));
  c=vec3(.72,.72,.73)*(.97+.05*n(floor(p/140.)*7.)+.02*n(p*.5));
  c*=1.-.12*(1.-smoothstep(0.,1.6,min(min(t.x,140.-t.x),min(t.y,140.-t.y))));
  ao*=mix(.45,1.,smoothstep(0.,110.,p.y-uFloor));     // where the floor meets the wall
  ao*=mix(.6,1.,smoothstep(0.,uW*.12,side));
  for(int i=0;i<2;i++){float lx=i==0?x0+59.:x1-59.;float d=length((p-vec2(lx,uFloor+6.))*vec2(1.,2.6));ao*=mix(.55,1.,smoothstep(10.,60.,d));}
 }
 // the table top, a warm oak, seen from above
 float td=box(p,vec2(x0,far),vec2(x1,front),16.);
 if(td<0.){
  float g=p.y*.06+n(vec2(p.x*.004,p.y*.05))*6.+n(vec2(p.x*.02,p.y*.3))*.8;
  float plank=floor((p.y-far)/120.);
  vec3 oak=mix(vec3(.74,.62,.48),vec3(.84,.74,.6),.5+.5*sin(g));
  oak*=.92+.12*h(vec2(plank,3.));
  oak*=1.-.25*(1.-smoothstep(0.,2.,abs(mod(p.y-far,120.)-60.)-58.));
  c=oak*(1.+.06*n(p*.7));
  ao=mix(.7,1.,smoothstep(0.,26.,-td));               // the rounded edges
  ao*=mix(1.,1.18,smoothstep(front-26.,front-3.,p.y)*step(p.y,front-1.)); // a lit front edge
  // the prism sits on the table: a soft contact shadow under it
  vec2 q=(p-vec2(uPrism.x,uPrism.y+uPrism.z*.02))/vec2(uPrism.z*1.05,uPrism.z*.16);
  ao*=1.-.5*exp(-dot(q,q)*1.6);
  // a base plate under the laser's ceiling mount is not on the table; nothing more here
 }else if(p.y>=front-16.&&p.y<face&&p.x>x0&&p.x<x1){
  // the table's front face
  float v=(p.y-front)/36.;
  c=vec3(.42,.29,.19)*(1.-.35*clamp(v,0.,1.))*(.95+.08*n(vec2(p.x*.05,v*4.)));ao=1.;
 }
 // the laser hangs from a ceiling mount
 float mx=uMount.x;
 if(abs(p.x-mx)<5.&&p.y<uMount.y){float u=(p.x-mx+5.)/10.;c=vec3(.6,.62,.66)*(.5+.7*sin(u*3.1416));ao=1.;}
 if(abs(p.x-mx)<34.&&p.y<10.){c=vec3(.7,.71,.73)*(.75+.25*(p.y/10.));ao=1.;}
 // light from the beam brightens the table where it falls
 vec2 sd=(p-uSpot.xy)/vec2(260.,110.);
 vec3 spill=uSpotC*uSpot.z*exp(-dot(sd,sd))*.35;
 // a soft overhead lamp over the table
 float lamp=.82+.3*exp(-pow((p.x-(x0+x1)*.5)/(uW*.55),2.)-pow((p.y-far)/900.,2.));
 gl_FragColor=vec4(c*ao*uL*lamp+spill,1.);
}`,
  });
  let sceneKind: SceneKind = opts.scene ?? 'space';
  let roomL = sceneKind === 'lab' ? 0.72 : 0;

  // physically based point lights with no distance falloff behave like the tuned look (intensity × π)
  const headLight = new T.PointLight('#ffffff', 0, 360, 0);
  const laserLight = new T.PointLight('#ff3355', 0, 200, 0);
  const prismLight = new T.PointLight('#ffffff', 0, 900, 0);
  scene.add(headLight, laserLight, prismLight);

  // the laser emitter
  const metal = new T.MeshPhysicalMaterial({ color: '#2a2b33', metalness: 1, roughness: 0.28, clearcoat: 0.6, clearcoatRoughness: 0.2 });
  const brass = new T.MeshPhysicalMaterial({ color: '#b9a477', metalness: 1, roughness: 0.22 });
  const laser = new T.Group();
  scene.add(laser);
  {
    laser.add(new T.Mesh(new T.CylinderGeometry(14, 14, 74, 48), metal));
    [-26, 0, 22].forEach((y) => {
      const r = new T.Mesh(new T.TorusGeometry(14.6, 1.3, 12, 48), brass);
      r.rotation.x = PI / 2;
      r.position.y = y;
      laser.add(r);
    });
    const nose = new T.Mesh(new T.CylinderGeometry(8, 12, 16, 40), metal);
    nose.position.y = -45;
    laser.add(nose);
    const cap = new T.Mesh(new T.CylinderGeometry(12, 14, 8, 40), brass);
    cap.position.y = 41;
    laser.add(cap);
  }
  const lensMat = new T.MeshStandardMaterial({ color: '#331018', emissive: '#ff2a4a', emissiveIntensity: 0 });
  const lens = new T.Mesh(new T.SphereGeometry(5, 24, 16), lensMat);
  lens.position.y = -53;
  laser.add(lens);
  const lensGlow = glow('#ffd9e0', 0);

  // the prism: a triangle facing the camera, apex up, flat base down, scaled to R
  const pgeo = new T.CylinderGeometry(1, 1, 0.62, 3, 1);
  pgeo.rotateX(PI / 2);
  pgeo.rotateZ(PI);
  const glassMat = new T.MeshPhysicalMaterial({
    color: '#f4f6ff',
    metalness: 0,
    roughness: 0.015,
    transparent: true,
    opacity: S.glassOpacity,
    depthWrite: false,
    side: T.DoubleSide,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.4,
    iridescence: S.rainbowSheen,
    iridescenceIOR: 1.35,
    iridescenceThicknessRange: [180, 760],
    specularIntensity: 1,
  });
  const edgeMat = new T.MeshBasicMaterial({ color: '#c9cfee', transparent: true, opacity: 0.45, blending: T.AdditiveBlending, depthWrite: false });
  const shared = new Set<THREE.Material>([glassMat, edgeMat]);
  const edgeGeoCache = new Map<number, THREE.CylinderGeometry[]>();
  function makePrism(edgeR: number) {
    const g = new T.Group();
    const m = new T.Mesh(pgeo, glassMat);
    m.renderOrder = 1;
    g.add(m);
    const e = new T.EdgesGeometry(pgeo).attributes.position.array as ArrayLike<number>;
    for (let i = 0; i < e.length; i += 6) {
      const a = new T.Vector3(e[i], e[i + 1], e[i + 2]);
      const b = new T.Vector3(e[i + 3], e[i + 4], e[i + 5]);
      const d = b.clone().sub(a);
      const geo = new T.CylinderGeometry(edgeR, edgeR, d.length(), 6);
      const list = edgeGeoCache.get(edgeR) ?? [];
      list.push(geo);
      edgeGeoCache.set(edgeR, list);
      const c = new T.Mesh(geo, edgeMat);
      c.position.copy(a).addScaledVector(d, 0.5);
      c.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
      c.renderOrder = 2;
      g.add(c);
    }
    return g;
  }
  const prism = makePrism(0.006);
  scene.add(prism);
  const triShape = new T.Shape([new T.Vector2(0, 1), new T.Vector2(-0.866, -0.5), new T.Vector2(0.866, -0.5)]);
  const sheenMat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: T.AdditiveBlending,
    uniforms: { uP: { value: 0 }, uA: { value: 0.22 } },
    vertexShader: 'varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:
      'varying vec2 vP;uniform float uP,uA;void main(){float d=vP.x*.8+vP.y-uP;float b=exp(-d*d*120.)+exp(-(d+.22)*(d+.22)*600.)*.6;float edge=smoothstep(-.5,1.,vP.y)*.35+.65;gl_FragColor=vec4(vec3(.92,.94,1.)*b*uA*edge,1.);}',
  });
  const sheen = new T.Mesh(new T.ShapeGeometry(triShape), sheenMat);
  sheen.position.z = 0.32;
  sheen.renderOrder = 3;
  prism.add(sheen);
  const keyA = new T.PointLight('#cfe0ff', 0, 0, 0);
  const keyB = new T.PointLight('#ffd8f0', 0, 0, 0);
  scene.add(keyA, keyB);
  const pCore = glow('#e8e4ff', 0, 0.12);
  const pGlow = glow('#cfc9ff', 0);

  // dust in the air
  const dustN = innerWidth < 700 ? 500 : 1100;
  const dg = new T.BufferGeometry();
  const dp = new Float32Array(dustN * 3);
  dg.setAttribute('position', new T.BufferAttribute(dp, 3));
  const dustMat = new T.PointsMaterial({
    size: 2,
    color: '#8f8ab8',
    transparent: true,
    opacity: S.dust,
    depthWrite: false,
    blending: T.AdditiveBlending,
    sizeAttenuation: false,
  });
  const dust = new T.Points(dg, dustMat);
  scene.add(dust);

  interface Zoom { mg: THREE.Group; sp: THREE.Sprite; py: number; rays: Beam[]; R0: number; cur?: number }
  let zooms: Zoom[] = [];
  let fanL = 400, fanSpread = 0.2, selAnim = sel, bornT = -9;
  let fanLabels: HTMLButtonElement[] = [];
  let draining = false, tail = 0, g = 1;
  const up: Beam[] = [], inner: Beam[] = [], fans: Beam[] = [], down: Beam[] = [], subs: Beam[] = [];
  const mirrors: Obj[] = [], minis: Obj[] = [];
  let head: THREE.Sprite | null = null;
  let fill = 0, downFill = 0;
  let path: Pt[] = [], cum: number[] = [];
  let exitLen = 0, entryY = 0, exitY = 0, emitY = 0, cx = 0, cy = 0;
  let exits: number[] = [];
  let lastWorldH = -1;

  const docY = (e: HTMLElement | null) => {
    let y = 0;
    while (e) {
      y += e.offsetTop;
      e = e.offsetParent as HTMLElement | null;
    }
    return y;
  };
  const docX = (e: Element) => e.getBoundingClientRect().left + scrollX;
  const disposeMat = (o: Obj) => {
    const m = (o as THREE.Mesh).material as THREE.Material | undefined;
    if (m && !Array.isArray(m) && !shared.has(m) && m !== metal) m.dispose();
  };
  function kill(o: Obj) {
    scene.remove(o);
    disposeMat(o);
    if ((o as THREE.Group).isGroup) o.children.forEach(disposeMat);
  }
  function clear(list: Obj[]) {
    list.forEach(kill);
    list.length = 0;
  }
  const dying: { o: Obj; t0: number; s0: number }[] = [];
  const now = () => performance.now() / 1000;
  function retire(list: Obj[]) {
    list.forEach((o) => dying.push({ o, t0: now(), s0: o.scale.x }));
    list.length = 0;
  }

  let alive = true;
  function layout() {
    if (!alive) return;
    W = innerWidth;
    H = innerHeight;
    const mob = W < 700;
    laneL = mob ? 16 : Math.max(76, Math.round(W * 0.05)); // clear of the side arrows
    laneR = W - laneL;
    const r = document.documentElement.style;
    r.setProperty('--laneL', laneL + 'px');
    r.setProperty('--gutter', (mob ? 14 : W < 1000 ? 36 : 64) + 'px');
    R = Math.round((mob ? Math.min(W * 0.4, H * 0.27) : Math.min(W * 0.27, H * 0.36, 400)) * S.prismSize);
    cx = W / 2;
    beamX = Math.round(cx - R * S.entry);
    const ps = el.prismSection;
    const top = docY(ps);
    r.setProperty('--beam', beamX + 'px');
    // keep the prism's tip clear of the text card above it
    const pt = ps.querySelector<HTMLElement>('.pw-ptxt');
    const textBottom = pt ? pt.offsetTop + pt.offsetHeight + (mob ? 28 : 44) : 0;
    cy = top + Math.max(H * 0.5, R * 1.15 + (mob ? 150 : 170), textBottom + R);
    ps.style.height = Math.round(cy + R * 0.5 + H * S.fanLength + (mob ? 140 : 180) - top) + 'px';
    renderer.setSize(W, H, false);
    composer.setSize(W, H);
    land?.resize(W, H);
    applyLive();
    cam.aspect = W / H;
    const dist = H / 2 / Math.tan((cam.fov * PI) / 360);
    cam.position.z = dist;
    cam.near = dist / 10;
    cam.far = dist * 4;
    cam.updateProjectionMatrix();
    back.scale.set(W * 3, H * 3, 1);
    backTex.repeat.set((W * 3) / 512, (H * 3) / 512);
    emitY = docY(el.hero) + 122 + (W < 700 ? 46 : 56); // clear of the top bar
    laser.position.copy(P(beamX, emitY - 58, 20));
    prism.scale.setScalar(R);
    prism.position.copy(P(cx, cy, 0));
    // a vertical beam at beamX meets the left face here, and leaves through the flat base
    entryY = cy - R + 1.5 * R * ((cx - beamX) / (0.866 * R));
    exitY = cy + R * 0.5;
    const pb = el.prismButton.style;
    pb.left = cx - R + 'px';
    pb.top = cy - R - top + 'px';
    pb.width = R * 2 + 'px';
    pb.height = R * 1.6 + 'px';
    rebuild('full');
    const sh = document.documentElement.scrollHeight;
    for (let i = 0; i < dustN; i++) {
      dp[i * 3] = (Math.random() - 0.5) * W * 1.2;
      dp[i * 3 + 1] = -Math.random() * sh;
      dp[i * 3 + 2] = (Math.random() - 0.5) * 200;
    }
    dg.attributes.position.needsUpdate = true;
  }

  function addPath(p: Pt) {
    if (path.length) {
      const q = path[path.length - 1];
      cum.push(cum[cum.length - 1] + Math.hypot(p[0] - q[0], p[1] - q[1]));
    } else cum.push(0);
    path.push(p);
  }
  function finishMirror(g2: THREE.Group, mx: number, my: number, dir: number, col: string, mat: THREE.MeshPhysicalMaterial) {
    g2.rotation.z = (dir * PI) / 4;
    g2.position.copy(P(mx, my, 0));
    scene.add(g2);
    const sp = glow(col, 0);
    sp.position.copy(P(mx, my, 4));
    g2.userData = { mat, sp };
    mirrors.push(g2, sp);
    return g2;
  }
  function addMirror(mx: number, my: number, dir: number, col: string) {
    const mob = W < 700;
    const g2 = new T.Group();
    const mirMat = new T.MeshPhysicalMaterial({ color: '#e8eaf2', metalness: 1, roughness: 0.03, emissive: new T.Color(col), emissiveIntensity: 0, transparent: true });
    const frameMat = metal.clone();
    frameMat.transparent = true;
    const glass = new T.Mesh(new T.BoxGeometry(mob ? 28 : 44, 3, 24), mirMat);
    const frame = new T.Mesh(new T.BoxGeometry(mob ? 32 : 50, 6, 28), frameMat);
    frame.position.y = -3;
    g2.add(frame, glass);
    return finishMirror(g2, mx, my, dir, col, mirMat);
  }
  function addSplitter(mx: number, my: number, dir: number, col: string) {
    const mob = W < 700;
    const g2 = new T.Group();
    const mat = new T.MeshPhysicalMaterial({ color: '#bcd4ff', metalness: 0.35, roughness: 0.04, clearcoat: 1, transparent: true, opacity: 0.6, emissive: new T.Color(col), emissiveIntensity: 0, envMapIntensity: 2 });
    const plate = new T.Mesh(new T.BoxGeometry(mob ? 30 : 48, 2, 26), mat);
    const rim = new T.Mesh(new T.BoxGeometry(mob ? 34 : 54, 1, 30), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5 }));
    rim.position.y = 1.6;
    g2.add(plate, rim);
    return finishMirror(g2, mx, my, dir, col, mat);
  }

  function buildLabels() {
    el.labels.innerHTML = '';
    fanLabels = COLORS.map((c, k) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'pw-lbl';
      b.style.color = c.color;
      b.textContent = c.name;
      b.addEventListener('click', () => {
        if (k !== sel) opts.onPick(k);
      });
      el.labels.appendChild(b);
      return b;
    });
  }

  /** full: everything from scratch; turn: the prism turned, old colour fades out; refresh: the page moved, redraw quietly */
  function rebuild(mode: 'full' | 'turn' | 'refresh') {
    clear(up);
    clear(inner);
    if (mode === 'turn') {
      retire(down);
      retire(subs);
      retire(mirrors);
      retire(minis);
      if (head) retire([head]);
    } else {
      if (mode === 'full') clear(fans);
      clear(down);
      clear(subs);
      clear(mirrors);
      clear(minis);
      if (head) kill(head);
    }
    head = null;
    const col = COLORS[sel].color;
    const mob = W < 700;
    // dispersion: each colour leaves the base a little apart, violet bending most
    exits = COLORS.map((_c, k) => beamX + (k - 3) * R * S.dispersion);
    const sx = exits[sel];
    path = [];
    cum = [];
    addPath([beamX, emitY]);
    addPath([beamX, entryY]);
    addPath([sx, exitY]);
    exitLen = cum[2];
    const u0 = seg(P(beamX, emitY), P(beamX, entryY), '#fff3f5', (mob ? 22 : 30) * S.beamWidth, 1, 0);
    Object.assign(u0.userData, { s: 0, l: entryY - emitY });
    up.push(u0);
    COLORS.forEach((c, k) => {
      const m = seg(P(beamX, entryY), P(exits[k], exitY), k === sel ? '#ffffff' : c.color, (mob ? 10 : 14) * S.beamWidth, k === sel ? 0.5 : 0.3, 0, 8);
      Object.assign(m.userData, { s: cum[1], l: cum[2] - cum[1] });
      inner.push(m);
    });
    // the fan of seven rays stays put; turning the prism swings it, it is never pulled back
    fanL = H * S.fanLength;
    fanSpread = ((S.fanSpread * (mob ? 0.8 : 1)) * PI) / 180;
    if (mode === 'full') {
      COLORS.forEach((c, k) => fans.push(seg(P(exits[k], exitY), P(exits[k], exitY + fanL), c.color, (mob ? 16 : 24) * S.beamWidth, 0.95, 1)));
      buildLabels();
      placeFans();
    }
    const world = el.world;
    const bw = (mob ? 20 : 28) * S.beamWidth;
    // the chosen colour drops straight down, then mirrors bounce it from one edge of the screen to the other,
    // crossing in the gap above each item so it never runs over text
    const yT = docY(world) - 30;
    addPath([sx, yT]);
    addPath([laneL, yT]);
    addMirror(sx, yT, 1, col).userData.len = cum[cum.length - 2];
    addMirror(laneL, yT, 1, col).userData.len = cum[cum.length - 1];
    document.documentElement.style.setProperty('--pzh', Math.round(R * 1.62 + 40) + 'px');
    let cur = laneL;
    const X0 = Math.round(W / 2);
    zooms = [];
    const hop = (y: number, nx: number) => {
      const dir = nx < cur ? 1 : -1;
      addPath([cur, y]);
      addMirror(cur, y, dir, col).userData.len = cum[cum.length - 1];
      addPath([nx, y]);
      addMirror(nx, y, dir, col).userData.len = cum[cum.length - 1];
      cur = nx;
    };
    const endBtn = document.querySelector<HTMLElement>('.pw-endbtn');
    const end = {
      btn: endBtn,
      y: endBtn ? docY(endBtn) + endBtn.offsetHeight / 2 : docY(world) + world.offsetHeight - 60,
      side: (x: number) => {
        if (!endBtn) return x;
        const bx = docX(endBtn);
        return x < bx ? bx - 2 : bx + endBtn.offsetWidth + 2;
      },
    };
    const items = [...world.querySelectorAll<HTMLElement>('.pw-item')];
    // the middle of the empty gap between the previous item's card and this item's card, so a crossing beam
    // and its mirrors sit clear of both cards
    const gapMid = (i: number) => {
      const card = (items[i].firstElementChild as HTMLElement) ?? items[i];
      const prev = i > 0 ? items[i - 1] : null;
      const pc = prev ? ((prev.lastElementChild as HTMLElement) ?? prev) : null;
      const above = pc ? docY(pc) + pc.offsetHeight : docY(items[i]);
      return Math.round((above + docY(card)) / 2);
    };
    items.forEach((item, i) => {
      const kind = item.dataset.kind;
      if (kind === 'prism') {
        // a category: the beam runs down the middle into a prism that grows to full size as you reach it
        if (cur !== X0) hop(gapMid(i), X0);
        const space = item.querySelector<HTMLElement>('.pw-pzspace')!;
        const py = docY(space) + R + 16;
        addPath([cur, py - R * 0.4]);
        const at = cum[cum.length - 1];
        const mg = makePrism(0.012);
        mg.userData = { len: at, zoom: true, py };
        scene.add(mg);
        const sp = glow(col, 0);
        mg.userData.sp = sp;
        minis.push(mg, sp);
        const rays: Beam[] = [];
        [...item.querySelectorAll<HTMLElement>('li')].forEach((li, k) => {
          const pane = li.querySelector<HTMLElement>('.pw-pane')!;
          const rc = pane.getBoundingClientRect();
          const ty = docY(li) + Math.min(26, li.offsetHeight / 2);
          const leftCol = docX(pane) + rc.width / 2 < X0;
          let tx = leftCol ? docX(pane) + rc.width + 2 : docX(pane) - 2;
          let tyy = ty;
          // phones stack the panes in one column: each ray lands on the top edge of its pane
          if (mob) {
            tx = docX(pane) + Math.min(rc.width - 30, 40 + k * 24);
            tyy = docY(pane) + 2;
          }
          const m = seg(P(X0, py), P(tx, tyy), COLORS[(sel + k) % 7].color, mob ? 10 : 13, 0.9, 0.35);
          Object.assign(m.userData, { len: at, to: P(tx, tyy) });
          subs.push(m);
          rays.push(m);
        });
        zooms.push({ mg, sp, py, rays, R0: mob ? 18 : 26 });
      } else if (kind === 'split') {
        // two jobs at once: a half-silvered splitter sends half the light across, both streams run on side by side
        const hy = gapMid(i), nx = cur === laneL ? laneR : laneL, dir = nx < cur ? 1 : -1;
        addPath([cur, hy]);
        const L0 = cum[cum.length - 1];
        addSplitter(cur, hy, dir, col).userData.len = L0;
        const h = seg(P(cur, hy), P(nx, hy), col, bw, 1, 0);
        Object.assign(h.userData, { s: L0, l: 140 });
        down.push(h);
        addMirror(nx, hy, dir, col).userData.len = L0 + 60;
        // the second stream runs down its edge and turns in to meet the button at the end, like the first
        const vl = Math.max(1, end.y - hy - 60);
        const v = seg(P(nx, hy), P(nx, end.y), col, bw, 1, 0);
        Object.assign(v.userData, { s: L0 + 60, l: vl });
        down.push(v);
        const ex = end.side(nx), edir = ex < nx ? 1 : -1;
        addMirror(nx, end.y, edir, col).userData.len = L0 + 60 + vl;
        const e2 = seg(P(nx, end.y), P(ex, end.y), col, bw, 1, 0);
        Object.assign(e2.userData, { s: L0 + 60 + vl, l: Math.max(1, Math.abs(ex - nx)) });
        down.push(e2);
      } else if (i > 0) hop(gapMid(i), cur === laneL ? laneR : laneL);
    });
    // the light ends by turning in from its edge to run into the side of the "Next path" button
    addPath([cur, end.y]);
    if (end.btn) {
      const ex = end.side(cur);
      addMirror(cur, end.y, ex < cur ? 1 : -1, col).userData.len = cum[cum.length - 1];
      addPath([ex, end.y]);
    }
    for (let i = 3; i < path.length; i++) {
      const a = path[i - 1], b = path[i];
      const m = seg(P(a[0], a[1]), P(b[0], b[1]), col, bw, 1, 0);
      Object.assign(m.userData, { s: cum[i - 1], l: Math.max(1, cum[i] - cum[i - 1]) });
      down.push(m);
    }
    head = glow('#ffffff', 0);
    minis.forEach((o) => {
      if ((o as THREE.Group).isGroup) o.userData.s0 = o.scale.x;
    });
    if (mode !== 'refresh') bornT = mode === 'turn' ? now() : -9;
    // the new colour's path lights straight away up to where the light already was
    if (mode !== 'full' && on && !draining) fill = downFill = Math.max(fill, lenAtFront(scrollY + H * S.scrollFront));
    lastWorldH = world.offsetHeight;
  }

  function placeFans() {
    const ps = docY(el.prismSection);
    const mob = W < 700;
    // The colours start as a row of names right under the prism, so all seven can be read at once,
    // and slide out to the ends of their rays as you scroll past it.
    const grow = reduce ? 1 : Math.min(1, Math.max(0, (scrollY + H * 0.55 - exitY) / (fanL * 0.8)));
    const t = grow * grow * (3 - 2 * grow);
    const len = fanL * (0.22 + 0.78 * grow);
    // read every label's size first, then write, so the page lays out once per frame
    fanLabels.forEach((b, k) => {
      const isSel = Math.abs(k - selAnim) < 0.5;
      const txt = isSel ? COLORS[k].name + ' ↓' : COLORS[k].name;
      if (b.textContent !== txt) b.textContent = txt;
      b.classList.toggle('sel', isSel);
    });
    const ws = fanLabels.map((b) => b.offsetWidth), hs = fanLabels.map((b) => b.offsetHeight);
    const gap = 8, maxW = Math.min(W - 32, 920), lh = Math.max(30, ...hs) + gap;
    const rows: number[][] = [[]];
    let rw = 0;
    ws.forEach((w, k) => {
      if (rows[rows.length - 1].length && rw + w > maxW) {
        rows.push([]);
        rw = 0;
      }
      rows[rows.length - 1].push(k);
      rw += w + gap;
    });
    const home: [number, number][] = [];
    const top0 = exitY + (mob ? 34 : 46);
    rows.forEach((row, r) => {
      const total = row.reduce((sum, k) => sum + ws[k], 0) + gap * (row.length - 1);
      let x = Math.min(W - 16 - total, Math.max(16, cx - total / 2));
      row.forEach((k) => {
        home[k] = [x + ws[k] / 2, top0 + r * lh];
        x += ws[k] + gap;
      });
    });
    fans.forEach((m, k) => {
      const a = (k - selAnim) * fanSpread, ox = exits[k], sa = Math.sin(a), ca = Math.cos(a);
      m.position.copy(P(ox, exitY));
      m.rotation.z = Math.atan2(-ca, sa) - PI / 2;
      m.scale.y = len;
      m.userData.near = Math.min(1, Math.abs(k - selAnim) * 1.5);
      const b = fanLabels[k];
      if (!b) return;
      const isSel = Math.abs(k - selAnim) < 0.5;
      let ex: number, ey: number;
      if (isSel) {
        ex = ox - 14 - ws[k] / 2;
        ey = exitY + fanL * 0.55;
      } else {
        let q = 1;
        if (sa > 0) q = Math.min(1, (W - 16 - ws[k] / 2 - ox) / (sa * len));
        if (sa < 0) q = Math.min(1, (16 + ws[k] / 2 - ox) / (sa * len));
        q = Math.max(0.35, q);
        ex = ox + sa * len * q;
        ey = exitY + ca * len * q + 8;
      }
      const [hx, hy] = home[k] ?? [ex, ey];
      b.setAttribute('aria-pressed', String(k === sel));
      b.style.left = hx + (ex - hx) * t + 'px';
      b.style.top = hy + (ey - hy) * t - ps + 'px';
      b.style.transform = '';
    });
  }


  function resetLight() {
    fill = 0;
    downFill = 0;
    tail = 0;
    g = 1;
    [...fans, ...subs].forEach((m) => {
      m.material.uniforms.uFill.value = 0;
      m.material.uniforms.uTail.value = 0;
    });
  }
  function lenAtFront(fy: number) {
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1], b = path[i];
      if (b[1] > a[1]) {
        if (fy < b[1]) return cum[i - 1] + Math.max(0, Math.min(1, (fy - a[1]) / (b[1] - a[1]))) * (cum[i] - cum[i - 1]);
      } else if (fy < a[1]) return cum[i - 1];
    }
    return cum[cum.length - 1];
  }

  // the golden hour valley is built the first time it is chosen, and kept while the page is open
  let land: Landscape | null = null;
  let landDim = 0;
  const bgColor = scene.background as THREE.Color;
  function ensureLand(): boolean {
    if (land) return true;
    try {
      land = createLandscape(renderer);
      land.resize(W, H);
      return true;
    } catch (err) {
      console.error('The golden hour scene could not start; staying in space', err);
      sceneKind = 'space';
      return false;
    }
  }
  function applyScene() {
    if (sceneKind === 'forest' && !ensureLand()) return applyScene();
    const forest = sceneKind === 'forest';
    back.visible = !forest;
    if (!forest) scene.background = bgColor;
    const lab = sceneKind === 'lab';
    back.material = lab ? labMat : starMat;
    dustMat.color.set('#8f8ab8');
    // no floating specks in the lab: against a wall they read as stars
    dust.visible = !lab && !forest;
    if (lab) roomL = on ? 0.4 : 0.72;
    else applyLive();
  }
  function applyLive() {
    const mob = W < 700;
    glassMat.opacity = S.glassOpacity;
    glassMat.iridescence = S.rainbowSheen;
    dustMat.opacity = S.dust;
    bloom.strength = S.bloom * (mob ? 0.8 : 1);
    bloom.radius = S.bloomRadius;
    bloom.threshold = S.bloomThreshold;
  }

  const timer = new T.Clock();
  let last = 0, raf = 0;
  const tmp = new T.Vector3();
  function frame() {
    raf = requestAnimationFrame(frame);
    if (document.hidden) return;
    const t = timer.getElapsedTime(), dt = Math.min(t - last, 0.05);
    last = t;
    const mob = W < 700;
    const sy = scrollY;
    cam.position.set(0, -(sy + H / 2), cam.position.z);
    const k = reduce ? 1 : 1 - Math.pow(0.0015, dt);
    if (on) {
      const target = lenAtFront(sy + H * S.scrollFront);
      fill += (target - fill) * k;
      if (fill <= downFill || reduce) downFill = fill;
      else downFill = Math.min(fill, downFill + Math.max(S.travelSpeed * dt, (fill - downFill) * k));
    } else if (draining) {
      // the source is off: the last light keeps travelling away from the laser and fades
      tail += Math.max(S.travelSpeed * 1.1, 600) * dt;
      g = Math.max(0, g - dt / (reduce ? 0.01 : 1.8));
      if (g <= 0 || tail >= Math.max(downFill, fill)) {
        draining = false;
        resetLight();
      }
    }
    const segTail = (m: Beam) => {
      const d = m.userData;
      return d.l ? Math.min(1, Math.max(0, (tail - d.s) / d.l)) : 0;
    };
    [...up, ...inner, ...down].forEach((m) => {
      m.material.uniforms.uTail.value = segTail(m);
      m.material.uniforms.uA.value = m.userData.a0 * g;
    });
    const bf = reduce ? 1 : Math.min(1, (now() - bornT) / 0.8);
    if (Math.abs(sel - selAnim) > 0.0005) {
      selAnim += (sel - selAnim) * (reduce ? 1 : Math.min(1, dt * 3.2));
      if (Math.abs(sel - selAnim) < 0.0005) selAnim = sel;
    }
    placeFans();
    fans.forEach((m) => (m.material.uniforms.uA.value = m.userData.a0 * g * (m.userData.near ?? 1)));
    subs.forEach((m) => (m.material.uniforms.uA.value = m.userData.a0 * g * bf));
    down.forEach((m) => (m.material.uniforms.uA.value = m.userData.a0 * g * bf));
    mirrors.forEach((o) => {
      // an unlit mirror stays faint, so it doesn't read as a stray bar before the light reaches it
      const lit = 0.3 + 0.7 * (o.userData?.v ?? 0);
      if ((o as THREE.Group).isGroup) o.children.forEach((c) => (((c as THREE.Mesh).material as THREE.Material).opacity = bf * lit));
    });
    // category prisms grow to the size of the top prism as they come to the middle of the screen
    const X0 = W / 2;
    zooms.forEach((z) => {
      if (Math.abs(z.py - (sy + H / 2)) > H * 1.6) return;
      let f = 1 - Math.min(1, Math.abs(z.py - (sy + H * 0.5)) / (H * 0.75));
      f = f * f * (3 - 2 * f);
      const rz = (z.R0 + (R - z.R0) * f) * Math.max(0.001, bf);
      z.cur = rz;
      z.mg.scale.setScalar(rz);
      z.mg.position.copy(P(X0 + rz * 0.3, z.py));
      const ex = P(X0, z.py + rz * 0.5);
      z.sp.position.copy(ex);
      z.rays.forEach((m) => setSeg(m, ex, m.userData.to));
    });
    const litOn = on || draining;
    // pieces left over from the last colour fade out instead of vanishing
    for (let i = dying.length - 1; i >= 0; i--) {
      const d = dying[i], o = d.o, f = 1 - (now() - d.t0) / (reduce ? 0.01 : 0.8);
      if (f <= 0) {
        kill(o);
        dying.splice(i, 1);
        continue;
      }
      const mat = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
      if (mat && mat.uniforms) {
        mat.uniforms.uA.value = (o.userData.a0 || 1) * f * g;
        mat.uniforms.uT.value = t;
      } else if ((o as THREE.Sprite).isSprite) (mat as unknown as THREE.SpriteMaterial).opacity = f;
      else if ((o as THREE.Group).isGroup && o.userData.mat) o.children.forEach((c) => (((c as THREE.Mesh).material as THREE.Material).opacity = f));
      else if ((o as THREE.Group).isGroup) o.scale.setScalar(d.s0 * f);
    }
    up[0].material.uniforms.uFill.value = Math.min(1, fill / cum[1]);
    up[0].material.uniforms.uT.value = t;
    const inF = Math.min(1, Math.max(0, (fill - cum[1]) / (cum[2] - cum[1])));
    inner.forEach((m) => (m.material.uniforms.uFill.value = inF));
    const past = litOn && fill >= exitLen - 1;
    const gone = draining && tail >= exitLen;
    fans.forEach((m) => {
      const u = m.material.uniforms;
      const e = reduce ? 1 : Math.min(1, dt * 2.2);
      if (gone) u.uTail.value += (1 - u.uTail.value) * e;
      else u.uFill.value += ((past ? 1 : 0) - u.uFill.value) * e;
      u.uT.value = t;
    });
    down.forEach((m) => {
      const d = m.userData, u = m.material.uniforms;
      u.uFill.value = Math.min(1, Math.max(0, (downFill - d.s) / d.l));
      u.uT.value = t;
    });
    mirrors.forEach((o) => {
      const d = o.userData;
      if (!d || !d.mat) return;
      const hit = litOn && downFill >= d.len - 1 && tail < d.len;
      d.v = (d.v || 0) + ((hit ? 1 : 0) - (d.v || 0)) * Math.min(1, dt * 3);
      d.mat.emissiveIntensity = d.v * 0.6 * g;
      d.sp.scale.setScalar((mob ? 60 : 90) * d.v * g * bf * (hit ? 1 + 0.25 * Math.sin(t * 3 + d.len) : 0));
    });
    minis.forEach((o) => {
      const d = o.userData;
      if (!d || d.len === undefined) return;
      const hit = litOn && downFill >= d.len && tail < d.len;
      d.v = (d.v || 0) + ((hit ? 1 : 0) - (d.v || 0)) * Math.min(1, dt * 3);
      const z = zooms.find((zz) => zz.mg === o);
      d.sp.scale.setScalar((z ? Math.max(80, (z.cur ?? 0) * 0.9) : 80) * d.v * g * bf);
      o.rotation.y = Math.sin(t * 0.4 + d.len) * 0.2;
    });
    subs.forEach((m) => {
      const u = m.material.uniforms;
      const e = reduce ? 1 : Math.min(1, dt * 1.8);
      if (draining && tail >= m.userData.len) u.uTail.value += (1 - u.uTail.value) * e;
      else {
        const hit = litOn && downFill >= m.userData.len;
        u.uFill.value += ((hit ? 1 : 0) - u.uFill.value) * e;
      }
      u.uT.value = t;
    });
    let hx = beamX, hy = emitY;
    const hl = Math.max(fill < exitLen ? fill : downFill, 0);
    for (let i = 1; i < path.length; i++) {
      if (hl <= cum[i] || i === path.length - 1) {
        const a = path[i - 1], b = path[i], q = Math.min(1, (hl - cum[i - 1]) / Math.max(1, cum[i] - cum[i - 1]));
        hx = a[0] + (b[0] - a[0]) * q;
        hy = a[1] + (b[1] - a[1]) * q;
        break;
      }
    }
    const hc = fill < cum[1] ? '#ffffff' : COLORS[sel].color;
    if (head) {
      head.material.color.set(hc);
      head.position.copy(P(hx, hy, 8));
    }
    const showHead = litOn && hl > 2 && hl > tail && !(fill >= cum[1] && fill < exitLen);
    head?.scale.setScalar(showHead ? (mob ? 46 : 64) * g * (1 + 0.15 * Math.sin(t * 9)) : 0);
    headLight.position.copy(P(hx, hy, 60));
    headLight.color.set(hc);
    headLight.intensity = showHead ? 2.4 * g * PI : 0;
    laserLight.position.copy(P(beamX, emitY, 40));
    laserLight.intensity = on ? 1.6 * PI : 0;
    lensMat.emissiveIntensity += ((on ? 4 : 0) - lensMat.emissiveIntensity) * Math.min(1, dt * 6);
    lensGlow.position.copy(laser.localToWorld(tmp.set(0, -53, 8)));
    lensGlow.scale.setScalar(on ? 44 : 0);
    // the prism glows from inside once light is in it
    const lit = litOn && fill > cum[1] && tail < exitLen ? g : 0;
    pCore.userData.v = (pCore.userData.v || 0) + (lit - (pCore.userData.v || 0)) * Math.min(1, dt * 2.5);
    pCore.position.copy(P(cx - R * 0.12, cy + R * 0.05, 10));
    const labDim = sceneKind === 'lab' ? 0.45 : sceneKind === 'forest' ? 0.75 : 1;
    pCore.scale.setScalar(R * 0.9 * pCore.userData.v * Math.min(1, S.prismGlow * 1.5) * labDim);
    (pCore.material as THREE.SpriteMaterial).opacity = 0.12 * S.prismGlow;
    prismLight.position.copy(P(cx, cy, R * 0.9));
    prismLight.intensity = 0.35 * S.prismGlow * pCore.userData.v * PI;
    keyA.position.copy(P(cx - R * 1.6, cy - R * 1.4, R * 1.6));
    keyB.position.copy(P(cx + R * 1.8, cy + R * 0.6, R * 1.2));
    keyA.intensity = 1.1 * S.gloss * PI;
    keyB.intensity = 0.6 * S.gloss * PI;
    sheenMat.uniforms.uA.value = 0.22 * S.gloss;
    sheenMat.uniforms.uP.value = reduce ? 0.2 : ((t * 0.18) % 2.6) - 1.3;
    pGlow.position.copy(P(exits[sel] ?? beamX, exitY, 30));
    pGlow.scale.setScalar(past && !gone ? (mob ? 110 : 170) * g * (0.5 + 0.5 * S.prismGlow) * (labDim < 1 ? 0.7 : 1) : 0);
    (pGlow.material as THREE.SpriteMaterial).opacity = Math.min(1, 0.35 + 0.65 * S.prismGlow);
    edgeMat.opacity = 0.28 + 0.12 * S.prismGlow * pCore.userData.v;
    prism.rotation.z = (((3 - selAnim) * PI) / 180) * 1.6;
    prism.rotation.y = reduce ? 0 : Math.sin(t * 0.35) * 0.22 * S.prismSway;
    prism.rotation.x = reduce ? 0 : Math.sin(t * 0.27) * 0.06 * S.prismSway;
    back.position.set(0, cam.position.y, -400);
    if (sceneKind === 'lab') {
      // dimmed lab: low room light, lower still while the laser is on
      roomL += ((on ? 0.4 : 0.72) - roomL) * Math.min(1, dt * 2);
      const u = labMat.uniforms;
      const dpr = renderer.getPixelRatio();
      u.uDpr.value = dpr;
      u.uRes.value.set(W * dpr, H * dpr);
      u.uScroll.value = sy;
      u.uW.value = W;
      u.uL.value = roomL;
      const half = Math.min(W * 0.34, Math.max(R * 1.25, 400));
      const front = exitY + fanL + (mob ? 70 : 90);
      u.uTable.value.set(Math.max(laneL * 0.5, cx - half), cy - R - (mob ? 40 : 70), front, Math.min(W - laneL * 0.5, cx + half));
      u.uFloor.value = front + 36 + (mob ? 28 : 46);
      u.uPrism.value.set(cx, exitY, R);
      u.uMount.value.set(beamX, emitY - 100);
      u.uSpot.value.set(exits[sel] ?? cx, exitY + fanL * 0.5, past && !gone ? g * 0.8 : 0);
      u.uSpotC.value.set(COLORS[sel].color);
      bloom.threshold = Math.max(S.bloomThreshold, roomL * 1.05 + 0.18);
      bloom.strength = S.bloom * (mob ? 0.8 : 1) * 0.5;
    }
    if (sceneKind === 'forest' && land) {
      // the valley draws itself into a picture, and that picture becomes this scene's background
      landDim += ((on ? 0.32 : 0) - landDim) * Math.min(1, dt * 2);
      const span = Math.max(1, document.documentElement.scrollHeight - H);
      scene.background = land.render(Math.min(1, sy / span), dt, landDim);
      bloom.threshold = Math.max(S.bloomThreshold, 0.97);
      bloom.strength = S.bloom * (mob ? 0.8 : 1) * 0.7;
    }
    composer.render();
  }

  // relayout on real size changes; ignore the small height changes of a phone's address bar
  let rt = 0, lastW = W, lastH = H;
  // the canvas always fills the window, so its picture must match the window's height at once,
  // or everything drawn is stretched and the beams drift off the mirrors and cards
  const fit = () => {
    if (innerHeight === H) return;
    H = innerHeight;
    renderer.setSize(W, H, false);
    composer.setSize(W, H);
    land?.resize(W, H);
    cam.aspect = W / H;
    const dist = H / 2 / Math.tan((cam.fov * PI) / 360);
    cam.position.z = dist;
    cam.near = dist / 10;
    cam.far = dist * 4;
    cam.updateProjectionMatrix();
    back.scale.set(W * 3, H * 3, 1);
  };
  const onResize = () => {
    if (innerWidth === W) fit();
    clearTimeout(rt);
    rt = window.setTimeout(() => {
      if (innerWidth === lastW && Math.abs(innerHeight - lastH) < 150) return;
      lastW = innerWidth;
      lastH = innerHeight;
      layout();
    }, 120);
  };
  addEventListener('resize', onResize);
  // pictures and fonts finishing loading move the text; follow it without restarting the light
  let ft = 0;
  const ro = new ResizeObserver(() => {
    clearTimeout(ft);
    ft = window.setTimeout(() => {
      if (alive && el.world.offsetHeight !== lastWorldH) {
        rebuild('refresh');
        if (on && !draining) downFill = fill;
      }
    }, 150);
  });
  ro.observe(el.world);
  document.fonts?.ready.then(() => layout());

  applyScene();
  layout();
  raf = requestAnimationFrame(frame);

  return {
    setPower(v) {
      if (v === on) return;
      on = v;
      if (!on) {
        draining = true;
        tail = 0;
        g = 1;
      } else {
        draining = false;
        resetLight();
      }
    },
    setSelected(i) {
      if (i === sel) return;
      sel = i;
      rebuild('turn');
      placeFans();
    },
    applySettings(next, relayout) {
      S = { ...next };
      if (relayout) layout();
      else applyLive();
    },
    setScene(kind) {
      if (kind === sceneKind) return;
      sceneKind = kind;
      applyScene();
    },
    dispose() {
      alive = false;
      cancelAnimationFrame(raf);
      removeEventListener('resize', onResize);
      ro.disconnect();
      clearTimeout(rt);
      clearTimeout(ft);
      dying.forEach((d) => kill(d.o));
      [up, inner, fans, down, subs, mirrors, minis].forEach(clear);
      el.labels.innerHTML = '';
      composer.dispose();
      land?.dispose();
      labMat.dispose();
      starMat.dispose();
      backTex.dispose();
      envTex.dispose();
      pm.dispose();
      renderer.dispose();
      T.ColorManagement.enabled = prevCM;
    },
  };
}
