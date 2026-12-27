import { LANGS, TYPES, FEATURES, GOVS, t, tType, tFeat, tGov, lang, setLang, setTexts, rtl, locale } from './i18n.js';
import { load, sendMessage, seen as countView, filter, isBusy, monthDays, isoDay, esc, price, title, refOf, num, phoneFmt, intl, wa, https, shown, pager, SOCIAL } from './api.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage[k] || 'null'); localStorage[k] = JSON.stringify(v); } catch { return null; } };
const GROUPS = { villa: ['villa', 'floor'], apartments: ['apartment'], studio: ['studio'], shop: ['business', 'shop'], office: ['office'], cafe: ['cafe'] }, HUE = { villa: 1, floor: 1, apartment: 2, studio: 3, business: 4, shop: 4, office: 5, cafe: 6 }, SLOTS = ['09:00', '11:00', '14:00', '16:00', '18:00'], SITE = 'ADEL Immobilier';
let data = { settings: {}, listings: [], busy: [] }, F = {}, favs = store('adFavs') || [], scene = null, open = null, cal = null, page = 0, user = null;
const acc = () => import('./account.js'), on = (k) => shown(data.settings, k), LS = (k) => { try { return localStorage[k]; } catch { return ''; } };
try { const old = JSON.parse(LS('adData') || 'null'); if (old) { data.settings = old.settings; setTexts(old.settings); } } catch { /* first visit */ }
const icon = (n) => `<svg aria-hidden="true"><use href="#i-${n}"/></svg>`, dayText = (d) => new Date(d + 'T12:00').toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long' });

/* ---------- Pieces ---------- */
const stateKey = (l) => (l.status !== 'closed' ? l.status : l.mode === 'sale' ? 'sold' : 'let');
const state = (l) => { const soon = l.status === 'available' && l.available_from && l.available_from > isoDay(); return `<span class="st ${soon ? 'reserved' : l.status}">${soon ? `${t('from')} ${new Date(l.available_from + 'T12:00').toLocaleDateString(locale(), { day: 'numeric', month: 'short' })}` : t(stateKey(l))}</span>`; };
const heart = (l) => `<button class="heart ${favs.includes(refOf(l)) ? 'on' : ''}" data-act="fav" data-ref="${refOf(l)}" aria-pressed="${favs.includes(refOf(l))}" aria-label="${t('save')}">${icon('heart')}</button>`;
const facts = (l) => [l.rooms != null && l.rooms > 0 && ['bed', `${l.rooms} ${l.rooms === 1 ? t('room1') : t('rooms')}`], l.baths > 0 && ['bath', `${l.baths} ${t('baths')}`], l.surface && ['area', `${num(l.surface)} ${t('m2')}`]].filter(Boolean);
const blank = '/img/poster.webp', img = (l, i = 0) => esc(https(l.photos[i]) || (/^\/img\//.test(l.photos[i] || '') ? l.photos[i] : blank)), href = (l) => `/bien/${refOf(l)}`;
const hue = (l) => `--c:var(--d${HUE[l.type] || 8})`;
const card = (l) => `<article class="card ${l.status}" style="${hue(l)}"><a href="${href(l)}" data-act="open" data-ref="${refOf(l)}"><div class="ph"><img src="${img(l)}" alt="" width="1200" height="800" loading="lazy">${l.photos[1] ? `<img src="${img(l, 1)}" alt="" width="1200" height="800" loading="lazy">` : ''}${state(l)}</div>
  <p class="price"><b>${esc(price(l))}</b><small>${l.sample ? t('sample') : t(l.mode)}</small></p><h3>${esc(title(l))}</h3><p class="where">${icon('pin')}${esc([l.area, tGov(l.gov)].filter(Boolean).join(', '))} <span>${refOf(l)}</span></p><ul>${facts(l).map(([i, x]) => `<li>${icon(i)}${x}</li>`).join('')}</ul></a>${heart(l)}</article>`;
const opts = (o, v, first) => (first != null ? `<option value="">${first}</option>` : '') + o.map(([k, x]) => `<option value="${esc(k)}" ${String(k) === String(v ?? '') ? 'selected' : ''}>${esc(x)}</option>`).join('');
const field = (n, label, input) => `<label class="f"><span>${label}</span>${input.replace(/^<(\w+)/, `<$1 name="${n}"`)}</label>`;
const typeOpts = () => Object.keys(TYPES).map((k) => [k, tType(k)]), modes = () => ['rent', 'night', 'sale'].map((k) => [k, t(k)]);
const who = () => field('name', t('name'), `<input autocomplete="name" maxlength="80" required>`) + field('phone', t('phone'), `<input type="tel" inputmode="tel" autocomplete="tel" dir="ltr" maxlength="20" required>`);
let toastT; const toast = (m) => { const e = $('#toast'); e.textContent = m; if (e.showPopover) { if (e.matches(':popover-open')) e.hidePopover(); e.showPopover(); } e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => { e.classList.remove('on'); if (e.hidePopover) e.hidePopover(); }, 4000); };

/* ---------- Listing grid ---------- */
function drawFilters() {
  const areas = [...new Set(data.listings.filter((l) => !F.gov || l.gov === F.gov).map((l) => l.area).filter(Boolean))].sort(), used = Object.keys(GOVS).filter((g) => ['tunis', 'benarous', 'manouba'].includes(g) || data.listings.some((l) => l.gov === g)), more = $('#filters details')?.open;
  $('#filters').innerHTML = `<div class="seg" role="group">${[['', t('all')], ...modes()].map(([k, x]) => `<button type="button" data-act="mode" data-k="${k}" aria-pressed="${(F.mode || '') === k}">${x}</button>`).join('')}</div>
    <div class="row">${field('type', t('type'), `<select>${F.types?.length > 1 ? `<option value="*" selected>${F.types.map(tType).join(', ')}</option>` : ''}${opts(typeOpts(), F.types?.length === 1 ? F.types[0] : '', t('all'))}</select>`)}${field('gov', t('gov'), `<select>${opts(used.map((g) => [g, tGov(g)]), F.gov, t('all'))}</select>`)}${field('area', t('area'), `<input list="areas" value="${esc(F.area)}">`)}<datalist id="areas">${areas.map((a) => `<option value="${esc(a)}">`).join('')}</datalist>${field('pmax', t('pmax'), `<input type="number" min="0" inputmode="numeric" value="${esc(F.pmax)}">`)}</div>
    <details ${more ? 'open' : ''}><summary>${t('more')}</summary><div class="row">${field('q', t('q'), `<input type="search" value="${esc(F.q)}">`)}${field('rmin', t('rmin'), `<select>${opts([1, 2, 3, 4, 5].map((n) => [n, n]), F.rmin, t('all'))}</select>`)}${field('smin', t('smin'), `<input type="number" min="0" inputmode="numeric" value="${esc(F.smin)}">`)}</div>
    <div class="checks">${Object.keys(FEATURES).map((k) => `<label><input type="checkbox" name="feat" value="${k}" ${F.features?.includes(k) ? 'checked' : ''}><span>${tFeat(k)}</span></label>`).join('')}</div></details>
    <div class="row last"><label class="tick"><input type="checkbox" name="free" ${F.free ? 'checked' : ''}><span>${t('onlyfree')}</span></label><button type="button" class="link" data-act="reset">${t('reset')}</button></div>`;
  $('#sort').innerHTML = opts([['', t('newest')], ['cheap', t('cheap')], ['big', t('big')]], F.sort);
}
function drawGrid(p = 0) {
  const L = filter(data.listings, { ...F, favs: F.favs && favs }), size = Math.max(4, +data.settings.perpage || 8); page = Math.min(p, Math.max(0, Math.ceil(L.length / size) - 1));
  $('#pages').innerHTML = data.failed ? '' : pager(L.length, page, size, [t('pgP'), t('pgN')]);
  $('#count').innerHTML = data.failed ? '' : `<b>${L.length}</b> ${t(L.length === 1 ? 'found1' : 'found')}${F.favs ? ` <button class="link" data-act="reset">${t('favs')} ×</button>` : ''}`;
  $('#grid').innerHTML = data.failed ? `<div class="empty"><p>${t('loadErr')}</p><button class="btn" data-act="reload">${t('retry')}</button></div>` : L.slice(page * size, (page + 1) * size).map(card).join('') || `<div class="empty">${F.favs ? `<p>${t('nofav')}</p>` : `<h3>${t('none')}</h3><p>${t('noneP')}</p><button class="btn" data-act="tellus">${t('tellus')}</button>`}</div>`;
  $$('.nfav').forEach((e) => (e.textContent = favs.length || '')); reveal();
}
const go = (id) => $('#' + id).scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
const pick = (n) => { F = { types: GROUPS[n] }; drawFilters(); drawGrid(); go('biens'); };
const reveal = () => { if (calm || !('IntersectionObserver' in window)) return; $$('.card:not(.in)').forEach((c, i) => { c.style.transitionDelay = (i % 3) * 70 + 'ms'; seen.observe(c); }); };
const seen = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }), { rootMargin: '0px 0px -6% 0px' });

