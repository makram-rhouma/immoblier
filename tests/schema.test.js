import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const ADMIN = '00000000-0000-0000-0000-000000000001', OTHER = '00000000-0000-0000-0000-000000000002';
const db = new PGlite(); // real Postgres in memory, with the few Supabase pieces the schema relies on
await db.exec(`create role anon; create role authenticated;
  create schema auth; create table auth.users (id uuid primary key, email text, email_confirmed_at timestamptz);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
  create schema storage; create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (id int, bucket_id text, name text); alter table storage.objects enable row level security;
  grant usage on schema auth, storage to anon, authenticated; grant all on storage.objects to anon, authenticated;
  alter default privileges in schema public grant all on tables to anon, authenticated; alter default privileges in schema public grant execute on functions to anon, authenticated;
  insert into auth.users values ('${ADMIN}', 'admin@immobilier.tn', now()), ('${OTHER}', 'pirate@example.com', now());`);
const sql = readFileSync(new URL('../supabase/schema.sql', import.meta.url), 'utf8');
await db.exec(sql); await db.exec(sql); // twice: re-running must be harmless
const as = (role, uid, q, args) => db.transaction(async (t) => { await t.exec(`set local role ${role}; set local test.uid = '${uid}'`); return (await t.query(q, args)).rows; });
const anon = (q, a) => as('anon', '', q, a), admin = (q, a) => as('authenticated', ADMIN, q, a), pirate = (q, a) => as('authenticated', OTHER, q, a);
const send = (o = {}) => { const m = { kind: 'question', id: null, name: 'Client', phone: '20 000 000', body: 'Bonjour', day: null, ...o }; return anon('select send_message($1,$2,$3,$4,$5,$6,$7)', [m.kind, m.id, m.name, m.phone, m.body, m.day, '10:00']); };
const [{ id }] = await admin(`insert into listings (type, gov, price) values ('villa','tunis',1200) returning id`);
const [{ id: hidden }] = await admin(`insert into listings (type, gov, published) values ('villa','tunis',false) returning id`);
const day = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);

test('visitors see published listings only and write nothing', async () => {
  assert.deepEqual((await anon('select id from listings')).map((r) => r.id), [id]);
  for (const q of [`insert into listings (type, gov) values ('villa','tunis')`, 'update listings set price = 1', 'delete from listings', 'select * from messages', 'select * from admins', `insert into messages (kind,name,phone) values ('question','a','1')`, `update settings set value = 'x'`])
    await assert.rejects(anon(q), /permission denied/, q);
  await assert.rejects(anon(`insert into storage.objects values (1,'photos')`), /row-level security/);
});
test('a signed-up account that is not the admin has no power', async () => {
  await assert.rejects(pirate(`insert into listings (type, gov) values ('villa','tunis')`), /row-level security/);
  await assert.rejects(pirate(`insert into admins values ('${OTHER}')`), /permission denied/);
  await assert.rejects(pirate(`insert into storage.objects values (1,'photos')`), /row-level security/);
  assert.equal((await pirate('update listings set price = 1 returning id')).length, 0);
  assert.equal((await pirate('delete from listings returning id')).length, 0);
  assert.equal((await pirate('select * from messages')).length, 0);
  assert.deepEqual((await pirate('select id from listings')).map((r) => r.id), [id]);
});
test('the admin sees everything and manages photos', async () => {
  assert.equal((await admin('select id from listings')).length, 2);
  await admin(`insert into storage.objects values (1,'photos')`);
  await assert.rejects(admin(`insert into storage.objects values (2,'elsewhere')`), /row-level security/);
});
test('messages reach the admin, cleaned', async () => {
  await send({ id, phone: '+216 21 111 111' });
  const [m] = await admin(`select * from messages where phone = '21111111'`);
  assert.equal(m.status, 'new'); assert.equal(m.listing_id, id);
});
test('bad messages are refused', async () => {
  for (const [o, e] of [[{ name: 'x' }, 'bad_name'], [{ phone: '123' }, 'bad_phone'], [{ body: '' }, 'bad_body'], [{ kind: 'spam' }, 'bad_kind'], [{ id: hidden }, 'no_listing'],
    [{ kind: 'visit', id }, 'bad_day'], [{ kind: 'visit', id, day: day(-3) }, 'bad_day'], [{ kind: 'visit', day: day(3) }, 'bad_day']]) await assert.rejects(send(o), new RegExp(e), JSON.stringify(o));
});
test('visits respect the calendar and closed listings', async () => {
  await admin('insert into busy (listing_id, starts, ends) values ($1,$2,$3)', [id, day(5), day(8)]);
  await assert.rejects(send({ kind: 'visit', id, day: day(6) }), /not_available/);
  await send({ kind: 'visit', id, day: day(10), phone: '22222222' });
  await admin(`update listings set status = 'closed' where id = $1`, [id]);
  await assert.rejects(send({ kind: 'visit', id, day: day(10) }), /not_available/);
});
test('one phone cannot flood the inbox', async () => {
  for (let i = 0; i < 5; i++) await send({ phone: '29999999' });
  await assert.rejects(send({ phone: '29999999' }), /too_many/);
});

