import { TYPES, FEATURES, GOVS } from './i18n.js';
import { price, title, refOf, phoneFmt, num } from './api.js';
const load = (src) => new Promise((ok, no) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = () => no(new Error('photo')); i.src = src; });
const blob = (c, type, q) => new Promise((ok) => c.toBlob(ok, type, q)), canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
// Phones shoot 5 MB photos: shrink to 1600 px, sign with the agency name (this also drops the GPS position).
export async function shrink(file) {
  let b; try { b = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { throw new Error('photo'); }
  const k = Math.min(1, 1600 / Math.max(b.width, b.height)), c = canvas(Math.round(b.width * k), Math.round(b.height * k)), g = c.getContext('2d'); g.drawImage(b, 0, 0, c.width, c.height); b.close();
  await document.fonts.load('700 20px "Alexandria Variable"'); const s = Math.max(16, c.width * 0.026); g.font = `700 ${s}px "Alexandria Variable", sans-serif`; g.textAlign = 'right'; g.textBaseline = 'alphabetic'; g.shadowColor = '#000a'; g.shadowBlur = s * 0.4; g.fillStyle = '#ffffffd9'; g.fillText('ADEL Immobilier', c.width - s, c.height - s);
  const webp = await blob(c, 'image/webp', 0.84); return webp?.type === 'image/webp' ? webp : blob(c, 'image/jpeg', 0.86); // Safari cannot write WebP
}
// Square poster for Facebook and Marketplace.
export async function adCard(l, s) {
  const [pic, logo] = await Promise.all([load(l.photos[0] || '/img/biens/ile.webp'), load('/logo.svg'), document.fonts.load('800 40px "Alexandria Variable"')]), c = canvas(1200, 1200), g = c.getContext('2d'), H = 800, k = Math.max(1200 / pic.width, H / pic.height);
  g.fillStyle = '#12110e'; g.fillRect(0, 0, 1200, 1200); g.save(); g.beginPath(); g.rect(0, 0, 1200, H); g.clip(); g.drawImage(pic, (1200 - pic.width * k) / 2, (H - pic.height * k) / 2, pic.width * k, pic.height * k); g.restore();
  const gold = g.createLinearGradient(0, 0, 1200, 0); [[0, '#ffe9a6'], [0.4, '#f2b632'], [0.75, '#cf8f1b'], [1, '#ffd976']].forEach((x) => gold.addColorStop(...x)); g.fillStyle = gold; g.fillRect(0, H, 1200, 10);
  const text = (t, x, y, size, fill, w = 800, maxW = 1080, align = 'left') => { do { g.font = `${w} ${size}px "Alexandria Variable", sans-serif`; size -= 2; } while (g.measureText(t).width > maxW && size > 20); g.fillStyle = fill; g.textAlign = align; g.fillText(t, x, y); };
  const tag = { rent: 'À LOUER', night: 'VACANCES', sale: 'À VENDRE' }[l.mode]; g.fillStyle = '#b81f29'; g.fillRect(0, 60, 400, 92); text(tag, 200, 124, 50, '#fff', 800, 340, 'center');
  text(title(l), 60, 895, 58, '#fff'); text(price(l), 60, 985, 72, gold); text([l.surface && `${num(l.surface)} m²`, l.rooms && `${l.rooms} ch.`, GOVS[l.gov]?.[0], refOf(l)].filter(Boolean).join('   '), 60, 1042, 32, '#e9e6dc', 500);
  g.drawImage(logo, 60, 1070, 100, 100); text('ADEL Immobilier', 180, 1135, 40, gold, 800, 420); text([s.phone1, s.phone2].filter(Boolean).map(phoneFmt).join('   '), 1140, 1137, 44, '#fff', 800, 540, 'right'); return blob(c, 'image/jpeg', 0.9);
}
export function adText(l, s, url) {
  return [`${{ rent: 'À louer', night: 'Location de vacances', sale: 'À vendre' }[l.mode]} : ${title(l)}`, `Prix : ${price(l)}`, [l.surface && `${num(l.surface)} m²`, l.rooms && `${l.rooms} chambres`, l.baths && `${l.baths} salles de bain`].filter(Boolean).join(', '), l.features.map((k) => FEATURES[k]?.[0]).filter(Boolean).join(', '), '', l.description, '', `Référence ${refOf(l)}. Photos et disponibilités : ${url}`, `ADEL Immobilier, ${[s.phone1, s.phone2].filter(Boolean).map(phoneFmt).join(' / ')}`, '', `#${TYPES[l.type][0].replace(/[^\p{L}]/gu, '')} #immobilier #${(l.area || GOVS[l.gov][0]).replace(/[^\p{L}\d]/gu, '')} #Tunisie`].filter((x, i, a) => x || (a[i - 1] && i)).join('\n');
}