/* ---------- 3D strips: items turn like pages while the strip scrolls ---------- */
function flow(el) {
  if (calm) return; let tick = 0;
  const draw = () => { tick = 0; for (const it of el.children) { const w = it.offsetWidth, x = Math.max(-1.6, Math.min(1.6, (it.offsetLeft + w / 2 - el.scrollLeft - el.clientWidth / 2) / w)); it.firstElementChild.style.transform = `perspective(1100px) rotateY(${-x * 34}deg) translateZ(${-Math.abs(x) * 130}px)`; it.style.zIndex = 10 - Math.round(Math.abs(x) * 5); } };
  el.addEventListener('scroll', () => (tick ||= requestAnimationFrame(draw)), { passive: true }); new ResizeObserver(draw).observe(el); draw();
}
function drawFeatured() {
  const L = data.listings.filter((l) => l.featured && l.status !== 'closed').slice(0, 10), off = L.length < 3 || !on('featured'); $('#une').hidden = off; if (off) return;
  $('#flow').innerHTML = L.map((l) => `<a href="${href(l)}" data-act="open" data-ref="${refOf(l)}"><div><img src="${img(l)}" alt="" width="1200" height="800" loading="lazy"><p><b>${esc(title(l))}</b><span>${esc(price(l))}</span></p></div></a>`).join('');
  const f = $('#flow'), mid = f.children[Math.floor(L.length / 2)]; f.scrollLeft = mid.offsetLeft - (f.clientWidth - mid.offsetWidth) / 2; if (!f.dataset.on) { f.dataset.on = 1; flow(f); } else f.dispatchEvent(new Event('scroll'));
}

