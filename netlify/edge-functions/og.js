// Facebook and WhatsApp do not run JavaScript: put the title, price and photo of the listing in the page they read.
import { SUPA, KEY, price, title } from '../../src/api.js';
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export default async (request, context) => {
  const res = await context.next(), id = new URL(request.url).pathname.match(/^\/bien\/(?:AD|EX)-(\d{1,12})$/)?.[1];
  if (!id || !res.headers.get('content-type')?.includes('text/html')) return res;
  let l; try { [l] = await (await fetch(`${SUPA}/rest/v1/listings?id=eq.${id}&published=is.true&select=*`, { headers: { apikey: KEY }, signal: AbortSignal.timeout(2500) })).json(); } catch { /* the plain page still works */ }
  if (!l) return res;
  const t = `${title(l)}, ${price(l)}`, d = l.description.replace(/\s+/g, ' ').slice(0, 180) || 'Photos, disponibilités et demande de visite en ligne.', set = (h, k, v) => h.replace(new RegExp(`(<meta (?:property|name)="${k}" content=")[^"]*`), (_, a) => a + esc(v));
  let html = (await res.text()).replace(/<title>[^<]*/, () => `<title>${esc(t)} | ADEL Immobilier`); html = set(set(set(html, 'og:title', t), 'og:description', d), 'description', d); if (/^https:\/\//.test(l.photos[0] || '')) html = set(html, 'og:image', l.photos[0]);
  const headers = new Headers(res.headers); headers.delete('content-length'); headers.delete('etag'); return new Response(html, { status: res.status, headers });
};
export const config = { path: '/bien/*', onError: 'bypass' };
