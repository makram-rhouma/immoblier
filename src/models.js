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
export function sign(text, { bg = '#14124a', fg = '#ffc933', w = 1024, h = 160, font = 700 } = {}) {
  return paint(w, h, (g) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; let s = h * 0.62; do { g.font = `${font} ${s}px Lalezar, sans-serif`; s -= 4; } while (g.measureText(text).width > w * 0.9); g.fillText(text, w / 2, h * 0.54); }, false);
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
    dark: M('#23262b', 0.45, { metalness: 0.5 }), white: M('#ffffff', 0.5), gold: M('#ffc933', 0.35, { metalness: 0.55 }), blue: M('#2436e8', 0.5), red: M('#ff3f86', 0.7), terra: M('#c0633d', 0.85), rubber: M('#17181a', 0.9), yellow: M('#ffc933', 0.6), lemon: M('#f7c927', 0.6), pink: M('#ff2f7d', 0.8, { side: 2 }),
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
Kit.prototype.at2 = function (y) { const p = new THREE.Vector3().setFromMatrixPosition(this.base), k = new THREE.Vector3().setFromMatrixScale(this.base).y; this.base.setPosition(p.x, y * k, p.z); return this; }; // same spot, other height

export function studio(k) { // a furnished room with two walls missing
  k.box('wood', 10, 0.3, 9, 0, 0, 0); k.box('white', 10, 5, 0.3, 0, 0.3, -4.35); k.box('white', 0.3, 5, 9, -4.85, 0.3, 0); k.window(2, 1.9, -4.15, 3.4, 2.3, { bars: 1, frame: 'blue' }); k.window(-4.65, 1.9, 1.4, 2.6, 2.2, { ry: Math.PI / 2, frame: 'blue' });
  k.box('wood', 3.4, 0.5, 4.4, -2.6, 0.45, -1.8); k.box('white', 3.2, 0.5, 4.2, -2.6, 0.95, -1.8); k.box('pink', 3.3, 0.32, 2.7, -2.6, 1.22, -1.05); k.box('wood', 3.6, 1.9, 0.2, -2.6, 0.3, -4.1); for (const x of [-3.4, -1.8]) k.box('yellow', 1.2, 0.35, 0.7, x, 1.45, -3.4, 0, -0.35);
  k.box('wood', 3.2, 0.14, 1.4, 2.6, 1.7, -3.3); for (const x of [1.2, 4]) k.box('dark', 0.1, 1.4, 1.2, x, 0.3, -3.3); k.box('dark', 1.3, 0.85, 0.08, 2.5, 2, -3.6); k.box('blue', 0.9, 0.12, 0.9, 2.6, 1.1, -1.9); k.box('blue', 0.9, 1, 0.12, 2.6, 1.2, -1.5); k.cyl('dark', 0.06, 0.8, 2.6, 0.3, -1.9);
  k.cyl('blue', 2.1, 0.05, 1.8, 0.31, 1.6, 2.1, 36); k.cyl('yellow', 1.5, 0.06, 1.8, 0.32, 1.6, 1.5, 36); k.cyl('white', 0.75, 0.08, 1.8, 1.1, 1.6); k.cyl('dark', 0.06, 0.8, 1.8, 0.3, 1.6); k.cyl('gold', 0.05, 3.4, -4, 0.3, 2.9); k.add(new THREE.ConeGeometry(0.75, 0.8, 20, 1, true), 'warm', -4, 3.9, 2.9); pot(k, 4.2, 2.8, 'terra', 0.5); pot(k, 4.2, -1.2, 'yellow', 0.4);
}
export function office(k) {
  k.box('pave', 11, 0.3, 9.4, 0, 0, 0); k.box('white', 11, 5, 0.3, 0, 0.3, -4.55); k.box('white', 0.3, 5, 9.4, -5.35, 0.3, 0); for (const x of [-3, 0.6, 4]) k.window(x, 1.6, -4.35, 2.6, 2.8, { bars: 0, frame: 'dark' });
  for (const [x, z, c] of [[-3, -2.4, 'yellow'], [1, -2.4, 'red'], [-3, 1.2, 'blue'], [1, 1.2, 'yellow']]) { k.box('wood', 2.9, 0.13, 1.4, x, 1.6, z); for (const d of [-1.3, 1.3]) k.box('dark', 0.1, 1.3, 1.2, x + d, 0.3, z); k.box('dark', 1.3, 0.8, 0.07, x, 2, z - 0.35); k.box('glass', 1.2, 0.68, 0.02, x, 2.06, z - 0.3); k.box('dark', 0.1, 0.3, 0.1, x, 1.72, z - 0.38); k.box(c, 0.9, 0.12, 0.9, x, 1.05, z + 1.4); k.box(c, 0.9, 1, 0.12, x, 1.2, z + 1.85); k.cyl('dark', 0.06, 0.8, x, 0.3, z + 1.4); }
  for (const x of [-3, 1]) { k.cyl('dark', 0.02, 1.2, x, 4.1, -0.6); k.add(new THREE.ConeGeometry(0.6, 0.5, 20, 1, true), 'yellow', x, 4, -0.6); k.ball('bulb', 0.2, x, 3.8, -0.6); }
  pot(k, 4.6, 3.4, 'blue', 0.55); pot(k, 4.6, -3.4, 'terra', 0.5); k.cyl('white', 0.8, 0.1, 4, 1.5, 0.6); k.cyl('dark', 0.07, 1.2, 4, 0.3, 0.6);
}