/* ---------- One listing ---------- */
const waText = (l) => `${title(l)} (${t('ref')} ${refOf(l)}) ${location.origin}${href(l)}`;
function showListing(ref, push = true) {
  const l = data.listings.find((x) => refOf(x) === ref), dlg = $('#sheet'); if (!l) { toast(t('gone')); history.replaceState(null, '', '/'); return; }
  if (push) history.pushState({ ref, own: true }, '', href(l)); open = l; cal = null; dlg.style = hue(l); document.title = `${title(l)} | ${SITE}`;
  if (!sessionStorage['v' + l.id]) { sessionStorage['v' + l.id] = 1; countView(l.id); }
  const s = data.settings, near = !on('similar') ? [] : data.listings.filter((x) => x !== l && x.status !== 'closed' && (x.type === l.type || x.gov === l.gov)).sort((a, b) => (b.type === l.type) - (a.type === l.type)).slice(0, 3), n = Math.max(1, l.photos.length), v = https(l.video);
  const more = [[t('surface'), l.surface && `${num(l.surface)} ${t('m2')}`], [t('floorN'), l.floor == null ? '' : l.floor === 0 ? t('ground') : l.floor], [t('type'), tType(l.type)], [t('gov'), tGov(l.gov)]].filter(([, x]) => x !== '' && x != null);
  dlg.innerHTML = `<div class="bar2"><button class="btn small" data-act="close">${icon('home')}<span>${t('back')}</span></button><span>${t('ref')} <b>${refOf(l)}</b></span><button class="btn small" data-act="share">${icon('share')}<span>${t('share')}</span></button>${heart(l)}</div>
  <div class="gal"><div class="shots" tabindex="0" aria-label="${t('photo')}">${Array.from({ length: n }, (_, i) => `<div><button data-act="zoom" data-i="${i}" aria-label="${t('photo')} ${i + 1}"><img src="${img(l, i)}" alt="" width="1200" height="800" ${i > 1 ? 'loading="lazy"' : ''}></button></div>`).join('')}</div>${n > 1 ? `<button class="nav p" data-act="shot" data-d="-1" aria-label="${t('pp')}">‹</button><button class="nav n" data-act="shot" data-d="1" aria-label="${t('np')}">›</button><p class="pos" dir="ltr"><b>1</b> / ${n}</p>` : ''}</div>
  <div class="wrap det"><div class="head"><h2 id="dt" tabindex="-1">${esc(title(l))}</h2><p class="where">${icon('pin')}${esc([l.area, tGov(l.gov)].filter(Boolean).join(', '))}</p><ul class="facts">${facts(l).map(([i, x]) => `<li>${icon(i)}${x}</li>`).join('')}</ul></div><div class="main">
    ${l.sample ? `<p class="note">${t('sampleP')}</p>` : ''}${l.description ? `<h3>${t('desc')}</h3><p class="desc" dir="auto">${esc(l.description)}</p>` : ''}${v ? `<p><a class="btn small" href="${esc(v)}" target="_blank" rel="noopener">${t('video')}</a></p>` : ''}
    ${l.features.length ? `<h3>${t('equip')}</h3><ul class="feats">${l.features.map((x) => `<li>${esc(tFeat(x))}</li>`).join('')}</ul>` : ''}<dl>${more.map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>
    ${on('map') ? `<h3>${t('map')}</h3><iframe title="${t('map')}" loading="lazy" referrerpolicy="no-referrer" src="https://maps.google.com/maps?q=${encodeURIComponent([l.area, GOVS[l.gov]?.[0], 'Tunisie'].filter(Boolean).join(', '))}&z=13&output=embed"></iframe>` : ''}</div>
    <aside><div class="offer"><small>${t(l.mode)}</small><b>${esc(price(l))}</b>${state(l)}</div>
      <a class="btn wa" target="_blank" rel="noopener" href="${esc(wa(s.whatsapp || s.phone1, waText(l)))}">${icon('wa')}WhatsApp</a>${['phone1', 'phone2'].filter((k) => s[k]).map((k) => `<a class="btn dark" href="tel:+${intl(s[k])}">${icon('phone')}<span dir="ltr">${esc(phoneFmt(s[k]))}</span></a>`).join('')}
      ${l.status === 'closed' || !on('calendar') ? '' : `<div class="cal"><h3>${t('cal')}</h3><p>${t('calP')}</p><div id="cal"></div></div>`}<form id="ask" class="panel" novalidate></form></aside></div>
  ${near.length ? `<div class="wrap"><h3 class="big">${t('similar')}</h3><div class="grid">${near.map(card).join('')}</div></div>` : ''}`;
  if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; $('#dt').focus({ preventScroll: true }); document.dispatchEvent(new Event('adel:dialog')); if ($('#cal')) drawCal(); drawAsk(); reveal();
  const sh = $('.shots', dlg); flow(sh); sh.addEventListener('scroll', () => { const p = $('.pos b', dlg); if (p) p.textContent = Math.min(n, Math.round(Math.abs(sh.scrollLeft) / sh.firstElementChild.offsetWidth) + 1); }, { passive: true });
}
function drawCal() {
  const today = isoDay(), l = open; cal ??= { y: +today.slice(0, 4), m: +today.slice(5, 7) - 1, day: '' }; const first = `${cal.y}-${String(cal.m + 1).padStart(2, 0)}-01`, months = (cal.y - +today.slice(0, 4)) * 12 + cal.m - (+today.slice(5, 7) - 1);
  $('#cal').innerHTML = `<div class="ch"><button data-act="mon" data-d="-1" aria-label="${t('prev')}" ${months <= 0 ? 'disabled' : ''}>‹</button><b>${new Date(first + 'T12:00').toLocaleDateString(locale(), { month: 'long', year: 'numeric' })}</b><button data-act="mon" data-d="1" aria-label="${t('next')}" ${months >= 5 ? 'disabled' : ''}>›</button></div>
  <div class="cg">${[1, 2, 3, 4, 5, 6, 7].map((d) => `<small>${new Date(Date.UTC(2024, 0, d, 12)).toLocaleDateString(locale(), { weekday: 'narrow' })}</small>`).join('')}${monthDays(cal.y, cal.m).map((d) => { if (!d) return '<i></i>'; const b = isBusy(data.busy, l.id, d) || (l.available_from && d < l.available_from); return `<button data-act="day" data-day="${d}" class="${b ? 'busy' : ''} ${cal.day === d ? 'on' : ''}" ${b || d < today ? 'disabled' : ''} aria-label="${dayText(d)}${b ? ', ' + t('busy') : ''}" aria-pressed="${cal.day === d}">${+d.slice(8)}</button>`; }).join('')}</div><p class="leg"><i></i>${t('free')}<i class="busy"></i>${t('busy')}</p>`;
}
function drawAsk() {
  const f = $('#ask'), day = cal?.day, old = Object.fromEntries(new FormData(f));
  f.innerHTML = `<h3>${t(day ? 'visit' : 'question')}</h3>${day ? `<p class="chosen">${dayText(day)}</p>${field('slot', t('slot'), `<select>${opts(SLOTS.map((s) => [s, s]), old.slot)}</select>`)}` : ''}${who()}${field('body', day ? `${t('msg')} (${t('opt')})` : t('msg'), `<textarea rows="3" maxlength="2000" dir="auto"></textarea>`)}<p class="err" role="alert"></p><button class="btn gold">${t(day ? 'sendVisit' : 'send')}</button>`;
  for (const k of ['name', 'phone', 'body']) if (old[k]) f.elements[k].value = old[k];
}
const closeListing = () => { if (history.state?.own) history.back(); else { history.replaceState(null, '', '/#biens'); shut(); } };
function shut() { open = null; if ($('#sheet').open) $('#sheet').close(); document.title = pageTitle; document.dispatchEvent(new Event('adel:dialog')); }
const pageTitle = document.title;

