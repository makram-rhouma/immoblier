import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { materials, district, Kit } from './models.js';

const V = (a) => new THREE.Vector3(...a), C = (h) => new THREE.Color(h);
// One stop per scroll step: camera, target, field of view, then the hour of the day.
const WIDE = [[[24, 22, 76], [0, 4, 0], 36], [[-13, 4.4, 17], [-21.4, 3.3, -4], 46], [[11, 5.5, 18], [-2.5, 8.6, -8], 58], [[5, 3.4, 14], [12, 3, -5], 48], [[32.5, 3.4, 14.4], [25.4, 2.6, -4], 50]];
const TALL = [[[58, 36, 58], [1, 3, 1], 46], [[-12, 5, 22], [-21, 3.4, -4], 52], [[11, 6, 24], [-2.5, 9, -8], 62], [[7, 3.6, 19], [12, 2.8, -5], 54], [[31, 3.8, 20], [25.4, 2.6, -4], 54]];
const HOURS = [
  { top: '#4ea2e6', low: '#e6f3fc', sun: '#fff1da', si: 3.2, hemi: 0.95, env: 0.45, pos: [30, 40, 34], night: 0 }, { top: '#3d93e0', low: '#d9edfb', sun: '#fff6e6', si: 3.5, hemi: 1, env: 0.5, pos: [8, 48, 34], night: 0 },
  { top: '#5f9fdc', low: '#ffe9c9', sun: '#ffe0ad', si: 3.1, hemi: 0.85, env: 0.45, pos: [-24, 32, 36], night: 0.05 }, { top: '#4b5fae', low: '#ffab78', sun: '#ff9a55', si: 2.3, hemi: 0.6, env: 0.34, pos: [-46, 16, 32], night: 0.6 },
  { top: '#0b1534', low: '#3c3a78', sun: '#8fa8ff', si: 0.55, hemi: 0.34, env: 0.16, pos: [-30, 34, 26], night: 1 }].map((h) => ({ ...h, top: C(h.top), low: C(h.low), sun: C(h.sun), pos: V(h.pos) }));