/* ---------- The seven doors ---------- */
export const LEN = 34, HALF = 2.1, SPRING = 3.7;
// Each world: its colour, a darker shade, sky top and bottom. A door wears the colour of the world behind it.
export const WORLDS = [['villa', '#2f45f2', '#1c2cc0', '#4fb6ff', '#dff3ff'], ['apartments', '#ffc21f', '#f09a00', '#27b4ff', '#c9f1ff'], ['studio', '#ff4f92', '#dc2468', '#56c8ff', '#ffe3ef'], ['shop', '#ff6b35', '#d94812', '#38bdf0', '#fff0cf'], ['office', '#00ab92', '#007c6c', '#6d9dff', '#ffe0c2'], ['cafe', '#5a35dd', '#3b1fb0', '#1c1263', '#ff6aa6']];
const arch = (w, h, x = 0, y = 0) => { const p = new THREE.Shape(); p.moveTo(x - w, y); p.lineTo(x + w, y); p.lineTo(x + w, y + h); p.absarc(x, y + h, w, 0, Math.PI, false); p.lineTo(x - w, y); return p; };
const thick = (s, d, n = 24) => new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: n });
const lime = (c) => { const m = new THREE.MeshStandardMaterial({ map: paint(256, 256, speckle(c, 5000, 0.045)), roughness: 0.92 }); m.userData.scale = 4; return m; };
// Zellige: eight-pointed stars on a two-colour ground.
const zellige = (a, b, c, scale = 2) => { const m = new THREE.MeshStandardMaterial({ roughness: 0.45, map: paint(256, 256, (g, w) => { g.fillStyle = a; g.fillRect(0, 0, w, w); g.translate(w / 2, w / 2); const sq = (r, f) => { g.fillStyle = f; for (const t of [0, Math.PI / 4]) { g.save(); g.rotate(t); g.fillRect(-r, -r, r * 2, r * 2); g.restore(); } }; sq(74, b); sq(50, c); sq(26, a); g.fillStyle = b; for (const x of [-1, 1]) for (const y of [-1, 1]) { g.save(); g.translate(x * 128, y * 128); g.rotate(Math.PI / 4); g.fillRect(-30, -30, 60, 60); g.restore(); } g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 3; g.strokeRect(-126, -126, 252, 252); }) }); m.userData.scale = scale; return m; };

