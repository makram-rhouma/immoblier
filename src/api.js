import { SAMPLES } from './samples.js';
import { t, tType, tGov } from './i18n.js';
export const SUPA = 'https://jhjuivmaiisixhsjusjf.supabase.co', KEY = 'sb_publishable_VciNnyavBnz8FaMKds_6bA_7BVWDYNG'; // public by design, row security protects the data
export const DEFAULTS = { phone1: '23112718', phone2: '24816103', whatsapp: '23112718', email: '', facebook: '', address: 'Tunis, Ben Arous, Manouba' };

async function call(path, init = {}) {
  let r; try { r = await fetch(`${SUPA}/rest/v1/${path}`, { ...init, headers: { apikey: KEY, 'content-type': 'application/json' }, signal: AbortSignal.timeout(10000) }); } catch { throw new Error('offline'); }
  const body = await r.json().catch(() => null); if (!r.ok) throw Object.assign(new Error(body?.message || 'offline'), { code: body?.code }); return body;
}
export const sendMessage = (m) => call('rpc/send_message', { method: 'POST', body: JSON.stringify({ p_kind: m.kind, p_listing: m.listing ?? null, p_name: m.name, p_phone: m.phone, p_body: m.body || '', p_day: m.day || null, p_slot: m.slot || '' }) });
const rpc = (f, body) => call('rpc/' + f, { method: 'POST', body: JSON.stringify(body) });
export const submitListing = (p) => rpc('submit_listing', { p }), submissionStatus = (p_token) => rpc('submission_status', { p_token }).then((r) => r[0]);
export async function dropPhoto(token, i, blob) {
  let r; try { r = await fetch(`${SUPA}/storage/v1/object/drops/${token}/${i}.${blob.type === 'image/webp' ? 'webp' : 'jpg'}`, { method: 'POST', body: blob, headers: { apikey: KEY, authorization: `Bearer ${KEY}`, 'content-type': blob.type }, signal: AbortSignal.timeout(60000) }); } catch { throw new Error('offline'); }
  if (!r.ok && !/Duplicate|already exists/.test(await r.text())) throw new Error('offline'); // a retry after a lost answer finds its own photo
}
export async function load() {
  try {
    // shortcut: loads up to 1000 listings at once, filter on the server if the agency ever has more.
    const [settings, listings, busy] = await Promise.all([call('settings?select=*'), call('listings?select=*&published=is.true&order=created_at.desc&limit=1000'), call(`busy?select=listing_id,starts,ends&ends=gte.${isoDay()}&limit=5000`)]);
    const d = { settings: { ...DEFAULTS, ...Object.fromEntries(settings.map((s) => [s.key, s.value])) }, listings: listings.length ? listings : SAMPLES, busy };
    try { localStorage.adData = JSON.stringify(d); } catch { /* full or private */ } return d;
  } catch (e) {
    if (['PGRST205', '42P01'].includes(e.code)) return { settings: DEFAULTS, listings: SAMPLES, busy: [] }; // schema.sql not run yet
    try { if (localStorage.adData) return JSON.parse(localStorage.adData); } catch { /* ignore */ }
    return { settings: DEFAULTS, listings: [], busy: [], failed: true };
  }
}
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const isoDay = (d = new Date()) => d.toLocaleDateString('en-CA', { timeZone: 'Africa/Tunis' });
// No-break spaces: with plain ones, Arabic text shows the groups in reverse order.
export const num = (n) => { const [i, d] = String(+Number(n).toFixed(3)).split('.'); return i.replace(/\B(?=(\d{3})+$)/g, '\u00a0') + (d ? ',' + d.padEnd(3, '0') : ''); };
export const price = (l) => (l.price == null ? t('ask') : `${num(l.price)} ${t('dt')}${l.mode === 'rent' ? ' ' + t('month') : l.mode === 'night' ? ' ' + t('pernight') : ''}`);
export const title = (l) => l.title || `${tType(l.type)}${l.rooms && ['villa', 'floor', 'apartment'].includes(l.type) ? ' S+' + l.rooms : ''} ${t('place')} ${l.area || tGov(l.gov)}`;
export const refOf = (l) => (l.sample ? 'EX-' : 'AD-') + l.id;
export const phoneFmt = (p) => { const d = String(p).replace(/\D/g, '').replace(/^(00)?216(?=\d{8}$)/, ''); return d.length === 8 ? `${d.slice(0, 2)} ${d.slice(2, 5)} ${d.slice(5)}` : String(p); };
export const intl = (p) => { const d = String(p).replace(/\D/g, '').replace(/^00/, ''); return d.length === 8 ? '216' + d : d; };
export const wa = (p, text) => `https://wa.me/${intl(p)}?text=${encodeURIComponent(text)}`;
export const https = (u) => (/^https:\/\//i.test(u || '') ? u : '');
export function filter(list, f) {
  const q = (f.q || '').trim().toLowerCase(), has = (s) => String(s ?? '').toLowerCase().includes(q);
  const out = list.filter((l) => (!f.mode || l.mode === f.mode) && (!f.types?.length || f.types.includes(l.type)) && (!f.gov || l.gov === f.gov) && (!f.area || (l.area || '').toLowerCase().includes(f.area.trim().toLowerCase()))
    && (!f.pmax || (l.price != null && +l.price <= +f.pmax)) && (!f.rmin || (l.rooms ?? 0) >= +f.rmin) && (!f.smin || (l.surface ?? 0) >= +f.smin) && (!f.free || l.status === 'available') && (f.features || []).every((x) => l.features.includes(x))
    && (!f.favs || f.favs.includes(refOf(l))) && (!q || has(refOf(l)) || has(title(l)) || has(l.description) || has(l.area) || has(tGov(l.gov)) || has(tType(l.type))));
  const by = { cheap: (a, b) => (a.price ?? Infinity) - (b.price ?? Infinity), big: (a, b) => (b.surface ?? 0) - (a.surface ?? 0) }[f.sort];
  return by ? out.sort(by) : out.sort((a, b) => (a.status === 'closed') - (b.status === 'closed'));
}
export const isBusy = (busy, id, day) => busy.some((b) => b.listing_id === id && day >= b.starts && day <= b.ends);
// The cells of a calendar month, Monday first; null pads the first week.
export function monthDays(y, m) { const lead = (new Date(Date.UTC(y, m, 1)).getUTCDay() + 6) % 7, n = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(); return [...Array(lead).fill(null), ...Array.from({ length: n }, (_, i) => new Date(Date.UTC(y, m, i + 1)).toISOString().slice(0, 10))]; }
