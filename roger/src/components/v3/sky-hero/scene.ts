// The hero, drawn live: one sky plate, a few bricks and glass panes floating in it.
//
// Units: one world unit is one CSS pixel on the z = 0 plane. The camera sits at the distance
// where its frustum is exactly the hero, so the HTML on each pane can use plain CSS 3D
// transforms with `perspective` set to the same distance and land exactly on its glass.
//
// Rendering, every frame:
//   1. the sky and the bricks go into a render target (what is behind the glass)
//   2. everything is drawn to the screen; each pane samples that target with its own bend
// The glass is a flat plane with a curved rim described by a rounded rectangle distance
// field: flat in the middle (slight lens), steep at the edge, where it pulls in light from
// just outside the pane and splits it a little by colour. The highlight on the rim follows
// the pointer. It works anywhere WebGL2 does, which includes Safari and Firefox.

import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { EAVE, roofFor } from "./house";

export type Place = {
  /** centre on screen, CSS px from the hero's top left */
  sx: number;
  sy: number;
  /** toward the camera, px; negative is further away */
  z: number;
  /** rotations, radians, three.js convention (y up) */
  rx: number;
  ry: number;
  rz: number;
};

export type PaneInput = { el: HTMLElement; place: Place; tone: "light" | "dark" };
export type BrickInput = { place: Place; cols: number; rows: number; unit: number; color: string; spin: [number, number, number] };

export type SceneOptions = {
  canvas: HTMLCanvasElement;
  sky: string;
  width: number;
  height: number;
  reducedMotion: boolean;
  dark: boolean;
  /** the colour the sky dissolves into at the bottom of the hero, and where that starts (0 to 1 of the height) */
  mist: string;
  mistFrom: number;
};

const FOV = 30;
const SKY_Z = -1400;
const SKY_PARALLAX = 0.14; // the sky scrolls this much slower than the page

