import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/* ---------- Painted textures ---------- */
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; // same island on every visit
function paint(w, h, draw, repeat = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
const speckle = (base, n, amt) => (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${rnd() > 0.5 ? '255,255,255' : '0,0,0'},${rnd() * amt})`; const s = 1 + rnd() * 3; g.fillRect(rnd() * w, rnd() * h, s, s); } };
const planks = (base, n) => (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${rnd() > 0.5 ? '255,220,170' : '40,15,0'},${rnd() * 0.16})`; g.fillRect((i * w) / n, 0, w / n, h); g.fillStyle = 'rgba(20,8,0,.5)'; g.fillRect((i * w) / n, 0, 2, h); for (let k = 0; k < 14; k++) { g.fillStyle = `rgba(40,15,0,${rnd() * 0.12})`; g.fillRect((i * w) / n + rnd() * (w / n), rnd() * h, 1, 40 + rnd() * 120); } } };
const paving = (base, line, n) => (g, w, h) => { speckle(base, 2500, 0.05)(g, w, h); const s = w / n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { g.fillStyle = `rgba(${rnd() > 0.5 ? '255,255,255' : '0,0,0'},${rnd() * 0.07})`; g.fillRect(x * s, y * s, s, s); g.strokeStyle = line; g.lineWidth = 2; g.strokeRect(x * s, y * s, s, s); } };
export function sign(text, { bg = '#14110c', fg = '#f5bd3d', w = 1024, h = 160, font = 700 } = {}) {
  return paint(w, h, (g) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; let s = h * 0.62; do { g.font = `${font} ${s}px "Alexandria Variable", sans-serif`; s -= 4; } while (g.measureText(text).width > w * 0.9); g.fillText(text, w / 2, h * 0.54); }, false);
}

