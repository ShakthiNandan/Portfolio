// Golden hour: a forest valley with a lake at sunset, drawn behind Prism World's light.
// It renders into its own picture, which the prism engine shows as its background, so the
// beams, mirrors and page layout above it work exactly as they do in space and the lab.
//
// The twelve effects, and where each lives in this file:
//  1. procedural noise ........ heightAt(): fBm + ridged noise shapes the hills, valley and lake basin
//  2. instanced conifers ...... buildTrees(): thousands of firs in one InstancedMesh, one draw call
//  3. PBR materials ........... MeshStandardMaterial terrain, bark, needles and wet rocks, lit by the sky (IBL)
//  4. golden hour sun ......... a physical Sky with the sun a few degrees over the ridge, and a warm key light
//  5. soft shadows ............ PCF soft shadow map from the low sun, long shadows across the valley
//  6. ambient occlusion ....... AO_FRAG: screen-space AO from the depth buffer, plus baked AO in the trees
//  7. subsurface scattering ... foliage translucency: the sun glows through needles seen against it
//  8. planar reflections ...... the lake is a Reflector, rippled with noise and a sun glint
//  9. GPU particles ........... pollen and fireflies whose motion is computed entirely in the vertex shader
// 10. volumetric light ........ GOD_FRAG: light shafts marched from the sun through the tree silhouettes, plus haze
// 11. motion blur ............. FINAL_FRAG: per-pixel camera velocity from depth and last frame's camera
// 12. colour grade ............ FINAL_FRAG: ACES filmic, white balance, split toning, contrast, vignette, grain
//
// Quality tiers keep phones smooth: 'low' drops screen-space AO and motion blur, renders at a lower
// resolution with fewer trees and samples, and the frame-time watchdog steps down further if needed.
import * as THREE from 'three';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export type Tier = 'low' | 'medium' | 'high';

export interface Landscape {
  /** progress 0..1 along the camera path (from the page scroll), dim 0..1 darkens the picture (laser on) */
  render(progress: number, dt: number, dim: number): THREE.Texture;
  resize(w: number, h: number): void;
  readonly tier: Tier;
  dispose(): void;
}

export function pickTier(): Tier {
  const q = new URLSearchParams(location.search).get('quality');
  if (q === 'low' || q === 'medium' || q === 'high') return q;
  const small = Math.min(innerWidth, innerHeight) < 700 || matchMedia('(pointer: coarse)').matches;
  const nav = navigator as Navigator & { deviceMemory?: number };
  const weak = (nav.deviceMemory ?? 8) <= 4 || (navigator.hardwareConcurrency ?? 8) <= 4;
  if (small) return 'low';
  return weak ? 'medium' : 'high';
}

// ---------- procedural noise ----------
function hash2(x: number, y: number) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}
function vnoise(x: number, y: number) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const ux = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
  const uy = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
  const a = hash2(ix, iy), b = hash2(ix + 1, iy), c = hash2(ix, iy + 1), d = hash2(ix + 1, iy + 1);
  return (a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy) * 2 - 1;
}
function fbm(x: number, y: number, oct = 5) {
  let s = 0, a = 0.5, f = 1;
  for (let i = 0; i < oct; i++) {
    s += a * vnoise(x * f, y * f);
    f *= 2.03;
    a *= 0.5;
    const t = x;
    x = x * 0.8 - y * 0.6;
    y = t * 0.6 + y * 0.8;
  }
  return s;
}
function ridged(x: number, y: number, oct = 5) {
  let s = 0, a = 0.5, f = 1, w = 1;
  for (let i = 0; i < oct; i++) {
    let n = 1 - Math.abs(vnoise(x * f, y * f));
    n *= n * w;
    w = Math.min(1, n * 2);
    s += a * n;
    f *= 2.1;
    a *= 0.5;
  }
  return s;
}
const sstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// the lake sits in the middle of the valley; the camera flies over the near shore and out across it
const LAKE = { x: 0, z: -300, rx: 300, rz: 360 };
const valleyX = (z: number) => Math.sin(z * 0.0035) * 60;
function lakeMask(x: number, z: number) {
  const dx = (x - LAKE.x) / LAKE.rx, dz = (z - LAKE.z) / LAKE.rz;
  const e = Math.sqrt(dx * dx + dz * dz) + fbm(x * 0.006, z * 0.006, 3) * 0.18;
  return 1 - sstep(0.7, 1.0, e);
}
export function heightAt(x: number, z: number) {
  const hills = fbm(x * 0.0032, z * 0.0032) * 70 + 40;
  const detail = fbm(x * 0.02, z * 0.02, 3) * 4;
  const d = Math.abs(x - valleyX(z));
  const valley = sstep(40, 420, d);
  let h = 6 + hills * (0.25 + 0.75 * valley) + detail;
  // the far range the sun sets behind
  const far = sstep(-650, -1100, z);
  h += far * (ridged(x * 0.0022 + 3.1, z * 0.0022) * 260 + 40);
  // hills rise behind the start too, so the valley is closed in
  h += sstep(500, 900, z) * 120 * (0.5 + 0.5 * fbm(x * 0.004, 7));
  const lm = lakeMask(x, z);
  h = h * (1 - lm) + (-14 + detail) * lm;
  return h;
}

// ---------- shaders ----------
const FULL_VERT = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';