const glassVert = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const glassFrag = /* glsl */ `
precision highp float;
uniform sampler2D uScene;
uniform vec2 uRes;
uniform vec2 uSize;
uniform float uRadius;
uniform vec2 uBody;
uniform float uTop;
uniform float uRoof;
uniform float uEave;
uniform float uRoofR;
uniform float uBevel;
uniform float uRefract;
uniform float uMagnify;
uniform float uFrost;
uniform float uSplit;
uniform float uSat;
uniform vec2 uLight;
uniform vec2 uHot;
uniform float uHotAmt;
uniform vec3 uTint;
uniform float uTintAmt;
uniform float uFade;
varying vec2 vUv;

float sdBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
float sdTri(vec2 p, vec2 p0, vec2 p1, vec2 p2) {
  vec2 e0 = p1 - p0, e1 = p2 - p1, e2 = p0 - p2;
  vec2 v0 = p - p0, v1 = p - p1, v2 = p - p2;
  vec2 pq0 = v0 - e0 * clamp(dot(v0, e0) / dot(e0, e0), 0.0, 1.0);
  vec2 pq1 = v1 - e1 * clamp(dot(v1, e1) / dot(e1, e1), 0.0, 1.0);
  vec2 pq2 = v2 - e2 * clamp(dot(v2, e2) / dot(e2, e2), 0.0, 1.0);
  float s = sign(e0.x * e2.y - e0.y * e2.x);
  vec2 d = min(min(vec2(dot(pq0, pq0), s * (v0.x * e0.y - v0.y * e0.x)),
                   vec2(dot(pq1, pq1), s * (v1.x * e1.y - v1.y * e1.x))),
                   vec2(dot(pq2, pq2), s * (v2.x * e2.y - v2.y * e2.x)));
  return -sqrt(d.x) * sign(d.y);
}
float smin(float a, float b, float k) { float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0); return mix(b, a, h) - k * h * (1.0 - h); }
// a little house: the card (body) with a pitched roof on top, every corner rounded
float house(vec2 p) {
  float bodyTop = uTop - uRoof;
  float body = sdBox(p - vec2(0.0, bodyTop - uBody.y), uBody, uRadius);
  float r = uRoofR;
  vec2 a = vec2(-uBody.x - uEave + r * 1.3, bodyTop - r * 0.6 - 4.0);
  vec2 b = vec2(uBody.x + uEave - r * 1.3, bodyTop - r * 0.6 - 4.0);
  vec2 c = vec2(0.0, uTop - r * 1.25 - 1.0);
  float roof = sdTri(p, a, b, c) - r;
  // a small chimney on the right slope, rounded like everything else
  float cx = uBody.x * 0.46;
  float slope = bodyTop + (uTop - bodyTop) * (1.0 - cx / (uBody.x + uEave));
  float chim = sdBox(p - vec2(cx, slope + 2.0), vec2(9.0, uRoof * 0.36), 5.0);
  return smin(smin(body, roof, 7.0), chim, 6.0);
}

vec3 scene(vec2 uv) { return texture2D(uScene, clamp(uv, vec2(0.001), vec2(0.999))).rgb; }

void main() {
  vec2 p = (vUv - 0.5) * uSize;
  float d = house(p);
  float aa = max(length(vec2(dFdx(d), dFdy(d))), 1e-3);
  float alpha = clamp(0.5 - d / aa, 0.0, 1.0);
  if (alpha <= 0.0) discard;

  // outward normal of the nearest edge
  vec2 e = vec2(0.6, 0.0);
  vec2 n = vec2(house(p + e.xy) - house(p - e.xy), house(p + e.yx) - house(p - e.yx));
  n /= max(length(n), 1e-4);
  float inside = max(-d, 0.0);

  // a convex bezel: steep at the rim, flat by uBevel px in. Light is always pulled inward,
  // so the glass only ever shows what is behind it, never what is beside it.
  float s = clamp(inside / uBevel, 0.0, 1.0);
  float bend = pow(1.0 - s, 2.4) * clamp(inside * 0.8, 0.0, 1.0);
  vec2 off = -n * (uRefract * bend) - p * uMagnify;

  // pane pixels to screen pixels (handles tilt and depth)
  vec2 jx = dFdx(p), jy = dFdy(p);
  float det = jx.x * jy.y - jy.x * jx.y;
  vec2 offS = vec2(jy.y * off.x - jy.x * off.y, -jx.y * off.x + jx.x * off.y) / det;

  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 o = offS / uRes;
  vec2 fr = vec2(uFrost) / uRes;
  vec3 col = vec3(0.0);
  vec2 taps[8];
  taps[0] = vec2(-0.613, 0.617); taps[1] = vec2(0.170, -0.040); taps[2] = vec2(-0.299, 0.791); taps[3] = vec2(0.645, 0.493);
  taps[4] = vec2(-0.651, 0.717); taps[5] = vec2(0.421, 0.027); taps[6] = vec2(-0.817, -0.271); taps[7] = vec2(-0.705, -0.668);
  for (int i = 0; i < 8; i++) {
    vec2 q = uv + taps[i] * fr;
    col.r += scene(q + o * (1.0 + uSplit)).r;
    col.g += scene(q + o).g;
    col.b += scene(q + o * (1.0 - uSplit)).b;
  }
  col /= 8.0;

  // saturate what comes through, then the faintest tint
  float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = max(mix(vec3(l), col, uSat), 0.0);
  col = mix(col, uTint, uTintAmt);

  // the rim: one crisp pixel, bright toward the light and on the opposite corner, clear between
  float px = 1.0 - smoothstep(0.0, 1.25 * aa, inside);
  float diag = clamp(dot(normalize(p + 1e-4), uLight) * 0.5 + 0.5, 0.0, 1.0);   // 1 toward the light, 0 away
  float rimA = diag > 0.5 ? mix(0.0, 0.9, smoothstep(0.62, 1.0, diag)) : mix(0.0, 0.62, smoothstep(0.38, 0.0, diag));
  // an inner top highlight and a faint glow just inside the edge
  float top = (1.0 - smoothstep(0.0, 2.0 * aa, inside)) * max(dot(n, uLight), 0.0) * 0.35;
  float glow = exp(-inside / 7.0) * 0.022;
  // faint colour at the very edge, as a lens splits light
  float fringe = exp(-inside / 2.2) * 0.22;
  vec3 tintEdge = vec3(0.0);
  tintEdge += vec3(1.0, 0.43, 0.67) * max(-n.x, 0.0);
  tintEdge += vec3(0.31, 0.67, 1.0) * max(n.x, 0.0);
  tintEdge += vec3(1.0, 0.93, 0.67) * max(n.y, 0.0) * 0.8;
  tintEdge += vec3(0.47, 1.0, 0.86) * max(-n.y, 0.0) * 0.6;
  col = mix(col, tintEdge, fringe * 0.5);
  float sigma = min(uSize.x, uSize.y) * 0.7;
  vec2 hp = p - uHot;
  float sheen = uHotAmt * exp(-dot(hp, hp) / (2.0 * sigma * sigma)) * 0.06;
  col += vec3(1.0) * (px * rimA + top + glow + sheen);

  gl_FragColor = vec4(col, alpha * uFade);
  #include <colorspace_fragment>
}`;