/* ---------- Forms ---------- */
const tick = '<svg viewBox="0 0 64 64" aria-hidden="true"><path pathLength="1" d="M10 60V28a22 22 0 0 1 44 0v32Z"/><path pathLength="1" d="m21 35 8 8 15-17"/></svg>';
async function submit(f, m) {
  const err = $('.err', f), b = $('button:not([type=button])', f), digits = m.phone.replace(/\D/g, ''); err.textContent = '';
  const bad = m.name.trim().length < 2 ? 'bad_name' : digits.length < 8 || digits.length > 15 ? 'bad_phone' : m.kind !== 'visit' && m.body.trim().length < 3 ? 'bad_body' : '';
  const fail = (k) => { err.textContent = t('e_' + k); ({ bad_name: f.elements.name, bad_phone: f.elements.phone, bad_body: f.elements.body })[k]?.focus(); };
  if (bad) return fail(bad); b.disabled = true;
  try { await sendMessage(m); store('adMe', { name: m.name, phone: m.phone }); f.innerHTML = `<div class="ok">${tick}<p role="status">${t('sent')}</p></div>`; }
  catch (e) { b.disabled = false; if (['bad_name', 'bad_phone', 'bad_body', 'bad_day', 'not_available', 'too_many', 'no_listing'].includes(e.message)) return fail(e.message); const s = data.settings; err.innerHTML = `${t('e_offline')} <a target="_blank" rel="noopener" href="${esc(wa(s.whatsapp || s.phone1, [m.name, m.phone, m.day && `${m.day} ${m.slot}`, m.body].filter(Boolean).join('\n')))}">WhatsApp</a>`; }
}
function drawForms() {
  const me = store('adMe') || {};
  $('#conform').innerHTML = `<div class="row">${who()}</div>${field('body', t('msg'), `<textarea rows="5" maxlength="2000" dir="auto"></textarea>`)}<p class="err" role="alert"></p><button class="btn gold">${t('send')}</button>`;
  const f = $('#conform'); f.elements.name.value = me.name || ''; f.elements.phone.value = me.phone || '';
}
const social = () => Object.entries(SOCIAL).filter(([k]) => https(data.settings[k])).map(([k, [i, x]]) => `<a href="${esc(data.settings[k])}" target="_blank" rel="noopener" aria-label="${x}">${icon(i)}</a>`).join('');
function drawContact() {
  const s = data.settings, mail = /^[^\s@]+@[^\s@]+$/.test(s.email || '') ? s.email : '', L = [...['phone1', 'phone2'].filter((k) => s[k]).map((k) => ['phone', `tel:+${intl(s[k])}`, `<span dir="ltr">${esc(phoneFmt(s[k]))}</span>`]), ['wa', wa(s.whatsapp || s.phone1, 'ADEL Immobilier'), 'WhatsApp'], mail && ['mail', 'mailto:' + mail, esc(mail)], s.address && ['pin', `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.address)}`, esc(s.address)]].filter(Boolean);
  const html = L.map(([i, h, x]) => `<a href="${esc(h)}" ${/^http/.test(h) ? 'target="_blank" rel="noopener"' : ''}>${icon(i)}${x}</a>`).join(''); $('#lines').innerHTML = $('#footlines').innerHTML = html; $$('.soc').forEach((e) => (e.innerHTML = social()));
  $$('[data-tel]').forEach((a) => (a.href = 'tel:+' + intl(s[a.dataset.tel]))); $$('[data-phone]').forEach((e) => (e.textContent = phoneFmt(s[e.dataset.phone]))); $('#float').href = wa(s.whatsapp || s.phone1, 'ADEL Immobilier');
}

