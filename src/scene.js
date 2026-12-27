import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { materials, build, WORLDS, LEN } from './models.js';

// Seven doors in a row. Scroll stop 0 is the street, 1 to 6 are the worlds, 7 is the visitor's own door.
const C = (h) => new THREE.Color(h), clamp = THREE.MathUtils.clamp, ease = (x) => x * x * (3 - 2 * x), mixN = (a, b, k) => a + (b - a) * k;
const SKY = [['#3fa9ff', '#e4f5ff'], ...WORLDS.map((w) => [w[3], w[4]]), ['#1c1263', '#ff6aa6']].map((x) => x.map(C)), DAY = [1, 1, 1, 1, 1, 0.9, 0.3, 0.3];

export async function startScene(canvas, stage, { onPick, onStep, calm }) {
  await document.fonts.load('40px Lalezar').catch(() => {});
  const small = Math.min(innerWidth, innerHeight) < 760, R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  R.setPixelRatio(Math.min(devicePixelRatio, small ? 1.6 : 1.75)); R.toneMapping = THREE.NeutralToneMapping; R.shadowMap.enabled = true; R.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(48, 1, 0.3, 120), M = materials(), { root, doors, homes, rooms, light, cats } = build(M); scene.add(root);
  scene.environment = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment()).texture;
  const sun = new THREE.DirectionalLight('#fff3dc'), hemi = new THREE.HemisphereLight('#e6f0ff', '#c9b7ff'); sun.castShadow = true; sun.shadow.mapSize.setScalar(small ? 1536 : 3072); Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 26, bottom: -26, near: 1, far: 90 }); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.05; scene.add(sun, sun.target, hemi);
  const lamp = new THREE.PointLight('#ffb45c', 0, 26, 1.5); lamp.position.set(0, 6.5, -LEN * 5 - 15); scene.add(lamp);
  const inner = homes.map((h) => new THREE.Box3().setFromObject(h));

  let W = 1, H = 1, tall = false, dir = 1; const resize = () => { W = canvas.clientWidth || 1; H = canvas.clientHeight || 1; R.setSize(W, H, false); cam.aspect = W / H; tall = cam.aspect < 0.95; };
  new ResizeObserver(resize).observe(canvas); resize();
  const camZ = (i) => (i === 0 ? (tall ? 17.5 : 14) : i === 7 ? -LEN * 6 + (tall ? 15 : 12.5) : -LEN * (i - 1) - (tall ? 1.6 : 4)), camY = (i) => (i === 0 || i === 7 ? 3.1 : 4.6), aim = (i) => (i === 0 || i === 7 ? 3.3 : 3.7);
  const ptr = { x: 0, y: 0, sx: 0, sy: 0 }; addEventListener('pointermove', (e) => { ptr.x = (e.clientX / innerWidth) * 2 - 1; ptr.y = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });
  if (small && !calm) addEventListener('deviceorientation', (e) => { if (e.gamma != null) { ptr.x = clamp(e.gamma / 28, -1, 1); ptr.y = clamp((e.beta - 45) / 28, -1, 1); } });

  const cards = [...stage.querySelectorAll('.step > div')], rail = stage.querySelector('.rail');
  let s = 0, step = -1, time = 0, last = 0, born = calm ? 9 : 0, knocked = -9, tick = 0;
  const ray = new THREE.Raycaster(), onHome = (e) => { const i = Math.round(s) - 1; if (i < 0 || i > 5) return false; const b = canvas.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2), cam); return ray.ray.intersectsBox(inner[i]); };
  stage.addEventListener('click', (e) => { if (e.target.closest('a,button,select,form')) return; if (s < 0.5) onStep(1, true); else if (onHome(e)) onPick(WORLDS[Math.round(s) - 1][0]); });
  stage.addEventListener('pointermove', (e) => { stage.style.cursor = e.pointerType === 'mouse' && !e.target.closest('a,button,form') && (s < 0.5 || onHome(e)) ? 'pointer' : ''; }, { passive: true });

  const sky = canvas.parentElement, c1 = new THREE.Color(), c2 = new THREE.Color(), tg = new THREE.Vector3();
  function frame(now) {
    const d = clamp((now - last) / 1000 || 0, 0, 0.05); last = now; if (!calm) { time += d; born += d; }
    const box = stage.getBoundingClientRect(), goal = clamp(-box.top / Math.max(1, box.height - innerHeight), 0, 1) * (stage.classList.contains('solo') ? 0 : 7); s += (goal - s) * (calm ? 1 : 1 - Math.exp(-d * 6));
    const i = Math.min(6, s | 0), k = ease(clamp((s - i - 0.1) / 0.8, 0, 1)), u = i + k, travel = Math.sin(k * Math.PI);
    if (Math.round(s) !== step) { step = Math.round(s); document.dispatchEvent(new CustomEvent('adel:step', { detail: step })); }
    sky.style.background = `linear-gradient(#${c1.lerpColors(SKY[i][0], SKY[i + 1][0], k).getHexString()}, #${c2.lerpColors(SKY[i][1], SKY[i + 1][1], k).getHexString()} 62%)`;
    const day = mixN(DAY[i], DAY[i + 1], k); sun.intensity = 0.5 + day * 2.7; sun.color.set(day > 0.6 ? '#fff3dc' : '#c5b4ff'); hemi.intensity = 0.55 + day * 0.75; scene.environmentIntensity = 0.16 + day * 0.32; const night = 1 - day; M.bulb.emissiveIntensity = 0.4 + night * 4; M.warm.emissiveIntensity = 0.3 + night * 1.5; M.glass.emissiveIntensity = night * 1.2; lamp.intensity = Math.max(0, night - 0.2) * 190;

    ptr.sx += (ptr.x - ptr.sx) * 0.05; ptr.sy += (ptr.y - ptr.sy) * 0.05;
    const z = mixN(camZ(i), camZ(i + 1), k), still = 1 - travel; cam.position.set((ptr.sx * 1.1 + Math.sin(time * 0.3) * 0.25) * still, mixN(camY(i), camY(i + 1), k) - ptr.sy * 0.5 * still, z);
    cam.fov = (tall ? 54 : 44) + travel * 14; tg.set(0, mixN(aim(i), aim(i + 1), k), z - 16); cam.lookAt(tg);
    const ox = tall ? 0 : -0.2 * W * dir * still, oy = tall ? H * (i === 0 ? mixN(0.21, 0.13, k) : 0.13) * (1 - travel * 0.8) : 0; cam.setViewOffset(W, H, ox, oy, W, H);

    const knock = Math.max(0, 1 - (time - knocked) / 0.7), hello = ease(clamp((born - 0.9) / 1.6, 0, 1)) * 0.24; // the blue door stands ajar to invite
    const open = doors.map((g, n) => { let a = ease(clamp((9.5 - (z + LEN * n)) / 6.5, 0, 1)); if (n === 6) a = Math.max(ease(clamp((s - 6.72) / 0.28, 0, 1)) * 0.8, (s > 6 ? 0.1 : 0)); if (n === 0) a = Math.max(a, hello + (calm ? 0.24 : 0)); const r = a * 1.75 + (n === 0 ? Math.sin(time * 1.1) * 0.02 - Math.abs(Math.sin(knock * 9)) * knock * 0.12 : 0); g.userData.leaves[0].rotation.y = r; g.userData.leaves[1].rotation.y = -r * (n === 0 && a < 0.5 ? 0.35 : 1); return a; });
    rooms.forEach((g, n) => { g.visible = n === 0 ? z > -2 : open[n - 1] > 0.004 && z > -LEN * n - 2; }); doors.forEach((g, n) => { g.visible = z > -LEN * n - 3 && (n === 0 || rooms[n].visible); }); light.visible = rooms[6].visible; cats[0].visible = rooms[0].visible; cats[1].visible = rooms[6].visible;
    homes.forEach((h, n) => { const come = ease(clamp((u - n - 0.35) / 0.6, 0, 1)), go = clamp((u - n - 1) / 0.5, 0, 1); h.visible = rooms[n + 1].visible && come > 0 && go < 1; if (!h.visible) return; h.scale.setScalar(0.35 + come * 0.65); h.position.y = 3 + Math.sin(time * 0.9 + n) * 0.22 + go * go * 17; h.rotation.y = -0.5 + Math.sin(time * 0.25 + n) * 0.3 + ptr.sx * 0.35 + (1 - come) * 3 + go * 1.4; h.rotation.z = Math.sin(time * 0.7 + n) * 0.02; });
    cats.forEach((c) => { c.userData.head.rotation.set(ptr.sy * 0.3, ptr.sx * 0.8, Math.sin(time * 0.8) * 0.06); c.userData.tail.rotation.set(0, Math.sin(time * 1.6) * 0.5, 0); });

    if (!calm) cards.forEach((c, n) => { const o = clamp(n ? 1.75 - Math.abs(s - n) * 3 : 1 - s * 3, 0, 1); c.style.opacity = o; c.style.pointerEvents = o < 0.4 ? 'none' : ''; c.inert = o < 0.05 && n !== step; }); rail.style.opacity = tall ? clamp(s * 4 - 1, 0, 1) : 1; rail.style.visibility = rail.style.opacity > 0 ? '' : 'hidden';
    sun.target.position.set(0, 2, z - 15); sun.position.set(-11, 25, z + 3); if (calm || ++tick % 2) R.shadowMap.needsUpdate = true;
    R.render(scene, cam);
  }
  let visible = true; const run = () => R.setAnimationLoop(visible && !document.querySelector('dialog[open]') ? frame : null);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(); }).observe(stage); document.addEventListener('adel:dialog', run);
  canvas.addEventListener('webglcontextlost', () => { R.setAnimationLoop(null); stage.classList.remove('live'); stage.classList.add('flat'); });
  R.compile(scene, cam); frame(performance.now()); run();
  return { dir: (d) => (dir = d), knock: () => (knocked = time) };
}