// A very soft, low shadow under each pane so it separates from bright cloud. Tinted navy.
const haloFrag = /* glsl */ `
precision highp float;
uniform vec2 uSize;
uniform vec2 uBox;
uniform float uRadius;
uniform vec2 uBody;
uniform float uTop;
uniform float uRoof;
uniform float uEave;
uniform float uRoofR;
uniform float uSoft;
uniform float uAmt;
uniform vec3 uColor;
uniform float uFade;
varying vec2 vUv;
float sdBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
float sdTri(vec2 p, vec2 p0, vec2 p1, vec2 p2) {
  vec2 e0 = p1 - p0, e1 = p2 - p1, e2 = p0 - p2;
  vec2 v0 = p - p0, v1 = p - p1, v2 = p - p2;
  vec2 pq0 = v0 - e0 * clamp(dot(v0, e0) / dot(e0, e0), 0.0, 1.0);
  vec2 pq1 = v1 - e1 * clamp(dot(v1, e1) / dot(e1, e1), 0.0, 1.0);
  vec2 pq2 = v2 - e2 * clamp(dot(v2, e2) / dot(e2, e2), 0.0, 1.0);
  float s = sign(e0.x * e2.y - e0.y * e2.x);
  vec2 d = min(min(vec2(dot(pq0, pq0), s * (v0.x * e0.y - v0.y * e0.x)),
                   vec2(dot(pq1, pq1), s * (v1.x * e1.y - v1.y * e1.x))),
                   vec2(dot(pq2, pq2), s * (v2.x * e2.y - v2.y * e2.x)));
  return -sqrt(d.x) * sign(d.y);
}
float smin(float a, float b, float k) { float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0); return mix(b, a, h) - k * h * (1.0 - h); }
// a little house: the card (body) with a pitched roof on top, every corner rounded
float house(vec2 p) {
  float bodyTop = uTop - uRoof;
  float body = sdBox(p - vec2(0.0, bodyTop - uBody.y), uBody, uRadius);
  float r = uRoofR;
  vec2 a = vec2(-uBody.x - uEave + r * 1.3, bodyTop - r * 0.6 - 4.0);
  vec2 b = vec2(uBody.x + uEave - r * 1.3, bodyTop - r * 0.6 - 4.0);
  vec2 c = vec2(0.0, uTop - r * 1.25 - 1.0);
  float roof = sdTri(p, a, b, c) - r;
  // a small chimney on the right slope, rounded like everything else
  float cx = uBody.x * 0.46;
  float slope = bodyTop + (uTop - bodyTop) * (1.0 - cx / (uBody.x + uEave));
  float chim = sdBox(p - vec2(cx, slope + 2.0), vec2(9.0, uRoof * 0.36), 5.0);
  return smin(smin(body, roof, 7.0), chim, 6.0);
}
void main() {
  vec2 p = (vUv - 0.5) * uSize;
  float d = house(p) + 5.0;
  float a = (1.0 - smoothstep(-uSoft * 0.35, uSoft, d)) * uAmt * uFade;
  gl_FragColor = vec4(uColor, a);
  #include <colorspace_fragment>
}`;