export function door(M, color, dark) { // two studded leaves hinged at the jambs; origin at the threshold
  const g = new THREE.Group(), paintM = new THREE.MeshStandardMaterial({ color, roughness: 0.42 }), deep = new THREE.MeshStandardMaterial({ color: dark, roughness: 0.5 });
  g.userData.leaves = [1, -1].map((d) => {
    const s = new THREE.Shape(), W = HALF - 0.02; s.moveTo(0, 0); s.lineTo(d * W, 0); s.lineTo(d * W, SPRING + W); s.absarc(d * W, SPRING, W, Math.PI / 2, d > 0 ? Math.PI : 0, d < 0); s.lineTo(0, 0);
    const k = new Kit(M), X = (x) => d * x; k.add(thick(s, 0.2, 16), paintM, 0, 0.03, -0.1);
    k.box(deep, 1.5, 0.1, 0.06, X(1.05), 0.55, 0.12); k.box(deep, 1.5, 0.1, 0.06, X(1.05), 3.55, 0.12); k.box(deep, 0.1, 5.4, 0.1, X(W - 0.06), 0.1, 0.12);
    const nail = (x, y, r = 0.05) => k.ball('nail', r, X(x), y, 0.11, 8), ring = (cx, cy, r, n, a0 = 0, a1 = Math.PI * 2) => { for (let i = 0; i < n; i++) { const a = a0 + ((a1 - a0) * i) / n; nail(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } };
    for (let y = 0.3; y < SPRING; y += 0.24) { nail(0.2, y); nail(1.82, y); } for (let a = 0.12; a < 1.5; a += 0.13) nail(W - Math.cos(a) * 1.85, SPRING + Math.sin(a) * 1.85);
    ring(1.02, 2.35, 0.62, 22); ring(1.02, 2.35, 0.4, 14); ring(1.02, 2.35, 0.18, 7); nail(1.02, 2.35, 0.08); ring(1.02, 1.05, 0.34, 12); nail(1.02, 1.05, 0.08); ring(1.2, 4.25, 0.36, 13); nail(1.2, 4.25, 0.08); for (const x of [0.5, 0.75, 1, 1.25, 1.5]) nail(x, 1.55, 0.045);
    k.add(new THREE.TorusGeometry(0.17, 0.045, 10, 24), 'gold', X(1.62), 2.1, 0.2); k.ball('gold', 0.085, X(1.62), 2.3, 0.16, 12);
    const leaf = k.build(); leaf.position.x = -d * HALF; g.add(leaf); return leaf;
  });
  return g;
}
function wall(k, m, frame, tile, z, w, h, plaque) { // a wall with an arched opening, its frame and its number
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.lineTo(-w / 2, h); s.closePath(); s.holes.push(arch(HALF, SPRING)); k.add(thick(s, 0.9), m, 0, 0, z - 0.9);
  const f = arch(HALF + 0.55, SPRING); f.holes.push(arch(HALF, SPRING)); k.add(thick(f, 0.28), frame, 0, 0, z - 0.02); const b = arch(HALF + 1.15, SPRING); b.holes.push(arch(HALF + 0.55, SPRING)); k.add(thick(b, 0.12), tile, 0, 0, z - 0.01); k.box(frame, 6.6, 0.16, 1.5, 0, 0, z + 0.4);
  k.board(sign(plaque, { w: 256, h: 256, bg: '#ffffff', fg: '#2436e8' }), 1, 1, 0, SPRING + HALF + 1.95, z + 0.06); k.box('blue', 1.16, 1.16, 0.05, 0, SPRING + HALF + 1.37, z + 0.01);
}
const vine = (k, x, y, z, n, r = 0.8) => { for (let i = 0; i < n; i++) { const t = i / n, px = x + Math.sin(i * 1.9) * r * 0.9 + t * 1.2, py = y - t * r * 5.2, q = r * (1 - t * 0.55); k.add(crown(q, 150, 0.27, 0.17), 'leaves', px, py, z); for (let j = 0; j < 90; j++) { const a = rnd() * 6.28, e = rnd() * 3.14 - 1.57; k.add(new THREE.PlaneGeometry(0.24, 0.24), 'pink', px + Math.cos(a) * Math.cos(e) * q * 1.1, py + Math.sin(e) * q, z + Math.abs(Math.sin(a) * Math.cos(e)) * q * 1.15, rnd() * 3, rnd() * 3); } } };
export function cat(M) { // sits by the door and watches the visitor
  const g = new THREE.Group(), b = new Kit(M), h = new Kit(M), t = new Kit(M);
  b.add(new THREE.SphereGeometry(0.42, 20, 16).scale(0.85, 1.25, 0.95), 'nail', 0, 0.5, 0); b.add(new THREE.SphereGeometry(0.3, 16, 12).scale(0.8, 1.2, 0.8), 'nail', 0, 0.85, 0.12); for (const x of [-0.14, 0.14]) { b.cyl('nail', 0.075, 0.6, x, 0, 0.32); b.ball('white', 0.095, x, 0.06, 0.38, 10); }
  h.add(new THREE.SphereGeometry(0.31, 20, 16).scale(1.08, 0.92, 0.95), 'nail'); for (const x of [-0.18, 0.18]) { h.add(new THREE.ConeGeometry(0.12, 0.24, 4), 'nail', x, 0.3, 0, 0, 0, -x * 1.2); h.add(new THREE.SphereGeometry(0.072, 12, 10).scale(1, 1.1, 0.5), 'eye', x * 0.68, 0.04, 0.27); h.add(new THREE.SphereGeometry(0.035, 8, 8).scale(0.6, 1.4, 0.5), 'nail', x * 0.68, 0.04, 0.305); } h.ball('pink', 0.028, 0, -0.06, 0.3, 8);
  t.add(new THREE.TorusGeometry(0.42, 0.065, 8, 20, 2.6), 'nail', 0.42, 0, 0);
  const [B, H, Tl] = [b.build(), h.build(), t.build()]; H.position.set(0, 1.32, 0.16); Tl.position.set(0.05, 0.1, -0.25); g.add(B, H, Tl); g.userData = { head: H, tail: Tl }; return g;
}
const HOMES = { villa: [villa, 0.36], apartments: [apartments, 0.27], studio: [studio, 0.5], shop: [shop, 0.44], office: [office, 0.47], cafe: [cafe, 0.4] };
function home(M, name) { // the property on its own flying piece of land
  const k = new Kit(M), [make, s] = HOMES[name], room = name === 'studio' || name === 'office', R = room ? 3.6 : 3.95; k.at(0, room ? 0 : -0.3, 0, 0, s); make(k); if (name === 'apartments') { car(k, 'yellow', -2.6, 6.9); } k.at(0, 0);
  k.cyl('grass', R, 0.35, 0, -0.35, 0, R * 1.02, 40); k.add(new THREE.CylinderGeometry(R * 0.98, R * 0.62, 1, 14), 'earth', 0, -0.85, 0); k.add(new THREE.CylinderGeometry(R * 0.62, R * 0.12, 1.5, 11), 'earth', 0, -2.1, 0);
  if (room) for (const a of [0.7, 2.2, 5.4]) bush(k, Math.cos(a) * 3.1, Math.sin(a) * 3.1, 0.4, 'pink');
  for (let c = 0; c < 3; c++) for (let j = 0; j < 4; j++) k.ball('cloud', 0.5 + ((j * 7 + c) % 3) * 0.16, Math.cos(c * 2.3 + 0.6) * (R + 0.2) + (j - 1.5) * 0.62, -1.5 - c * 0.35 + (j % 2) * 0.2, Math.sin(c * 2.3 + 0.6) * (R - 0.6), 14);
  return k.build();
}
export function build(M) {
  Object.assign(M, { nail: new THREE.MeshStandardMaterial({ color: '#14124a', roughness: 0.4, metalness: 0.25 }), eye: new THREE.MeshStandardMaterial({ color: '#ffd23e', emissive: '#ffb800', emissiveIntensity: 0.7 }), cloud: new THREE.MeshStandardMaterial({ color: '#fff', roughness: 1, emissive: '#fff', emissiveIntensity: 0.12 }), glow: new THREE.MeshBasicMaterial({ color: '#fff1b0', toneMapped: false }) });
  const root = new THREE.Group(), doors = [], homes = [], rooms = [], front = new Kit(M), white = lime('#fbfbff'), blueTile = zellige('#ffffff', '#2f45f2', '#ffc933', 1.2);
  // 0. The street: a limewashed front with the blue door
  const ochre = lime('#f3cf8e'); wall(front, white, ochre, blueTile, 0, 70, 9.6, '1'); front.box(zellige('#e9ecff', '#cdd5ff', '#ffffff', 2.4), 70, 0.1, 40, 0, -0.1, 19.9); front.box('white', 70, 0.35, 1.3, 0, 9.6, -0.45);
  for (const x of [7]) { front.box('blue', 2.7, 3.3, 0.5, x, 2.7, 0.2); front.box('nail', 2.2, 2.7, 0.1, x, 3, 0.44); for (let i = 0; i < 9; i++) { front.box('blue', 0.07, 2.7, 0.08, x - 1.04 + i * 0.26, 3, 0.5); front.box('blue', 2.2, 0.07, 0.08, x, 3.05 + i * 0.32, 0.52); } front.box('blue', 3, 0.16, 0.9, x, 2.6, 0.4); }
  vine(front, 3.5, 9.7, 0.4, 12, 1); vine(front, -4.9, 9.9, 0.35, 5, 0.75); for (const [x, z, m, r] of [[-3.7, 1.1, 'terra', 0.5], [3.6, 1, 'blue', 0.45], [4.7, 1.3, 'terra', 0.6], [9, 1.2, 'yellow', 0.5]]) pot(front, x, z, m, r); tree(front, 11.5, 3, 4.2, 1.5, { n: 700, fruit: 'lemon' });
  const street = front.build(); root.add(street); rooms.push(street);
  WORLDS.forEach(([name, c, d], i) => {
    const k = new Kit(M), z0 = -LEN * i, z1 = z0 - LEN, m = lime(c), dk = lime(d), next = WORLDS[i + 1]?.[1] || '#ffc933', H = [10.4, 12, 9.6, 11, 10, 11.4][i];
    k.box(zellige(d, c, '#ffffff', 2.6), 24, 0.1, LEN, 0, -0.1, z0 - LEN / 2); wall(k, m, 'white', zellige('#ffffff', next, d, 1.2), z1, 24, H, String(i + 2));
    for (const s of [-1, 1]) { // stacked blocks, stairs that lead to the roofs, blind arches
      for (let j = 0; j < 5; j++) { const h = 5 + ((i * 3 + j * 5 + (s > 0 ? 2 : 0)) % 7) * 1.05, x = s * (10.6 - ((i + j) % 2) * 1.5), z = z0 - 4.4 - j * 6.6; k.box(m, 5, h, 6.6, x + s * 1.2, 0, z); const a = arch(1.15, 2.1); k.add(thick(a, 0.08, 14), dk, x - s * 1.36, 0.9 + (j % 2) * 1.1, z - s * 0, 0, -s * Math.PI / 2); if (h > 8) k.add(thick(arch(0.5, 0.7), 0.08, 12), 'white', x - s * 1.36, h - 2.4, z, 0, -s * Math.PI / 2); }
      for (let q = 0; q < 10; q++) k.box(q % 2 ? m : dk, 2.4, 0.42 * (q + 1), 0.8, s * 7.4, 0, z0 - (s > 0 ? 9 : 17) - q * 0.8);
      pot(k, s * 4.4, z1 + 1.4, 'white', 0.55); if ((i + (s > 0)) % 2 && i < 5) palm(k, s * 6.2, z1 + 5, 6.4, 0.7); else tree(k, s * 6.3, z1 + 5, 3.8, 1.4, { n: 600, fruit: i % 2 ? 'lemon' : 'pink' });
    }
    if (i % 2 === 0) vine(k, 4.2, H, z1 + 0.4, 8, 0.8); if (name === 'cafe') for (let r = 0; r < 4; r++) for (let q = 0; q <= 20; q++) k.ball('bulb', 0.11, -9 + q * 0.9, 8.6 - Math.sin((q / 20) * Math.PI) * 1.8, z0 - 6 - r * 7, 8);
    const g = k.build(); root.add(g); rooms.push(g); const h = home(M, name); h.position.set(0, 3, z0 - 20); root.add(h); homes.push(h);
  });
  for (let i = 0; i < 7; i++) { const [c, d] = WORLDS[i] ? [WORLDS[i][1], WORLDS[i][2]] : ['#ffc933', '#f09a00'], x = door(M, c, d); x.position.z = -LEN * i - 0.35; root.add(x); doors.push(x); }
  const light = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), M.glow); light.position.set(0, 5, -LEN * 6 - 1.6); root.add(light);
  const cats = [[-2.95, 1.15, 0], [3.1, -LEN * 6 + 1.3, 0]].map(([x, z]) => { const c = cat(M); c.position.set(x, 0.16, z); c.scale.setScalar(1.15); root.add(c); return c; });
  return { root, doors, homes, rooms, light, cats };
}