// 6. ambient occlusion from the depth buffer (normals rebuilt from depth), at half resolution
const AO_FRAG = `varying vec2 vUv;uniform sampler2D tDepth;uniform mat4 uInvProj,uProj;uniform vec2 uTexel;uniform float uRadius,uStrength;
vec3 vpos(vec2 uv){float d=texture2D(tDepth,uv).r;vec4 c=vec4(uv*2.-1.,d*2.-1.,1.);vec4 v=uInvProj*c;return v.xyz/v.w;}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){float d=texture2D(tDepth,vUv).r;if(d>=.99999){gl_FragColor=vec4(1.);return;}
 vec3 p=vpos(vUv);vec3 px=vpos(vUv+vec2(uTexel.x,0.))-p,py=vpos(vUv+vec2(0.,uTexel.y))-p;
 vec3 qx=p-vpos(vUv-vec2(uTexel.x,0.)),qy=p-vpos(vUv-vec2(0.,uTexel.y));
 if(dot(qx,qx)<dot(px,px))px=qx;if(dot(qy,qy)<dot(py,py))py=qy;
 vec3 n=normalize(cross(px,py));if(n.z<0.)n=-n;
 float rs=uRadius*uProj[1][1]*.5/max(-p.z,1.);rs=min(rs,.12);
 float occ=0.;float a0=ign(gl_FragCoord.xy)*6.2832;const int N=12;
 for(int i=0;i<N;i++){float fi=float(i);float r=(fi+.5)/float(N);float a=a0+fi*2.39996;
  vec2 o=vec2(cos(a),sin(a))*r*rs*vec2(uTexel.y/uTexel.x,1.);vec3 s=vpos(vUv+o);vec3 v=s-p;float dd=dot(v,v);
  float fall=1.-smoothstep(uRadius*uRadius*.3,uRadius*uRadius,dd);occ+=max(0.,dot(n,v)/sqrt(dd+1e-4)-.08)*fall;}
 float ao=clamp(1.-occ/float(N)*uStrength,0.,1.);gl_FragColor=vec4(ao,ao,ao,1.);}`;

// 10. light shafts: march from each pixel towards the sun, collecting the bright sky that is not hidden by trees or hills
const GOD_FRAG = `varying vec2 vUv;uniform sampler2D tColor,tDepth;uniform vec2 uSun;uniform float uAspect,uVis,uDecay;uniform int uSteps;
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float mask(vec2 uv){if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.)return 0.;float sky=step(.99999,texture2D(tDepth,uv).r);vec3 c=texture2D(tColor,uv).rgb;
 float l=min(dot(c,vec3(.3,.5,.2)),2.5);vec2 d=(uv-uSun)*vec2(uAspect,1.);return sky*(l*exp(-dot(d,d)*7.)+exp(-dot(d,d)*900.)*6.);}
void main(){vec2 dl=(vUv-uSun);float len=length(dl*vec2(uAspect,1.));vec2 st=dl/float(uSteps)*min(1.,.9/max(len,.001))*min(len,1.2);
 vec2 uv=vUv-st*ign(gl_FragCoord.xy);float w=1.,acc=0.;
 for(int i=0;i<64;i++){if(i>=uSteps)break;acc+=mask(uv)*w;w*=uDecay;uv-=st;}
 gl_FragColor=vec4(vec3(acc/float(uSteps))*uVis,1.);}`;

// 11 + 12. composite, camera motion blur and the colour grade, in one pass
const FINAL_FRAG = `varying vec2 vUv;uniform sampler2D tColor,tDepth,tAO,tGod;uniform mat4 uInvVP,uPrevVP;uniform float uBlur,uAOon,uTime,uDim,uExposure;uniform int uBlurN;uniform vec3 uSunC;uniform vec2 uRes,uSunUv;uniform float uSunVis;
vec3 aces(vec3 x){const mat3 i=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777);const mat3 o=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);
 x=i*x;vec3 a=x*(x+.0245786)-.000090537;vec3 b=x*(.983729*x+.4329510)+.238081;return clamp(o*(a/b),0.,1.);}
vec3 sample1(vec2 uv){vec3 c=texture2D(tColor,uv).rgb;if(uAOon>.5){float ao=texture2D(tAO,uv).r;c*=mix(1.,ao,.85);}return c+texture2D(tGod,uv).rgb*uSunC;}
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec2 uv=vUv;vec3 col;
 if(uBlur>0.){float d=texture2D(tDepth,uv).r;vec4 wp=uInvVP*vec4(uv*2.-1.,d*2.-1.,1.);wp/=wp.w;vec4 pp=uPrevVP*wp;vec2 prev=pp.xy/pp.w*.5+.5;
  vec2 vel=(uv-prev)*uBlur;float vl=length(vel);if(vl>.04)vel*=.04/vl;
  col=vec3(0.);float j=hash(gl_FragCoord.xy+uTime)-.5;for(int i=0;i<16;i++){if(i>=uBlurN)break;float t=(float(i)+.5+j)/float(uBlurN)-.5;col+=sample1(uv-vel*t);}col/=float(uBlurN);
 }else col=sample1(uv);
 float skyPix=step(.99999,texture2D(tDepth,uv).r);
 {vec2 sd=(uv-uSunUv)*vec2(uRes.x/uRes.y,1.);float r2=dot(sd,sd);col+=uSunC*skyPix*uSunVis*(exp(-r2*2600.)*14.+exp(-r2*90.)*.9+exp(-r2*9.)*.25);}col*=uExposure*mix(1.,.6,skyPix);
 // white balance a little warmer, then filmic
 col*=vec3(1.14,.98,.8);
 // a graduated filter: amber low in the frame, cooler and deeper towards the top, strongest on the sky
 col*=mix(vec3(1.),mix(vec3(1.3,.95,.62),vec3(.78,.82,1.05),smoothstep(.35,.95,uv.y)),.5+.5*skyPix);
 col=aces(col);
 // split toning: teal in the shadows, amber in the highlights
 float l=dot(col,vec3(.2126,.7152,.0722));col=mix(col,col*vec3(.86,1.02,1.12),(1.-smoothstep(0.,.45,l))*.45);col=mix(col,col*vec3(1.1,1.,.86),smoothstep(.45,1.,l)*.4);
 // contrast around mid grey and a touch of saturation
 col=clamp((col-.42)*1.08+.42,0.,1.);l=dot(col,vec3(.2126,.7152,.0722));col=mix(vec3(l),col,1.3);
 // lift the blacks into a deep blue
 col=col*.96+vec3(.010,.014,.026);
 // vignette and dim (darker while the laser shines, so the light stands out)
 vec2 q=uv-.5;q.x*=uRes.x/uRes.y;col*=1.-dot(q,q)*.55;col*=mix(1.,.62,smoothstep(.62,1.,uv.y));col*=1.-uDim;
 col=pow(max(col,0.),vec3(1./2.2));
 col+=(hash(gl_FragCoord.xy+fract(uTime)*91.)-.5)*.022;
 gl_FragColor=vec4(col,1.);}`;