/* ---------- Materials ---------- */
export function materials() {
  const M = (color, roughness = 0.8, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...more });
  const tex = (map, roughness, scale, more = {}) => { const m = M('#ffffff', roughness, { map, ...more }); m.userData.scale = scale; return m; };
  const leaf = paint(256, 64, (g, w, h) => { g.strokeStyle = '#6f8f3c'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 32); g.lineTo(w, 32); g.stroke(); for (let i = 0; i < 44; i++) { const x = 6 + i * 5.6, l = 30 * Math.sin(Math.min(1, 0.25 + i / 26) * 1.57) * (1 - (i / 44) ** 3 * 0.7); for (const s of [-1, 1]) { g.strokeStyle = ['#4f7a2c', '#5f8d34', '#3f6a28'][i % 3]; g.lineWidth = 3.4; g.beginPath(); g.moveTo(x, 32); g.lineTo(x + 16, 32 + s * l); g.stroke(); } } }, false);
  return {
    plaster: tex(paint(256, 256, speckle('#f6f4ef', 5000, 0.035)), 0.9, 3), cream: tex(paint(256, 256, speckle('#ecdcc0', 5000, 0.05)), 0.9, 3), sand: tex(paint(256, 256, speckle('#d9b98c', 5000, 0.06)), 0.9, 3),
    stone: tex(paint(512, 512, (g, w, h) => { speckle('#a89a86', 4000, 0.09)(g, w, h); for (let y = 0; y < 16; y++) for (let x = -1; x < 6; x++) { const o = (y % 2) * 46; g.fillStyle = `rgba(${rnd() > 0.5 ? '255,240,220' : '50,35,20'},${rnd() * 0.24})`; g.fillRect(x * 92 + o, y * 32, 90, 30); g.strokeStyle = 'rgba(50,40,30,.45)'; g.lineWidth = 2; g.strokeRect(x * 92 + o, y * 32, 92, 32); } }), 0.95, 2.4),
    wood: tex(paint(512, 512, planks('#9a6234', 8)), 0.55, 1.6), deck: tex(paint(512, 512, planks('#b58a5c', 6)), 0.7, 1.4),
    pave: tex(paint(512, 512, paving('#d8d2c6', 'rgba(90,80,70,.35)', 4)), 0.85, 3), road: tex(paint(512, 512, speckle('#45474b', 16000, 0.08)), 0.95, 5), grass: tex(paint(512, 512, speckle('#7ea04a', 24000, 0.12)), 1, 6),
    earth: tex(paint(512, 512, (g, w, h) => { speckle('#8d6747', 9000, 0.12)(g, w, h); for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(60,30,10,${0.08 + rnd() * 0.14})`; g.fillRect(0, rnd() * h, w, 8 + rnd() * 26); } }), 1, 6),
    dark: M('#23262b', 0.45, { metalness: 0.5 }), white: M('#ffffff', 0.5), gold: M('#e6a92e', 0.28, { metalness: 0.85 }), blue: M('#1f62c9', 0.5), red: M('#c2202a', 0.7), terra: M('#c0633d', 0.85), rubber: M('#17181a', 0.9), yellow: M('#f2b632', 0.6), lemon: M('#f7c927', 0.6), pink: M('#e0438f', 0.8, { side: 2 }),
    glass: M('#8fb4c6', 0.06, { metalness: 0.75, emissive: '#ffb65c', emissiveIntensity: 0 }), glassDark: M('#6f97ab', 0.06, { metalness: 0.8 }),
    clear: M('#dff0f5', 0.04, { transparent: true, opacity: 0.16, metalness: 0.2, depthWrite: false }), warm: M('#ffe2ae', 0.8, { emissive: '#ffb14d', emissiveIntensity: 0.25 }), bulb: M('#fff1cc', 0.4, { emissive: '#ffc45e', emissiveIntensity: 0.3 }),
    water: M('#2fb4cf', 0.05, { metalness: 0.25, emissive: '#17a8d0', emissiveIntensity: 0.08 }), leaves: M('#ffffff', 0.85, { side: 2, vertexColors: true }), trunk: M('#8a6a49', 0.95), frond: M('#ffffff', 0.8, { map: leaf, alphaTest: 0.35, side: 2 }),
  };
}

/* ---------- Kit: boxes merged by material, so the whole district costs a few draw calls ---------- */
export class Kit {
  constructor(mats) { this.M = mats; this.parts = new Map(); this.base = new THREE.Matrix4(); }
  at(x, z, ry = 0, y = 0, s = 1) { this.base.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(s, s, s)); return this; }
  add(geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z));
    const m = typeof mat === 'string' ? this.M[mat] : mat, s = m.userData.scale;
    if (s) { const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)); if (ay > ax && ay > az) uv.setXY(i, p.getX(i) / s, p.getZ(i) / s); else if (ax > az) uv.setXY(i, p.getZ(i) / s, p.getY(i) / s); else uv.setXY(i, p.getX(i) / s, p.getY(i) / s); } }
    g.applyMatrix4(this.base); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', ...(m.vertexColors ? ['color'] : [])].includes(k)) g.deleteAttribute(k);
    if (!this.parts.has(m)) this.parts.set(m, []); this.parts.get(m).push(g); return this;
  }
  box(m, w, h, d, x, y, z, ry = 0, rx = 0, rz = 0) { return this.add(new THREE.BoxGeometry(w, h, d), m, x, y + h / 2, z, rx, ry, rz); } // y is the bottom
  cyl(m, r, h, x, y, z, r2 = r, n = 20) { return this.add(new THREE.CylinderGeometry(r2, r, h, n), m, x, y + h / 2, z); }
  ball(m, r, x, y, z, n = 16) { return this.add(new THREE.SphereGeometry(r, n, n * 0.75), m, x, y, z); }
  board(tex, w, h, x, y, z, ry = 0) { const m = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: '#ffffff', emissiveIntensity: 0.15, roughness: 0.6 }); (this.boards ??= []).push(m); return this.add(new THREE.PlaneGeometry(w, h), m, x, y, z, 0, ry); }
  window(x, y, z, w, h, { ry = 0, glass = 'glass', bars = 1, frame = 'dark' } = {}) { // frame, panes, sill
    const c = Math.cos(ry), s = Math.sin(ry), at = (dx, dz) => [x + dx * c + dz * s, z - dx * s + dz * c];
    const p = (m, bw, bh, bd, dx, dy, dz) => { const [px, pz] = at(dx, dz); this.box(m, bw, bh, bd, px, y + dy, pz, ry); };
    p(glass, w, h, 0.06, 0, 0, 0); p(frame, w + 0.12, 0.09, 0.16, 0, -0.05, 0.02); p(frame, w + 0.12, 0.09, 0.16, 0, h - 0.04, 0.02);
    for (let i = 0; i <= bars + 1; i++) p(frame, 0.07, h, 0.14, -w / 2 + (w * i) / (bars + 1), 0, 0.02); return this;
  }
  build() {
    const g = new THREE.Group();
    for (const [m, list] of this.parts) { const mesh = new THREE.Mesh(mergeGeometries(list), m); mesh.castShadow = !m.transparent && ![this.M.grass, this.M.road, this.M.water].includes(m); mesh.receiveShadow = !m.transparent; g.add(mesh); list.forEach((x) => x.dispose()); }
    g.userData.boards = this.boards || []; return g;
  }
}

/* ---------- Garden ---------- */
export function crown(r, n, hue = 0.24, size = 0.24) { // a ball of small leaves whose normals follow the ball, so it shades like a real crown
  const pos = [], nor = [], uv = [], col = [], c = new THREE.Color(), q = new THREE.Quaternion(), v = new THREE.Vector3(), up = new THREE.Vector3(0, 0, 1);
  for (let i = 0; i < n; i++) {
    const d = new THREE.Vector3(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1).normalize(), k = r * (0.72 + rnd() * 0.3) * (1 + 0.14 * Math.sin(d.x * 5) * Math.cos(d.z * 6)); c.setHSL(hue + rnd() * 0.05, 0.5 + rnd() * 0.16, 0.13 + rnd() * 0.1 + d.y * 0.04);
    q.setFromUnitVectors(up, d.clone().add(new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(1.5)).normalize()); const s = size * (0.6 + rnd() * 0.7);
    for (const [a, b] of [[-s, 0], [0, -s * 0.55], [s, 0], [-s, 0], [s, 0], [0, s * 0.55]]) { v.set(a, b, 0).applyQuaternion(q); pos.push(d.x * k + v.x, d.y * k * 0.88 + v.y, d.z * k + v.z); nor.push(d.x, d.y, d.z); uv.push(0, 0); col.push(c.r, c.g, c.b); }
  }
  const g = new THREE.BufferGeometry(); for (const [name, a, s] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) g.setAttribute(name, new THREE.Float32BufferAttribute(a, s)); return g;
}
export function tree(k, x, z, h = 4, r = 1.6, { n = 900, hue, fruit } = {}) {
  k.cyl('trunk', 0.16, h - r * 0.6, x, 0, z, 0.1, 8); k.add(crown(r, n, hue), 'leaves', x, h, z); k.add(crown(r * 0.7, n * 0.4, hue), 'leaves', x + r * 0.55, h - r * 0.35, z + r * 0.3);
  if (fruit) for (let i = 0; i < 14; i++) { const a = rnd() * 6.28, e = rnd() * 1.6 - 0.6; k.ball(fruit, 0.11, x + Math.cos(a) * Math.cos(e) * r, h + Math.sin(e) * r * 0.85, z + Math.sin(a) * Math.cos(e) * r, 8); }
}
export const bush = (k, x, z, r = 0.6, m) => { k.add(crown(r, 260, 0.25, 0.15), 'leaves', x, r * 0.75, z); if (m) for (let i = 0; i < 26; i++) { const a = rnd() * 6.28, e = rnd() * 1.4; k.add(new THREE.PlaneGeometry(0.16, 0.16), m, x + Math.cos(a) * Math.cos(e) * r, r * 0.75 + Math.sin(e) * r * 0.9, z + Math.sin(a) * Math.cos(e) * r, rnd() * 3, rnd() * 3); } };
export function palm(k, x, z, h = 7, lean = 0.5) {
  const a = rnd() * 6.28, n = 9; let px = x, pz = z; for (let i = 0; i < n; i++) { const t = i / n; px = x + Math.cos(a) * lean * t * t; pz = z + Math.sin(a) * lean * t * t; k.cyl('trunk', 0.24 - t * 0.07, h / n + 0.05, px, (h * i) / n, pz, 0.19 - t * 0.06, 10); }
  for (let i = 0; i < 20; i++) {
    const L = 2.9 + rnd() * 0.7, g = new THREE.PlaneGeometry(L, 0.95, 8, 2), p = g.attributes.position, up = 0.9 - (i % 3) * 0.42;
    for (let j = 0; j < p.count; j++) { const t = p.getX(j) / L + 0.5, y = p.getY(j); p.setXYZ(j, t * L * 0.86, up * t * 1.5 - 2.5 * t * t - Math.abs(y) * 0.45, y * (1 - t * 0.35)); }
    g.computeVertexNormals(); k.add(g, 'frond', px, h, pz, 0, i * 2.399 + rnd() * 0.3);
  }
}
export function car(k, mat, x = 0, z = 0, ry = 0) {
  const s = new THREE.Shape(); s.moveTo(-2, 0.32); s.lineTo(-2.02, 0.8); s.quadraticCurveTo(-1.9, 0.98, -1.35, 1.0); s.quadraticCurveTo(-0.9, 1.46, -0.35, 1.47); s.lineTo(0.35, 1.45); s.quadraticCurveTo(0.8, 1.4, 1.2, 0.98); s.quadraticCurveTo(1.95, 0.92, 2.05, 0.7); s.lineTo(2.05, 0.32); s.closePath();
  const w = new THREE.Shape(); w.moveTo(-1.12, 1.0); w.quadraticCurveTo(-0.8, 1.36, -0.35, 1.38); w.lineTo(0.35, 1.36); w.quadraticCurveTo(0.72, 1.3, 1.0, 1.0); w.closePath();
  const c = Math.cos(ry), n = Math.sin(ry), put = (dx, dz) => [x + dx * c + dz * n, z - dx * n + dz * c];
  const ext = (sh, d, bevel) => new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: !!bevel, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 8 }).translate(0, 0, -d / 2);
  k.add(ext(s, 1.5, 0.07), mat, x, 0, z, 0, ry); k.add(ext(w, 1.68, 0), 'glassDark', x, 0, z, 0, ry);
  for (const dx of [-1.25, 1.25]) for (const dz of [-0.8, 0.8]) { const [px, pz] = put(dx, dz); for (const [m, r, d] of [['rubber', 0.34, 0.22], ['dark', 0.2, 0.25]]) k.add(new THREE.CylinderGeometry(r, r, d, 18).rotateX(Math.PI / 2), m, px, 0.34, pz, 0, ry); }
  for (const dz of [-0.55, 0.55]) { let [px, pz] = put(2.09, dz); k.box('bulb', 0.08, 0.14, 0.3, px, 0.62, pz, ry); [px, pz] = put(-2.07, dz); k.box('red', 0.08, 0.14, 0.3, px, 0.7, pz, ry); }
}
const pot = (k, x, z, m = 'terra', r = 0.42) => { k.cyl(m, r * 0.7, r * 1.5, x, 0, z, r, 16); k.add(crown(r * 1.35, 150, 0.26, 0.13), 'leaves', x, r * 2.4, z); };

/* ---------- Buildings. Each faces +z, centred on its own origin. ---------- */
export function villa(k) { // white Tunisian modern villa: stone wing, cantilevered upper floor, blue door, pool
  k.box('pave', 17, 0.12, 14, 0, 0, 1.5); k.box('plaster', 8.4, 3.2, 7, 2.4, 0.12, -2); k.box('stone', 4.2, 3.6, 6, -4.2, 0.12, -2.4);
  k.box('plaster', 11.2, 0.35, 8.6, 1, 3.3, -1.6); k.box('plaster', 9.6, 2.9, 6.4, 0.6, 3.65, -2.4); k.box('plaster', 10.6, 0.32, 8.2, 0.7, 6.5, -1.8); k.box('wood', 10.2, 0.05, 7.6, 0.7, 6.46, -1.8);
  k.box('plaster', 0.4, 2.9, 1.8, 5.6, 3.65, 1.3); k.box('plaster', 0.4, 2.9, 1.8, -4.2, 3.65, 1.3);
  k.window(3.6, 0.3, 1.52, 5.2, 2.6, { bars: 3 }); k.window(2.6, 3.9, 0.83, 5, 2.3, { bars: 2 }); k.window(-2.6, 4.2, 0.83, 1.8, 1.9, { bars: 1 }); k.window(-4.6, 1.1, 0.63, 1.7, 1.6, { bars: 0 }); k.window(6.62, 1, -2.4, 2.4, 1.6, { ry: Math.PI / 2 }); k.window(5.42, 4.2, -2.8, 2.4, 1.6, { ry: Math.PI / 2, glass: 'glassDark' });
  // Sidi Bou Said door: arch, studs, blue screen
  k.box('blue', 1.5, 2.3, 0.12, -1, 0.12, 1.56); k.add(new THREE.CylinderGeometry(0.75, 0.75, 0.12, 24, 1, false, 0, Math.PI).rotateX(-Math.PI / 2).rotateZ(Math.PI / 2), 'blue', -1, 2.42, 1.56);
  for (let i = 0; i < 5; i++) for (const s of [-0.35, 0.35]) k.ball('gold', 0.045, -1 + s, 0.5 + i * 0.42, 1.64, 8);
  for (let i = 0; i < 9; i++) k.box('wood', 0.09, 2.85, 0.14, -4.05 + i * 0.27, 3.67, 1.95); // slatted screen
  k.box('clear', 7.4, 0.95, 0.05, 1.8, 3.68, 2.5); k.box('dark', 7.4, 0.06, 0.1, 1.8, 4.62, 2.5);
  for (let i = 0; i < 3; i++) k.box('pave', 3 - i * 0.2, 0.1, 0.5, -1, 0.1 - i * 0.03, 2.1 + i * 0.5);
  k.box('white', 7.2, 0.2, 3.6, 3.6, 0.06, 5.6); k.box('water', 6.6, 0.06, 3, 3.6, 0.22, 5.6); k.box('deck', 3, 0.08, 3.4, -1.9, 0.12, 5.6);
  for (const z of [4.8, 6.3]) { k.box('white', 1.9, 0.18, 0.7, -1.9, 0.32, z); k.box('white', 0.75, 0.12, 0.7, -2.7, 0.62, z, 0, 0, -0.6); k.box('dark', 1.7, 0.14, 0.08, -1.9, 0.2, z); }
  k.cyl('dark', 0.04, 2.5, -1.9, 0.2, 5.55); k.add(new THREE.ConeGeometry(1.5, 0.5, 8), 'yellow', -1.9, 2.75, 5.55);
  k.box('plaster', 0.25, 1.1, 14, -8.4, 0, 1.5); k.box('plaster', 5.4, 1.1, 0.25, -5.7, 0, 8.4); k.box('plaster', 8.2, 1.1, 0.25, 4.4, 0, 8.4); for (const x of [-3, 0.3]) { k.box('plaster', 0.5, 1.7, 0.5, x, 0, 8.4); k.ball('bulb', 0.2, x, 1.88, 8.4); }
  for (const [x, z] of [[-7.4, 6], [-7.5, 2.5], [7.9, 7.6], [-5.6, 7.4]]) bush(k, x, z, 0.8, 'pink'); pot(k, -2.4, 2.2, 'terra'); pot(k, 0.4, 2.2, 'terra'); palm(k, -6.6, 4.6, 7.4, 0.9); palm(k, 8, 2.6, 8.6, -0.8);
}
export function apartments(k, label = 'S+2') { // six floors, balconies, gold entrance
  k.box('pave', 14, 0.12, 13, 0, 0, 0.6); k.box('stone', 11, 3.4, 8.6, 0, 0.1, -1);
  for (let f = 0; f < 5; f++) {
    const y = 3.5 + f * 3; k.box(f % 2 ? 'plaster' : 'cream', 11, 3, 8.6, 0, y, -1); k.box('plaster', 11.4, 0.22, 9, 0, y - 0.05, -1);
    for (const [i, x] of [-3.6, 0, 3.6].entries()) {
      const g = (f * 3 + i * 2) % 5 < 3 ? 'glass' : 'glassDark'; k.window(x, y + 0.35, 3.33, i === 1 ? 1.6 : 2.5, i === 1 ? 1.7 : 2.25, { bars: 1, glass: g });
      if (i !== 1) { k.box('plaster', 3.3, 0.2, 1.7, x, y - 0.03, 4.1); k.box('clear', 3.2, 0.9, 0.05, x, y + 0.2, 4.9); k.box('dark', 3.3, 0.07, 0.09, x, y + 1.08, 4.9); for (const s of [-1.6, 1.6]) k.box('dark', 0.05, 0.95, 1.6, x + s, y + 0.18, 4.1); if ((f + i) % 2) pot(k.at2(y + 0.17), x + 1.1, 4.4, 'terra', 0.26), k.at2(0); }
    }
    for (const z of [-3.2, 1]) for (const s of [-1, 1]) k.window(s * 5.53, y + 0.7, z, 1.6, 1.5, { ry: (s * Math.PI) / 2, glass: (f + z) % 2 > 0 ? 'glass' : 'glassDark' });
  }
  k.box('plaster', 11.6, 0.5, 9.2, 0, 18.4, -1); k.box('plaster', 3.4, 1.8, 3, 2, 18.6, -2.4); for (let i = 0; i < 3; i++) { k.box('dark', 1.8, 0.06, 1.1, -3 + i * 2, 19.3, 1, 0, 0.5); }
  k.box('glass', 2.2, 2.7, 0.1, 0, 0.12, 3.35); k.box('gold', 2.9, 0.18, 1.7, 0, 2.95, 4.1); for (const s of [-1.35, 1.35]) k.box('gold', 0.12, 2.9, 0.12, s, 0.1, 4.8);
  for (const x of [-3.5, 3.5]) k.window(x, 0.7, 3.33, 2.8, 2, { bars: 2 }); k.board(sign(label, { h: 512 }), 1.1, 0.55, 0, 3.42, 4.96);
  for (const x of [-6, 6]) { bush(k, x, 5.6, 0.7); tree(k, x, 2.6, 4.4, 1.3, { n: 600 }); }
}
export function shop(k, name = 'FONDS DE COMMERCE') { // see-through shop front with stock on the shelves
  k.box('pave', 12, 0.12, 12, 0, 0, 1); k.box('plaster', 10, 0.3, 8, 0, 0.05, -1.6); k.box('plaster', 10, 4.2, 0.3, 0, 0.1, -5.4); for (const s of [-1, 1]) k.box('plaster', 0.35, 4.2, 8, s * 4.85, 0.1, -1.6);
  k.box('warm', 9.2, 3.8, 0.1, 0, 0.3, -5.1); k.box('dark', 10.3, 1.15, 8.3, 0, 3.7, -1.6); k.box('gold', 10.4, 0.08, 8.4, 0, 4.85, -1.6); k.box('pave', 10.2, 0.1, 8.2, 0, 4.86, -1.6); k.box('white', 1.4, 0.8, 1, 2.6, 4.9, -3); k.board(sign(name), 7.4, 0.86, 0, 4.28, 2.57); k.box('bulb', 9, 0.05, 0.4, 0, 3.66, -1);
  for (let s = 0; s < 3; s++) for (let i = 0; i < 15; i++) { if (!i) k.box('wood', 8.8, 0.08, 0.6, 0, 0.9 + s, -4.7); k.box(['blue', 'red', 'yellow', 'white', 'terra'][(i * 7 + s * 3) % 5], 0.34, 0.35 + ((i * 5 + s) % 4) * 0.09, 0.3, -4.1 + i * 0.58, 0.98 + s, -4.7); }
  for (const x of [-2.4, 1.2]) { k.box('wood', 1.9, 0.85, 0.9, x, 0.35, -1.6); for (let i = 0; i < 3; i++) k.box(['yellow', 'blue', 'red'][i], 0.36, 0.3, 0.36, x - 0.6 + i * 0.6, 1.2, -1.6); }
  k.box('clear', 5.9, 3.1, 0.05, -1.7, 0.4, 2.3); k.box('clear', 1.7, 3.1, 0.05, 3.5, 0.4, 2.3); for (const x of [-4.7, -2.7, -0.7, 1.3, 2.6, 4.5]) k.box('dark', 0.09, 3.3, 0.12, x, 0.35, 2.3); k.box('dark', 9.3, 0.12, 0.16, 0, 0.3, 2.3); k.box('gold', 0.05, 0.9, 0.08, 1.5, 1.2, 2.44);
  for (let i = 0; i < 14; i++) k.box(i % 2 ? 'white' : 'red', 9.9 / 14, 0.05, 1.9, -4.95 + 9.9 / 28 + (i * 9.9) / 14, 3.35, 3.2, 0, 0.32); for (const x of [-4.4, 4.4]) pot(k, x, 3.8, 'dark', 0.45);
}
export function cafe(k, name = 'CAFÉ') { // corner café: terrace, umbrellas, string lights
  k.box('pave', 14, 0.12, 14, 0, 0, 1.6); k.box('sand', 9.4, 4, 0.3, 0, 0.1, -5); k.box('sand', 0.35, 4, 7, 4.55, 0.1, -1.6); k.box('sand', 0.35, 4, 7, -4.55, 0.1, -1.6); k.box('sand', 9.8, 1, 7.6, 0, 3.7, -1.5); k.box('gold', 9.9, 0.08, 7.7, 0, 4.7, -1.5); k.box('terra', 9.7, 0.1, 7.5, 0, 4.71, -1.5); k.box('white', 1.4, 0.8, 1, -2.6, 4.75, -3);
  k.box('warm', 8.7, 3.4, 0.1, 0, 0.2, -4.75); k.box('wood', 5, 1.1, 0.8, -1, 0.2, -2.8); k.box('dark', 5.2, 0.08, 1, -1, 1.3, -2.8); k.box('gold', 0.9, 0.6, 0.6, -2, 1.38, -2.8); for (let i = 0; i < 12; i++) { k.cyl(['yellow', 'white', 'terra', 'blue'][i % 4], 0.09, 0.34, -3 + i * 0.4, 2.2, -4.4); } k.box('wood', 5.4, 0.07, 0.5, -0.8, 2.13, -4.4);
  for (const x of [-2.6, 0, 2.6]) { k.cyl('dark', 0.015, 0.7, x, 2.9, -1.4); k.ball('bulb', 0.2, x, 2.8, -1.4); }
  for (const x of [-4.4, -2.2, 0, 2.2, 4.4]) k.box('wood', 0.16, 3.5, 0.2, x, 0.2, 1.9); k.box('clear', 8.7, 3.4, 0.05, 0, 0.2, 1.85); k.board(sign(name, { bg: '#7a4a24', fg: '#fff4dd' }), 4.6, 0.72, 0, 4.2, 2.32);
  for (const [i, [x, z]] of [[-4.4, 4.6], [-0.3, 5], [4, 4.6], [-2.4, 7], [2.2, 7.1]].entries()) { cafeTable(k, x, z); if (i < 3) { k.cyl('wood', 0.05, 2.9, x, 0.1, z); k.add(new THREE.ConeGeometry(1.7, 0.6, 8), i === 1 ? 'red' : 'white', x, 3.15, z); } }
  for (const x of [-6.4, 6.4]) { k.cyl('dark', 0.06, 4.2, x, 0.1, 8); } for (let i = 0; i <= 22; i++) { const t = i / 22; k.ball('bulb', 0.1, -6.4 + 12.8 * t, 4.2 - Math.sin(t * Math.PI * 3) ** 2 * 0.55, 8, 8); for (const s of [-1, 1]) if (i % 2) k.ball('bulb', 0.1, s * (4.8 + 1.6 * t), 4.3 - Math.sin(t * Math.PI) * 0.5, 2 + 6 * t, 8); }
  for (const x of [-6.2, 6.2]) pot(k, x, 3, 'terra', 0.5);
}
export function cafeTable(k, x, z) { k.cyl('dark', 0.05, 0.72, x, 0.12, z); k.cyl('wood', 0.5, 0.05, x, 0.82, z); k.cyl('dark', 0.3, 0.04, x, 0.12, z); k.cyl('white', 0.07, 0.11, x + 0.16, 0.87, z, 0.09, 12); k.cyl('white', 0.07, 0.11, x - 0.2, 0.87, z + 0.1, 0.09, 12); for (const a of [0.6, 2.7, 4.6]) { const cx = x + Math.cos(a) * 0.95, cz = z + Math.sin(a) * 0.95; k.box('wood', 0.45, 0.05, 0.45, cx, 0.55, cz, -a); k.box('wood', 0.05, 0.5, 0.45, cx + Math.cos(a) * 0.22, 0.6, cz + Math.sin(a) * 0.22, -a); for (const [u, v] of [[-1, -1], [1, 1], [1, -1], [-1, 1]]) k.cyl('dark', 0.02, 0.45, cx + u * 0.17, 0.12, cz + v * 0.17, 0.02, 6); } }
Kit.prototype.at2 = function (y) { const p = new THREE.Vector3().setFromMatrixPosition(this.base); this.base.setPosition(p.x, y, p.z); return this; }; // same spot, other height

export const SPOTS = { villa: [-21, -5, 0], apartments: [-2.5, -8, 0], shop: [12, -5.5, 0], cafe: [25.5, -5.5, 0] };
export function district(mats) {
  const groups = {}; for (const [name, make] of Object.entries({ villa, apartments, shop, cafe })) { const k = new Kit(mats), [x, z, r] = SPOTS[name]; k.at(x, z, r); make(k); groups[name] = k.build(); groups[name].name = name; }
  const k = new Kit(mats), W = 72, D = 40, slab = (m, w, d, h, y, r, z = 2) => { const s = new THREE.Shape(), a = w / 2, b = d / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b); k.add(new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 10 }).rotateX(-Math.PI / 2), m, 0, y - h, z); };
  slab('grass', W, D, 0.7, 0, 7); slab('earth', W - 0.5, D - 0.5, 2.6, -0.7, 7); slab('earth', W - 9, D - 9, 2, -3.3, 9); slab('earth', W - 26, D - 19, 1.8, -5.3, 9);
  k.box('road', W, 0.06, 6.4, 0, 0, 9.4); for (const z of [5.5, 13.3]) k.box('pave', W, 0.16, 1.4, 0, 0, z); for (let x = -34; x < 35; x += 4) k.box('white', 1.9, 0.02, 0.16, x, 0.06, 9.4); for (let i = 0; i < 7; i++) k.box('white', 3, 0.02, 0.45, 3.6, 0.06, 6.9 + i * 0.84);
  for (const x of [-31.6, -11.2, 5.4, 18.7, 33.4]) { k.cyl('dark', 0.07, 5, x, 0, 5.4, 0.05, 8); k.box('dark', 0.1, 0.08, 1.6, x, 5, 6.1); k.box('bulb', 0.24, 0.09, 0.7, x, 4.92, 6.7); }
  for (const [x, z, h, r] of [[-33, -8, 4.6, 1.9], [-31, -13, 5.4, 2.2], [-12, -13, 5, 2], [-10.6, -4, 4, 1.4], [5.2, -12, 5.2, 2], [18.8, -12, 5, 2], [32.6, -13, 4.6, 1.8]]) tree(k, x, z, h, r);
  const f = new Kit(mats); // the near side of the park folds away when the camera comes close
  for (const [x, z, h, r] of [[-24, 18, 4.2, 1.7], [-8, 17.6, 4.6, 1.8], [23, 18.4, 4.4, 1.7]]) tree(f, x, z, h, r);
  for (const [x, z] of [[-16, 17], [1, 18.4], [14, 17]]) tree(f, x, z, 3.2, 1.35, { n: 700, fruit: 'lemon' }); for (const [x, z] of [[-30, 17], [31, 16.6], [8, 18.6]]) palm(f, x, z, 6.6, 0.8);
  for (let i = 0; i < 16; i++) bush(f, -32 + i * 4.3 + rnd(), 15.4 + rnd() * 0.6, 0.45 + rnd() * 0.2, i % 3 ? null : 'pink');
  for (const x of [-20, 18]) { f.box('wood', 2, 0.1, 0.55, x, 0.5, 16.4); f.box('wood', 2, 0.5, 0.08, x, 0.75, 16.7); for (const s of [-0.8, 0.8]) f.box('dark', 0.08, 0.5, 0.5, x + s, 0, 16.4); }
  car(k, 'white', -9.4, 6.9); car(k, 'dark', 19, 6.9);
  groups.ground = k.build(); groups.front = f.build(); const movers = ['yellow', 'blue'].map((m) => { const c = new Kit(mats); car(c, m); return c.build(); });
  return { groups, movers };
}