export async function startScene(canvas, stage, { tags, onPick, calm }) {
  await document.fonts.load('700 40px "Alexandria Variable"').catch(() => {});
  const small = Math.min(innerWidth, innerHeight) < 760, R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  R.setPixelRatio(Math.min(devicePixelRatio, small ? 1.6 : 1.75)); R.toneMapping = THREE.ACESFilmicToneMapping; R.shadowMap.enabled = true; R.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 1, 0.5, 400), M = materials(), { groups, movers } = district(M);
  scene.environment = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment()).texture;
  const sun = new THREE.DirectionalLight(), hemi = new THREE.HemisphereLight('#dcecff', '#8a7a55'); sun.castShadow = true; sun.shadow.mapSize.setScalar(small ? 2048 : 4096); Object.assign(sun.shadow.camera, { left: -44, right: 44, top: 34, bottom: -34, far: 150 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05; scene.add(sun, hemi);
  const lamps = [[12, 3, 1, '#ffb45c', 60], [25.5, 3, 1.5, '#ffb45c', 80], [-20, 2.6, 5, '#ffc77a', 40]].map(([x, y, z, c, p]) => { const l = new THREE.PointLight(c, 0, 18, 1.8); l.position.set(x, y, z); l.userData.p = p; scene.add(l); return l; });
  const world = new THREE.Group(); world.add(...Object.values(groups)); scene.add(world);
  const boards = [...groups.shop.userData.boards, ...groups.cafe.userData.boards, ...groups.apartments.userData.boards];
  const shade = new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.35, depthWrite: false });
  movers.forEach((m, i) => { m.traverse((o) => (o.castShadow = false)); const s = new THREE.Mesh(new THREE.PlaneGeometry(4.3, 1.9).rotateX(-Math.PI / 2), shade); s.position.y = 0.08; m.add(s); m.userData = { dir: i ? -1 : 1, z: i ? 7.9 : 11, x: i ? 20 : -26 }; m.rotation.y = i ? Math.PI : 0; world.add(m); });
  const clouds = new THREE.Group(), puff = new THREE.MeshStandardMaterial({ color: '#fff', roughness: 1, transparent: true, opacity: 0.92 });
  for (let i = 0; i < (small ? 4 : 7); i++) { const k = new Kit(M); for (let j = 0; j < 6; j++) k.ball(puff, 1.3 + Math.sin(j * 2.1 + i) * 0.7 + 0.5, (j - 2.5) * 1.5, Math.sin(j * 1.7 + i) * 0.5, Math.cos(j * 2.6) * 0.9, 14); const c = k.build(); c.traverse((o) => (o.castShadow = o.receiveShadow = false)); c.position.set(-60 + i * 21, 24 + ((i * 5) % 9), -24 - ((i * 13) % 20)); c.scale.y = 0.62; clouds.add(c); } scene.add(clouds);
  const st = new Float32Array(900); for (let i = 0; i < 900; i += 3) { const a = Math.random() * 6.28, e = 0.05 + Math.random() * 1.2; st.set([Math.cos(a) * Math.cos(e) * 180, Math.sin(e) * 180, Math.sin(a) * Math.cos(e) * 180], i); }
  const stars = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(st, 3)), new THREE.PointsMaterial({ color: '#fff', size: 1.1, transparent: true, opacity: 0, depthWrite: false })); scene.add(stars);
  const boxes = ['villa', 'apartments', 'shop', 'cafe'].map((n) => { const b = new THREE.Box3().setFromObject(groups[n]); return { n, b, top: new THREE.Vector3((b.min.x + b.max.x) / 2, { villa: 9.2, apartments: 21.6, shop: 7, cafe: 6.8 }[n], (b.min.z + b.max.z) / 2 + 1) }; });

  let tall = false, stops = WIDE, path, look, W = 1, H = 1, dir = 1;
  const resize = () => { W = canvas.clientWidth || 1; H = canvas.clientHeight || 1; R.setSize(W, H, false); cam.aspect = W / H; tall = cam.aspect < 0.95; stops = tall ? TALL : WIDE; path = new THREE.CatmullRomCurve3(stops.map((s) => V(s[0])), false, 'centripetal'); look = new THREE.CatmullRomCurve3(stops.map((s) => V(s[1])), false, 'centripetal'); };
  new ResizeObserver(resize).observe(canvas); resize();
  const at = (curve, s) => curve.getPoint(Math.min(1, s / 4)); // equal parameter per stop
  const ptr = { x: 0, y: 0, sx: 0, sy: 0 }; addEventListener('pointermove', (e) => { ptr.x = (e.clientX / innerWidth) * 2 - 1; ptr.y = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });
  if (small && !calm) addEventListener('deviceorientation', (e) => { if (e.gamma != null) { ptr.x = THREE.MathUtils.clamp(e.gamma / 28, -1, 1); ptr.y = THREE.MathUtils.clamp((e.beta - 45) / 28, -1, 1); } });
  const ray = new THREE.Raycaster(), hit = (e) => { const b = canvas.getBoundingClientRect(), p = new THREE.Vector3(); ray.setFromCamera(new THREE.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2), cam); return boxes.filter((x) => ray.ray.intersectBox(x.b, p)).map((x) => [x.n, ray.ray.intersectBox(x.b, p).distanceTo(cam.position)]).sort((a, b2) => a[1] - b2[1])[0]?.[0]; };
  stage.addEventListener('click', (e) => { if (e.target.closest('a,button')) return; const n = hit(e); if (n) onPick(n); }); stage.addEventListener('pointermove', (e) => { stage.style.cursor = e.pointerType === 'mouse' && !e.target.closest('a,button') && hit(e) ? 'pointer' : ''; }, { passive: true });

  const sky = canvas.parentElement, col = new THREE.Color(), col2 = new THREE.Color(), v = new THREE.Vector3(), ease = (x) => x * x * (3 - 2 * x);
  let s = 0, time = 0, last = 0, born = calm ? 9 : 0, lastSun = -1, glow = -1;
  function frame(now) {
    const d = Math.max(0, Math.min((now - last) / 1000 || 0, 0.05)); last = now; if (!calm) { time += d; born += d; }
    const box = stage.getBoundingClientRect(), goal = THREE.MathUtils.clamp(-box.top / Math.max(1, box.height - innerHeight), 0, 1) * 4; s += (goal - s) * (calm ? 1 : 1 - Math.exp(-d * 5));
    const i = Math.min(3, s | 0), k = ease(THREE.MathUtils.clamp((s - i - 0.08) / 0.84, 0, 1)), u = i + k, a = HOURS[i], b = HOURS[i + 1], mix = (x) => a[x] + (b[x] - a[x]) * k;
    sky.style.background = `linear-gradient(#${col.lerpColors(a.top, b.top, k).getHexString()}, #${col2.lerpColors(a.low, b.low, k).getHexString()} 78%)`;
    const night = mix('night'); sun.color.lerpColors(a.sun, b.sun, k); sun.intensity = mix('si'); hemi.intensity = mix('hemi'); scene.environmentIntensity = mix('env'); sun.position.lerpVectors(a.pos, b.pos, k);
    if (born < 3 || Math.abs(u - lastSun) > 0.012) { lastSun = u; R.shadowMap.needsUpdate = true; }
    if (Math.abs(night - glow) > 0.004) { glow = night; M.glass.emissiveIntensity = night * 1.15; M.warm.emissiveIntensity = 0.25 + night * 1.5; M.bulb.emissiveIntensity = 0.3 + night * 3.4; M.water.emissiveIntensity = 0.08 + night * 0.7; boards.forEach((m) => (m.emissiveIntensity = 0.15 + night * 0.85)); lamps.forEach((l) => (l.intensity = l.userData.p * night)); stars.material.opacity = Math.max(0, night - 0.45) * 1.6; puff.opacity = 0.92 - night * 0.62; }
    ptr.sx += (ptr.x - ptr.sx) * 0.05; ptr.sy += (ptr.y - ptr.sy) * 0.05; const calmK = 1 - Math.min(1, s); // sway more in the overview
    cam.position.copy(at(path, u)); const tg = at(look, u); v.subVectors(cam.position, tg).applyAxisAngle(THREE.Object3D.DEFAULT_UP, ptr.sx * -0.09 + Math.sin(time * 0.22) * (0.03 + calmK * 0.09)); cam.position.copy(tg).add(v); cam.position.y += -ptr.sy * (0.4 + calmK * 2); cam.lookAt(tg);
    cam.fov = stops[i][2] + (stops[i + 1][2] - stops[i][2]) * k; groups.front.scale.y = Math.max(0.001, 1 - ease(Math.min(1, s * 2))); const ox = tall ? 0 : (-0.15 - calmK * 0.09) * W * dir, oy = tall ? H * 0.17 : 0; cam.setViewOffset(W, H, ox, oy, W, H);
    boxes.forEach(({ n }, j) => { const x = THREE.MathUtils.clamp((born - 0.15 - j * 0.16) / 1.1, 0, 1), e = x >= 1 ? 1 : 1 - Math.pow(2, -9 * x) * Math.cos(x * 9); groups[n].scale.y = Math.max(0.001, e); });
    world.position.y = Math.sin(time * 0.6) * 0.12 * calmK; if (!calm) movers.forEach((m) => { const c = m.userData; c.x += c.dir * d * 5; if (Math.abs(c.x) > 33) c.x = -33 * c.dir; m.position.set(c.x, 0, c.z); m.scale.setScalar(THREE.MathUtils.clamp((33 - Math.abs(c.x)) / 2, 0.001, 1)); }); else movers.forEach((m) => m.position.set(m.userData.x, 0, m.userData.z));
    clouds.position.x = ((time * 0.7) % 40) - 10; R.render(scene, cam);
    const show = born > 1.3 ? Math.max(0, 1 - s * 4) : 0; tags.style.opacity = show; tags.style.visibility = show > 0.05 ? '' : 'hidden';
    if (show > 0.05) boxes.forEach(({ n, top }) => { v.copy(top).add(world.position).project(cam); const el = tags.querySelector(`[data-n=${n}]`); const half = el.offsetWidth / 2 + 8; el.style.transform = `translate(-50%, -100%) translate(${THREE.MathUtils.clamp(((v.x + 1) / 2) * W, half, W - half)}px, ${Math.max(132, ((1 - v.y) / 2) * H)}px)`; });
  }
  let visible = true, run = () => R.setAnimationLoop(visible && !document.querySelector('dialog[open]') ? frame : null);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(); }).observe(stage); document.addEventListener('adel:dialog', run);
  canvas.addEventListener('webglcontextlost', () => { R.setAnimationLoop(null); stage.classList.remove('live'); });
  frame(performance.now()); run();
  return { dir: (d) => (dir = d) };
}