/* ---------- Post a listing: photos, the property, the owner's account. ---------- */
const accFields = (old, me) => `<div class="seg">${[['', 'accNew'], ['1', 'accOld']].map(([v, k]) => `<label><input type="radio" name="acc" value="${v}" ${!!v === old ? 'checked' : ''}><span>${t(k)}</span></label>`).join('')}</div>${old ? '' : who()}${field('email', t('email'), `<input type="email" autocomplete="username" dir="ltr" value="${esc(me.email)}" required>`)}${field('password', t(old ? 'pass' : 'passN'), `<input type="password" autocomplete="${old ? 'current' : 'new'}-password" dir="ltr" required>`)}${old ? `<button type="button" class="link" data-act="forgot">${t('forgot')}</button>` : ''}`;
function fillYou(box, html) { // redraws the account fields without losing what was typed
  const vals = Object.fromEntries($$('input:not([type=radio])', box).map((i) => [i.name, i.value])); box.innerHTML = html; const me = { ...store('adMe'), ...user }; for (const i of $$('input:not([type=radio])', box)) i.value = vals[i.name] || me[i.name] || '';
}
const drawYou = (old) => { const b = $('#you'); if (!b) return; old ??= user ? false : b.children.length ? $('[name=acc]:checked', b)?.value === '1' : !!store('adMe')?.email; fillYou(b, `<p>${t('wYouP')}</p>${user ? `<p class="as">${icon('user')}<b>${esc(user.email)}</b></p>${who()}` : accFields(old, {})}`); };
// Signs in or up from a form with accFields. Returns the name of the problem, or nothing.
async function enter(v) {
  const digits = (v.phone || '').replace(/\D/g, ''), old = v.acc === '1'; if (!old && v.name.trim().length < 2) return 'bad_name'; if (!old && (digits.length < 8 || digits.length > 15)) return 'bad_phone'; if (!/^\S+@\S+\.\S+$/.test(v.email)) return 'bad_email'; if (v.password.length < (old ? 1 : 8)) return 'weak';
  try { const A = await acc(); user = old ? await A.signIn(v.email.trim(), v.password) : await A.signUp({ email: v.email.trim(), password: v.password, name: v.name.trim(), phone: v.phone }); store('adMe', { name: user.name, phone: user.phone, email: user.email }); } catch (e) { return e.message; }
}
let P = null; // the draft survives closing the dialog
function post() {
  if (!on('own')) return go('contact'); const d = $('#post'); $('#account').close(); if ($('#plus').open) $('#plus').close(); if (open) closeListing();
  if (!P) {
    P = { step: 0, shots: [], busy: 0, token: '', sent: 0 }; const n = (k, l, x = '') => field(k, l, `<input type="number" inputmode="numeric" min="0" step="1" ${x}>`);
    d.innerHTML = `<form id="postform" novalidate><header><h2 id="postT">${t('post')}</h2><button type="button" class="round" data-act="postx" aria-label="${t('close')}">${icon('x')}</button><ol class="prog">${['wPhotos', 'wHome', 'wYou'].map((k) => `<li>${t(k)}</li>`).join('')}</ol></header>
    <div class="ws"><p>${t('wPhotosP')}</p><label class="up2">${icon('cam')}<b>${t('addPhotos')}</b><input type="file" accept="image/*" multiple></label><div class="shots2"></div></div>
    <div class="ws"><div class="seg">${modes().map(([k, x], i) => `<label><input type="radio" name="mode" value="${k}" ${i ? '' : 'checked'}><span>${x}</span></label>`).join('')}</div><div class="row">${field('type', t('type'), `<select>${opts(typeOpts(), 'apartment')}</select>`)}${field('price', t('priceF'), '<input inputmode="decimal" dir="ltr">')}${field('gov', t('gov'), `<select>${opts(Object.keys(GOVS).map((g) => [g, tGov(g)]), 'tunis')}</select>`)}${field('area', t('area'), '<input maxlength="80">')}</div>
      <div class="row four">${n('rooms', t('roomsF'), 'max="30"')}${n('baths', t('bathsF'), 'max="20"')}${n('surface', t('surfaceF'))}${n('floor', t('floorF'), 'max="60"')}</div>${field('description', t('descF'), '<textarea rows="4" maxlength="4000" dir="auto"></textarea>')}<div class="checks">${Object.keys(FEATURES).map((k) => `<label><input type="checkbox" name="feat" value="${k}"><span>${tFeat(k)}</span></label>`).join('')}</div></div>
    <div class="ws" id="you"></div><p class="err" role="alert"></p><footer><button type="button" class="btn lite" data-act="postb">${t('prevS')}</button><button class="btn gold"></button></footer></form>`;
    $('#postform').addEventListener('change', (e) => { if (e.target.type === 'file') addShots(e.target); if (e.target.name === 'acc') drawYou(); }); drawYou();
  }
  postStep(); if (!d.open) d.showModal(); document.dispatchEvent(new Event('adel:dialog'));
}
function postStep(err = '') {
  const d = $('#post'); $$('.ws', d).forEach((w, i) => (w.hidden = i !== P.step)); $$('.prog li', d).forEach((l, i) => { l.className = i < P.step ? 'ok' : ''; i === P.step ? l.setAttribute('aria-current', 'step') : l.removeAttribute('aria-current'); });
  $('.err', d).textContent = err && t('e_' + err); $('footer .lite', d).hidden = !P.step || !!P.token; $('footer .gold', d).textContent = t(P.step < 2 ? 'nextS' : 'sendAd'); $('footer .gold', d).disabled = P.busy > 0;
  $('.shots2', d).innerHTML = P.shots.map((s, i) => `<figure><img src="${s.url}" alt="${t('photo')} ${i + 1}"><button type="button" data-act="unshot" data-i="${i}" aria-label="${t('remove')} ${i + 1}">${icon('x')}</button></figure>`).join('') + '<figure class="skel"></figure>'.repeat(P.busy);
}
async function addShots(input) {
  const files = [...input.files].slice(0, 10 - P.shots.length - P.busy); input.value = ''; if (!files.length) return; P.busy += files.length; postStep(); let bad = '';
  const { shrink } = await import('./photos.js'); for (const file of files) { try { const blob = await shrink(file, false); P.shots.push({ blob, url: URL.createObjectURL(blob) }); } catch { bad = 'photo'; } P.busy--; postStep(bad); }
}
async function sendPost(f, v) {
  if (P.busy) return; if (P.step === 0) { if (!P.shots.length) return postStep('photos'); P.step = 1; postStep(); return void (f.scrollTop = 0); }
  const int = (k) => (v[k] === '' ? null : +v[k]), cost = v.price.replace(/[\s\u00a0]/g, '').replace(',', '.');
  if (P.step === 1) { if ((cost && !(+cost >= 0)) || ['rooms', 'baths', 'surface', 'floor'].some((k) => !f.elements[k].validity.valid) || v.surface === '0') return postStep('bad_data'); P.step = 2; postStep(); return void (f.scrollTop = 0); }
  const b = $('footer .gold', f), A = await acc().catch(() => null); if (!A) return postStep('net'); b.disabled = true;
  if (!user) { const bad = await enter(v); if (bad === 'confirm' || bad === 'exists') drawYou(true); if (bad) return postStep(bad); drawYou(); b.disabled = true; v = Object.fromEntries(new FormData(f)); }
  if (v.name.trim().length < 2) return postStep('bad_name'); if (!/^\D*(\d\D*){8,15}$/.test(v.phone)) return postStep('bad_phone');
  const row = { name: v.name, phone: v.phone, mode: v.mode, type: v.type, gov: v.gov, area: v.area, price: cost === '' ? null : +cost, rooms: int('rooms'), baths: int('baths'), surface: int('surface'), floor: int('floor'), features: new FormData(f).getAll('feat'), description: v.description };
  try { if (!P.token) P.token = await A.submitListing(row); } catch (e) { return postStep(e.message); }
  try { for (; P.sent < P.shots.length; P.sent++) { b.textContent = `${t('sending')} ${P.sent + 1}/${P.shots.length}`; await A.dropPhoto(P.token, P.sent, P.shots[P.sent].blob); } } catch { return postStep('half'); }
  P.shots.forEach((s) => URL.revokeObjectURL(s.url)); P = null; f.innerHTML = `<div class="ok">${tick}<p role="status">${t('adSent')}</p><button type="button" class="btn" data-act="account">${t('mine')}</button><button type="button" class="link" data-act="postx">${t('close')}</button></div>`; f.id = 'postdone';
}

