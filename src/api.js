import { t, tType, tGov } from './i18n.js';
export const SUPA = 'https://jhjuivmaiisixhsjusjf.supabase.co', KEY = 'sb_publishable_VciNnyavBnz8FaMKds_6bA_7BVWDYNG'; // public by design, row security protects the data
export const DEFAULTS = { phone1: '23112718', phone2: '24816103', whatsapp: '23112718', email: '', facebook: '', instagram: '', tiktok: '', youtube: '', perpage: '8', address: 'Tunis, Ben Arous, Manouba' };

async function call(path, init = {}) {
  let r; try { r = await fetch(`${SUPA}/rest/v1/${path}`, { ...init, headers: { apikey: KEY, 'content-type': 'application/json' }, signal: AbortSignal.timeout(10000) }); } catch { throw new Error('offline'); }
  const body = await r.json().catch(() => null); if (!r.ok) throw Object.assign(new Error(body?.message || 'offline'), { code: body?.code }); return body;
}
export const sendMessage = (m) => call('rpc/send_message', { method: 'POST', body: JSON.stringify({ p_kind: m.kind, p_listing: m.listing ?? null, p_name: m.name, p_phone: m.phone, p_body: m.body || '', p_day: m.day || null, p_slot: m.slot || '' }) });
const rpc = (f, body) => call('rpc/' + f, { method: 'POST', body: JSON.stringify(body) });
export const seen = (id) => rpc('seen', { p_listing: id }).catch(() => {});
export async function load() {
  try {
    // shortcut: loads up to 1000 listings at once, filter on the server if the agency ever has more.
    const [settings, listings, busy] = await Promise.all([call('settings?select=*'), call('listings?select=*&published=is.true&order=created_at.desc&limit=1000'), call(`busy?select=listing_id,starts,ends&ends=gte.${isoDay()}&limit=5000`)]);
    const d = { settings: { ...DEFAULTS, ...Object.fromEntries(settings.map((s) => [s.key, s.value])) }, listings, busy };
    try { localStorage.adData = JSON.stringify(d); } catch { /* full or private */ } return d;
  } catch (e) {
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
export const shown = (s, k) => s['show.' + k] !== '0'; // the agency can hide parts of the site
export const SOCIAL = { facebook: ['fb', 'Facebook'], instagram: ['ig', 'Instagram'], tiktok: ['tt', 'TikTok'], youtube: ['yt', 'YouTube'] };
// Page buttons: 1 … 4 5 6 … 12
export function pager(total, page, size, label = ['‹', '›']) {
  const n = Math.ceil(total / size); if (n < 2) return ''; const L = [...new Set([0, page - 1, page, page + 1, n - 1])].filter((x) => x >= 0 && x < n);
  return `<nav class="pager"><button type="button" data-act="page" data-p="${page - 1}" ${page ? '' : 'disabled'} aria-label="${label[0]}">‹</button>${L.map((x, i) => `${i && x - L[i - 1] > 1 ? '<i>…</i>' : ''}<button type="button" data-act="page" data-p="${x}" ${x === page ? 'aria-current="page"' : ''}>${x + 1}</button>`).join('')}<button type="button" data-act="page" data-p="${page + 1}" ${page < n - 1 ? '' : 'disabled'} aria-label="${label[1]}">›</button></nav>`;
}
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
