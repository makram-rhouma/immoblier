import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { filter, monthDays, isBusy, phoneFmt, intl, num, price, title, https, pager } from '../src/api.js';
import { SAMPLES } from '../src/samples.js';
import { TYPES, FEATURES, GOVS, t, setLang, setTexts, base } from '../src/i18n.js';
import og from '../netlify/edge-functions/og.js';
const ids = (f) => filter(SAMPLES, f).map((l) => l.id);

test('filters combine', () => {
  assert.equal(ids({}).length, SAMPLES.length); assert.equal(ids({}).at(-1), 9, 'closed listings go last');
  assert.deepEqual(ids({ mode: 'rent', pmax: '1000' }), [6, 8]); assert.deepEqual(ids({ types: ['villa'], features: ['pool'] }), [1]); assert.deepEqual(ids({ gov: 'manouba', free: true }), [4]); assert.deepEqual(ids({ rmin: '3' }), [1, 9]);
  assert.deepEqual(ids({ q: 'ex-3' }), [3]); assert.deepEqual(ids({ area: 'marsa' }), [1]); assert.equal(ids({ sort: 'cheap' })[0], 5); assert.equal(ids({ sort: 'big' })[0], 1); assert.deepEqual(ids({ favs: ['EX-2'] }), [2]);
  assert.deepEqual(filter([{ ...SAMPLES[0], price: null }], { pmax: '9' }), [], 'price on request is not a match for a budget');
});
test('calendar', () => {
  assert.deepEqual(monthDays(2026, 1).slice(0, 7), [...Array(6).fill(null), '2026-02-01']); assert.equal(monthDays(2028, 1).at(-1), '2028-02-29');
  const b = [{ listing_id: 1, starts: '2026-12-30', ends: '2027-01-02' }]; assert.ok(isBusy(b, 1, '2027-01-02')); assert.ok(!isBusy(b, 1, '2027-01-03')); assert.ok(!isBusy(b, 2, '2026-12-31'));
});
test('phones, prices, links', () => {
  assert.equal(phoneFmt('+216 23112718'), '23 112 718'); assert.equal(intl('23 112 718'), '21623112718'); assert.equal(intl('0033612345678'), '33612345678'); assert.equal(num(1234567), '1\u00a0234\u00a0567');
  setLang('fr'); assert.equal(price(SAMPLES[1]), '1\u00a0200 DT / mois'); assert.equal(num('1350.500'), '1\u00a0350,500'); assert.equal(price({ price: null }), 'Prix sur demande'); assert.equal(title(SAMPLES[0]), 'Villa S+4 à La Marsa'); assert.equal(https('javascript:alert(1)'), '');
});
test('every text exists in the four languages, every key used is defined', () => {
  for (const o of [TYPES, FEATURES]) for (const [k, v] of Object.entries(o)) assert.equal(v.filter(Boolean).length, 4, k); for (const v of Object.values(GOVS)) assert.equal(v.length, 2);
  const src = readFileSync('src/main.js', 'utf8') + readFileSync('src/api.js', 'utf8'), html = readFileSync('index.html', 'utf8'), keys = new Set([...src.matchAll(/\bt\('(\w+)'\)/g), ...html.matchAll(/data-tl?="(\w+)"/g)].map((m) => m[1]));
  for (const l of ['fr', 'tn', 'ar', 'en']) { setLang(l); for (const k of keys) if (k !== 'e_') assert.notEqual(t(k), k, `${l}.${k}`); } setLang('fr');
});
test('sample photos exist', () => { for (const l of SAMPLES) for (const p of l.photos) assert.ok(existsSync('public' + p), p); });
test('shared links carry the listing, escaped', async () => {
  const page = readFileSync('index.html', 'utf8'), ctx = { next: async () => new Response(page, { headers: { 'content-type': 'text/html' } }) }, real = globalThis.fetch;
  globalThis.fetch = async () => Response.json([{ id: 1001, mode: 'rent', type: 'villa', title: '"><script>x</script> $& Villa', price: 900, gov: 'tunis', area: '', description: 'Belle', photos: ['https://x.co/a.webp'] }]);
  const html = await (await og(new Request('https://a.tn/bien/AD-1001'), ctx)).text(); assert.match(html, /og:title" content="&#34;&#62;&#60;script/); assert.ok(!html.includes('<script>x')); assert.ok(html.includes('$&#38; Villa')); assert.match(html, /og:image" content="https:\/\/x\.co\/a\.webp"/);
  globalThis.fetch = async () => { throw new Error('down'); }; assert.equal(await (await og(new Request('https://a.tn/bien/AD-1001'), ctx)).text(), page); globalThis.fetch = real;
});
test('pages and agency texts', () => {
  const nums = (h) => [...h.matchAll(/>(\d+|…)</g)].map((m) => m[1]).join(' '); assert.equal(pager(8, 0, 8), ''); assert.equal(nums(pager(9, 0, 8)), '1 2'); assert.equal(nums(pager(100, 5, 8)), '1 … 5 6 7 … 13'); assert.match(pager(9, 1, 8), /data-p="2" disabled/);
  setTexts({ 't.fr.h1': '<b>Salut</b>', 't.fr.hero': '', phone1: '1' }); setLang('fr'); assert.equal(t('h1'), 'bSalut/b'); assert.equal(t('hero'), base('hero', 'fr')); setLang('en'); assert.notEqual(t('h1'), 'bSalut/b'); setTexts({}); setLang('fr');
});
