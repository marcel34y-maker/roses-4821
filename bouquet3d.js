/* =========================================================
   3D bouquet: procedural roses, spin / zoom, tap a rose.
   ========================================================= */
import * as THREE from "./vendor/three.js";
import { OrbitControls, mergeGeometries } from "./vendor/three.js";

const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const easeOutBack = (x) => { const c = 1.6; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const easeOutCubic = (x) => 1 - Math.pow(1 - x, 3);

export const ROSE_COLORS = {
  red:   { petal: "#a50d26", sheen: "#ff6f86" },
  pink:  { petal: "#f290b0", sheen: "#ffe0ea" },
  white: { petal: "#fbf4ea", sheen: "#ffffff" },
  sunflower: { petal: "#f5b301", sheen: "#fff1b8" },
  lily: { petal: "#f6b3c9", sheen: "#ffffff" },
  tigerlily: { petal: "#f27a2e", sheen: "#ffd2b0" },
  goldlily:  { petal: "#f8cf52", sheen: "#fff3c4" },
  peach:    { petal: "#f7ae86", sheen: "#ffe4d4" },
  lavender: { petal: "#c3a1dc", sheen: "#f1e6ff" },
  coral:    { petal: "#ef7a66", sheen: "#ffd6cc" },
  yellow:   { petal: "#f6d25e", sheen: "#fff4c8" },
  burgundy: { petal: "#4e0614", sheen: "#8a2a3c" },
  cardinal: { petal: "#9c0018", sheen: "#d8384c" },
  navy:     { petal: "#0f2a78", sheen: "#4f6fc8" },
  orange:   { petal: "#e8631a", sheen: "#ffb07a" },
  tulippink:   { petal: "#f27aa2" },
  hydrangeapink:   { petal: "#f4b3cc" },
  peonypink:  { petal: "#f5aec4" },
  poinsettia:      { petal: "#c40d24" },
  poinsettiawhite: { petal: "#f6f0e2" },
  peonycoral: { petal: "#f6998a" },
  peonywhite: { petal: "#fbf2ee" },
  peonyblush: { petal: "#f9d3dc" },
  hydrangeapurple: { petal: "#b99be0" },
  hydrangeablue:   { petal: "#9db4ea" },
  tulippurple: { petal: "#9a5cc4" },
  tulipwhite:  { petal: "#fbf6ee" },
  tulipcoral:  { petal: "#f47c5c" },
  tulipyellow: { petal: "#f6cd45" },
  tulipred:    { petal: "#cf1426" },
  gardenia: { petal: "#fbf5e4", sheen: "#ffffff" },
};
// lily varieties: same flower shape, different coloring
const LILY_TINTS = {
  lily:      (t, c) => c.setRGB(1, lerp(0.8, 1, t), lerp(0.86, 1, t)),        // pink stargazer
  tigerlily: (t, c) => c.setRGB(1, lerp(0.3, 0.4, t), lerp(0.02, 0.06, t)),   // orange with dark freckles
  goldlily:  (t, c) => c.setRGB(1, lerp(0.74, 0.82, t), lerp(0.08, 0.16, t)),   // golden yellow
};
const isLilyKind = (c) => c in LILY_TINTS;
const TULIP_COLORS = { tulippink: "#f27aa2", tulippurple: "#9a5cc4", tulipwhite: "#fbf6ee", tulipcoral: "#f47c5c", tulipyellow: "#f6cd45", tulipred: "#cf1426" };
const isTulip = (c) => c in TULIP_COLORS;
const HYDRANGEA_COLORS = { hydrangeapink: ["#f4b3cc", "#eea0bf", "#f8c8d9", "#e9b2d6"], hydrangeapurple: ["#b99be0", "#a98ad6", "#c9b0ea", "#9f8fd8"], hydrangeablue: ["#9db4ea", "#8aa4e2", "#b4c6f0", "#a29be0"] };
const isHydrangea = (c) => c in HYDRANGEA_COLORS;
const PEONY_COLORS = { peonypink: "#f5aec4", peonycoral: "#f6998a", peonywhite: "#fbf2ee", peonyblush: "#f9d3dc" };
const isPeony = (c) => c in PEONY_COLORS;
// poinsettia (noche buena): layered star of bracts, tiny yellow center, green leaves under
const POINSETTIA_COLORS = { poinsettia: "#c40d24", poinsettiawhite: "#f6f0e2" };
const isPoinsettia = (c) => c in POINSETTIA_COLORS;
const POIN_RINGS = [
  { n: 7, s: 1.0,  open: 1.38, closed: 0.3, off: 0 },
  { n: 6, s: 0.74, open: 1.12, closed: 0.2, off: 26 },
  { n: 5, s: 0.48, open: 0.8,  closed: 0.1, off: 12 },
];
const POIN_BRACTS = POIN_RINGS.reduce((a, r) => a + r.n, 0);
const POIN_CENTER = 7, POIN_LEAVES = 5;
const PEONY_RINGS = [
  { n: 9,  s: 1.0,  open: 0.95, closed: 0.25, r0: 0.14 },
  { n: 11, s: 0.86, open: 0.6,  closed: 0.12, r0: 0.1 },
  { n: 13, s: 0.7,  open: 0.32, closed: 0.04, r0: 0.06 },
  { n: 14, s: 0.5,  open: 0.12, closed: -0.02, r0: 0.03 },
];
const PEONY_PETALS = PEONY_RINGS.reduce((a, r) => a + r.n, 0);
const FLORETS = 64;
const NOT_ROSES = ["sunflower", "gardenia", ...Object.keys(POINSETTIA_COLORS), ...Object.keys(LILY_TINTS), ...Object.keys(TULIP_COLORS), ...Object.keys(HYDRANGEA_COLORS), ...Object.keys(PEONY_COLORS)];
const isRose = (c) => !NOT_ROSES.includes(c);
const GARDENIA_RINGS = [
  { n: 6, tilt: 1.4,  s: 1.0,  off: 0 },
  { n: 6, tilt: 1.08, s: 0.86, off: 30 },
  { n: 5, tilt: 0.66, s: 0.64, off: 12 },
  { n: 3, tilt: 0.28, s: 0.44, off: 50 },
];
const GARDENIA_PETALS = GARDENIA_RINGS.reduce((a, r) => a + r.n, 0);
const SUN_RAYS = 34, SUN_SEEDS = 80;

const PETALS = 24;
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
const GOLDEN = Math.PI * (3 - Math.sqrt(5));

/* ---------- geometry ---------- */

// One rose petal. t = 0 (tight center) .. 1 (open outer petal).
function petalGeometry(t) {
  const H = lerp(0.55, 1.0, t);
  const W = lerp(0.55, 1.05, t);
  const Rc = lerp(0.12, 0.42, t);
  const lean = lerp(0.02, 0.5, Math.pow(t, 1.6));
  const curl = lerp(0, 0.22, t * t);
  const drop = t * 0.18;
  const cols = 9, rows = 12;
  const pos = [], col = [], idx = [];
  for (let r = 0; r < rows; r++) {
    const v = r / (rows - 1);
    for (let c = 0; c < cols; c++) {
      const u = (c / (cols - 1)) * 2 - 1;
      const vv = v * (1 - 0.22 * u * u);                        // rounded tip
      const wv = W * Math.sin(Math.PI * (0.18 + 0.72 * vv));    // half-width at this height
      const theta = u * Math.min(wv / Rc, 2.3);                 // wrap around the center
      const radial = Rc + lean * Math.pow(vv, 1.6) * H + curl * Math.pow(Math.max(0, vv - 0.55), 2) * H * 4;
      const y = vv * H * (1 - 0.25 * lean * vv) - drop;
      pos.push(radial * Math.sin(theta), y, radial * Math.cos(theta));
      const shade = 0.74 + 0.26 * Math.pow(vv, 0.7) + 0.03 * Math.abs(u);
      col.push(shade, shade, shade);
    }
  }
  for (let r = 0; r < rows - 1; r++)
    for (let c = 0; c < cols - 1; c++) {
      const a = r * cols + c, b = a + 1, d = a + cols, e = d + 1;
      idx.push(a, d, b, b, d, e);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// A leaf (points up +Y), folded along the midrib.
function leafGeometry(len = 1, width = 0.36, fold = 0.12, bend = 0.18) {
  const cols = 7, rows = 10, pos = [], col = [], idx = [];
  for (let r = 0; r < rows; r++) {
    const v = r / (rows - 1);
    for (let c = 0; c < cols; c++) {
      const u = (c / (cols - 1)) * 2 - 1;
      const w = width * Math.sin(Math.PI * Math.pow(v, 0.8)) * (v < 0.05 ? 0.3 : 1);
      const x = u * w;
      const y = v * len;
      const z = -Math.abs(u) * fold * w + bend * v * v;
      pos.push(x, y, z);
      const s = 0.75 + 0.25 * v - 0.1 * Math.abs(u);
      col.push(s, s, s);
    }
  }
  for (let r = 0; r < rows - 1; r++)
    for (let c = 0; c < cols - 1; c++) {
      const a = r * cols + c, b = a + 1, d = a + cols, e = d + 1;
      idx.push(a, d, b, b, d, e);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Wrapping paper: a flared cone, low at the front, wavy top edge.
function paperGeometry(frontDrop, wave, phase, rTop) {
  const segT = 64, segS = 14, pos = [], uv = [], idx = [];
  const yb = -2.8;
  for (let i = 0; i <= segT; i++) {
    const th = (i / segT) * Math.PI * 2;
    const front = Math.pow(Math.max(0, Math.cos(th - Math.PI / 2 + phase)), 2);   // +z faces camera
    const topY = 0.3 + wave * Math.sin(th * 5 + phase * 3) - frontDrop * front;
    for (let j = 0; j <= segS; j++) {
      const s = j / segS;
      const y = lerp(yb, topY, s);
      const r = lerp(0.2, rTop, s) * (1 + 0.14 * Math.pow(s, 5)) + 0.015 * Math.sin(th * 23 + s * 9);
      pos.push(Math.cos(th) * r, y, Math.sin(th) * r);
      uv.push(i / segT, s);
    }
  }
  for (let i = 0; i < segT; i++)
    for (let j = 0; j < segS; j++) {
      const a = i * (segS + 1) + j, b = a + 1, c = a + segS + 1, d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Lily petal (tepal): long, pointed, curls back at the tip, white with a pink stripe and speckles.
function tepalGeometry(inner) {
  const L = inner ? 1.05 : 1.12, W = inner ? 0.3 : 0.22;
  const cols = 11, rows = 18, pos = [], col = [], idx = [];
  const white = [1, 0.97, 0.97], pink = [0.95, 0.45, 0.64], deep = [0.78, 0.2, 0.45], lime = [0.86, 0.92, 0.62];
  const mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
  const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  for (let r = 0; r < rows; r++) {
    const v = r / (rows - 1);
    for (let c = 0; c < cols; c++) {
      const u = (c / (cols - 1)) * 2 - 1;
      const w = W * Math.sin(Math.PI * Math.pow(v, 0.68)) * (v < 0.04 ? 0.5 : 1);
      const x = u * w;
      const y = v * L;
      let z = -u * u * w * 0.35;                                  // cupped across
      z += 0.9 * Math.pow(Math.max(0, v - 0.45), 2) * 2.2;          // tip curls back
      z += 0.025 * Math.sin(v * 22 + c) * Math.abs(u);              // wavy edges
      pos.push(x, y, z);
      const stripe = Math.pow(1 - Math.abs(u), 1.4) * smooth(0.04, 0.3, v) * (1 - 0.55 * smooth(0.7, 1, v));
      let cc = mix(white, pink, stripe * 0.95);
      if (v < 0.14) cc = mix(cc, lime, 1 - v / 0.14);
      const speck = Math.abs(Math.sin(r * 12.9898 + c * 78.233) * 43758.5453) % 1;
      if (speck < 0.09 && v > 0.15 && v < 0.62 && Math.abs(u) < 0.75) cc = deep;
      col.push(...cc);
    }
  }
  for (let r = 0; r < rows - 1; r++)
    for (let c = 0; c < cols - 1; c++) {
      const a = r * cols + c, b = a + 1, d = a + cols, e = d + 1;
      idx.push(a, d, b, b, d, e);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Lily center: 6 stamens with rusty anthers + a pistil, merged into one piece.
function stamenGeometry() {
  const parts = [];
  const paint = (geo, hex) => {
    const c = new THREE.Color(hex), n = geo.attributes.position.count, arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
    geo.setAttribute("color", new THREE.BufferAttribute(arr, 3));
    geo.deleteAttribute("uv");
    return geo;
  };
  for (let i = 0; i < 7; i++) {
    const pistil = i === 6;
    const a = (i / 6) * Math.PI * 2;
    const spread = pistil ? 0.05 : 0.32;
    const tip = new THREE.Vector3(Math.cos(a) * spread, pistil ? 0.85 : 0.72, Math.sin(a) * spread);
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(tip.x * 0.3, tip.y * 0.6, tip.z * 0.3), tip);
    parts.push(paint(new THREE.TubeGeometry(curve, 8, pistil ? 0.022 : 0.014, 4, false), "#dfe9b8"));
    const head = new THREE.SphereGeometry(1, 8, 6);
    head.scale(pistil ? 0.045 : 0.025, pistil ? 0.04 : 0.025, pistil ? 0.045 : 0.075);
    head.lookAt(new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)));
    head.translate(tip.x, tip.y, tip.z);
    parts.push(paint(head, pistil ? "#cfe0a0" : "#8a3510"));
  }
  return mergeGeometries(parts);
}

// Closed lily bud: a long green spindle that blushes at the tip.
function budGeometry() {
  const pts = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    pts.push(new THREE.Vector2(0.13 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.8)), 0.9) + 0.012, t));
  }
  const g = new THREE.LatheGeometry(pts, 12);
  const n = g.attributes.position.count, arr = new Float32Array(n * 3);
  const base = new THREE.Color("#9cc46a"), mid = new THREE.Color("#d4e7a4"), tip = new THREE.Color("#f3e9e2"), c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const t = g.attributes.position.getY(i);
    c.copy(base).lerp(mid, clamp01(t * 1.6)).lerp(tip, clamp01((t - 0.65) / 0.35) * 0.7);
    arr.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(arr, 3));
  return g;
}

// Gardenia petal: broad, rounded, waxy, with a little pinwheel twist.
function gardeniaPetalGeometry() {
  const L = 0.62, W = 0.3, cols = 9, rows = 12, pos = [], col = [], idx = [];
  for (let r = 0; r < rows; r++) {
    const v = r / (rows - 1);
    for (let c = 0; c < cols; c++) {
      const u = (c / (cols - 1)) * 2 - 1;
      const vv = v * (1 - 0.28 * u * u);
      const w = W * Math.sin(Math.PI * (0.12 + 0.72 * vv));
      const x = u * w, y = vv * L;
      let z = -u * u * w * 0.28;                       // gently cupped
      z += u * w * vv * 0.35;                          // pinwheel twist
      z += 0.5 * Math.pow(Math.max(0, vv - 0.6), 2);   // tip relaxes back
      pos.push(x, y, z);
      const cream = clamp01(1 - vv / 0.35);
      col.push(1, 0.985 - 0.04 * cream, 0.95 - 0.16 * cream);
    }
  }
  for (let r = 0; r < rows - 1; r++)
    for (let c = 0; c < cols - 1; c++) {
      const a = r * cols + c, b = a + 1, d = a + cols, e = d + 1;
      idx.push(a, d, b, b, d, e);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Tulip petal: a deep spoon shape; six of them make the cup.
function tulipPetalGeometry() {
  const L = 0.95, W = 0.36, cols = 11, rows = 14, pos = [], col = [], idx = [];
  for (let r = 0; r < rows; r++) {
    const v = r / (rows - 1);
    for (let c = 0; c < cols; c++) {
      const u = (c / (cols - 1)) * 2 - 1;
      const vv = v * (1 - 0.2 * u * u);
      const w = W * Math.sin(Math.PI * (0.12 + 0.76 * vv));
      const x = u * w, y = vv * L;
      const z = -u * u * w * 0.8 + 0.14 * vv * vv;          // deep cup, lip opens slightly
      pos.push(x, y, z);
      const base = clamp01(1 - vv / 0.16);
      const vein = 0.94 + 0.06 * Math.abs(u);
      col.push(vein - 0.12 * base, vein - 0.04 * base, vein - 0.4 * base);
    }
  }
  for (let r = 0; r < rows - 1; r++)
    for (let c = 0; c < cols - 1; c++) {
      const a = r * cols + c, b = a + 1, d = a + cols, e = d + 1;
      idx.push(a, d, b, b, d, e);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Peony petal: broad, round, cupped inward, with ruffled edges.
function peonyPetalGeometry() {
  const L = 0.9, W = 0.48, cols = 13, rows = 14, pos = [], col = [], idx = [];
  for (let r = 0; r < rows; r++) {
    const v = r / (rows - 1);
    for (let c = 0; c < cols; c++) {
      const u = (c / (cols - 1)) * 2 - 1;
      const vv = v * (1 - 0.28 * u * u) * (1 - 0.025 * Math.sin(u * 7));   // softly ruffled top edge
      const w = W * Math.sin(Math.PI * (0.12 + 0.78 * vv));
      const x = u * w, y = vv * L;
      let z = -u * u * w * 0.6;                                       // cupped
      z -= 0.24 * vv * vv;                                            // tips curl inward = round globe
      z += 0.025 * Math.sin(u * 6 + v * 4) * vv * vv;                 // gentle crinkles
      pos.push(x, y, z);
      const sh = 0.8 + 0.2 * Math.pow(vv, 0.6);
      col.push(sh, sh, sh);
    }
  }
  for (let r = 0; r < rows - 1; r++)
    for (let c = 0; c < cols - 1; c++) {
      const a = r * cols + c, b = a + 1, d = a + cols, e = d + 1;
      idx.push(a, d, b, b, d, e);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// One little hydrangea floret: four rounded petals around a tiny center, facing +Y.
function floretGeometry() {
  const parts = [];
  const paint = (geo, v) => {
    geo.deleteAttribute("uv");
    const n = geo.attributes.position.count, arr = new Float32Array(n * 3).fill(v);
    geo.setAttribute("color", new THREE.BufferAttribute(arr, 3));
    return geo;
  };
  for (let i = 0; i < 4; i++) {
    const p = new THREE.CircleGeometry(1, 12);
    p.scale(0.36, 0.5, 1);
    p.translate(0, 0.46, 0);
    p.rotateX(-Math.PI / 2 + 0.22);          // lie flat, tipped up a little
    p.rotateY((i * Math.PI) / 2 + 0.4);
    parts.push(paint(p, 1));
  }
  const c = new THREE.SphereGeometry(0.1, 6, 4);
  c.translate(0, 0.06, 0);
  parts.push(paint(c, 0.78));
  return mergeGeometries(parts);
}

// Silver-dollar eucalyptus: a round, slightly cupped leaf.
function roundLeafGeometry() {
  const g = leafGeometry(0.42, 0.24, 0.05, 0.05);
  return g;
}

function heartGeometry() {
  const s = new THREE.Shape();
  s.moveTo(0, -0.35);
  s.bezierCurveTo(-0.1, -0.22, -0.5, -0.05, -0.5, 0.18);
  s.bezierCurveTo(-0.5, 0.4, -0.22, 0.48, 0, 0.28);
  s.bezierCurveTo(0.22, 0.48, 0.5, 0.4, 0.5, 0.18);
  s.bezierCurveTo(0.5, -0.05, 0.1, -0.22, 0, -0.35);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3, curveSegments: 16 });
  g.center();
  return g;
}

// Shared across all bouquets
const SHARED = {
  petals: Array.from({ length: PETALS }, (_, i) => petalGeometry(i / (PETALS - 1))),
  sepal: leafGeometry(0.55, 0.09, 0.05, 0.25),
  leaf: leafGeometry(1, 0.36, 0.12, 0.2),
  floatPetal: petalGeometry(0.85),
  heart: heartGeometry(),
  bud: new THREE.SphereGeometry(1, 8, 6),
  ray: leafGeometry(0.62, 0.12, 0.05, 0.06),
  disk: new THREE.SphereGeometry(1, 28, 14),
  seed: new THREE.IcosahedronGeometry(1, 0),
  tepalOuter: tepalGeometry(false),
  tepalInner: tepalGeometry(true),
  stamens: stamenGeometry(),
  lilyBud: budGeometry(),
  dollar: roundLeafGeometry(),
  willow: leafGeometry(1.25, 0.12, 0.05, 0.3),
  gardeniaPetal: gardeniaPetalGeometry(),
  tulipPetal: tulipPetalGeometry(),
  floret: floretGeometry(),
  peonyPetal: peonyPetalGeometry(),
  bract: leafGeometry(0.85, 0.27, 0.07, 0.06),
  drop: new THREE.SphereGeometry(1, 10, 8),
  spark: new THREE.OctahedronGeometry(1, 0),
  glossy: leafGeometry(0.85, 0.3, 0.14, 0.1),
};

/* ---------- the scene ---------- */

export class Bouquet3D {
  constructor(container, opts = {}) {
    this.container = container;
    this.still = !!opts.still;          // still = only used to take pictures for the gallery
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: this.still });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
    this.camera.position.set(0, 4.6, 10.2);

    const hemi = new THREE.HemisphereLight(0xfff6f0, 0x8a6a64, 1.6);
    const key = new THREE.DirectionalLight(0xfff0e0, 2.1);
    key.position.set(3, 6, 5);
    const rim = new THREE.DirectionalLight(0xffc6d2, 1.1);
    rim.position.set(-5, 2, -4);
    const fill = new THREE.DirectionalLight(0xffffff, 0.5);
    fill.position.set(-2, -1, 6);
    this.scene.add(hemi, key, rim, fill);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(0, 0.0, 0);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.enablePan = false;
    this.controls.minDistance = 7;
    this.controls.maxDistance = 15;
    this.controls.minPolarAngle = 0.35;
    this.controls.maxPolarAngle = 1.4;
    this.controls.rotateSpeed = 0.7;
    this.controls.autoRotate = true;
    this.controls.autoRotateSpeed = 0.9;
    this.controls.update();
    let resume;
    this.controls.addEventListener("start", () => { this.controls.autoRotate = false; clearTimeout(resume); this.onInteract?.(); });
    this.controls.addEventListener("end", () => { resume = setTimeout(() => (this.controls.autoRotate = true), 5000); });

    this.raycaster = new THREE.Raycaster();
    this.effects = [];
    this.pick = null;
    this.released = [];
    this.clock = { last: performance.now(), getElapsedTime: () => performance.now() / 1000, getDelta() { const n = performance.now(); const d = (n - this.last) / 1000; this.last = n; return d; } };
    this.group = null;

    // tap detection (ignore drags)
    const el = this.renderer.domElement;
    let down = null;
    el.addEventListener("pointerdown", (e) => (down = { x: e.clientX, y: e.clientY, t: performance.now() }));
    el.addEventListener("pointerup", (e) => {
      if (!down) return;
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      if (moved < 8 && performance.now() - down.t < 500) this.tap(e);
      down = null;
    });

    if (this.still) {
      this.controls.autoRotate = false;
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      return;
    }
    new ResizeObserver(() => this.resize()).observe(container);
    window.__bouquet = this; // handy for debugging in the browser console
    this.resize();
    this.renderer.setAnimationLoop(() => this.frame());
  }

  // render one bouquet, fully bloomed, and return it as an image
  snapshot(plan, width, height) {
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.build(plan, plan.r, false);
    this.frame();
    const url = this.renderer.domElement.toDataURL("image/png");
    this.clear();
    return url;
  }

  resize() {
    const w = this.container.clientWidth, h = this.container.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  /* Build a bouquet from a plan: { roses:[{color}], wrap, ribbon, filler, seed } */
  build(plan, r, animate) {
    this.clear();
    const g = new THREE.Group();
    this.group = g;
    this.scene.add(g);
    this.start = this.clock.getElapsedTime();
    this.animate = animate;
    this.pick = null;
    this.released = [];

    /* rose head placement on a dome */
    const n = plan.roses.length;
    const vase = !!plan.vase;
    this.vase = vase;
    this.baseScale = vase ? 0.8 : 1;
    this.baseY = vase ? -0.55 : 0;
    const center = vase ? new THREE.Vector3(0, 1.45, 0) : new THREE.Vector3(0, 0.2, 0);
    const R = 1.8, cap = 1 - Math.cos(THREE.MathUtils.degToRad(vase ? 100 : 84));
    const stretchY = vase ? 0.9 : 1;
    const conv = vase ? new THREE.Vector3(0, -0.1, 0) : new THREE.Vector3(0, -2.0, 0);
    const up = new THREE.Vector3(0, 1, 0);
    const startPhi = r() * Math.PI * 2;
    this.roses = plan.roses.map((ro, k) => {
      const z = 1 - ((k + 0.5) / n) * cap;
      const ring = Math.sqrt(1 - z * z);
      const phi = startPhi + k * GOLDEN;
      const dir = new THREE.Vector3(ring * Math.cos(phi), z, ring * Math.sin(phi));
      const pos = center.clone().addScaledVector(dir, R + lerp(-0.12, 0.12, r()) + (vase ? (plan.roseFocus ? (isLilyKind(ro.color) ? -0.05 : 0.1) : isLilyKind(ro.color) || ro.color === "gardenia" ? 0.35 : isTulip(ro.color) ? 0.2 : isHydrangea(ro.color) ? 0.3 : isPeony(ro.color) ? 0.2 : isPoinsettia(ro.color) ? 0.25 : -0.1) : 0));
      pos.y = center.y + (pos.y - center.y) * stretchY;
      pos.x += lerp(-0.08, 0.08, r()); pos.z += lerp(-0.08, 0.08, r());
      const axis = pos.clone().sub(conv).normalize().lerp(dir, 0.6).normalize();
      const q = new THREE.Quaternion().setFromUnitVectors(up, axis)
        .multiply(new THREE.Quaternion().setFromAxisAngle(up, r() * Math.PI * 2));
      return {
        color: ro.color, pos, axis, q,
        scale: plan.roseFocus ? lerp(0.47, 0.55, r()) * (isLilyKind(ro.color) ? 1.3 : 1.28) : lerp(0.47, 0.55, r()) * (ro.color === "sunflower" ? 1.3 : isLilyKind(ro.color) ? 1.75 : ro.color === "gardenia" ? 1.95 : isTulip(ro.color) ? 1.3 : isHydrangea(ro.color) ? (vase ? 1.7 : 1.3) : isPeony(ro.color) ? 1.55 : isPoinsettia(ro.color) ? 1.35 : (plan.vase && !plan.roses.some((x) => isLilyKind(x.color)) ? 1.18 : 1)),
        tint: lerp(0, 1, r()),
        phase: r() * Math.PI * 2,
        delay: animate ? 0.25 + k * 0.07 + r() * 0.15 : -10,
        pop: 0, popT: -10,
      };
    });

    /* petals: one instanced mesh per petal ring, one instance per rose */
    this.petalMat = new THREE.MeshPhysicalMaterial({
      vertexColors: true, side: THREE.DoubleSide, roughness: 0.55,
      ...(this.roses.some((x) => ["navy", "cardinal", "burgundy"].includes(x.color))
        ? { sheen: 0.25, sheenRoughness: 0.5, sheenColor: new THREE.Color("#ffffff") }       // deep colors stay deep
        : { sheen: 1, sheenRoughness: 0.45, sheenColor: new THREE.Color("#ffd9e2") }),
    });
    const tint = new THREE.Color();
    this.petalMeshes = SHARED.petals.map((geo) => {
      const m = new THREE.InstancedMesh(geo, this.petalMat, n);
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      this.roses.forEach((ro, k) => m.setColorAt(k, tint.set(ROSE_COLORS[ro.color].petal)));
      m.frustumCulled = false;
      g.add(m);
      return m;
    });
    this.petalAngles = SHARED.petals.map((_, i) => i * GOLDEN * 1.0 + (i % 2) * 0.3);

    /* sepals (5 little green leaves under each head) */
    this.green = new THREE.MeshStandardMaterial({ vertexColors: true, color: "#5a8f4f", roughness: 0.7, side: THREE.DoubleSide });
    this.sepals = new THREE.InstancedMesh(SHARED.sepal, this.green, n * 5);
    this.sepals.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.sepals.frustumCulled = false;
    g.add(this.sepals);

    /* sunflowers (only built when the bouquet has some) */
    this.sun = null;
    if (this.roses.some((ro) => ro.color === "sunflower")) {
      const rays = new THREE.InstancedMesh(SHARED.ray, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide }), n * SUN_RAYS);
      const disk = new THREE.InstancedMesh(SHARED.disk, new THREE.MeshStandardMaterial({ color: "#3a2210", roughness: 0.95 }), n);
      const calyx = new THREE.InstancedMesh(SHARED.disk, new THREE.MeshStandardMaterial({ color: "#3f6b3a", roughness: 0.8 }), n);
      const seeds = new THREE.InstancedMesh(SHARED.seed, new THREE.MeshStandardMaterial({ roughness: 0.9 }), n * SUN_SEEDS);
      [rays, disk, calyx, seeds].forEach((mesh) => { mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.frustumCulled = false; g.add(mesh); });
      const yellows = ["#f7b500", "#f5a800", "#ffc21a", "#f29c00"];
      for (let k = 0; k < n; k++) {
        for (let i = 0; i < SUN_RAYS; i++) rays.setColorAt(k * SUN_RAYS + i, tint.set(yellows[(i * 3 + k) % yellows.length]).multiplyScalar(i % 2 ? 0.92 : 1));
        for (let j = 0; j < SUN_SEEDS; j++) {
          const f = j / SUN_SEEDS;
          seeds.setColorAt(k * SUN_SEEDS + j, tint.set(f < 0.15 ? "#6b5a1e" : j % 3 ? "#2a1608" : "#5b3a18"));
        }
      }
      this.sun = { rays, disk, calyx, seeds, tilts: Array.from({ length: SUN_RAYS }, () => lerp(-0.12, 0.12, r())) };
    }

    /* lilies (only built when the bouquet has some) */
    this.lily = null;
    if (this.roses.some((ro) => isLilyKind(ro.color))) {
      const lilyMat = new THREE.MeshPhysicalMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.5, sheen: this.roses.some((x) => x.color === "lily") ? 0.6 : 0.15, sheenColor: new THREE.Color("#ffffff") });
      const outer = new THREE.InstancedMesh(SHARED.tepalOuter, lilyMat, n * 3);
      const inner = new THREE.InstancedMesh(SHARED.tepalInner, lilyMat, n * 3);
      const stamens = new THREE.InstancedMesh(SHARED.stamens, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }), n);
      [outer, inner, stamens].forEach((mesh) => { mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.frustumCulled = false; g.add(mesh); });
      this.roses.forEach((ro, k) => {
        // some lilies blush pinker, some stay nearly white
        (LILY_TINTS[ro.color] || LILY_TINTS.lily)(ro.tint, tint);
        for (let j = 0; j < 3; j++) { outer.setColorAt(k * 3 + j, tint); inner.setColorAt(k * 3 + j, tint); }
      });
      this.lily = { outer, inner, stamens };
    }

    /* gardenias (only built when the bouquet has some) */
    this.poin = null;
    if (this.roses.some((ro) => isPoinsettia(ro.color))) {
      const mk = (geo, mat, count) => { const m = new THREE.InstancedMesh(geo, mat, count); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; g.add(m); return m; };
      const bracts = mk(SHARED.bract, new THREE.MeshPhysicalMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.5, sheen: 0.3, sheenColor: new THREE.Color("#ffffff") }), n * POIN_BRACTS);
      const center = mk(SHARED.bud, new THREE.MeshStandardMaterial({ roughness: 0.5 }), n * POIN_CENTER);
      const leaves = mk(SHARED.bract, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.6 }), n * POIN_LEAVES);
      const jit = Array.from({ length: POIN_BRACTS }, () => ({ a: lerp(-8, 8, r()), t: lerp(-0.08, 0.08, r()), s: lerp(0.92, 1.08, r()) }));
      this.roses.forEach((ro, k) => {
        for (let j = 0; j < POIN_BRACTS; j++) bracts.setColorAt(k * POIN_BRACTS + j, tint.set(POINSETTIA_COLORS[ro.color] || "#c40d24").multiplyScalar(j >= POIN_BRACTS - 5 ? 0.9 : lerp(0.95, 1.05, r())));
        for (let j = 0; j < POIN_CENTER; j++) center.setColorAt(k * POIN_CENTER + j, tint.set(j % 3 ? "#e0c53a" : "#7fa84a"));
        for (let j = 0; j < POIN_LEAVES; j++) leaves.setColorAt(k * POIN_LEAVES + j, tint.set(j % 2 ? "#2f5a33" : "#3b6b3c"));
      });
      this.poin = { bracts, center, leaves, jit };
    }

    this.peony = null;
    if (this.roses.some((ro) => isPeony(ro.color))) {
      const petals = new THREE.InstancedMesh(SHARED.peonyPetal, new THREE.MeshPhysicalMaterial({
        vertexColors: true, side: THREE.DoubleSide, roughness: 0.5, sheen: 0.8, sheenRoughness: 0.4, sheenColor: new THREE.Color("#ffffff"),
      }), n * PEONY_PETALS);
      petals.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      petals.frustumCulled = false;
      g.add(petals);
      const jit = Array.from({ length: PEONY_PETALS }, () => ({ a: lerp(-12, 12, r()), t: lerp(-0.08, 0.08, r()) }));
      this.roses.forEach((ro, k) => {
        for (let j = 0; j < PEONY_PETALS; j++) {
          tint.set(PEONY_COLORS[ro.color] || "#ffffff");
          if (j >= PEONY_PETALS - 27) tint.multiplyScalar(j >= PEONY_PETALS - 14 ? 0.9 : 0.96);                 // deeper toward the center
          petals.setColorAt(k * PEONY_PETALS + j, tint);
        }
      });
      this.peony = { petals, jit };
    }

    this.hyd = null;
    if (this.roses.some((ro) => isHydrangea(ro.color))) {
      const florets = new THREE.InstancedMesh(SHARED.floret, new THREE.MeshPhysicalMaterial({
        vertexColors: true, side: THREE.DoubleSide, roughness: 0.5, sheen: 0.4, sheenColor: new THREE.Color("#ffffff"),
      }), n * FLORETS);
      florets.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      florets.frustumCulled = false;
      g.add(florets);
      // where each floret sits on the dome of the flower head
      const spots = [];
      const capCos = Math.cos(THREE.MathUtils.degToRad(105));
      for (let j = 0; j < FLORETS; j++) {
        const z = 1 - ((j + 0.5) / FLORETS) * (1 - capCos);
        const rr = Math.sqrt(1 - z * z), phi = j * GOLDEN;
        const nrm = new THREE.Vector3(rr * Math.cos(phi), z, rr * Math.sin(phi));
        spots.push({ nrm, q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), nrm).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6)), s: lerp(0.24, 0.31, r()) });
      }
      this.roses.forEach((ro, k) => {
        const pal = HYDRANGEA_COLORS[ro.color];
        for (let j = 0; j < FLORETS; j++) florets.setColorAt(k * FLORETS + j, tint.set(pal ? pal[(j * 7 + k) % pal.length] : "#ffffff").multiplyScalar(lerp(0.9, 1.05, r())));
      });
      this.hyd = { florets, spots };
    }

    this.tulip = null;
    if (this.roses.some((ro) => isTulip(ro.color))) {
      const petals = new THREE.InstancedMesh(SHARED.tulipPetal, new THREE.MeshPhysicalMaterial({
        vertexColors: true, side: THREE.DoubleSide, roughness: 0.42, sheen: 0.35, sheenColor: new THREE.Color("#ffffff"), clearcoat: 0.3,
      }), n * 6);
      petals.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      petals.frustumCulled = false;
      g.add(petals);
      this.roses.forEach((ro, k) => {
        tint.set(TULIP_COLORS[ro.color] || "#ffffff").multiplyScalar(lerp(0.92, 1.04, ro.tint));
        for (let j = 0; j < 6; j++) petals.setColorAt(k * 6 + j, tint);
      });
      this.tulip = { petals };
    }

    this.gard = null;
    if (this.roses.some((ro) => ro.color === "gardenia")) {
      const petals = new THREE.InstancedMesh(SHARED.gardeniaPetal, new THREE.MeshPhysicalMaterial({
        vertexColors: true, side: THREE.DoubleSide, roughness: 0.32, emissive: new THREE.Color("#fff6e8"), emissiveIntensity: 0.14, clearcoat: 0.6, clearcoatRoughness: 0.3, sheen: 0.5, sheenColor: new THREE.Color("#ffffff"),
      }), n * GARDENIA_PETALS);
      const leaves = new THREE.InstancedMesh(SHARED.glossy, new THREE.MeshPhysicalMaterial({
        vertexColors: true, color: "#2c5a33", side: THREE.DoubleSide, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.15,
      }), n * 3);
      [petals, leaves].forEach((mesh) => { mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.frustumCulled = false; g.add(mesh); });
      this.roses.forEach((ro, k) => {
        tint.setRGB(1, lerp(0.97, 1, ro.tint), lerp(0.9, 0.98, ro.tint));
        for (let j = 0; j < GARDENIA_PETALS; j++) petals.setColorAt(k * GARDENIA_PETALS + j, tint);
      });
      this.gard = { petals, leaves };
    }

    /* stems, merged into one mesh */
    const stemFor = (pos, axis, extraTop = 0) => {
      const base = pos.clone().addScaledVector(axis, -0.12 - extraTop);
      if (vase) {
        // stems cross inside the glass, like real cut flowers
        const a = r() * Math.PI * 2, rad = lerp(0.1, 0.5, r());
        const mouth = new THREE.Vector3(Math.cos(a) * rad, -0.1, Math.sin(a) * rad);
        const shallow = plan.vase === "pedestal";
        const bottom = new THREE.Vector3(-Math.cos(a) * rad * (shallow ? 0.6 : 0.9), shallow ? -0.95 : -2.45, -Math.sin(a) * rad * (shallow ? 0.6 : 0.9));
        const mid = base.clone().lerp(mouth, 0.5).addScaledVector(axis, 0.15);
        return new THREE.TubeGeometry(new THREE.CatmullRomCurve3([base, mid, mouth, bottom]), 28, 0.04, 5, false);
      }
      const mid = base.clone().lerp(conv, 0.5).addScaledVector(axis, 0.2);
      const c2 = conv.clone().add(new THREE.Vector3(lerp(-0.08, 0.08, r()), 0, lerp(-0.08, 0.08, r())));
      const end = new THREE.Vector3(lerp(-0.22, 0.22, r()), -3.35, lerp(-0.22, 0.22, r()));
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3([base, mid, c2, end]), 24, 0.04, 5, false);
    };
    const stems = this.roses.map((ro) => stemFor(ro.pos, ro.axis));

    /* lily buds standing up out of the arrangement */
    const budCount = plan.buds || 0;
    if (budCount) {
      const buds = new THREE.InstancedMesh(SHARED.lilyBud, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }), budCount);
      const mm = new THREE.Matrix4(), qq = new THREE.Quaternion(), ss = new THREE.Vector3();
      for (let i = 0; i < budCount; i++) {
        const phi = (i / budCount) * Math.PI * 2 + lerp(-0.3, 0.3, r()), pol = THREE.MathUtils.degToRad(lerp(18, 62, r()));
        const dir = new THREE.Vector3(Math.sin(pol) * Math.cos(phi), Math.cos(pol), Math.sin(pol) * Math.sin(phi));
        const p = center.clone().add(new THREE.Vector3(dir.x * 2.2, dir.y * 2.0 + 0.2, dir.z * 2.2));
        const axis = p.clone().sub(conv).normalize().lerp(dir, 0.4).normalize();
        qq.setFromUnitVectors(up, axis);
        const sc = lerp(0.7, 0.95, r());
        mm.compose(p, qq, ss.set(sc, sc, sc));
        buds.setMatrixAt(i, mm);
        stems.push(stemFor(p, axis, -0.12));
      }
      g.add(buds);
    }
    const stemMesh = new THREE.Mesh(mergeGeometries(stems), new THREE.MeshStandardMaterial({ color: vase ? "#6f9a52" : "#3f6b3a", roughness: 0.7 }));
    stems.forEach((s) => s.dispose());
    g.add(stemMesh);

    /* leaves around the edge */
    const leafCount = vase ? 0 : 14;
    const leafMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.65, side: THREE.DoubleSide });
    const leaves = new THREE.InstancedMesh(SHARED.leaf, leafMat, leafCount);
    const greens = plan.autumn
      ? ["#c4561c", "#d9822b", "#a8321e", "#e0a132", "#8a3a1a", "#6f7f36", "#b8691f"]   // fall leaves
      : ["#4f8a47", "#5f9a55", "#3f7a3c", "#6aa35e"];
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3();
    for (let i = 0; i < leafCount; i++) {
      const phi = (i / leafCount) * Math.PI * 2 + lerp(-0.2, 0.2, r());
      const pol = THREE.MathUtils.degToRad(lerp(66, 80, r()));
      const dir = new THREE.Vector3(Math.sin(pol) * Math.cos(phi), Math.cos(pol), Math.sin(pol) * Math.sin(phi));
      const p = center.clone().addScaledVector(dir, R * 0.8);
      const out = dir.clone().add(new THREE.Vector3(0, 0.55, 0)).normalize();
      q.setFromUnitVectors(up, out).multiply(new THREE.Quaternion().setFromAxisAngle(up, r() * Math.PI));
      const sc = lerp(0.75, 1.0, r());
      m4.compose(p, q, s.set(sc, sc, sc));
      leaves.setMatrixAt(i, m4);
      leaves.setColorAt(i, tint.set(greens[i % greens.length]));
    }
    g.add(leaves);

    /* greenery mound inside the bouquet so gaps show leaves, not bare stems */
    const mound = new THREE.Mesh(
      new THREE.SphereGeometry(1, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.62),
      new THREE.MeshStandardMaterial({ color: plan.autumn ? "#3d4522" : "#2f5a2e", roughness: 0.9 })
    );
    mound.scale.set(1.75, 1.45, 1.75);
    mound.position.copy(center).add(new THREE.Vector3(0, -0.15, 0));
    if (vase) { mound.material.color.set("#5d7c6a"); mound.scale.set(1.05, 0.95, 1.05); mound.position.y -= 0.5; }
    g.add(mound);
    const fillCount = vase ? 0 : 70;
    const fill = new THREE.InstancedMesh(SHARED.leaf, leafMat, fillCount);
    for (let i = 0; i < fillCount; i++) {
      const phi = i * GOLDEN + r() * 0.4;
      const pol = Math.acos(1 - ((i + 0.5) / fillCount) * (1 - Math.cos(THREE.MathUtils.degToRad(72))));
      const dir = new THREE.Vector3(Math.sin(pol) * Math.cos(phi), Math.cos(pol), Math.sin(pol) * Math.sin(phi));
      const p = center.clone().add(new THREE.Vector3(dir.x * 1.45, dir.y * 1.25 - 0.15, dir.z * 1.45));
      q.setFromUnitVectors(up, dir.clone().add(new THREE.Vector3(lerp(-0.3, 0.3, r()), 0.2, lerp(-0.3, 0.3, r()))).normalize())
        .multiply(new THREE.Quaternion().setFromAxisAngle(up, r() * Math.PI));
      const sc = lerp(0.55, 0.8, r());
      m4.compose(p, q, s.set(sc, sc, sc));
      fill.setMatrixAt(i, m4);
      fill.setColorAt(i, tint.set(greens[(i * 7) % greens.length]).multiplyScalar(lerp(0.75, 1, r())));
    }
    g.add(fill);

    if (vase) this.addEucalyptus(g, center, r);

    /* baby's breath */
    if (plan.filler && !vase) {
      const count = 70;
      const bb = new THREE.InstancedMesh(SHARED.bud, new THREE.MeshStandardMaterial({ color: "#fffdf7", roughness: 0.6 }), count);
      let k = 0;
      for (let c = 0; c < 10 && k < count; c++) {
        const phi = r() * Math.PI * 2, pol = THREE.MathUtils.degToRad(lerp(15, 70, r()));
        const dir = new THREE.Vector3(Math.sin(pol) * Math.cos(phi), Math.cos(pol), Math.sin(pol) * Math.sin(phi));
        const cc = center.clone().addScaledVector(dir, R + 0.5);
        for (let j = 0; j < 7 && k < count; j++, k++) {
          const p = cc.clone().add(new THREE.Vector3(lerp(-0.2, 0.2, r()), lerp(-0.15, 0.15, r()), lerp(-0.2, 0.2, r())));
          const sc = lerp(0.035, 0.06, r());
          m4.compose(p, q.identity(), s.set(sc, sc, sc));
          bb.setMatrixAt(k, m4);
        }
      }
      g.add(bb);
    }

    if (vase) { this.addVase(g, plan.vase); this.updateRoses(0); return; }

    /* wrapping paper (two layers) */
    const paperMat = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.92, side: THREE.DoubleSide });
    const back = new THREE.Mesh(paperGeometry(-0.25, 0.1, Math.PI, 2.15), paperMat(plan.wrap.back));
    const front = new THREE.Mesh(paperGeometry(0.15, 0.07, 0, 1.9), paperMat(plan.wrap.front));
    front.scale.setScalar(1.02);
    g.add(back, front);

    /* ribbon + bow */
    const ribbonMat = new THREE.MeshStandardMaterial({ color: plan.ribbon, roughness: 0.35, metalness: 0.05 });
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.05, 8, 48), ribbonMat);
    band.rotation.x = Math.PI / 2; band.position.y = -1.95; band.scale.z = 2.2;
    g.add(band);
    const bow = new THREE.Group();
    const loopGeo = new THREE.TorusGeometry(0.2, 0.055, 8, 24);
    [-1, 1].forEach((side) => {
      const loop = new THREE.Mesh(loopGeo, ribbonMat);
      loop.position.set(side * 0.2, 0.02, 0);
      loop.scale.set(1.25, 0.75, 0.6);
      loop.rotation.z = side * 0.25;
      bow.add(loop);
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.55, 0.025), ribbonMat);
      tail.position.set(side * 0.1, -0.3, 0.02);
      tail.rotation.z = side * 0.3;
      bow.add(tail);
    });
    bow.add(new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), ribbonMat));
    bow.position.set(0, -1.95, 0.68);
    g.add(bow);

    this.updateRoses(0);
  }

  addEucalyptus(g, center, r) {
    const up = new THREE.Vector3(0, 1, 0);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), tint = new THREE.Color();
    const leafMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide });
    const silver = ["#8fa79b", "#9fb5aa", "#7f998d", "#a9bdb2", "#86a094"];

    // silver-dollar leaves: a shell around the flowers + sprigs spilling out over the edges
    const sprigs = 12, perSprig = 11, shell = 190;
    const dollars = new THREE.InstancedMesh(SHARED.dollar, leafMat, shell + sprigs * perSprig);
    let k = 0;
    for (let i = 0; i < shell; i++, k++) {
      const phi = i * GOLDEN + r() * 0.3;
      const pol = Math.acos(1 - ((i + 0.5) / shell) * (1 - Math.cos(THREE.MathUtils.degToRad(118))));
      const dir = new THREE.Vector3(Math.sin(pol) * Math.cos(phi), Math.cos(pol), Math.sin(pol) * Math.sin(phi));
      const rad = lerp(1.15, 1.6, r());
      const p = center.clone().add(new THREE.Vector3(dir.x * rad, dir.y * rad * 0.85 - 0.25, dir.z * rad));
      q.setFromUnitVectors(up, dir.clone().add(new THREE.Vector3(lerp(-0.4, 0.4, r()), lerp(-0.2, 0.4, r()), lerp(-0.4, 0.4, r()))).normalize())
        .multiply(new THREE.Quaternion().setFromAxisAngle(up, r() * Math.PI));
      const sc = lerp(0.8, 1.15, r());
      dollars.setMatrixAt(k, m.compose(p, q, s.set(sc, sc, sc)));
      dollars.setColorAt(k, tint.set(silver[i % silver.length]));
    }
    for (let j = 0; j < sprigs; j++) {
      const phi = (j / sprigs) * Math.PI * 2 + r() * 0.4;
      const out = new THREE.Vector3(Math.cos(phi), lerp(-0.15, 0.55, r()), Math.sin(phi)).normalize();
      const start = center.clone().addScaledVector(out, 1.25).add(new THREE.Vector3(0, -0.2, 0));
      for (let i = 0; i < perSprig; i++, k++) {
        const t = i / (perSprig - 1);
        const p = start.clone().addScaledVector(out, t * 1.35);
        p.y -= t * t * 0.35;                                     // droops under its own weight
        const side = new THREE.Vector3(-out.z, 0, out.x).multiplyScalar((i % 2 ? 1 : -1) * 0.1);
        p.add(side);
        q.setFromUnitVectors(up, out.clone().add(side.clone().multiplyScalar(6)).add(new THREE.Vector3(0, 0.3, 0)).normalize());
        const sc = lerp(0.95, 0.6, t);
        dollars.setMatrixAt(k, m.compose(p, q, s.set(sc, sc, sc)));
        dollars.setColorAt(k, tint.set(silver[(i + j) % silver.length]));
      }
    }
    g.add(dollars);

    // long willow-eucalyptus leaves poking out
    const willowCount = 24;
    const willows = new THREE.InstancedMesh(SHARED.willow, leafMat, willowCount);
    const darks = ["#5d7a66", "#6c8a73", "#526f5c"];
    for (let i = 0; i < willowCount; i++) {
      const phi = r() * Math.PI * 2, pol = THREE.MathUtils.degToRad(lerp(20, 105, r()));
      const dir = new THREE.Vector3(Math.sin(pol) * Math.cos(phi), Math.cos(pol), Math.sin(pol) * Math.sin(phi));
      const p = center.clone().add(new THREE.Vector3(dir.x * 1.5, dir.y * 1.3 - 0.2, dir.z * 1.5));
      q.setFromUnitVectors(up, dir.clone().add(new THREE.Vector3(0, 0.3, 0)).normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(up, r() * Math.PI));
      const sc = lerp(0.8, 1.2, r());
      willows.setMatrixAt(i, m.compose(p, q, s.set(sc, sc, sc)));
      willows.setColorAt(i, tint.set(darks[i % darks.length]));
    }
    g.add(willows);

    // seeded eucalyptus: little clusters of berries
    const clusters = 12, perCluster = 16;
    const berries = new THREE.InstancedMesh(SHARED.bud, new THREE.MeshStandardMaterial({ roughness: 0.8 }), clusters * perCluster);
    const berryColors = ["#a9ae86", "#c0b394", "#919e78", "#b7a48c"];
    k = 0;
    for (let c = 0; c < clusters; c++) {
      const phi = r() * Math.PI * 2, pol = THREE.MathUtils.degToRad(lerp(35, 118, r()));
      const dir = new THREE.Vector3(Math.sin(pol) * Math.cos(phi), Math.cos(pol), Math.sin(pol) * Math.sin(phi));
      const cc = center.clone().add(new THREE.Vector3(dir.x * 1.95, dir.y * 1.55 - 0.3, dir.z * 1.95));
      for (let i = 0; i < perCluster; i++, k++) {
        const p = cc.clone().add(new THREE.Vector3(lerp(-0.22, 0.22, r()), lerp(-0.2, 0.15, r()), lerp(-0.22, 0.22, r())));
        const sc = lerp(0.03, 0.05, r());
        berries.setMatrixAt(k, m.compose(p, q.identity(), s.set(sc, sc, sc)));
        berries.setColorAt(k, tint.set(berryColors[(c + i) % berryColors.length]));
      }
    }
    g.add(berries);
  }

  addVase(g, type) {
    if (type === "ceramic") return this.addCeramicVase(g);
    if (type === "terracotta") return this.addCeramicVase(g, true);
    if (type === "ribbed") return this.addRibbedVase(g);
    if (type === "bubble") return this.addBubbleVase(g);
    if (type === "crystal") return this.addCrystalVase(g);
    if (type === "pedestal") return this.addPedestalVase(g);
    const glass = (opacity, color = "#eef7f6") => new THREE.MeshPhysicalMaterial({
      color, transparent: true, opacity, roughness: 0.04, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05,
      side: THREE.DoubleSide, depthWrite: false,
    });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.82, 2.7, 56, 1, true), glass(0.2));
    body.position.y = -1.35;
    body.renderOrder = 3;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.028, 8, 56), glass(0.55, "#ffffff"));
    rim.rotation.x = Math.PI / 2;
    rim.renderOrder = 3;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, 0.2, 56), glass(0.38, "#dfeeed"));
    base.position.y = -2.6;
    base.renderOrder = 2;
    const water = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.78, 1.65, 56), glass(0.14, "#cfe8ea"));
    water.position.y = -2.5 + 0.825;
    water.renderOrder = 1;
    // a soft vertical highlight so the glass reads as glass
    const shine = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 2.3), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.35, depthWrite: false }));
    shine.position.set(0.5, -1.3, 0.66);
    shine.rotation.y = 0.65;
    shine.renderOrder = 4;
    g.add(water, base, body, rim, shine);
    const shadow = new THREE.Mesh(new THREE.CircleGeometry(1.2, 40), new THREE.MeshBasicMaterial({ color: "#7a3a44", transparent: true, opacity: 0.08, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = -2.72;
    g.add(shadow);
  }

  // footed milk-glass pedestal bowl with a pearly sheen and gold edges
  addPedestalVase(g) {
    const prof = [
      [0, -2.76], [0.72, -2.76], [0.74, -2.7], [0.6, -2.62], [0.3, -2.5], [0.17, -2.3], [0.15, -1.9], [0.17, -1.6],
      [0.32, -1.45], [0.66, -1.22], [0.95, -0.9], [1.12, -0.52], [1.2, -0.15], [1.22, 0.02], [1.16, 0.02], [1.1, -0.2], [0.9, -0.7], [0.5, -1.05], [0, -1.15],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    const milk = new THREE.MeshPhysicalMaterial({
      color: "#fbf6f2", roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.06, sheen: 1, sheenRoughness: 0.3, sheenColor: new THREE.Color("#ffd9e4"),
      iridescence: 0.35, iridescenceIOR: 1.3, side: THREE.DoubleSide,
    });
    const body = new THREE.Mesh(new THREE.LatheGeometry(prof, 80), milk);
    const gold = new THREE.MeshPhysicalMaterial({ color: "#d9b25c", metalness: 0.75, roughness: 0.25, clearcoat: 1, emissive: new THREE.Color("#6b4e14"), emissiveIntensity: 0.35 });
    const lip = new THREE.Mesh(new THREE.TorusGeometry(1.19, 0.032, 10, 80), gold);
    lip.rotation.x = Math.PI / 2; lip.position.y = 0.02;
    const foot = new THREE.Mesh(new THREE.TorusGeometry(0.73, 0.03, 10, 64), gold);
    foot.rotation.x = Math.PI / 2; foot.position.y = -2.72;
    const knot = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.035, 10, 40), gold);
    knot.rotation.x = Math.PI / 2; knot.position.y = -1.6;
    const shadow = new THREE.Mesh(new THREE.CircleGeometry(1.15, 40), new THREE.MeshBasicMaterial({ color: "#7a3a44", transparent: true, opacity: 0.1, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = -2.77;
    g.add(body, lip, foot, knot, shadow);
  }

  // faceted cut-crystal vase with a gold rim and gold foot
  addCrystalVase(g) {
    const prof = [[0, -2.78], [0.62, -2.78], [0.64, -2.68], [0.44, -2.56], [0.4, -2.3], [0.5, -1.9], [0.68, -1.3], [0.84, -0.7], [0.96, -0.2], [1.02, 0.06]]
      .map(([x, y]) => new THREE.Vector2(x, y));
    const crystal = (opacity, color) => new THREE.MeshPhysicalMaterial({
      color, transparent: true, opacity, roughness: 0.02, clearcoat: 1, clearcoatRoughness: 0.02, specularIntensity: 1,
      flatShading: true, side: THREE.DoubleSide, depthWrite: false,
    });
    const a = new THREE.Mesh(new THREE.LatheGeometry(prof, 12), crystal(0.36, "#e6eef9"));
    const b = new THREE.Mesh(new THREE.LatheGeometry(prof, 12), crystal(0.2, "#ffffff"));
    b.rotation.y = Math.PI / 12; b.scale.set(1.012, 1, 1.012);          // second layer of facets = diamond cut
    a.renderOrder = 3; b.renderOrder = 3;
    const gold = new THREE.MeshPhysicalMaterial({ color: "#d9b25c", metalness: 0.75, roughness: 0.25, clearcoat: 1, emissive: new THREE.Color("#6b4e14"), emissiveIntensity: 0.35 });
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.03, 10, 72), gold);
    rim.rotation.x = Math.PI / 2; rim.position.y = 0.06;
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.66, 0.1, 56), gold);
    foot.position.y = -2.74;
    const water = new THREE.Mesh(new THREE.LatheGeometry(prof.slice(3, 7).map((v) => new THREE.Vector2(v.x * 0.92, v.y)), 28), crystal(0.14, "#dcecf4"));
    water.renderOrder = 1;
    const shine = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 2.1), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.4, depthWrite: false }));
    shine.position.set(0.5, -1.0, 0.66); shine.rotation.y = 0.65; shine.renderOrder = 4;
    const shine2 = shine.clone(); shine2.position.set(-0.42, -1.1, 0.6); shine2.rotation.y = -0.6; shine2.scale.set(0.6, 0.7, 1);
    const shadow = new THREE.Mesh(new THREE.CircleGeometry(1.25, 40), new THREE.MeshBasicMaterial({ color: "#7a3a44", transparent: true, opacity: 0.1, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = -2.8;
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.LatheGeometry(prof, 12), 10), new THREE.LineBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.55, depthWrite: false }));
    edges.renderOrder = 4;
    g.add(water, a, b, edges, rim, foot, shine, shine2, shadow);
  }

  // round "bubble" glass vase with a soft pink tint and a little lip
  addBubbleVase(g) {
    const R = 1.18, cy = -1.45;
    const pts = [new THREE.Vector2(0, cy - R + 0.06), new THREE.Vector2(0.42, cy - R + 0.06)];
    for (let i = 0; i <= 40; i++) {
      const a = lerp(-1.2, 1.05, i / 40);
      pts.push(new THREE.Vector2(R * Math.cos(a), cy + R * Math.sin(a)));
    }
    pts.push(new THREE.Vector2(0.6, -0.3), new THREE.Vector2(0.66, -0.2), new THREE.Vector2(0.7, -0.16));
    const glass = (opacity, color) => new THREE.MeshPhysicalMaterial({
      color, transparent: true, opacity, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.04, side: THREE.DoubleSide, depthWrite: false,
    });
    const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 72), glass(0.24, "#f7dfe6"));
    body.renderOrder = 3;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.69, 0.028, 8, 64), glass(0.6, "#ffeef3"));
    rim.rotation.x = Math.PI / 2; rim.position.y = -0.16; rim.renderOrder = 3;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.48, 0.1, 48), glass(0.45, "#efd2db"));
    base.position.y = cy - R + 0.06; base.renderOrder = 2;
    const wpts = [new THREE.Vector2(0, cy - R + 0.12)];
    for (let i = 0; i <= 20; i++) { const a = lerp(-1.25, -0.05, i / 20); wpts.push(new THREE.Vector2(R * 0.95 * Math.cos(a), cy + R * 0.95 * Math.sin(a))); }
    const water = new THREE.Mesh(new THREE.LatheGeometry(wpts, 56), glass(0.16, "#e6f1f4"));
    water.renderOrder = 1;
    const surface = new THREE.Mesh(new THREE.CircleGeometry(R * 0.95 * Math.cos(-0.05), 56), glass(0.22, "#f1f8fa"));
    surface.rotation.x = -Math.PI / 2; surface.position.y = cy + R * 0.95 * Math.sin(-0.05); surface.renderOrder = 1;
    const shine = new THREE.Mesh(new THREE.RingGeometry(0.98, 1.05, 32, 1, 0.6, 0.9), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide }));
    shine.position.set(0, cy, 0.25); shine.renderOrder = 4;
    const shadow = new THREE.Mesh(new THREE.CircleGeometry(1.1, 40), new THREE.MeshBasicMaterial({ color: "#7a3a44", transparent: true, opacity: 0.09, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = cy - R + 0.01;
    g.add(water, surface, base, body, rim, shine, shadow);
  }

  // tinted sea-glass vase with vertical ribs, flaring at the top
  addRibbedVase(g) {
    const yb = -2.7, yt = 0.05;
    const radius = (y) => lerp(0.56, 0.98, Math.pow((y - yb) / (yt - yb), 1.7));
    const segT = 120, segY = 36, pos = [], idx = [];
    for (let j = 0; j <= segY; j++) {
      const y = lerp(yb, yt, j / segY);
      for (let i = 0; i <= segT; i++) {
        const th = (i / segT) * Math.PI * 2;
        const r = radius(y) * (1 + 0.04 * Math.cos(th * 22));
        pos.push(Math.cos(th) * r, y, Math.sin(th) * r);
      }
    }
    for (let j = 0; j < segY; j++)
      for (let i = 0; i < segT; i++) {
        const a = j * (segT + 1) + i, b = a + 1, c = a + segT + 1, d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const glass = (opacity, color) => new THREE.MeshPhysicalMaterial({
      color, transparent: true, opacity, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.05, side: THREE.DoubleSide, depthWrite: false,
    });
    const body = new THREE.Mesh(geo, glass(0.34, "#b9ddd2"));
    body.renderOrder = 3;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(radius(yt), 0.03, 8, 72), glass(0.6, "#d6efe8"));
    rim.rotation.x = Math.PI / 2; rim.position.y = yt; rim.renderOrder = 3;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.22, 56), glass(0.5, "#a9d3c6"));
    base.position.y = yb + 0.11; base.renderOrder = 2;
    const waterTop = -1.0;
    const waterPts = [];
    for (let j = 0; j <= 12; j++) { const y = lerp(yb + 0.22, waterTop, j / 12); waterPts.push(new THREE.Vector2(radius(y) * 0.93, y)); }
    const water = new THREE.Mesh(new THREE.LatheGeometry(waterPts, 56), glass(0.16, "#cdeee8"));
    water.renderOrder = 1;
    const surface = new THREE.Mesh(new THREE.CircleGeometry(radius(waterTop) * 0.93, 48), glass(0.22, "#e2f6f2"));
    surface.rotation.x = -Math.PI / 2; surface.position.y = waterTop; surface.renderOrder = 1;
    const shine = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 2.4), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.35, depthWrite: false }));
    shine.position.set(0.48, -1.25, 0.62); shine.rotation.y = 0.65; shine.renderOrder = 4;
    const shadow = new THREE.Mesh(new THREE.CircleGeometry(1.2, 40), new THREE.MeshBasicMaterial({ color: "#3a6a5a", transparent: true, opacity: 0.08, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = yb - 0.01;
    g.add(water, surface, base, body, rim, shine, shadow);
  }

  // glossy blush ceramic vase: rounded body, slim neck, flared lip, gold trim
  addCeramicVase(g, terracotta = false) {
    const profile = [
      [0.0, -2.75], [0.48, -2.75], [0.52, -2.68], [0.5, -2.6], [0.62, -2.35], [0.86, -2.0], [0.98, -1.6],
      [0.96, -1.2], [0.84, -0.85], [0.66, -0.5], [0.6, -0.28], [0.64, -0.1], [0.76, 0.02], [0.8, 0.06],
      [0.74, 0.06], [0.58, -0.08], [0.52, -0.3],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    const body = new THREE.Mesh(
      new THREE.LatheGeometry(profile, 72),
      terracotta
        ? new THREE.MeshStandardMaterial({ color: "#c46a43", roughness: 0.92, side: THREE.DoubleSide })      // matte desert clay
        : new THREE.MeshPhysicalMaterial({ color: "#f2d9d6", roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08, sheen: 0.4, sheenColor: new THREE.Color("#ffffff"), side: THREE.DoubleSide })
    );
    const gold = terracotta
      ? new THREE.MeshStandardMaterial({ color: "#f3e6d4", roughness: 0.8 })                                  // painted cream bands
      : new THREE.MeshPhysicalMaterial({ color: "#d8b25e", metalness: 0.75, roughness: 0.28, clearcoat: 1, emissive: new THREE.Color("#6b4e14"), emissiveIntensity: 0.35 });
    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.775, 0.03, 10, 72), gold);
    lip.rotation.x = Math.PI / 2; lip.position.y = 0.06;
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.985, 0.022, 10, 72), gold);
    band.rotation.x = Math.PI / 2; band.position.y = -1.6;
    const foot = new THREE.Mesh(new THREE.TorusGeometry(0.515, 0.026, 10, 72), gold);
    foot.rotation.x = Math.PI / 2; foot.position.y = -2.66;
    const inside = new THREE.Mesh(new THREE.CircleGeometry(0.58, 40), new THREE.MeshBasicMaterial({ color: "#3a2a26" }));
    inside.rotation.x = -Math.PI / 2; inside.position.y = -0.3;
    const shadow = new THREE.Mesh(new THREE.CircleGeometry(1.25, 40), new THREE.MeshBasicMaterial({ color: "#7a3a44", transparent: true, opacity: 0.1, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = -2.76;
    g.add(body, lip, band, foot, inside, shadow);
  }

  clear() {
    this.effects.forEach((fx) => { this.scene.remove(fx.mesh); fx.mesh.material.dispose(); });
    this.effects = [];
    if (!this.group) return;
    this.scene.remove(this.group);
    this.group.traverse((o) => {
      if (o.geometry && !Object.values(SHARED).includes(o.geometry) && !SHARED.petals.includes(o.geometry)) o.geometry.dispose();
      if (o.material) o.material.dispose();
    });
    this.group = null;
  }

  updateRoses(t) {
    const m = new THREE.Matrix4(), head = new THREE.Matrix4(), p = new THREE.Matrix4();
    const ry = new THREE.Matrix4(), rx = new THREE.Matrix4(), sway = new THREE.Quaternion();
    const pos = new THREE.Vector3(), scl = new THREE.Vector3(), tmpQ = new THREE.Quaternion();
    const swayAxis = new THREE.Vector3(1, 0, 0);
    const now = this.clock.getElapsedTime();

    // where a picked-up flower floats to: just in front of the camera, in bouquet space
    const picking = this.pick || this.released.length;
    let target, camLocal;
    if (picking) {
      this.group.updateMatrixWorld();
      const fwd = new THREE.Vector3();
      this.camera.getWorldDirection(fwd);
      const dist = this.camera.position.distanceTo(this.controls.target);
      target = this.group.worldToLocal(this.camera.position.clone().addScaledVector(fwd, dist * 0.68));
      camLocal = this.group.worldToLocal(this.camera.position.clone());
    }
    const faceQ = new THREE.Quaternion(), spinQ = new THREE.Quaternion(), upY = new THREE.Vector3(0, 1, 0);

    this.roses.forEach((ro, k) => {
      const b = clamp01((t - ro.delay) / 1.3);              // bloom progress 0..1
      const grow = b <= 0 ? 0.0001 : easeOutBack(clamp01(b * 1.4));
      const open = easeOutCubic(b);
      const since = now - ro.popT;
      const pop = since < 1.6 ? Math.sin(Math.min(1, since / 1.6) * Math.PI) * Math.exp(-since * 0.6) : 0;

      sway.setFromAxisAngle(swayAxis, Math.sin(now * 1.2 + ro.phase) * 0.035 + pop * 0.15);
      tmpQ.copy(ro.q).multiply(sway);
      pos.copy(ro.pos).addScaledVector(ro.axis, pop * 0.35);
      let s = ro.scale * grow * (1 + pop * 0.18);
      const pb = picking ? this.pickBlend(k, now) : 0;
      if (pb > 0) {
        const facing = camLocal.clone().sub(target).normalize();
        faceQ.setFromUnitVectors(upY, facing).multiply(spinQ.setFromAxisAngle(upY, now * 0.7));
        pos.lerp(target, pb);
        tmpQ.slerp(faceQ, pb);
        s *= 1 + 0.3 * pb;
      }
      head.compose(pos, tmpQ, scl.set(s, s, s));
      const isSun = ro.color === "sunflower";
      const isLily = isLilyKind(ro.color);

      if (this.sun) this.updateSunflower(k, isSun ? head : null, open, pop);
      if (this.lily) this.updateLily(k, isLily ? head : null, open, pop);
      if (this.gard) this.updateGardenia(k, ro.color === "gardenia" ? head : null, open, pop);
      if (this.tulip) this.updateTulip(k, isTulip(ro.color) ? head : null, open, pop);
      if (this.hyd) this.updateHydrangea(k, isHydrangea(ro.color) ? head : null, open, pop);
      if (this.peony) this.updatePeony(k, isPeony(ro.color) ? head : null, open, pop);
      if (this.poin) this.updatePoinsettia(k, isPoinsettia(ro.color) ? head : null, open, pop);
      for (let i = 0; i < PETALS; i++) {
        if (!isRose(ro.color)) { this.petalMeshes[i].setMatrixAt(k, ZERO); continue; }
        const ti = i / (PETALS - 1);
        const closed = -(0.25 + 0.9 * ti) * (1 - open);       // bud -> open
        const extra = pop * 0.45 * ti;                         // tap: petals relax open
        ry.makeRotationY(this.petalAngles[i]);
        rx.makeRotationX(closed + extra);
        p.multiplyMatrices(ry, rx);
        m.multiplyMatrices(head, p);
        this.petalMeshes[i].setMatrixAt(k, m);
      }
      for (let j = 0; j < 5; j++) {
        ry.makeRotationY((j / 5) * Math.PI * 2);
        rx.makeRotationX(2.0 - 0.3 * open);
        p.multiplyMatrices(ry, rx);
        p.setPosition(0, -0.05, 0);
        m.multiplyMatrices(head, p);
        this.sepals.setMatrixAt(k * 5 + j, isLily || ro.color === "gardenia" || isTulip(ro.color) || isHydrangea(ro.color) || isPeony(ro.color) || isPoinsettia(ro.color) ? ZERO : m);
      }
    });
    this.petalMeshes.forEach((mesh) => (mesh.instanceMatrix.needsUpdate = true));
    this.sepals.instanceMatrix.needsUpdate = true;
    if (this.sun) ["rays", "disk", "calyx", "seeds"].forEach((key) => (this.sun[key].instanceMatrix.needsUpdate = true));
    if (this.lily) ["outer", "inner", "stamens"].forEach((key) => (this.lily[key].instanceMatrix.needsUpdate = true));
    if (this.gard) ["petals", "leaves"].forEach((key) => (this.gard[key].instanceMatrix.needsUpdate = true));
    if (this.tulip) this.tulip.petals.instanceMatrix.needsUpdate = true;
    if (this.hyd) this.hyd.florets.instanceMatrix.needsUpdate = true;
    if (this.peony) this.peony.petals.instanceMatrix.needsUpdate = true;
    if (this.poin) ["bracts", "center", "leaves"].forEach((key) => (this.poin[key].instanceMatrix.needsUpdate = true));
  }

  // a star of red bracts that opens flat, layered smaller toward a little yellow center
  updatePoinsettia(k, head, open, pop) {
    const { bracts, center, leaves, jit } = this.poin;
    if (!head) {
      for (let j = 0; j < POIN_BRACTS; j++) bracts.setMatrixAt(k * POIN_BRACTS + j, ZERO);
      for (let j = 0; j < POIN_CENTER; j++) center.setMatrixAt(k * POIN_CENTER + j, ZERO);
      for (let j = 0; j < POIN_LEAVES; j++) leaves.setMatrixAt(k * POIN_LEAVES + j, ZERO);
      return;
    }
    const m = new THREE.Matrix4(), p = new THREE.Matrix4(), ry = new THREE.Matrix4(), rx = new THREE.Matrix4(), sc = new THREE.Matrix4();
    let idx = 0;
    POIN_RINGS.forEach((ring, ri) => {
      for (let i = 0; i < ring.n; i++, idx++) {
        const jt = jit[idx];
        ry.makeRotationY(THREE.MathUtils.degToRad((i * 360) / ring.n + ring.off + jt.a));
        rx.makeRotationX(lerp(ring.closed, ring.open, open) + jt.t + pop * 0.15);
        const z = ring.s * jt.s;
        p.multiplyMatrices(ry, rx).multiply(sc.makeScale(z, z, z));
        p.setPosition(0, 0.03 * ri, 0);
        bracts.setMatrixAt(k * POIN_BRACTS + idx, m.multiplyMatrices(head, p));
      }
    });
    const q = new THREE.Quaternion(), v = new THREE.Vector3(), s3 = new THREE.Vector3();
    for (let j = 0; j < POIN_CENTER; j++) {
      const a = (j / POIN_CENTER) * Math.PI * 2, rr = j === 0 ? 0 : 0.07;
      const s = 0.045 * (0.4 + 0.6 * open);
      p.compose(v.set(Math.cos(a) * rr, 0.1, Math.sin(a) * rr), q, s3.set(s, s, s));
      center.setMatrixAt(k * POIN_CENTER + j, m.multiplyMatrices(head, p));
    }
    for (let j = 0; j < POIN_LEAVES; j++) {
      ry.makeRotationY((j / POIN_LEAVES) * Math.PI * 2 + 0.3);
      rx.makeRotationX(1.62);
      p.multiplyMatrices(ry, rx).multiply(sc.makeScale(1.15, 1.15, 1.15));
      p.setPosition(0, -0.04, 0);
      leaves.setMatrixAt(k * POIN_LEAVES + j, m.multiplyMatrices(head, p));
    }
  }

  // layers of ruffled petals: a tight ball that opens into a full, fluffy bloom
  updatePeony(k, head, open, pop) {
    const { petals, jit } = this.peony;
    if (!head) { for (let j = 0; j < PEONY_PETALS; j++) petals.setMatrixAt(k * PEONY_PETALS + j, ZERO); return; }
    const m = new THREE.Matrix4(), p = new THREE.Matrix4(), ry = new THREE.Matrix4(), rx = new THREE.Matrix4(), sc = new THREE.Matrix4();
    let idx = 0;
    PEONY_RINGS.forEach((ring, ri) => {
      for (let i = 0; i < ring.n; i++, idx++) {
        const jt = jit[idx];
        const a = THREE.MathUtils.degToRad((i * 360) / ring.n + ri * 17 + jt.a);
        const tilt = lerp(ring.closed, ring.open, open) + jt.t + pop * 0.2 * (ri === 0 ? 1 : 0.6);
        ry.makeRotationY(a);
        rx.makeRotationX(tilt);
        const sz = ring.s * (ri >= 2 ? lerp(0.85, 1, open) : 1);
        p.multiplyMatrices(ry, rx).multiply(sc.makeScale(sz, sz, sz));
        p.setPosition(Math.sin(a) * ring.r0, 0.04 * ri, Math.cos(a) * ring.r0);
        petals.setMatrixAt(k * PEONY_PETALS + idx, m.multiplyMatrices(head, p));
      }
    });
  }

  // a big round cluster of florets that pop open from the center outward
  updateHydrangea(k, head, open, pop) {
    const { florets, spots } = this.hyd;
    if (!head) { for (let j = 0; j < FLORETS; j++) florets.setMatrixAt(k * FLORETS + j, ZERO); return; }
    const m = new THREE.Matrix4(), p = new THREE.Matrix4(), v = new THREE.Vector3(), sc = new THREE.Vector3();
    spots.forEach((sp, j) => {
      const local = clamp01(open * 1.6 - (j / FLORETS) * 0.6);      // center opens first
      const s = sp.s * easeOutBack(local) * (1 + pop * 0.25);
      p.compose(v.copy(sp.nrm).multiplyScalar(0.62 + pop * 0.08).add(new THREE.Vector3(0, 0.05, 0)), sp.q, sc.set(s, s, s));
      florets.setMatrixAt(k * FLORETS + j, m.multiplyMatrices(head, p));
    });
  }

  // six cupped petals: a closed egg that opens into a soft cup
  updateTulip(k, head, open, pop) {
    const { petals } = this.tulip;
    if (!head) { for (let j = 0; j < 6; j++) petals.setMatrixAt(k * 6 + j, ZERO); return; }
    const m = new THREE.Matrix4(), p = new THREE.Matrix4(), ry = new THREE.Matrix4(), rx = new THREE.Matrix4(), sc = new THREE.Matrix4();
    for (let i = 0; i < 6; i++) {
      const inner = i % 2 === 1;
      const tilt = (inner ? lerp(-0.05, 0.16, open) : lerp(0.0, 0.3, open)) + pop * 0.3;
      ry.makeRotationY((i / 6) * Math.PI * 2);
      rx.makeRotationX(tilt);
      p.multiplyMatrices(ry, rx);
      if (inner) p.multiply(sc.makeScale(0.94, 0.96, 0.94));
      p.setPosition(Math.sin((i / 6) * Math.PI * 2) * (inner ? 0.02 : 0.05), 0, Math.cos((i / 6) * Math.PI * 2) * (inner ? 0.02 : 0.05));
      petals.setMatrixAt(k * 6 + i, m.multiplyMatrices(head, p));
    }
  }

  // rings of waxy petals spiraling open, with three glossy leaves underneath
  updateGardenia(k, head, open, pop) {
    const { petals, leaves } = this.gard;
    if (!head) {
      for (let j = 0; j < GARDENIA_PETALS; j++) petals.setMatrixAt(k * GARDENIA_PETALS + j, ZERO);
      for (let j = 0; j < 3; j++) leaves.setMatrixAt(k * 3 + j, ZERO);
      return;
    }
    const m = new THREE.Matrix4(), p = new THREE.Matrix4(), ry = new THREE.Matrix4(), rx = new THREE.Matrix4(), sc = new THREE.Matrix4();
    let idx = 0;
    GARDENIA_RINGS.forEach((ring, ri) => {
      for (let i = 0; i < ring.n; i++, idx++) {
        const tilt = lerp(0.1, ring.tilt, open) + pop * 0.18 * (ri < 2 ? 1 : 0.5);
        ry.makeRotationY(THREE.MathUtils.degToRad(ring.off + (i * 360) / ring.n));
        rx.makeRotationX(tilt);
        sc.makeScale(ring.s, ring.s, ring.s);
        p.multiplyMatrices(ry, rx).multiply(sc);
        p.setPosition(0, 0.02 * ri, 0);
        petals.setMatrixAt(k * GARDENIA_PETALS + idx, m.multiplyMatrices(head, p));
      }
    });
    for (let j = 0; j < 3; j++) {
      ry.makeRotationY((j / 3) * Math.PI * 2 + 0.5);
      rx.makeRotationX(1.95);
      p.multiplyMatrices(ry, rx).multiply(sc.makeScale(0.75, 0.75, 0.75));
      p.setPosition(0, -0.06, 0);
      leaves.setMatrixAt(k * 3 + j, m.multiplyMatrices(head, p));
    }
  }

  // six petals that open from a closed trumpet into a star, tips curling back
  updateLily(k, head, open, pop) {
    const { outer, inner, stamens } = this.lily;
    if (!head) {
      for (let j = 0; j < 3; j++) { outer.setMatrixAt(k * 3 + j, ZERO); inner.setMatrixAt(k * 3 + j, ZERO); }
      stamens.setMatrixAt(k, ZERO);
      return;
    }
    const m = new THREE.Matrix4(), p = new THREE.Matrix4(), ry = new THREE.Matrix4(), rx = new THREE.Matrix4(), tr = new THREE.Matrix4();
    for (let i = 0; i < 6; i++) {
      const isInner = i % 2 === 1;
      const tilt = lerp(0.12, isInner ? 0.92 : 1.05, open) + pop * 0.2;
      ry.makeRotationY((i / 6) * Math.PI * 2);
      tr.makeTranslation(0, 0, 0.04);
      rx.makeRotationX(tilt);
      p.multiplyMatrices(ry, tr).multiply(rx);
      m.multiplyMatrices(head, p);
      (isInner ? inner : outer).setMatrixAt(k * 3 + (i >> 1), m);
    }
    const st = 0.3 + 0.7 * open;
    p.makeScale(st, st, st);
    stamens.setMatrixAt(k, m.multiplyMatrices(head, p));
  }

  // head = this sunflower's matrix, or null to hide sunflower parts on a rose
  updateSunflower(k, head, open, pop) {
    const { rays, disk, calyx, seeds, tilts } = this.sun;
    if (!head) {
      for (let i = 0; i < SUN_RAYS; i++) rays.setMatrixAt(k * SUN_RAYS + i, ZERO);
      for (let j = 0; j < SUN_SEEDS; j++) seeds.setMatrixAt(k * SUN_SEEDS + j, ZERO);
      disk.setMatrixAt(k, ZERO); calyx.setMatrixAt(k, ZERO);
      return;
    }
    const m = new THREE.Matrix4(), p = new THREE.Matrix4(), ry = new THREE.Matrix4(), rx = new THREE.Matrix4(), tr = new THREE.Matrix4();
    // petals: two rings that unfold from upright to flat
    for (let i = 0; i < SUN_RAYS; i++) {
      const inner = i % 2 === 1;
      const a = (i / SUN_RAYS) * Math.PI * 2;
      const flat = inner ? 1.25 : 1.42;
      const tilt = lerp(0.15, flat, open) + tilts[i] - pop * 0.25;
      ry.makeRotationY(a);
      tr.makeTranslation(0, inner ? 0.1 : 0.07, inner ? 0.3 : 0.33);
      rx.makeRotationX(tilt);
      p.multiplyMatrices(ry, tr).multiply(rx);
      if (inner) p.scale(new THREE.Vector3(0.95, 0.88, 0.95));
      m.multiplyMatrices(head, p);
      rays.setMatrixAt(k * SUN_RAYS + i, m);
    }
    // center disk, green back, and spiral seeds
    p.compose(new THREE.Vector3(0, 0.1, 0), new THREE.Quaternion(), new THREE.Vector3(0.4, 0.12, 0.4));
    disk.setMatrixAt(k, m.multiplyMatrices(head, p));
    p.compose(new THREE.Vector3(0, 0.02, 0), new THREE.Quaternion(), new THREE.Vector3(0.38, 0.14, 0.38));
    calyx.setMatrixAt(k, m.multiplyMatrices(head, p));
    const q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3();
    for (let j = 0; j < SUN_SEEDS; j++) {
      const rr = 0.36 * Math.sqrt((j + 0.5) / SUN_SEEDS);
      const ang = j * GOLDEN;
      const h = 0.1 + 0.12 * Math.sqrt(Math.max(0, 1 - (rr / 0.4) ** 2));
      const size = 0.028 + 0.012 * (rr / 0.36);
      p.compose(v.set(Math.cos(ang) * rr, h, Math.sin(ang) * rr), q, sc.set(size, size * 0.7, size));
      seeds.setMatrixAt(k * SUN_SEEDS + j, m.multiplyMatrices(head, p));
    }
  }

  tap(e) {
    if (!this.group) return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.camera);
    const targets = [...this.petalMeshes];
    if (this.sun) targets.push(this.sun.rays, this.sun.disk);
    if (this.lily) targets.push(this.lily.outer, this.lily.inner);
    if (this.gard) targets.push(this.gard.petals);
    if (this.tulip) targets.push(this.tulip.petals);
    if (this.hyd) targets.push(this.hyd.florets);
    if (this.peony) targets.push(this.peony.petals);
    if (this.poin) targets.push(this.poin.bracts);
    const hit = this.raycaster.intersectObjects(targets, false)[0];
    if (!hit || hit.instanceId == null) { if (this.pick) this.putBack(); return; }
    let id = hit.instanceId;
    if (this.sun && hit.object === this.sun.rays) id = Math.floor(id / SUN_RAYS);
    if (this.lily && (hit.object === this.lily.outer || hit.object === this.lily.inner)) id = Math.floor(id / 3);
    if (this.gard && hit.object === this.gard.petals) id = Math.floor(id / GARDENIA_PETALS);
    if (this.tulip && hit.object === this.tulip.petals) id = Math.floor(id / 6);
    if (this.hyd && hit.object === this.hyd.florets) id = Math.floor(id / FLORETS);
    if (this.peony && hit.object === this.peony.petals) id = Math.floor(id / PEONY_PETALS);
    if (this.poin && hit.object === this.poin.bracts) id = Math.floor(id / POIN_BRACTS);
    this.onInteract?.();
    if (this.pick && this.pick.k === id) { this.putBack(); return; }
    this.pickUp(id);
  }

  /* ----- picking a flower up to look at it ----- */
  pickBlend(k, now) {
    if (this.pick && this.pick.k === k) return easeOutCubic(clamp01((now - this.pick.t) / 0.7));
    const r = this.released.find((x) => x.k === k);
    if (!r) return 0;
    const b = r.from * (1 - easeOutCubic(clamp01((now - r.t) / 0.6)));
    if (b <= 0) this.released = this.released.filter((x) => x !== r);
    return b;
  }

  pickUp(k) {
    const now = this.clock.getElapsedTime();
    if (this.pick) this.putBack();
    this.released = this.released.filter((x) => x.k !== k);
    this.pick = { k, t: now };
    this.controls.autoRotate = false;
    const ro = this.roses[k];
    ro.popT = now;
    if (navigator.vibrate) navigator.vibrate(12);
    const world = ro.pos.clone().addScaledVector(ro.axis, 0.5).applyMatrix4(this.group.matrixWorld);
    const color = ROSE_COLORS[ro.color].petal;
    for (let i = 0; i < 12; i++) this.spawn("petal", world, color);
    for (let i = 0; i < 3; i++) this.spawn("heart", world, i === 1 ? "#ff7a99" : "#e0294a");
    this.onPick?.(ro.color);
  }

  putBack() {
    if (!this.pick) return;
    const now = this.clock.getElapsedTime();
    this.released.push({ k: this.pick.k, t: now, from: this.pickBlend(this.pick.k, now) });
    this.pick = null;
    this.onPutBack?.();
  }

  /* ----- water the flowers: rain, then every flower perks up and sparkles ----- */
  water() {
    if (!this.group || this.watering) return;
    this.watering = true;
    this.onInteract?.();
    this.group.updateMatrixWorld();
    const top = new THREE.Vector3(0, 3.6, 0).applyMatrix4(this.group.matrixWorld);
    for (let i = 0; i < 70; i++) {
      const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * 2.1;
      const at = top.clone().add(new THREE.Vector3(Math.cos(a) * r, Math.random() * 1.6, Math.sin(a) * r));
      this.spawn("drop", at, "#9fd3f0", Math.random() * 0.5);
    }
    setTimeout(() => {
      const now = this.clock.getElapsedTime();
      this.roses.forEach((ro, k) => {
        ro.popT = now + k * 0.05;
        if (k === this.pick?.k) return;
        const world = ro.pos.clone().addScaledVector(ro.axis, 0.45).applyMatrix4(this.group.matrixWorld);
        for (let i = 0; i < 3; i++) this.spawn("spark", world.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.7, (Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.7)), i % 2 ? "#fff6c8" : "#ffffff", k * 0.05 + Math.random() * 0.3);
        if (k % 3 === 0) for (let i = 0; i < 3; i++) this.spawn("petal", world, ROSE_COLORS[ro.color].petal, k * 0.05);
      });
      if (navigator.vibrate) navigator.vibrate([10, 40, 10]);
      this.watering = false;
    }, 900);
  }

  /* ----- send love: hearts float up out of the whole bouquet ----- */
  love(auto = false) {
    if (!this.group) return;
    if (!auto) this.onInteract?.();
    this.group.updateMatrixWorld();
    const colors = ["#e0294a", "#ff7a99", "#ff4f7b", "#ffb3c6"];
    for (let i = 0; i < 22; i++) {
      const ro = this.roses[Math.floor(Math.random() * this.roses.length)];
      const world = ro.pos.clone().addScaledVector(ro.axis, 0.4).applyMatrix4(this.group.matrixWorld);
      this.spawn("heart", world, colors[i % colors.length], Math.random() * 1.2);
    }
    if (navigator.vibrate) navigator.vibrate(20);
  }

  spawn(kind, at, color, delay = 0) {
    if (kind === "drop" || kind === "spark") {
      const mat = kind === "drop"
        ? new THREE.MeshPhysicalMaterial({ color, roughness: 0.05, transparent: true, opacity: 0.8, clearcoat: 1 })
        : new THREE.MeshBasicMaterial({ color, transparent: true });
      const mesh = new THREE.Mesh(kind === "drop" ? SHARED.drop : SHARED.spark, mat);
      mesh.position.copy(at);
      mesh.visible = false;
      const size = kind === "drop" ? lerp(0.035, 0.05, Math.random()) : lerp(0.05, 0.09, Math.random());
      if (kind === "drop") mesh.scale.set(size, size * 1.8, size);
      this.scene.add(mesh);
      this.effects.push({ kind, mesh, size, vel: new THREE.Vector3(0, -lerp(3, 4.5, Math.random()), 0), born: this.clock.getElapsedTime() + delay, life: kind === "drop" ? 1.1 : 1.0, spin: new THREE.Vector3(0, 4, 0) });
      return;
    }
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.5, side: THREE.DoubleSide, transparent: true });
    const mesh = new THREE.Mesh(kind === "heart" ? SHARED.heart : SHARED.floatPetal, mat);
    mesh.position.copy(at);
    mesh.visible = delay <= 0;
    const size = kind === "heart" ? lerp(0.34, 0.46, Math.random()) : lerp(0.24, 0.34, Math.random());
    mesh.scale.setScalar(size);
    mesh.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
    const a = Math.random() * Math.PI * 2;
    const vel = kind === "heart"
      ? new THREE.Vector3(Math.cos(a) * 0.4, lerp(1.1, 1.6, Math.random()), Math.sin(a) * 0.4 + 0.3)
      : new THREE.Vector3(Math.cos(a) * lerp(0.8, 1.8, Math.random()), lerp(1.2, 2.4, Math.random()), Math.sin(a) * lerp(0.8, 1.8, Math.random()));
    this.scene.add(mesh);
    this.effects.push({ kind, mesh, vel, size, born: this.clock.getElapsedTime() + delay, life: kind === "heart" ? 2.2 : 3.2, spin: new THREE.Vector3(Math.random() * 3, Math.random() * 3, Math.random() * 3) });
  }

  frame() {
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const now = this.clock.getElapsedTime();
    this.controls.update();
    if (this.group) {
      const t = now - this.start;
      const intro = this.animate ? easeOutCubic(clamp01(t / 0.9)) : 1;
      this.group.scale.setScalar((0.75 + 0.25 * intro) * (this.baseScale || 1));
      this.group.position.y = (this.baseY || 0) + (1 - intro) * -0.8 + Math.sin(now * 0.8) * 0.04;
      this.group.rotation.z = Math.sin(now * 0.6) * 0.015;
      this.updateRoses(t);
    }
    this.effects = this.effects.filter((fx) => {
      const age = now - fx.born;
      if (age < 0) return true;                       // waiting for its delay
      fx.mesh.visible = true;
      if (age > fx.life) { this.scene.remove(fx.mesh); fx.mesh.material.dispose(); return false; }
      if (fx.kind === "drop") {
        fx.vel.y -= 6 * dt;
        fx.mesh.position.addScaledVector(fx.vel, dt);
        fx.mesh.material.opacity = 0.8 * (1 - Math.pow(age / fx.life, 4));
        return true;
      }
      if (fx.kind === "spark") {
        const tw = Math.sin((age / fx.life) * Math.PI);
        fx.mesh.scale.setScalar(fx.size * tw * (1 + 0.3 * Math.sin(age * 30)));
        fx.mesh.rotation.y += 5 * dt;
        fx.mesh.position.y += 0.25 * dt;
        fx.mesh.material.opacity = tw;
        return true;
      }
      if (fx.kind === "heart") {
        fx.mesh.position.addScaledVector(fx.vel, dt);
        fx.mesh.position.x += Math.sin(age * 4 + fx.born) * 0.006;
        fx.mesh.rotation.set(0, Math.sin(age * 2) * 0.5, Math.sin(age * 3) * 0.15);
        fx.mesh.quaternion.premultiply(this.camera.quaternion.clone());
        fx.mesh.scale.setScalar(fx.size * easeOutBack(clamp01(age * 3)));
      } else {
        fx.vel.y -= 2.2 * dt;                         // gravity
        fx.vel.multiplyScalar(1 - 1.6 * dt);          // air drag = flutter
        fx.mesh.position.addScaledVector(fx.vel, dt);
        fx.mesh.position.x += Math.sin(age * 5 + fx.born * 7) * 0.01;
        fx.mesh.rotation.x += fx.spin.x * dt; fx.mesh.rotation.y += fx.spin.y * dt; fx.mesh.rotation.z += fx.spin.z * dt;
      }
      fx.mesh.material.opacity = 1 - Math.pow(age / fx.life, 3);
      return true;
    });
    this.renderer.render(this.scene, this.camera);
  }
}