// 8. the lake: reflection rippled by noise, fresnel to deep water, the sun's glint
const WATER_SHADER = {
  name: 'LakeShader',
  uniforms: {
    color: { value: null },
    tDiffuse: { value: null },
    textureMatrix: { value: null },
    uTime: { value: 0 },
    uSunDir: { value: new THREE.Vector3() },
    uSunC: { value: new THREE.Color() },
    uDeep: { value: new THREE.Color(0.006, 0.02, 0.026) },
    uCam: { value: new THREE.Vector3() },
    uFogC: { value: new THREE.Color() },
    uFogD: { value: 0.0006 },
  },
  vertexShader: `uniform mat4 textureMatrix;varying vec4 vUvR;varying vec3 vW;
void main(){vUvR=textureMatrix*vec4(position,1.);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader: `uniform sampler2D tDiffuse;uniform float uTime,uFogD;uniform vec3 uSunDir,uSunC,uDeep,uCam,uFogC;varying vec4 vUvR;varying vec3 vW;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float wav(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p+uTime*.35;a*=.5;}return s;}
void main(){vec2 p=vW.xz*.09;float e=.05;float c0=wav(p);vec2 g=vec2(wav(p+vec2(e,0.))-c0,wav(p+vec2(0.,e))-c0)/e;
 vec3 N=normalize(vec3(-g.x*.18,1.,-g.y*.18));vec3 V=normalize(uCam-vW);float dist=length(uCam-vW);
 vec4 uvr=vUvR;uvr.xy+=N.xz*14.;vec3 refl=texture2DProj(tDiffuse,uvr).rgb;
 float fr=.02+.98*pow(1.-max(dot(N,V),0.),5.);fr=clamp(fr*1.25+.25,0.,1.);
 vec3 c=mix(uDeep,refl,fr);
 vec3 H=normalize(uSunDir+V);c+=uSunC*pow(max(dot(N,H),0.),420.)*18.+uSunC*pow(max(dot(N,H),0.),40.)*.25;
 float f=1.-exp(-dist*uFogD);c=mix(c,uFogC,f*.85);
 gl_FragColor=vec4(c,1.);}`,
};

export function createLandscape(renderer: THREE.WebGLRenderer, startTier: Tier = pickTier()): Landscape {
  const T = THREE;
  const tier = startTier;
  const geoTier = { low: 0, medium: 1, high: 2 }[tier];
  // runtime quality can step down below the geometry tier when frames get slow
  let q = geoTier;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const caps = renderer.capabilities;
  const ext = renderer.extensions;
  const hdr = caps.isWebGL2 && (ext.has('EXT_color_buffer_float') || ext.has('EXT_color_buffer_half_float'));
  const colType = hdr ? T.HalfFloatType : T.UnsignedByteType;

  const scene = new T.Scene();
  const cam = new T.PerspectiveCamera(52, 1, 1, 6000);

  // 4. golden hour: the sun 3.5° over the far ridge, straight down the valley
  const sunElev = 6.5, sunAz = 193;
  const sunDir = new T.Vector3().setFromSphericalCoords(1, T.MathUtils.degToRad(90 - sunElev), T.MathUtils.degToRad(sunAz));
  const sky = new Sky();
  sky.scale.setScalar(20000);
  const su = sky.material.uniforms;
  su.turbidity.value = 5;
  su.rayleigh.value = 2;
  su.mieCoefficient.value = 0.005;
  su.mieDirectionalG.value = 0.88;
  su.sunPosition.value.copy(sunDir);
  scene.add(sky);

  // image based lighting from the same sky, so every PBR surface picks up the warm horizon and blue zenith
  const pm = new T.PMREMGenerator(renderer);
  const envScene = new T.Scene();
  const envSky = new Sky();
  envSky.scale.setScalar(1000);
  envSky.material.uniforms.turbidity.value = 5;
  envSky.material.uniforms.rayleigh.value = 2;
  envSky.material.uniforms.mieCoefficient.value = 0.006;
  envSky.material.uniforms.mieDirectionalG.value = 0.86;
  envSky.material.uniforms.sunPosition.value.copy(sunDir);
  envScene.add(envSky);
  const envRT = pm.fromScene(envScene, 0.04, 1, 2000);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.85;
  envSky.geometry.dispose();
  envSky.material.dispose();

  const sunC = new T.Color(1.0, 0.52, 0.22);
  const sun = new T.DirectionalLight(sunC, 3.5);
  sun.position.copy(sunDir).multiplyScalar(1400).add(new T.Vector3(0, 0, -300));
  sun.target.position.set(0, 0, -200);
  scene.add(sun, sun.target);
  // 5. soft shadows
  sun.castShadow = true;
  const sm = [1024, 2048, 2048][geoTier];
  sun.shadow.mapSize.set(sm, sm);
  const sc = sun.shadow.camera as THREE.OrthographicCamera;
  sc.left = -420;
  sc.right = 420;
  sc.top = 330;
  sc.bottom = -170;
  sc.near = 200;
  sc.far = 3200;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 1.2;
  const hemi = new T.HemisphereLight(new T.Color(0.32, 0.42, 0.62), new T.Color(0.14, 0.09, 0.05), 0.9);
  scene.add(hemi);

  const fogC = new T.Color(0.7, 0.4, 0.2);
  scene.fog = new T.FogExp2(fogC, 0.00036);

  // ---------- 1. terrain from procedural noise ----------
  const seg = [128, 200, 280][geoTier];
  const tw = 2800, td = 2800, tz = -500;
  const tg = new T.PlaneGeometry(tw, td, seg, seg);
  tg.rotateX(-Math.PI / 2);
  tg.translate(0, 0, tz);
  {
    const pos = tg.attributes.position as THREE.BufferAttribute;
    const col = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      pos.setY(i, heightAt(x, z));
    }
    tg.computeVertexNormals();
    const nrm = tg.attributes.normal as THREE.BufferAttribute;
    const grass = new T.Color(0.085, 0.12, 0.035), moss = new T.Color(0.13, 0.14, 0.045), dirt = new T.Color(0.11, 0.075, 0.045);
    const rock = new T.Color(0.16, 0.14, 0.13), snow = new T.Color(0.75, 0.74, 0.78), sand = new T.Color(0.2, 0.16, 0.1);
    const c = new T.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), ny = nrm.getY(i);
      const v = fbm(x * 0.01, z * 0.01, 3) * 0.5 + 0.5;
      c.copy(grass).lerp(moss, v);
      c.lerp(dirt, sstep(0.55, 0.8, fbm(x * 0.004 + 9, z * 0.004, 3) * 0.5 + 0.5) * 0.6);
      c.lerp(rock, sstep(0.86, 0.7, ny));
      c.lerp(snow, sstep(290, 380, y) * sstep(0.65, 0.85, ny) * 0.8);
      c.lerp(sand, sstep(6, -2, y) * (1 - sstep(-6, -12, y)));
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }
    tg.setAttribute('color', new T.BufferAttribute(col, 3));
  }
  // 3. PBR ground with fine procedural detail in the shader
  const groundMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.93, metalness: 0, envMapIntensity: 0.8 });
  groundMat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWP;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vWP;float gh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float gn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x),f.y);}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
float gd=gn(vWP.xz*.35)*.5+gn(vWP.xz*1.3)*.3+gn(vWP.xz*.08)*.6;diffuseColor.rgb*=.8+.25*gd;`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
{vec2 bp=vWP.xz;float e=.6;float b0=gn(bp*.25)+gn(bp*.9)*.35+gn(bp*.05)*2.5;
 float bx=gn((bp+vec2(e,0.))*.25)+gn((bp+vec2(e,0.))*.9)*.35+gn((bp+vec2(e,0.))*.05)*2.5;
 float bz=gn((bp+vec2(0.,e))*.25)+gn((bp+vec2(0.,e))*.9)*.35+gn((bp+vec2(0.,e))*.05)*2.5;
 vec3 bw=vec3(-(bx-b0)/e,0.,-(bz-b0)/e)*.7;normal=normalize(normal+(viewMatrix*vec4(bw,0.)).xyz);}`,
      )
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor-.12*gd,0.,1.);');
  };
  const ground = new T.Mesh(tg, groundMat);
  ground.receiveShadow = true;
  ground.castShadow = true;
  scene.add(ground);

  // ---------- 8. planar reflections on the lake ----------
  const reflScale = [0.3, 0.45, 0.6][geoTier];
  const water = new Reflector(new T.PlaneGeometry(LAKE.rx * 2.6, LAKE.rz * 2.6), {
    textureWidth: 512,
    textureHeight: 512,
    clipBias: 0.002,
    multisample: geoTier === 2 ? 4 : 0,
    shader: WATER_SHADER,
  });
  water.rotation.x = -Math.PI / 2;
  water.position.set(LAKE.x, 0, LAKE.z);
  scene.add(water);
  const wmat = water.material as THREE.ShaderMaterial;
  wmat.uniforms.uSunDir.value.copy(sunDir);
  wmat.uniforms.uSunC.value.copy(sunC);
  wmat.uniforms.uFogC.value.copy(fogC);

  // ---------- 2. instanced conifers, 3. PBR, 7. subsurface scattering ----------
  const treeN = [900, 2200, 4200][geoTier];
  const treeUniforms = { uTime: { value: 0 }, uSSS: { value: new T.Color(0.55, 0.62, 0.12) } };
  function treeGeometry() {
    const parts: THREE.BufferGeometry[] = [];
    const paint = (g: THREE.BufferGeometry, top: THREE.Color, bot: THREE.Color) => {
      const p = g.attributes.position as THREE.BufferAttribute;
      g.computeBoundingBox();
      const b = g.boundingBox!;
      const cc = new Float32Array(p.count * 3), c = new T.Color();
      for (let i = 0; i < p.count; i++) {
        const t = (p.getY(i) - b.min.y) / Math.max(1e-3, b.max.y - b.min.y);
        // baked occlusion: the inside and underside of each tier stays darker
        const r = Math.hypot(p.getX(i), p.getZ(i));
        c.copy(bot).lerp(top, t).multiplyScalar(0.55 + 0.45 * Math.min(1, r * 3 + t * 0.4));
        cc[i * 3] = c.r;
        cc[i * 3 + 1] = c.g;
        cc[i * 3 + 2] = c.b;
      }
      g.setAttribute('color', new T.BufferAttribute(cc, 3));
      return g;
    };
    const trunk = new T.CylinderGeometry(0.025, 0.04, 0.3, 6, 1, true).translate(0, 0.15, 0);
    parts.push(paint(trunk, new T.Color(0.09, 0.06, 0.04), new T.Color(0.05, 0.035, 0.025)));
    const tiers = 6;
    for (let k = 0; k < tiers; k++) {
      const f = k / (tiers - 1);
      const r = 0.36 * (1 - f * 0.74), hh = 0.3 - f * 0.1;
      const y = 0.12 + f * 0.68;
      const cone = new T.ConeGeometry(r, hh, 14, 3, true).translate(0, y + hh / 2, 0);
      // a ragged edge so the tiers don't look like lampshades
      const p = cone.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        const a = Math.atan2(p.getZ(i), p.getX(i));
        const j = 1 + 0.13 * Math.sin(a * 5 + k * 2) + 0.07 * Math.sin(a * 13 + k) + 0.04 * Math.sin(a * 23 + k * 3);
        p.setX(i, p.getX(i) * j);
        p.setZ(i, p.getZ(i) * j);
      }
      cone.computeVertexNormals();
      parts.push(paint(cone, new T.Color(0.05, 0.09, 0.035), new T.Color(0.02, 0.04, 0.02)));
    }
    const g = mergeGeometries(parts)!;
    parts.forEach((p) => p.dispose());
    return g;
  }
  const treeGeo = treeGeometry();
  const treeMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0, side: T.DoubleSide, envMapIntensity: 0.7 });
  treeMat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, treeUniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;varying float vTreeY;varying vec3 vTreeP;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vTreeY=position.y;vTreeP=position*vec3(40.,60.,40.);
#ifdef USE_INSTANCING
float ph=instanceMatrix[3].x*.031+instanceMatrix[3].z*.027;
#else
float ph=0.;
#endif
float sw=(sin(uTime*1.1+ph)*.6+sin(uTime*2.3+ph*1.7)*.25)*.035*position.y*position.y;transformed.x+=sw;transformed.z+=sw*.5;`,
      );
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform vec3 uSSS;varying float vTreeY;varying vec3 vTreeP;vec3 sssAcc=vec3(0.);
float th(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float tn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(th(i),th(i+vec3(1,0,0)),f.x),mix(th(i+vec3(0,1,0)),th(i+vec3(1,1,0)),f.x),f.y),mix(mix(th(i+vec3(0,0,1)),th(i+vec3(1,0,1)),f.x),mix(th(i+vec3(0,1,1)),th(i+vec3(1,1,1)),f.x),f.y),f.z);}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
float nd=tn(vTreeP)*.6+tn(vTreeP*2.7)*.4;diffuseColor.rgb*=.45+nd*1.0;`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
normal=normalize(normal+(vec3(tn(vTreeP*1.9+3.),tn(vTreeP*1.9+7.),tn(vTreeP*1.9+11.))-.5)*.9);`,
      )
      .replace(
        '#include <lights_fragment_begin>',
        THREE.ShaderChunk.lights_fragment_begin.replace(
          /(#if \( NUM_DIR_LIGHTS > 0 \) && defined\( RE_Direct \)[\s\S]*?RE_Direct\( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight \);)/,
          `$1
		{ // light passing through the needles from behind (fast translucency)
			vec3 Lt=directLight.direction+geometryNormal*.35;float vd=pow(saturate(dot(geometryViewDir,-Lt)),5.)*2.4;
			float wrapd=saturate(dot(-geometryNormal,directLight.direction)*.5+.5)*.35;
			sssAcc+=directLight.color*(vd+wrapd)*(.3+.7*vTreeY);
		}`,
        ),
      )
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse+=sssAcc*uSSS*diffuseColor.rgb*3.;');
  };
  const trees = new T.InstancedMesh(treeGeo, treeMat, treeN);
  trees.castShadow = true;
  trees.receiveShadow = true;
  {
    const m = new T.Matrix4(), qn = new T.Quaternion(), s = new T.Vector3(), p = new T.Vector3(), up = new T.Vector3(0, 1, 0);
    const tint = new T.Color();
    let n = 0, tries = 0;
    while (n < treeN && tries < treeN * 40) {
      tries++;
      const x = (Math.random() - 0.5) * 2200;
      const z = 520 - Math.random() * 1500;
      const y = heightAt(x, z);
      if (y < 3 || y > 260) continue;
      const dens = fbm(x * 0.006 + 40, z * 0.006, 3) * 0.5 + 0.5;
      if (Math.random() > sstep(0.3, 0.62, dens)) continue;
      // keep the camera's flight path and the lake shore near it open
      const dPath = Math.abs(x - valleyX(z));
      if (z > -120 && z < 420 && dPath < 34 + Math.random() * 30) continue;
      const slope = Math.abs(heightAt(x + 3, z) - heightAt(x - 3, z)) + Math.abs(heightAt(x, z + 3) - heightAt(x, z - 3));
      if (slope > 7) continue;
      const hgt = 14 + Math.random() * 20 + dens * 10;
      p.set(x, y - 0.5, z);
      qn.setFromAxisAngle(up, Math.random() * Math.PI * 2);
      s.set(hgt * (0.8 + Math.random() * 0.4), hgt, hgt * (0.8 + Math.random() * 0.4));
      m.compose(p, qn, s);
      trees.setMatrixAt(n, m);
      tint.setRGB(0.85 + Math.random() * 0.3, 0.85 + Math.random() * 0.3, 0.75 + Math.random() * 0.3);
      trees.setColorAt(n, tint);
      n++;
    }
    trees.count = n;
    trees.instanceMatrix.needsUpdate = true;
    if (trees.instanceColor) trees.instanceColor.needsUpdate = true;
  }
  scene.add(trees);

  // wet stones on the near shore (more PBR: smooth, slightly glossy where the water reaches)
  const rockGeo = new T.IcosahedronGeometry(1, 2);
  {
    const p = rockGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const k = 1 + fbm(x * 1.7 + 5, z * 1.7 + y, 3) * 0.45;
      p.setXYZ(i, x * k, y * k * 0.6, z * k);
    }
    rockGeo.computeVertexNormals();
  }
  const rockMat = new T.MeshStandardMaterial({ color: new T.Color(0.12, 0.11, 0.1), roughness: 0.42, metalness: 0, envMapIntensity: 1.1 });
  const rockN = [40, 80, 140][geoTier];
  const rocks = new T.InstancedMesh(rockGeo, rockMat, rockN);
  rocks.castShadow = rocks.receiveShadow = true;
  {
    const m = new T.Matrix4(), qn = new T.Quaternion(), s = new T.Vector3(), p = new T.Vector3(), e = new T.Euler();
    let n = 0;
    for (let i = 0; i < rockN * 30 && n < rockN; i++) {
      const a = Math.random() * Math.PI * 2, r = 0.78 + Math.random() * 0.25;
      const x = LAKE.x + Math.cos(a) * LAKE.rx * r, z = LAKE.z + Math.sin(a) * LAKE.rz * r;
      const y = heightAt(x, z);
      if (y < -3 || y > 9) continue;
      e.set(Math.random(), Math.random() * 6, Math.random());
      qn.setFromEuler(e);
      const k = 1.5 + Math.random() * Math.random() * 7;
      s.set(k, k, k);
      p.set(x, y, z);
      m.compose(p, qn, s);
      rocks.setMatrixAt(n++, m);
    }
    rocks.count = n;
  }
  scene.add(rocks);

  // ---------- 9. GPU particles: pollen in the sun, fireflies near the water ----------
  const partN = [700, 1800, 4000][geoTier];
  const pg = new T.BufferGeometry();
  {
    const seed = new Float32Array(partN * 4);
    for (let i = 0; i < partN; i++) {
      seed[i * 4] = (Math.random() - 0.5) * 520;
      seed[i * 4 + 1] = Math.random();
      seed[i * 4 + 2] = 380 - Math.random() * 640;
      seed[i * 4 + 3] = Math.random();
    }
    pg.setAttribute('position', new T.BufferAttribute(seed.filter((_, i) => i % 4 !== 3), 3));
    pg.setAttribute('aSeed', new T.BufferAttribute(seed.filter((_, i) => i % 4 === 3), 1));
  }
  const partMat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uScale: { value: 1 }, uSunC: { value: sunC }, uCamPos: { value: new T.Vector3() } },
    vertexShader: `attribute float aSeed;uniform float uTime,uScale;uniform vec3 uCamPos;varying float vA;varying vec3 vC;
void main(){vec3 p=position;float s=aSeed;bool fly=s<.22;
 // every particle's path is a function of time and its seed: nothing is updated on the CPU
 float t=uTime*(fly?.22:.07)+s*40.;
 p.y=fly?2.+p.y*14.+sin(t*2.1)*2.:6.+mod(p.y*70.+uTime*(1.2+s*1.8),70.);
 p.x+=sin(t*1.3+s*9.)*(fly?6.:12.)+uTime*2.5;p.z+=cos(t*.9+s*5.)*(fly?6.:10.);
 p.x=mod(p.x+260.,520.)-260.;
 vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
 float d=-mv.z;float tw=fly?pow(.5+.5*sin(uTime*(2.+s*3.)+s*30.),3.):.6+.4*sin(uTime*3.+s*50.);
 vA=tw*smoothstep(4.,25.,d)*(1.-smoothstep(260.,420.,d));vC=fly?vec3(1.,.85,.35)*2.4:vec3(1.,.72,.42)*1.1;
 gl_PointSize=(fly?2.6:1.7)*uScale*clamp(220./d,.6,6.);}`,
    fragmentShader: `varying float vA;varying vec3 vC;void main(){vec2 c=gl_PointCoord-.5;float a=exp(-dot(c,c)*14.);gl_FragColor=vec4(vC*a*vA,1.);}`,
  });
  const parts = new T.Points(pg, partMat);
  parts.frustumCulled = false;
  scene.add(parts);

  // ---------- render targets and post passes ----------
  let W = 2, H = 2, RW = 2, RH = 2;
  const mainRT = new T.WebGLRenderTarget(2, 2, { type: colType, depthBuffer: true });
  mainRT.depthTexture = new T.DepthTexture(2, 2);
  mainRT.depthTexture.type = T.UnsignedIntType;
  const aoRT = new T.WebGLRenderTarget(2, 2, { type: T.UnsignedByteType, depthBuffer: false });
  const godRT = new T.WebGLRenderTarget(2, 2, { type: colType, depthBuffer: false });
  const outRT = new T.WebGLRenderTarget(2, 2, { type: T.UnsignedByteType, depthBuffer: false });
  outRT.texture.generateMipmaps = false;
  const blank = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  blank.needsUpdate = true;
  const black = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  black.needsUpdate = true;

  const quadGeo = new T.PlaneGeometry(2, 2);
  const quadCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const pass = (frag: string, uniforms: Record<string, THREE.IUniform>) => {
    const mat = new T.ShaderMaterial({ vertexShader: FULL_VERT, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false });
    const sc2 = new T.Scene();
    const mesh = new T.Mesh(quadGeo, mat);
    mesh.frustumCulled = false;
    sc2.add(mesh);
    return { mat, run: (rt: THREE.WebGLRenderTarget) => (renderer.setRenderTarget(rt), renderer.render(sc2, quadCam)) };
  };
  const ao = pass(AO_FRAG, {
    tDepth: { value: mainRT.depthTexture },
    uInvProj: { value: new T.Matrix4() },
    uProj: { value: new T.Matrix4() },
    uTexel: { value: new T.Vector2() },
    uRadius: { value: 7 },
    uStrength: { value: 1.6 },
  });
  const god = pass(GOD_FRAG, {
    tColor: { value: mainRT.texture },
    tDepth: { value: mainRT.depthTexture },
    uSun: { value: new T.Vector2() },
    uAspect: { value: 1 },
    uVis: { value: 1 },
    uDecay: { value: 0.975 },
    uSteps: { value: 48 },
  });
  const fin = pass(FINAL_FRAG, {
    tColor: { value: mainRT.texture },
    tDepth: { value: mainRT.depthTexture },
    tAO: { value: aoRT.texture },
    tGod: { value: godRT.texture },
    uInvVP: { value: new T.Matrix4() },
    uPrevVP: { value: new T.Matrix4() },
    uBlur: { value: 0 },
    uBlurN: { value: 8 },
    uAOon: { value: 1 },
    uTime: { value: 0 },
    uDim: { value: 0 },
    uExposure: { value: 1.0 },
    uSunC: { value: new T.Color(1.0, 0.55, 0.25) },
    uRes: { value: new T.Vector2() },
    uSunUv: { value: new T.Vector2() },
    uSunVis: { value: 0 },
  });

  function sizeTargets() {
    const dpr = Math.min(devicePixelRatio, [1, 1.25, 1.5][q]);
    const scale = [0.75, 0.85, 1][q];
    RW = Math.max(2, Math.round(W * dpr * scale));
    RH = Math.max(2, Math.round(H * dpr * scale));
    mainRT.setSize(RW, RH);
    aoRT.setSize(Math.ceil(RW / 2), Math.ceil(RH / 2));
    const gd = q === 0 ? 4 : 2;
    godRT.setSize(Math.ceil(RW / gd), Math.ceil(RH / gd));
    outRT.setSize(RW, RH);
    const rr = water.getRenderTarget();
    rr.setSize(Math.round(RW * reflScale * (q < geoTier ? 0.7 : 1)), Math.round(RH * reflScale * (q < geoTier ? 0.7 : 1)));
    ao.mat.uniforms.uTexel.value.set(1 / aoRT.width, 1 / aoRT.height);
    fin.mat.uniforms.uRes.value.set(RW, RH);
    partMat.uniforms.uScale.value = (RH / 900) * 1.4;
    cam.aspect = W / H;
    // keep the same horizontal view on tall phone screens
    cam.fov = W / H < 1 ? 62 : 50;
    cam.updateProjectionMatrix();
  }

  // the camera path, from the hill above the shore out over the lake towards the sun
  const path = new T.CatmullRomCurve3([
    new T.Vector3(0, 62, 420),
    new T.Vector3(18, 44, 240),
    new T.Vector3(-10, 30, 60),
    new T.Vector3(12, 18, -140),
    new T.Vector3(-6, 14, -330),
  ]);
  const look = new T.CatmullRomCurve3([
    new T.Vector3(0, 40, -900),
    new T.Vector3(10, 34, -1000),
    new T.Vector3(-10, 32, -1100),
    new T.Vector3(20, 34, -1200),
    new T.Vector3(0, 40, -1300),
  ]);
  let prog = -1, time = 0, frameAvg = 1 / 60, slowFor = 0;
  const prevVP = new T.Matrix4(), vp = new T.Matrix4(), tmp = new T.Vector3();
  let shadowsDirty = true, shadowAge = 0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;

  function placeCamera(p: number) {
    const e = p * p * (3 - 2 * p);
    path.getPoint(e, cam.position);
    look.getPoint(e, tmp);
    if (!reduce) {
      cam.position.x += Math.sin(time * 0.13) * 1.6;
      cam.position.y += Math.sin(time * 0.17) * 0.8;
    }
    const gy = heightAt(cam.position.x, cam.position.z);
    cam.position.y = Math.max(cam.position.y, Math.max(gy, 0) + 8);
    cam.lookAt(tmp);
    cam.updateMatrixWorld();
  }

  return {
    tier,
    resize(w, h) {
      W = w;
      H = h;
      sizeTargets();
    },
    render(progress, dt, dim) {
      time += dt;
      // watchdog: if frames stay slow for two seconds, step the quality down once
      frameAvg += (dt - frameAvg) * 0.05;
      if (q > 0 && frameAvg > 1 / 32) {
        slowFor += dt;
        if (slowFor > 2) {
          q--;
          slowFor = 0;
          frameAvg = 1 / 60;
          sizeTargets();
        }
      } else slowFor = 0;

      prevVP.copy(vp);
      const first = prog < 0;
      prog = progress;
      placeCamera(Math.min(1, Math.max(0, progress)));
      sky.position.copy(cam.position);
      vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
      if (first) prevVP.copy(vp);

      treeUniforms.uTime.value = time;
      partMat.uniforms.uTime.value = reduce ? 0 : time;
      wmat.uniforms.uTime.value = reduce ? 0 : time;
      wmat.uniforms.uCam.value.copy(cam.position);
      parts.position.set(0, 0, 0);

      // the sun never moves, so the shadow map is only redrawn now and then on smaller devices
      // the shadow map covers the ground just ahead of the camera, so its texels go where they are seen
      tmp.set(0, 0, -1).applyQuaternion(cam.quaternion).setY(0).normalize().multiplyScalar(260).add(cam.position).setY(0);
      if (tmp.distanceTo(sun.target.position) > (q === 0 ? 40 : 4)) {
        sun.target.position.copy(tmp);
        sun.target.updateMatrixWorld();
        sun.position.copy(sunDir).multiplyScalar(1400).add(tmp);
        shadowsDirty = true;
      }
      shadowAge += dt;
      if (shadowsDirty || (q === 2 && shadowAge > 0.1) || (q === 1 && shadowAge > 0.5)) {
        renderer.shadowMap.needsUpdate = true;
        shadowsDirty = false;
        shadowAge = 0;
      }
      const clearC = new T.Color();
      renderer.getClearColor(clearC);
      const clearA = renderer.getClearAlpha();
      renderer.setClearColor(0x000000, 1);
      renderer.setRenderTarget(mainRT);
      renderer.clear();
      renderer.render(scene, cam);

      const aoOn = q >= 1;
      if (aoOn) {
        const u = ao.mat.uniforms;
        u.uInvProj.value.copy(cam.projectionMatrixInverse);
        u.uProj.value.copy(cam.projectionMatrix);
        ao.run(aoRT);
      }
      // sun on screen
      tmp.copy(sunDir).multiplyScalar(3000).add(cam.position).project(cam);
      const gu = god.mat.uniforms;
      gu.uSun.value.set(tmp.x * 0.5 + 0.5, tmp.y * 0.5 + 0.5);
      gu.uAspect.value = W / H;
      const ahead = tmp.z < 1 ? 1 : 0;
      gu.uVis.value = 1.3 * ahead * (1 - sstep(0.9, 1.6, Math.hypot(tmp.x, tmp.y)));
      gu.uSteps.value = [20, 36, 56][q];
      god.run(godRT);

      const fu = fin.mat.uniforms;
      fu.uSunUv.value.copy(gu.uSun.value);
      fu.uSunVis.value = ahead;
      fu.tAO.value = aoOn ? aoRT.texture : blank;
      fu.uAOon.value = aoOn ? 1 : 0;
      fu.uInvVP.value.copy(vp).invert();
      fu.uPrevVP.value.copy(prevVP);
      // 11. motion blur follows the camera; off on the lowest tier and for reduced motion
      const blurOn = q >= 1 && !reduce;
      fu.uBlur.value = blurOn ? Math.min(1.6, (1 / 60 / Math.max(dt, 1 / 240)) * 0.9) : 0;
      fu.uBlurN.value = q === 2 ? 10 : 6;
      fu.uTime.value = time;
      fu.uDim.value = dim;
      fin.run(outRT);

      renderer.setRenderTarget(null);
      renderer.setClearColor(clearC, clearA);
      return outRT.texture;
    },
    dispose() {
      [mainRT, aoRT, godRT, outRT].forEach((r) => r.dispose());
      mainRT.depthTexture?.dispose();
      envRT.dispose();
      pm.dispose();
      water.dispose();
      [tg, treeGeo, rockGeo, pg, quadGeo, sky.geometry].forEach((g) => g.dispose());
      [groundMat, treeMat, rockMat, partMat, ao.mat, god.mat, fin.mat, sky.material].forEach((m) => m.dispose());
      blank.dispose();
      black.dispose();
      renderer.shadowMap.autoUpdate = true;
    },
  };
}