// The sky the bricks are lit by: deep blue overhead, bright haze at the horizon, cloud light
// from below, and a warm glow where the sun is (off frame, upper left, a little in front).
const envFrag = /* glsl */ `
varying vec3 vDir;
uniform vec3 uSun;
uniform float uDark;
void main() {
  vec3 d = normalize(vDir);
  float y = d.y;
  vec3 zen = mix(vec3(0.047, 0.136, 0.68), vec3(0.03, 0.06, 0.22), uDark);
  vec3 hor = mix(vec3(0.42, 0.53, 0.78), vec3(0.16, 0.2, 0.38), uDark);
  vec3 low = mix(vec3(0.58, 0.58, 0.6), vec3(0.1, 0.12, 0.22), uDark);
  vec3 c = y > 0.0 ? mix(hor, zen, pow(y, 0.6)) : mix(hor, low, pow(-y, 0.5));
  float s = max(dot(d, normalize(uSun)), 0.0);
  vec3 sunCol = mix(vec3(1.0, 0.9, 0.74), vec3(0.8, 0.62, 0.5), uDark);
  c += sunCol * (pow(s, 64.0) * 14.0 + pow(s, 6.0) * 0.9);
  gl_FragColor = vec4(c, 1.0);
}`;

function brickGeometry(cols: number, rows: number, unit: number) {
  const w = cols * unit;
  const d = rows * unit;
  const h = unit * 1.2;
  const body = new RoundedBoxGeometry(w - unit * 0.03, h, d - unit * 0.03, 5, unit * 0.075);
  const r = unit * 0.3;
  const sh = unit * 0.21;
  const bev = r * 0.16;
  const pts: THREE.Vector2[] = [new THREE.Vector2(r, 0), new THREE.Vector2(r, sh - bev)];
  for (let i = 1; i <= 6; i++) {
    const a = (i / 6) * (Math.PI / 2);
    pts.push(new THREE.Vector2(r - bev + Math.cos(a) * bev, sh - bev + Math.sin(a) * bev));
  }
  pts.push(new THREE.Vector2(0, sh));
  const parts: THREE.BufferGeometry[] = [body];
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      const stud = new THREE.LatheGeometry(pts, 40);
      stud.translate((i - (cols - 1) / 2) * unit, h / 2 - 0.5, (j - (rows - 1) / 2) * unit);
      parts.push(stud);
    }
  }
  const g = mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p)));
  g.computeBoundingSphere();
  return g;
}