/* ---------- Owner account: listings, state, taken dates ---------- */
let L0 = [], od = null; // od: the open calendar of one listing
async function account() {
  if ($('#plus').open) $('#plus').close(); if (open) closeListing(); const d = $('#account'), head = `<header><h2 id="accT">${t('account')}</h2><button type="button" class="round" data-act="accx" aria-label="${t('close')}">${icon('x')}</button></header>`; $('#post').close(); od = null;
  if (!user) { d.innerHTML = `${head}<form id="accform" novalidate><p>${t('accP')}</p><div class="ws"></div><p class="err" role="alert"></p><button class="btn gold"></button></form>`; const f = $('#accform'), draw2 = (old) => { fillYou($('.ws', f), accFields(old, {})); $('.gold', f).textContent = t(old ? 'accIn' : 'accNew'); }; draw2(true); f.onchange = (e) => { if (e.target.name === 'acc') draw2(e.target.value === '1'); }; }
  else { d.innerHTML = `${head}<p class="as">${icon('user')}<b>${esc(user.name || user.email)}</b><button class="link" data-act="out">${t('accOut')}</button></p>${user.admin ? `<a class="adm-link" href="/admin"><i>${icon('lock')}</i><span><b>${t('admin')}</b><small>${t('adminP')}</small></span></a>` : ''}<div class="mls"><i class="skel"></i></div><button class="btn gold" data-act="post" ${on('own') ? '' : 'hidden'}>${icon('plus')}${t('post')}</button>`; loadMine(); }
  if (!d.open) d.showModal(); d.scrollTop = 0; document.dispatchEvent(new Event('adel:dialog'));
}
async function loadMine() { const box = $('#account .mls'); try { L0 = await (await acc()).mine(); drawMine(); } catch { if (box) box.innerHTML = `<p class="err">${t('e_net')}</p>`; } }
function drawMine() {
  const box = $('#account .mls'), s = data.settings; if (!box) return;
  box.innerHTML = L0.map((l) => { const live = l.state === 'accepted' && l.listing_id, ti = title({ ...l, title: '' }), ref = 'AD-' + l.listing_id; return `<article style="${hue(l)}" data-id="${l.listing_id}"><img src="${esc(https(l.photo) || blank)}" alt=""><div><h3>${esc(ti)}</h3><p>${esc(price(l))}</p>${live && l.published ? '' : `<span class="w ${l.state}">${t(live ? 'hiddenL' : 'w_' + l.state)}</span>`}${l.reason ? `<em dir="auto">${esc(l.reason)}</em>` : ''}${live ? `<p class="nums"><b>${num(l.seen)}</b> ${t('viewsN')} <b>${num(l.visits)}</b> ${t('visitsN')}</p>` : ''}</div>
    ${live ? `<div class="btns">${field('own', t('stateL'), `<select>${opts([['available', t('available')], ['reserved', t('reserved')], ['closed', t(l.mode === 'sale' ? 'sold' : 'let')]], l.status)}</select>`)}<button class="btn small lite" data-act="odates">${t('dates')}</button>${l.published ? `<a class="btn small" href="/bien/${ref}" data-act="open" data-ref="${ref}">${t('seeIt')}</a>` : ''}<a class="link" target="_blank" rel="noopener" href="${esc(wa(s.whatsapp || s.phone1, `${ti} (${ref}) : `))}">${t('change')}</a></div>${od?.id === l.listing_id ? odHtml() : ''}` : ''}</article>`; }).join('') || `<p class="empty">${t('noMine')}</p>`;
}
const odHtml = () => { const { y, m, from, list } = od, today = isoDay(); return `<div class="cal"><p>${t('datesP')}</p><div class="ch"><button data-act="omon" data-d="-1" aria-label="${t('prev')}">‹</button><b>${new Date(Date.UTC(y, m, 5)).toLocaleDateString(locale(), { month: 'long', year: 'numeric' })}</b><button data-act="omon" data-d="1" aria-label="${t('next')}">›</button></div><div class="cg">${monthDays(y, m).map((d) => { if (!d) return '<i></i>'; const b = isBusy(list, od.id, d); return `<button data-act="oday" data-day="${d}" class="${b ? 'busy' : ''} ${d === from ? 'on' : ''}" ${b || d < today ? 'disabled' : ''} aria-label="${dayText(d)}">${+d.slice(8)}</button>`; }).join('')}</div><ul>${list.filter((b) => b.ends >= today).map((b) => `<li>${dayText(b.starts)} – ${dayText(b.ends)}<button class="link" data-act="ofree" data-id="${b.id}">${t('freeIt')}</button></li>`).join('')}</ul></div>`; };
const own = async (b, fn) => { b.disabled = true; try { await fn(await acc()); } catch (e) { toast(t('e_' + e.message)); } b.disabled = false; drawMine(); };
function newPass() { const d = $('#account'); d.innerHTML = `<header><h2 id="accT">${t('passNew')}</h2></header><form id="pwform" novalidate>${field('password', t('passN'), '<input type="password" autocomplete="new-password" dir="ltr">')}<p class="err" role="alert"></p><button class="btn gold">${t('saveIt')}</button></form>`; if (!d.open) d.showModal(); }

/* ---------- "More" sheet of the phone dock ---------- */
function plus() {
  const d = $('#plus'), s = data.settings, tile = (i, x, at) => `<a ${at}>${icon(i)}<span>${x}</span></a>`;
  d.innerHTML = `<header><b>${t('plus')}</b><button class="round" data-act="plusx" aria-label="${t('close')}">${icon('x')}</button></header><div class="tiles">${tile('door', t('tour'), 'href="/#accueil" data-act="tour"')}${tile('chat', t('contact'), 'href="/#contact" data-act="tocontact"')}${tile('wa', 'WhatsApp', `href="${esc(wa(s.whatsapp || s.phone1, 'ADEL Immobilier'))}" target="_blank" rel="noopener"`)}${tile('phone', t('call'), `href="tel:+${intl(s.phone1)}"`)}${tile('user', t('account'), 'href="/#compte" data-act="account"')}</div><div class="soc">${social()}</div>
  <div class="langs" ${on('langs') ? '' : 'hidden'} role="group" aria-label="${t('lang')}">${LANGS.map(([k, x]) => `<button data-act="lang" data-k="${k}" lang="${k === 'tn' ? 'aeb-Latn' : k}" aria-pressed="${k === lang()}">${x}</button>`).join('')}</div>
  <a class="adm-link" href="/admin"><i>${icon('lock')}</i><span><b>${t('admin')}</b><small>${t('adminP')}</small></span></a>`;
  if (!d.open) d.showModal(); document.dispatchEvent(new Event('adel:dialog')); let y0 = 0; d.ontouchstart = (e) => (y0 = d.scrollTop ? 1e5 : e.touches[0].clientY); d.ontouchend = (e) => { if (e.changedTouches[0].clientY - y0 > 80) d.close(); }; d.onclick = (e) => { if (e.target === d) d.close(); };
}
let ac; const knockSound = () => { try { ac ??= new AudioContext(); for (const at of [0, 0.2]) { const o = ac.createOscillator(), g = ac.createGain(), T = ac.currentTime + at; o.frequency.setValueAtTime(190, T); o.frequency.exponentialRampToValueAtTime(70, T + 0.09); g.gain.setValueAtTime(0.5, T); g.gain.exponentialRampToValueAtTime(0.001, T + 0.13); o.connect(g).connect(ac.destination); o.start(T); o.stop(T + 0.15); } } catch { /* no sound */ } };
const toStep = (n) => { const st = $('#accueil'), top = st.getBoundingClientRect().top + scrollY; scrollTo({ top: top + ((st.offsetHeight - innerHeight) * n) / 7, behavior: calm ? 'auto' : 'smooth' }); };
const knock = () => { knockSound(); scene?.knock(); setTimeout(() => toStep(1), calm || !scene ? 0 : 520); };

