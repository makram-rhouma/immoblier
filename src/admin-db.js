import { sb } from './sb.js';
import { isoDay } from './api.js';
import { SAMPLES } from './samples.js';
const ok = ({ data, error }) => { if (error) throw new Error(error.message); return data; }, some = (r) => { const d = ok(r); if (!d.length) throw new Error('forbidden'); return d[0]; }; // row security hides rows instead of raising an error
export function live() {
  const bucket = sb.storage.from('photos'), drops = sb.storage.from('drops');
  return {
    login: async (email, password) => ok(await sb.auth.signInWithPassword({ email, password })), logout: () => sb.auth.signOut(), session: async () => !!(await sb.auth.getSession()).data.session, isAdmin: async () => ok(await sb.rpc('is_admin')),
    password: async (current, password) => { const { data } = await sb.auth.getUser(); ok(await sb.auth.signInWithPassword({ email: data.user.email, password: current })); ok(await sb.auth.updateUser({ password, current_password: current })); },
    list: async (t, order = 'created_at', eq) => { let q = sb.from(t).select('*').order(order, { ascending: false }).limit(1000); if (eq) q = q.eq(...eq); return ok(await q); },
    save: async (t, { id, ...row }) => some(id ? await sb.from(t).update(row).eq('id', id).select() : await sb.from(t).insert(row).select()), del: async (t, id) => some(await sb.from(t).delete().eq('id', id).select()),
    settings: async (rows) => { ok(await sb.from('settings').upsert(rows).select()); },
    stats: async () => ok(await sb.rpc('view_stats')),
    upload: async (blob) => { const path = `${crypto.randomUUID()}.${blob.type === 'image/webp' ? 'webp' : 'jpg'}`; ok(await bucket.upload(path, blob, { contentType: blob.type, cacheControl: '31536000' })); return bucket.getPublicUrl(path).data.publicUrl; },
    drops: async (token) => { const L = ok(await drops.list(token, { limit: 20, sortBy: { column: 'name', order: 'asc' } })); return L.length ? ok(await drops.createSignedUrls(L.map((f) => `${token}/${f.name}`), 3600)).map((x) => x.signedUrl).filter(Boolean) : []; }, // private photos, links valid one hour
    undrop: async (token) => { const L = ok(await drops.list(token, { limit: 20 })); if (L.length) ok(await drops.remove(L.map((f) => `${token}/${f.name}`))); },
    unload: async (urls) => { const p = urls.map((u) => u.split('/photos/')[1]).filter(Boolean); if (p.length) await bucket.remove(p); },
  };
}
// /admin?demo : the same screens with examples kept in memory, nothing is saved.
export function demo() {
  const ago = (h) => new Date(Date.now() - h * 36e5).toISOString(), inn = (d) => isoDay(new Date(Date.now() + d * 864e5));
  const D = { listings: SAMPLES.map((l) => ({ ...l, id: 1000 + l.id, sample: l.id > 7, published: true, created_at: ago(l.id * 20) })), busy: [{ id: 1, listing_id: 1005, starts: inn(3), ends: inn(7) }], settings: [], deals: [{ id: 1, listing_id: 1009, name: 'Exemple L', phone: '20000005', amount: 2600, fee: 1300, starts: inn(-200), ends: inn(20), note: '', created_at: ago(4800) }], profiles: [{ user_id: 'u1', name: 'Exemple D', phone: '20000004', email: 'exemple.d@example.com', created_at: ago(50) }], submissions: [{ id: 1, user_id: 'u1', token: 'demo1', name: 'Exemple D', phone: '20000004', mode: 'rent', type: 'villa', gov: 'benarous', area: 'Boumhel', price: 2600, features: [], description: '', status: 'accepted', reason: '', listing_id: 1009, created_at: ago(5000) }, { id: 2, user_id: 'u1', token: 'demo', name: 'Exemple D', phone: '20000004', mode: 'rent', type: 'apartment', gov: 'benarous', area: 'Mégrine', price: 950, rooms: 2, baths: 1, surface: null, floor: null, features: ['ac'], description: '', status: 'new', reason: '', listing_id: null, created_at: ago(2) }],
    messages: [{ id: 3, kind: 'visit', listing_id: 1002, name: 'Exemple A', phone: '20000001', body: 'Je préfère le matin.', visit_on: inn(2), visit_slot: '11:00', status: 'new', created_at: ago(1) }, { id: 2, kind: 'owner', listing_id: null, name: 'Exemple B', phone: '20000002', body: 'Vendre : Fonds de commerce, Bardo\n70 m², bien placé.', status: 'new', created_at: ago(5) }, { id: 1, kind: 'question', listing_id: 1005, name: 'Exemple C', phone: '20000003', body: 'Le prix change en été ?', status: 'read', created_at: ago(30) }] };
  let n = 2000;
  return { login: async () => {}, logout: async () => {}, session: async () => true, isAdmin: async () => true, password: async () => {}, list: async (t, o = 'created_at', eq) => structuredClone(D[t].filter((r) => !eq || r[eq[0]] === eq[1])).sort((a, b) => (a[o] < b[o] ? 1 : -1)), save: async (t, r) => { const old = D[t].find((x) => x.id === r.id); if (old) return Object.assign(old, r); const row = { id: ++n, created_at: ago(0), ...r }; D[t].push(row); return row; }, del: async (t, id) => { D[t] = D[t].filter((r) => r.id !== id); }, settings: async (r) => { for (const x of r) { D.settings = D.settings.filter((y) => y.key !== x.key); D.settings.push(x); } }, stats: async () => ({ days: [4, 7, 5, 9, 12, 8, 6, 11, 15, 13, 9, 17, 21, 14].map((n, i) => ({ day: inn(i - 13), n })), top: [[1001, 48], [1005, 37], [1002, 29], [1004, 21], [1003, 16]].map(([id, n]) => ({ id, n })) }), drops: async () => ['/img/biens/apart.webp', '/img/biens/cuisine.webp'], undrop: async () => {}, upload: async (b) => URL.createObjectURL(b), unload: async () => {} };
}