const aoMat = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  polygonOffset: true,
  polygonOffsetFactor: -2,
  vertexShader: `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `precision highp float; varying vec2 vP; uniform float uR; uniform float uO;
    void main(){ float d = length(vP); float a = (1.0 - smoothstep(uR, uR * 1.55, d)) * smoothstep(uR * 0.96, uR * 1.02, d) * uO;
      gl_FragColor = vec4(0.06, 0.07, 0.12, a); }`,
  uniforms: { uR: { value: 1 }, uO: { value: 0.5 } },
});

/** Contact darkening on the top face around each stud. */
function studAO(cols: number, rows: number, unit: number) {
  const r = unit * 0.3;
  const h = unit * 1.2;
  const group = new THREE.Group();
  const mat = aoMat.clone();
  mat.uniforms.uR.value = r;
  const geo = new THREE.CircleGeometry(r * 1.6, 40);
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      const m = new THREE.Mesh(geo, mat);
      m.rotation.x = -Math.PI / 2;
      m.position.set((i - (cols - 1) / 2) * unit, h / 2 + 0.05, (j - (rows - 1) / 2) * unit);
      m.renderOrder = 1;
      group.add(m);
    }
  }
  return group;
}

type Item = {
  kind: "pane" | "brick";
  base: Place;
  obj: THREE.Object3D;
  el?: HTMLElement;
  mat?: THREE.ShaderMaterial;
  halo?: THREE.Mesh;
  size?: THREE.Vector2;
  phase: number;
  period: number;
  amp: number;
  spin?: THREE.Vector3;
  born: number;
  delay: number;
};

export function createHeroScene(opts: SceneOptions) {
  const { canvas, reducedMotion } = opts;
  let W = opts.width;
  let H = opts.height;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
  const dprCap = () => (W < 760 ? 1.6 : 2);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap()));
  renderer.setSize(W, H, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, W / H, 10, 20000);
  const dist = () => H / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2));
  const placeCamera = () => {
    camera.aspect = W / H;
    camera.position.set(0, 0, dist());
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
  };
  placeCamera();

  // light: one sun, upper left and in front; the sky fills the shadows with blue
  const sunDir = new THREE.Vector3(-0.74, 0.62, 0.26).normalize();
  const sun = new THREE.DirectionalLight(opts.dark ? 0xf2dcc8 : 0xffeed4, opts.dark ? 1.8 : 3.6);
  sun.position.copy(sunDir).multiplyScalar(2400);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.radius = 3;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.6;
  const fitShadow = () => {
    const c = sun.shadow.camera;
    const e = Math.max(W, H) * 0.75;
    c.left = -e;
    c.right = e;
    c.top = e;
    c.bottom = -e;
    c.near = 100;
    c.far = 5200;
    c.updateProjectionMatrix();
  };
  fitShadow();
  scene.add(sun);
  scene.add(sun.target);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  const envMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: { uSun: { value: sunDir }, uDark: { value: opts.dark ? 1 : 0 } },
    vertexShader: `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: envFrag,
  });
  envScene.add(new THREE.Mesh(new THREE.SphereGeometry(10, 64, 32), envMat));
  const envRT = pmrem.fromScene(envScene, 0.02, 0.1, 100);
  scene.environment = envRT.texture;
  scene.environmentIntensity = opts.dark ? 0.55 : 0.5;
  scene.fog = new THREE.Fog(opts.dark ? 0x0b1f4a : 0xb9c9ea, 1500, 7000);

  // the sky plate, far back, sized to cover the frustum with room to move
  const skyMat = new THREE.MeshBasicMaterial({ toneMapped: false, fog: false, depthWrite: false });
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), skyMat);
  sky.position.z = SKY_Z;
  sky.renderOrder = -10;
  scene.add(sky);
  let skyAspect = 16 / 9;
  const fitSky = () => {
    const k = (dist() - SKY_Z) / dist();
    const vw = W * k;
    const vh = H * k * (1 + SKY_PARALLAX);
    let pw = vw * 1.04;
    let ph = pw / skyAspect;
    if (ph < vh * 1.04) {
      ph = vh * 1.04;
      pw = ph * skyAspect;
    }
    sky.scale.set(pw, ph, 1);
    skyBaseY = (ph - H * k * 1.04) / 2; // keep the top of the plate at the top of the frame
  };
  let skyBaseY = 0;
  const tex = new THREE.TextureLoader().load(opts.sky, (t) => {
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    skyAspect = t.image.width / t.image.height;
    skyMat.map = t;
    skyMat.needsUpdate = true;
    fitSky();
    ready.sky = true;
  });
  void tex;
  fitSky();

  // haze rising from the bottom of the hero into the next section; the glass bends it too
  const mistMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    uniforms: { uColor: { value: new THREE.Color(opts.mist) }, uFrom: { value: opts.mistFrom } },
    vertexShader: glassVert,
    fragmentShader: `precision highp float; uniform vec3 uColor; uniform float uFrom; varying vec2 vUv;
      void main(){ float y = 1.0 - vUv.y; float a = smoothstep(uFrom, 1.0, y); a = a * a * (3.0 - 2.0 * a);
        gl_FragColor = vec4(uColor, a);
        #include <colorspace_fragment>
      }`,
  });
  const MIST_Z = -900;
  const mist = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mistMat);
  mist.position.z = MIST_Z;
  mist.renderOrder = -9;
  scene.add(mist);
  const fitMist = () => {
    const k = (dist() - MIST_Z) / dist();
    mist.scale.set(W * k * 1.2, H * k, 1);
  };
  fitMist();

  const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: true, samples: 0 });
  const res = new THREE.Vector2();
  const sizeRT = () => {
    renderer.getDrawingBufferSize(res);
    rt.setSize(res.x, res.y);
  };
  sizeRT();

  const glass = new THREE.Group();
  scene.add(glass);
  const items: Item[] = [];
  const ready = { sky: false };
  const start = performance.now();
  const pointer = { x: 0, y: 0, tx: 0, ty: 0, sx: -1, sy: -1, active: 0, tactive: 0 };
  let scrollY = 0;

  const toWorld = (pl: Place, out: THREE.Vector3) => {
    const k = (dist() - pl.z) / dist();
    out.set((pl.sx - W / 2) * k, (H / 2 - pl.sy) * k, pl.z);
    return out;
  };

  function addPane(input: PaneInput, i: number) {
    const w = input.el.offsetWidth;
    const h = input.el.offsetHeight;
    const radius = Math.min(24, h / 2);
    const roof = roofFor(w);
    const PW = w + 2 * EAVE + 4;
    const PH = h + roof;
    const houseU = {
      uBody: { value: new THREE.Vector2(w / 2, h / 2) },
      uTop: { value: PH / 2 },
      uRoof: { value: roof },
      uEave: { value: EAVE },
      uRoofR: { value: 13 },
    };
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uScene: { value: rt.texture },
        uRes: { value: res },
        uSize: { value: new THREE.Vector2(PW, PH) },
        uRadius: { value: radius },
        ...houseU,
        uBevel: { value: Math.max(10, Math.min(40, Math.min(w, h) * 0.3)) },
        uRefract: { value: 0.45 * 1.25 * Math.max(10, Math.min(40, Math.min(w, h) * 0.3)) },
        uMagnify: { value: 0.03 },
        uFrost: { value: 1.6 * renderer.getPixelRatio() },
        uSplit: { value: 0.04 },
        uSat: { value: 1.5 },
        uLight: { value: new THREE.Vector2(-0.7, 0.7) },
        uHot: { value: new THREE.Vector2(0, 0) },
        uHotAmt: { value: 0 },
        uTint: { value: new THREE.Color(input.tone === "dark" ? 0xffffff : 0x14285e) },
        uTintAmt: { value: input.tone === "dark" ? 0.1 : 0.16 },
        uFade: { value: 0 },
      },
      vertexShader: glassVert,
      fragmentShader: glassFrag,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), mat);
    mesh.position.y = roof / 2; // the group sits on the card; the roof rises above it
    mesh.renderOrder = 5;
    const halo = new THREE.Mesh(
      new THREE.PlaneGeometry(PW + 140, PH + 140),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: {
          uSize: { value: new THREE.Vector2(PW + 140, PH + 140) },
          uBox: { value: new THREE.Vector2(w - 10, h - 10) },
          uRadius: { value: radius },
          ...houseU,
          uSoft: { value: 30 },
          uAmt: { value: opts.dark ? 0.3 : 0.16 },
          uColor: { value: new THREE.Color(opts.dark ? 0x000814 : 0x14285a) },
          uFade: { value: 0 },
        },
        vertexShader: glassVert,
        fragmentShader: haloFrag,
      }),
    );
    halo.renderOrder = 4;
    const g = new THREE.Group();
    g.add(halo);
    g.add(mesh);
    halo.position.set(0, roof / 2 - 12, -6);
    glass.add(g);
    items.push({
      kind: "pane",
      base: input.place,
      obj: g,
      el: input.el,
      mat,
      halo,
      size: new THREE.Vector2(w, h),
      phase: i * 1.7 + 0.4,
      period: 19 + i * 3.1,
      amp: 9 + (i % 2) * 4,
      born: 0,
      delay: 0.35 + i * 0.12,
    });
  }

  function addBrick(b: BrickInput, i: number) {
    const geo = brickGeometry(b.cols, b.rows, b.unit);
    const mat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(b.color),
      roughness: 0.3,
      metalness: 0,
      ior: 1.46,
      specularIntensity: 0.9,
      transparent: true,
      opacity: 0,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.add(studAO(b.cols, b.rows, b.unit));
    const g = new THREE.Group();
    g.add(mesh);
    scene.add(g);
    items.push({
      kind: "brick",
      base: b.place,
      obj: g,
      phase: i * 2.3 + 1.1,
      period: 16 + i * 2.7,
      amp: 12 + (i % 3) * 4,
      spin: new THREE.Vector3(...b.spin),
      born: 0,
      delay: 0.2 + i * 0.09,
    });
  }

  function setPanes(panes: PaneInput[]) {
    panes.forEach(addPane);
  }
  function setBricks(bricks: BrickInput[]) {
    bricks.forEach(addBrick);
  }

  /** Re-place everything after a resize: new places in the same order. */
  function relayout(width: number, height: number, panes: Place[], bricks: Place[]) {
    W = width;
    H = height;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap()));
    renderer.setSize(W, H, false);
    placeCamera();
    sizeRT();
    fitSky();
    fitMist();
    fitShadow();
    let pi = 0;
    let bi = 0;
    for (const it of items) {
      if (it.kind === "pane" && panes[pi]) it.base = panes[pi++];
      else if (it.kind === "brick" && bricks[bi]) it.base = bricks[bi++];
    }
  }

  function setPointer(x: number, y: number, inside: boolean) {
    pointer.tx = (x / W) * 2 - 1;
    pointer.ty = (y / H) * 2 - 1;
    pointer.sx = x;
    pointer.sy = y;
    pointer.tactive = inside ? 1 : 0;
  }
  function setScroll(y: number) {
    scrollY = y;
  }

  const v = new THREE.Vector3();
  const ease = (x: number) => 1 - Math.pow(1 - Math.min(Math.max(x, 0), 1), 3);
  let raf = 0;
  let running = false;
  let last = performance.now();

  function frame(now: number) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    const t = reducedMotion ? 0 : (now - start) / 1000;
    const secs = (now - start) / 1000;
    const k = reducedMotion ? 1 : 1 - Math.exp(-dt * 3);
    pointer.x += (pointer.tx - pointer.x) * k;
    pointer.y += (pointer.ty - pointer.y) * k;
    pointer.active += (pointer.tactive - pointer.active) * k;
    const px = reducedMotion ? 0 : pointer.x * pointer.active;
    const py = reducedMotion ? 0 : pointer.y * pointer.active;
    const sc = reducedMotion ? 0 : scrollY;

    const kk = (dist() - SKY_Z) / dist();
    sky.position.x = -px * 10 * kk * 0.4;
    sky.position.y = skyBaseY - sc * SKY_PARALLAX * kk + py * 8 * kk * 0.4;

    for (const it of items) {
      const life = reducedMotion ? 1 : ease((secs - it.delay) / 1.1);
      const depth = 1 + it.base.z / 260; // nearer things move more
      const dx = Math.sin((t / it.period) * Math.PI * 2 + it.phase) * it.amp * 0.6 - px * 14 * depth;
      const dy = Math.sin((t / (it.period * 1.27)) * Math.PI * 2 + it.phase * 1.3) * it.amp + py * 10 * depth;
      const lift = (1 - life) * 36 - sc * (it.base.z / 900);
      toWorld({ ...it.base, sx: it.base.sx + dx, sy: it.base.sy + dy + lift }, v);
      it.obj.position.copy(v);
      if (it.kind === "pane" && it.mat && it.el && it.size) {
        const sway = Math.sin((t / (it.period * 0.9)) * Math.PI * 2 + it.phase) * 0.018;
        it.obj.rotation.set(it.base.rx + py * 0.05, it.base.ry - px * 0.07, it.base.rz + sway);
        const u = it.mat.uniforms;
        u.uFade.value = life;
        (it.halo!.material as THREE.ShaderMaterial).uniforms.uFade.value = life;
        // light comes from the pointer when it is on the hero, else from the sun, upper left
        const cx = it.base.sx + dx;
        const cy = it.base.sy + dy + lift;
        let lx = -0.72;
        let ly = 0.7;
        if (pointer.active > 0.01 && pointer.sx >= 0) {
          const ax = pointer.sx - cx;
          const ay = cy - pointer.sy;
          const len = Math.hypot(ax, ay) || 1;
          lx = lx * (1 - pointer.active) + (ax / len) * pointer.active;
          ly = ly * (1 - pointer.active) + (ay / len) * pointer.active;
        }
        const c = Math.cos(-it.obj.rotation.z);
        const s = Math.sin(-it.obj.rotation.z);
        const l = u.uLight.value as THREE.Vector2;
        l.set(lx * c - ly * s, lx * s + ly * c).normalize();
        (u.uHot.value as THREE.Vector2).set(pointer.sx - cx, cy - pointer.sy);
        u.uHotAmt.value = pointer.active;
        const r = it.obj.rotation;
        const sx = it.base.sx + dx;
        const sy = it.base.sy + dy + lift;
        // the HTML sits on the same plane, by the same projection
        const zz = it.base.z;
        const kz = (dist() - zz) / dist();
        it.el.style.transform =
          `translate3d(${((sx - W / 2) * kz).toFixed(2)}px, ${((sy - H / 2) * kz).toFixed(2)}px, ${zz.toFixed(2)}px) ` +
          `rotateX(${(-r.x).toFixed(4)}rad) rotateY(${r.y.toFixed(4)}rad) rotateZ(${(-r.z).toFixed(4)}rad)`;
        it.el.style.opacity = String(life);
      } else if (it.kind === "brick" && it.spin) {
        const m = it.obj.children[0] as THREE.Mesh;
        const mat = m.material as THREE.MeshPhysicalMaterial;
        mat.opacity = life;
        m.children[0]?.children.forEach((c) => (((c as THREE.Mesh).material as THREE.ShaderMaterial).uniforms.uO.value = 0.5 * life));
        const wantT = life >= 1;
        if (mat.transparent === wantT) {
          mat.transparent = !wantT;
          mat.needsUpdate = true;
        }
        it.obj.rotation.set(
          Math.sin(t * it.spin.x + it.phase) * 0.35 + py * 0.12,
          t * it.spin.y + px * 0.18,
          Math.sin(t * it.spin.z + it.phase * 0.7) * 0.22,
        );
        it.obj.scale.setScalar(0.9 + 0.1 * life);
      }
    }

    renderer.shadowMap.needsUpdate = true;
    glass.visible = false;
    renderer.setRenderTarget(rt);
    renderer.render(scene, camera);
    glass.visible = true;
    renderer.setRenderTarget(null);
    renderer.render(scene, camera);
  }

  function loop(now: number) {
    frame(now);
    if (running) raf = requestAnimationFrame(loop);
  }

  return {
    setPanes,
    setBricks,
    relayout,
    setPointer,
    setScroll,
    isReady: () => ready.sky,
    renderOnce: () => frame(performance.now()),
    start() {
      if (running) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(loop);
    },
    stop() {
      running = false;
      cancelAnimationFrame(raf);
    },
    dispose() {
      running = false;
      cancelAnimationFrame(raf);
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        const mat = m.material as THREE.Material | undefined;
        if (mat) mat.dispose();
      });
      skyMat.map?.dispose();
      envRT.dispose();
      pmrem.dispose();
      rt.dispose();
      renderer.dispose();
    },
  };
}

export type HeroScene = ReturnType<typeof createHeroScene>;