/* ---------- Whole page ---------- */
function draw() {
  document.documentElement.lang = lang() === 'tn' ? 'aeb-Latn' : lang(); document.documentElement.dir = rtl() ? 'rtl' : 'ltr';
  $$('[data-t]').forEach((e) => (e.textContent = t(e.dataset.t))); $$('[data-tl]').forEach((e) => e.setAttribute('aria-label', t(e.dataset.tl)));
  $('#lang').innerHTML = opts(LANGS, lang()); $('#quick').mode.innerHTML = opts(modes(), F.mode, t('all')); $('#quick').type.innerHTML = opts(typeOpts(), '', t('type'));
  const n = (k) => data.listings.filter((l) => GROUPS[k].includes(l.type) && l.status !== 'closed').length;
  $$('[data-act=pick][data-n]').forEach((b) => { if (!b.closest('.step')) return; b.textContent = `${t('open')}${n(b.dataset.n) ? ` (${n(b.dataset.n)})` : ''}`; });
  $('#rail').innerHTML = [1, 2, 3, 4, 5, 6, 7].map((i) => `<button data-act="step" data-i="${i}" style="--c:var(--d${i})" aria-label="${i}. ${t(`d${i}t`)}"><i>${i}</i></button>`).join('');
  $$('[data-show]').forEach((e) => (e.hidden = !on(e.dataset.show))); $('#accueil').classList.toggle('solo', !on('tour')); $('#conform').hidden = !on('form'); const last = $('.step[data-step="7"] .btn'); last.dataset.act = on('own') ? 'post' : 'tocontact'; if (!on('own')) last.textContent = t('contact');
  $('#samplenote').hidden = !data.listings.some((l) => l.sample); drawFilters(); drawGrid(); drawFeatured(); drawForms(); drawContact(); scene?.dir(rtl() ? -1 : 1);
}
const ACT = {
  post, plus, knock, postx: () => { $('#post').close(); if (!P) $('#post').innerHTML = ''; }, postb: () => { P.step--; postStep(); }, account, accx: () => $('#account').close(), out: async () => { await (await acc()).signOut(); user = null; L0 = []; account(); }, page: (b) => { drawGrid(+b.dataset.p); go('grid'); },
  forgot: async (b) => { const f = b.closest('form'), e = f.elements.email.value.trim(), er = $('.err', f); if (!/^\S+@\S+\.\S+$/.test(e)) return void (er.textContent = t('e_bad_email')); b.disabled = true; try { await (await acc()).forgot(e); er.textContent = ''; toast(t('forgotOk')); } catch (z) { er.textContent = t('e_' + z.message); } b.disabled = false; },
  odates: (b) => { const id = +b.closest('article').dataset.id; if (od?.id === id) { od = null; return drawMine(); } own(b, async (A) => { const d = isoDay(); od = { id, y: +d.slice(0, 4), m: +d.slice(5, 7) - 1, from: '', list: await A.busyOf(id) }; }); },
  omon: (b) => { const m = od.m + +b.dataset.d; od.y += Math.floor(m / 12); od.m = (m + 12) % 12; drawMine(); }, oday: (b) => { const d = b.dataset.day; if (!od.from) { od.from = d; return drawMine(); } const [x, y] = [od.from, d].sort(); od.from = ''; own(b, async (A) => { await A.block(od.id, x, y); od.list = await A.busyOf(od.id); }); }, ofree: (b) => own(b, async (A) => { await A.unblock(+b.dataset.id); od.list = await A.busyOf(od.id); }),
  unshot: (b) => { if (P.token) return; URL.revokeObjectURL(P.shots.splice(+b.dataset.i, 1)[0].url); postStep(); },
  plusx: () => $('#plus').close(), tour: () => { $('#plus').close(); toStep(1); }, tocontact: () => { $('#plus').close(); go('contact'); }, lang: (b) => { setLang(b.dataset.k); if (!P?.token) { P = null; } draw(); plus(); }, step: (b) => toStep(+b.dataset.i),
  open: (b) => { $('#account').close(); if (open) history.replaceState({ ref: b.dataset.ref, own: true }, '', b.href); showListing(b.dataset.ref, !open); }, close: closeListing, pick: (b) => pick(b.dataset.n), mode: (b) => { F.mode = b.dataset.k; drawFilters(); drawGrid(); }, reset: () => { F = {}; drawFilters(); drawGrid(); }, reload: () => location.reload(),
  fav: (b) => { const r = b.dataset.ref; favs = favs.includes(r) ? favs.filter((x) => x !== r) : [...favs, r]; store('adFavs', favs); const on = favs.includes(r); $$(`[data-act=fav][data-ref="${r}"]`).forEach((h) => { h.classList.toggle('on', on); h.setAttribute('aria-pressed', on); }); $$('.nfav').forEach((e) => (e.textContent = favs.length || '')); if (F.favs) drawGrid(); },
  favs: () => { if (open) closeListing(); F = { favs: true }; drawFilters(); drawGrid(); go('biens'); }, tellus: () => { go('contact'); $('#conform').elements.body.focus({ preventScroll: true }); },
  shot: (b) => { const s = $('.shots'); s.scrollBy({ left: b.dataset.d * s.firstElementChild.offsetWidth * (rtl() ? -1 : 1), behavior: calm ? 'auto' : 'smooth' }); },
  zoom: (b) => { const z = $('#zoom'), l = open; let i = +b.dataset.i; const n = Math.max(1, l.photos.length), show = () => (z.innerHTML = `<img src="${img(l, i)}" alt="${t('photo')} ${i + 1}"><button class="x" aria-label="${t('close')}">×</button>${n > 1 ? `<button class="nav p" aria-label="${t('pp')}">‹</button><button class="nav n" aria-label="${t('np')}">›</button>` : ''}`), move = (d) => { i = (i + d + n) % n; show(); };
    z.onclick = (e) => { e.stopPropagation(); if (e.target.closest('.p')) move(-1); else if (e.target.closest('.n')) move(1); else z.close(); }; z.onkeydown = (e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) move(d * (rtl() ? -1 : 1)); }; let x0 = 0; z.ontouchstart = (e) => (x0 = e.touches[0].clientX); z.ontouchend = (e) => { const d = e.changedTouches[0].clientX - x0; if (Math.abs(d) > 50) { e.preventDefault(); move((d < 0 ? 1 : -1) * (rtl() ? -1 : 1)); } }; show(); z.showModal(); },
  mon: (b) => { const m = cal.m + +b.dataset.d; cal.y += Math.floor(m / 12); cal.m = (m + 12) % 12; drawCal(); }, day: (b) => { cal.day = cal.day === b.dataset.day ? '' : b.dataset.day; drawCal(); drawAsk(); $('#ask').scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' }); },
  share: async () => { const url = location.origin + href(open), text = `${title(open)}, ${price(open)}`; if (navigator.share && matchMedia('(pointer: coarse)').matches) return navigator.share({ title: SITE, text, url }).catch(() => {});
    $('#zoom').innerHTML = `<div class="sharebox"><h3>${t('share')}</h3><a class="btn" target="_blank" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}">${icon('fb')}Facebook</a><a class="btn wa" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}">${icon('wa')}WhatsApp</a><button class="btn dark" data-copy>${icon('link')}${t('copy')}</button><button class="link">${t('close')}</button></div>`; const z = $('#zoom'); z.onclick = async (e) => { e.stopPropagation(); if (e.target.closest('[data-copy]')) { try { await navigator.clipboard.writeText(url); toast(t('copied')); } catch { prompt(t('copy'), url); } } if (!e.target.closest('.sharebox') || e.target.closest('button')) z.close(); }; z.onkeydown = z.ontouchstart = z.ontouchend = null; z.showModal(); },
};
document.addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (!b || b.disabled) return; if (b.tagName === 'A' && b.target !== '_blank') { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); } ACT[b.dataset.act]?.(b); });
$('#lang').onchange = (e) => { setLang(e.target.value); if (!P?.token) P = null; draw(); };
for (const id of ['#plus', '#post', '#account']) $(id).addEventListener('close', () => document.dispatchEvent(new Event('adel:dialog')));
document.addEventListener('adel:step', (e) => $$('#rail button').forEach((b) => (+b.dataset.i === e.detail ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'))));
$('#account').addEventListener('change', (e) => { if (e.target.name !== 'own') return; const id = +e.target.closest('article').dataset.id, l = L0.find((x) => x.listing_id === id), v = e.target.value; own(e.target, async (A) => { await A.setStatus(id, v); l.status = v; const p = data.listings.find((x) => x.id === id); if (p) { p.status = v; drawGrid(page); } toast(t('stateOk')); }); });
$('#quick').onsubmit = (e) => { e.preventDefault(); const q = e.target; F = { mode: q.mode.value, types: q.type.value ? [q.type.value] : [] }; drawFilters(); drawGrid(); go('biens'); };
$('#filters').onsubmit = (e) => e.preventDefault();
$('#filters').oninput = (e) => { const f = e.currentTarget, x = new FormData(f), ty = x.get('type'); F = { ...F, types: ty === '*' ? F.types : ty ? [ty] : [], gov: x.get('gov'), area: x.get('area'), pmax: x.get('pmax'), q: x.get('q'), rmin: x.get('rmin'), smin: x.get('smin'), free: x.has('free'), features: x.getAll('feat') }; if (e.target.name === 'gov' && F.area) { F.area = ''; drawFilters(); f.elements.gov.focus(); } drawGrid(); };
$('#sort').onchange = (e) => { F.sort = e.target.value; drawGrid(); };
document.addEventListener('submit', (e) => { const f = e.target, v = Object.fromEntries(new FormData(f)); if (f.id === 'ask') { e.preventDefault(); const l = open; submit(f, { ...v, kind: cal?.day ? 'visit' : 'question', listing: l.id, day: cal?.day }); }
  if (f.id === 'accform') { e.preventDefault(); const b = $('.gold', f), er = $('.err', f); b.disabled = true; er.textContent = ''; enter(v).then((bad) => { b.disabled = false; if (bad) er.textContent = t('e_' + bad); else { drawYou(); account(); } }); }
  if (f.id === 'pwform') { e.preventDefault(); const er = $('.err', f); if (v.password.length < 8) return void (er.textContent = t('e_weak')); acc().then((A) => A.newPassword(v.password).then(() => A.me())).then((u) => { user = u; toast(t('passOk')); account(); }).catch((z) => (er.textContent = t('e_' + z.message))); }
  if (f.id === 'conform') { e.preventDefault(); submit(f, { ...v, kind: 'question' }); } if (f.id === 'postform') { e.preventDefault(); sendPost(f, v); } });
$('#sheet').addEventListener('cancel', (e) => { e.preventDefault(); closeListing(); });
addEventListener('popstate', (e) => { const r = location.pathname.match(/^\/bien\/([\w-]+)/)?.[1]; if (r) showListing(r, false); else if (open) shut(); });
if (matchMedia('(hover: hover)').matches && !calm) document.addEventListener('pointermove', (e) => { const c = e.target.closest?.('.card .ph'); if (!c) return; const b = c.getBoundingClientRect(); c.style.setProperty('--rx', `${(0.5 - (e.clientY - b.top) / b.height) * 9}deg`); c.style.setProperty('--ry', `${((e.clientX - b.left) / b.width - 0.5) * 11}deg`); }, { passive: true });
const spy = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) $$('.dock [data-s]').forEach((a) => (a.dataset.s === e.target.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'))); }), { rootMargin: '-45% 0px -50% 0px' }); ['accueil', 'biens', 'contact'].forEach((id) => spy.observe($('#' + id)));

$('#year').textContent = new Date().getFullYear(); $('#lang').innerHTML = opts(LANGS, lang());
draw(); $('#grid').innerHTML = '<i class="skel"></i>'.repeat(3); $('#count').textContent = '';
const back = /access_token|type=recovery/.test(location.hash), whoami = back || LS('sb-jhjuivmaiisixhsjusjf-auth-token') ? acc().then((A) => { A.onRecovery(newPass); return A.me(); }).then((u) => { user = u; drawYou(); }).catch(() => {}) : Promise.resolve();
load().then((d) => { data = d; setTexts(d.settings); draw(); const r = location.pathname.match(/^\/bien\/([\w-]+)/)?.[1]; if (r) showListing(r, false); else if (location.hash === '#deposer') { history.replaceState(null, '', '/'); post(); } else if (location.hash === '#compte') { history.replaceState(null, '', '/'); whoami.then(account); } else if (/^#[\w-]+$/.test(location.hash)) document.getElementById(location.hash.slice(1))?.scrollIntoView(); });
const stage = $('#accueil');
import('./scene.js').then(({ startScene }) => startScene($('#gl'), stage, { onPick: pick, onStep: knock, calm })).then((s) => { scene = s; s.dir(rtl() ? -1 : 1); stage.classList.add('live'); }).catch((e) => { console.warn('3D off:', e.message); stage.classList.add('flat'); });