const offer = (o = {}) => anon('select submit_listing($1) as token', [JSON.stringify({ name: 'Proprio', phone: '+216 55 000 111', mode: 'rent', type: 'apartment', gov: 'tunis', price: 900, rooms: 2, features: ['ac'], ...o })]).then((r) => r[0].token);
test('an owner sends a listing: private, with its own photos, followed by its token', async () => {
  const k = await offer(), drop = (name) => anon(`insert into storage.objects values (9,'drops',$1)`, [name]);
  await drop(`${k}/0.webp`); await drop(`${k}/9.jpg`);
  for (const bad of [`${k}/10.webp`, `${k}/../x.webp`, `${k}/0.html`, `${ADMIN}/0.webp`, 'x.webp']) await assert.rejects(drop(bad), /row-level security/, bad);
  assert.equal((await anon('select * from storage.objects')).length, 0, 'visitors cannot read the photos back'); assert.equal((await pirate('select * from submissions')).length, 0);
  await assert.rejects(anon('select * from submissions'), /permission denied/); assert.equal((await anon('select id from listings')).length, 1, 'nothing goes online by itself');
  const [s] = await admin('select * from submissions'); assert.equal(s.phone, '55000111'); assert.equal((await anon('select * from submission_status($1)', [k]))[0].status, 'new');
  await admin(`update submissions set status = 'accepted', listing_id = $1 where id = $2`, [id, s.id]); assert.deepEqual((await anon('select * from submission_status($1)', [k]))[0], { status: 'accepted', listing_id: id, reason: '' });
  await assert.rejects(drop(`${k}/1.webp`), /row-level security/, 'closed once answered');
});
test('bad or repeated offers are refused', async () => {
  for (const [o, e] of [[{ name: '' }, 'bad_name'], [{ phone: '1' }, 'bad_phone'], [{ type: 'castle' }, 'bad_data'], [{ mode: null }, 'bad_data'], [{ price: -5 }, 'bad_data'], [{ rooms: 'abc' }, 'bad_data'], [{ gov: null }, 'bad_data']]) await assert.rejects(offer({ phone: '55000222', ...o }), new RegExp(e), JSON.stringify(o));
  for (let i = 0; i < 5; i++) await offer({ phone: '55000333' }); await assert.rejects(offer({ phone: '55000333' }), /too_many/);
  const k = await offer({ phone: '55000444' }); await db.exec(`update submissions set created_at = now() - interval '2 hours'`); await assert.rejects(anon(`insert into storage.objects values (9,'drops',$1)`, [`${k}/0.webp`]), /row-level security/);
});
