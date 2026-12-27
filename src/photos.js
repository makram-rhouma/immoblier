import { TYPES, FEATURES, GOVS } from './i18n.js';
import { price, title, refOf, phoneFmt, num } from './api.js';
const load = (src) => new Promise((ok, no) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = () => no(new Error('photo')); i.src = src; });
const blob = (c, type, q) => new Promise((ok) => c.toBlob(ok, type, q)), canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
// Phones shoot 5 MB photos: shrink to 1600 px, sign with the agency name (this also drops the GPS position).
export async function shrink(file, sign = true) {
  let b; try { b = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { throw new Error('photo'); }
  const k = Math.min(1, 1600 / Math.max(b.width, b.height)), c = canvas(Math.round(b.width * k), Math.round(b.height * k)), g = c.getContext('2d'); g.drawImage(b, 0, 0, c.width, c.height); b.close();
  if (sign) { await document.fonts.load('400 20px Lalezar'); const s = Math.max(16, c.width * 0.026); g.font = `400 ${s * 1.25}px Lalezar, sans-serif`; g.textAlign = 'right'; g.textBaseline = 'alphabetic'; g.shadowColor = '#000a'; g.shadowBlur = s * 0.4; g.fillStyle = '#ffffffd9'; g.fillText('ADEL Immobilier', c.width - s, c.height - s); }
  const webp = await blob(c, 'image/webp', 0.84); return webp?.type === 'image/webp' ? webp : blob(c, 'image/jpeg', 0.86); // Safari cannot write WebP
}
export const COLORS = { villa: ['#2f45f2', '#fff'], floor: ['#2f45f2', '#fff'], apartment: ['#ffc21f', '#14124a'], studio: ['#ff4f92', '#14124a'], business: ['#ff6b35', '#14124a'], shop: ['#ff6b35', '#14124a'], office: ['#00ab92', '#14124a'], cafe: ['#5a35dd', '#fff'], land: ['#8ccf3c', '#14124a'], other: ['#35b6f2', '#14124a'] };
// Square poster for Facebook and Marketplace: the photo in its door, on the colour of the property.
export async function adCard(l, s) {
  const [pic, logo] = await Promise.all([load(l.photos[0] || '/img/poster.webp'), load('/logo.svg'), document.fonts.load('400 40px Lalezar'), document.fonts.load('600 40px "Rubik Variable"')]), c = canvas(1200, 1200), g = c.getContext('2d'), [bg, fg] = COLORS[l.type];
  g.fillStyle = bg; g.fillRect(0, 0, 1200, 1200); const door = (x, y, w, h) => { g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + w / 2); g.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); g.lineTo(x + w, y + h); g.closePath(); };
  door(516, 44, 640, 1156); g.fillStyle = '#fff'; g.fill(); g.save(); door(540, 68, 592, 1132); g.clip(); const k = Math.max(592 / pic.width, 1132 / pic.height); g.drawImage(pic, 836 - (pic.width * k) / 2, 634 - (pic.height * k) / 2, pic.width * k, pic.height * k); g.restore();
  const text = (t, x, y, size, fill = fg, font = 'Lalezar', maxW = 430) => { do { g.font = `${font === 'Lalezar' ? 400 : 600} ${size}px ${font}, sans-serif`; size -= 2; } while (g.measureText(t).width > maxW && size > 18); g.fillStyle = fill; g.fillText(t, x, y); };
  const lines = (t, x, y, size, max) => { g.font = `400 ${size}px Lalezar, sans-serif`; const out = []; for (const w of t.split(' ')) { const last = out.at(-1); if (last && g.measureText(last + ' ' + w).width < 430) out[out.length - 1] = last + ' ' + w; else out.push(w); } out.slice(0, max).forEach((r, i) => text(r, x, y + i * size * 0.98, size)); return y + Math.min(max, out.length) * size * 0.98; };
  g.drawImage(logo, 56, 56, 116, 116); text('ADEL', 192, 122, 68); text('Immobilier', 194, 160, 32, fg, '"Rubik Variable"');
  g.fillStyle = '#14124a'; g.fillRect(56, 250, 330, 86); text({ rent: 'À LOUER', night: 'VACANCES', sale: 'À VENDRE' }[l.mode], 82, 314, 60, '#fff', 'Lalezar', 280); const y = lines(title(l), 56, 440, 84, 4);
  text(price(l), 56, y + 40, 84); text([l.surface && `${num(l.surface)} m²`, l.rooms && `${l.rooms} ch.`, GOVS[l.gov]?.[0]].filter(Boolean).join('  '), 56, y + 96, 32, fg, '"Rubik Variable"');
  [s.phone1, s.phone2].filter(Boolean).forEach((p, i, a) => text(phoneFmt(p), 56, 1130 - (a.length - 1 - i) * 82, 86)); text(refOf(l), 56, 1168, 26, fg, '"Rubik Variable"'); return blob(c, 'image/jpeg', 0.9);
}
export function adText(l, s, url) {
  return [`${{ rent: 'À louer', night: 'Location de vacances', sale: 'À vendre' }[l.mode]} : ${title(l)}`, `Prix : ${price(l)}`, [l.surface && `${num(l.surface)} m²`, l.rooms && `${l.rooms} chambres`, l.baths && `${l.baths} salles de bain`].filter(Boolean).join(', '), l.features.map((k) => FEATURES[k]?.[0]).filter(Boolean).join(', '), '', l.description, '', `Référence ${refOf(l)}. Photos et disponibilités : ${url}`, `ADEL Immobilier, ${[s.phone1, s.phone2].filter(Boolean).map(phoneFmt).join(' / ')}`, '', `#${TYPES[l.type][0].replace(/[^\p{L}]/gu, '')} #immobilier #${(l.area || GOVS[l.gov][0]).replace(/[^\p{L}\d]/gu, '')} #Tunisie`].filter((x, i, a) => x || (a[i - 1] && i)).join('\n');
}
