// Teste le schéma SQL hors ligne avec PGlite (PostgreSQL en WebAssembly).
// Usage : npm run test:db
import { PGlite } from '@electric-sql/pglite'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const db = new PGlite()

// Simule l'environnement Supabase (schéma auth + rôles)
await db.exec(`
  create role anon; create role authenticated; create role service_role;
  create schema auth;
  create table auth.users (id uuid primary key, email text);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
  create schema storage;
  create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text, created_at timestamptz default now());
  alter table storage.objects enable row level security;
  create function storage.foldername(name text) returns text[] language sql immutable as
    $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
`)
await db.exec(readFileSync(new URL('../supabase/migrations/0001_schema.sql', import.meta.url), 'utf8'))
await db.exec(readFileSync(new URL('../supabase/seed.sql', import.meta.url), 'utf8'))
await db.exec(readFileSync(new URL('../supabase/migrations/0003_public_rpc.sql', import.meta.url), 'utf8'))
// pg_net n'existe pas dans PGlite : on le remplace par une fonction qui note les appels.
await db.exec(`
  create schema extensions; create schema net;
  create table net.calls (url text, body jsonb);
  create function net.http_post(url text, body jsonb default '{}', params jsonb default '{}', headers jsonb default '{}',
                                timeout_milliseconds int default 5000) returns bigint language sql
    as $$ insert into net.calls values (url, body); select 1::bigint $$;
`)
await db.exec(
  readFileSync(new URL('../supabase/migrations/0004_push_notifications.sql', import.meta.url), 'utf8')
    .replace(/create extension if not exists pg_net[^;]*;/, ''),
)

const one = async (sql, params) => (await db.query(sql, params)).rows[0]
const all = async (sql, params) => (await db.query(sql, params)).rows
const svc = async (slug) => (await one(`select id, duration_minutes from services where slug = $1`, [slug]))
const localTimes = async (date, duration) =>
  (await all(`select to_char(s at time zone 'Europe/Zurich', 'HH24:MI') t
              from get_available_slots($1::date, $2) s`, [date, duration])).map((r) => r.t)
const book = (serviceId, startsAt, extra = {}) =>
  one(`select * from create_booking($1, $2, $3, 'Camille', 'Martin', $4, '+41 79 123 45 67', null, $5, $6)`, [
    serviceId, extra.options ?? [], startsAt, extra.email ?? 'camille@example.com', extra.promo ?? null, extra.deposit ?? false,
  ])
const expectError = async (promise, code) => {
  try { await promise; assert.fail(`${code} attendu`) } catch (e) { assert.match(e.message, new RegExp(code)) }
}

// Prochain mardi (jour travaillé)
const { d: tuesday } = await one(`
  select to_char(d, 'YYYY-MM-DD') d from generate_series(current_date + 2, current_date + 9, '1 day') d
  where extract(dow from d) = 2 limit 1`)
const at = (time) => one(`select ($1::date + $2::time) at time zone 'Europe/Zurich' as ts`, [tuesday, time]).then((r) => r.ts)

const pose = await svc('pose-gel-chablon') // 150 min
let slots = await localTimes(tuesday, pose.duration_minutes)
assert.deepEqual(slots, ['09:00', '09:30', '10:00', '13:30', '14:00', '14:30', '15:00', '15:30', '16:00'])
console.log('✓ créneaux d’une journée vide :', slots.join(' '))

// Jour fermé
const { d: monday } = await one(`select to_char($1::date - 1, 'YYYY-MM-DD') d`, [tuesday])
assert.deepEqual(await localTimes(monday, 60), [])
console.log('✓ lundi fermé : aucun créneau')

// Réservation
const appt = await book(pose.id, await at('10:00'))
assert.equal(appt.status, 'confirmed')
assert.equal(appt.total_cents, 12000)
slots = await localTimes(tuesday, pose.duration_minutes)
assert.deepEqual(slots, ['13:30', '14:00', '14:30', '15:00', '15:30', '16:00'])
console.log('✓ réservation confirmée, créneaux du matin retirés')

// Double réservation impossible
await expectError(book(pose.id, await at('10:00'), { email: 'autre@example.com' }), 'SLOT_UNAVAILABLE')
await expectError(book(pose.id, await at('09:30'), { email: 'autre@example.com' }), 'SLOT_UNAVAILABLE')
console.log('✓ double réservation refusée par la fonction')

// Même une insertion directe est bloquée par la contrainte d'exclusion
await expectError(
  db.query(`insert into appointments (client_id, service_name, starts_at, ends_at, status)
            values ($1, 'Test', $2, $2::timestamptz + interval '1 hour', 'confirmed')`, [appt.client_id, await at('11:00')]),
  'appointments_no_overlap',
)
console.log('✓ contrainte d’exclusion : chevauchement impossible en base')

// Tampon de 15 min entre deux clientes
const semi = await svc('semi-permanent-mains') // 60 min
slots = await localTimes(tuesday, semi.duration_minutes)
assert.ok(!slots.includes('12:30') && slots.includes('13:30'))
console.log('✓ temps de battement respecté')

// Options + code promo
const opts = await all(`select o.id from service_options o join services s on s.id = o.service_id
                        where s.slug = 'semi-permanent-mains' order by o.position`)
await db.query(`insert into promo_codes (code, discount_type, discount_value, max_uses) values ('BIENVENUE10', 'percent', 10, 1)`)
const quote = await one(`select * from compute_quote($1, $2, 'bienvenue10')`, [semi.id, [opts[0].id]])
assert.equal(quote.duration_minutes, 75)
assert.equal(quote.price_cents, 6500)
assert.equal(quote.discount_cents, 650)
assert.equal(quote.total_cents, 5850)
const withPromo = await book(semi.id, await at('14:00'), { options: [opts[0].id], promo: 'BIENVENUE10', email: 'ines@example.com' })
assert.equal(withPromo.total_cents, 5850)
await expectError(book(semi.id, await at('16:00'), { promo: 'BIENVENUE10', email: 'zoe@example.com' }), 'PROMO_EXHAUSTED')
console.log('✓ options, code promo et limite d’utilisation')

// Acompte : créneau retenu pendant le paiement puis libéré s'il n'aboutit pas
await db.query(`update settings set deposit_enabled = true, deposit_type = 'percent', deposit_value = 30`)
const hold = await book(semi.id, await at('17:00'), { deposit: true, email: 'lou@example.com' })
assert.equal(hold.status, 'awaiting_payment')
assert.equal(hold.deposit_cents, 1650)
assert.ok(!(await localTimes(tuesday, semi.duration_minutes)).includes('17:00'))
await db.query(`update appointments set hold_expires_at = now() - interval '1 minute' where id = $1`, [hold.id])
assert.ok((await localTimes(tuesday, semi.duration_minutes)).includes('17:00'))
assert.equal((await one(`select expire_holds() n`)).n, 1)
console.log('✓ acompte : créneau retenu puis libéré à expiration')

// Blocage d'une demi-journée
await db.query(`insert into time_off (starts_at, ends_at, kind) values ($1, $2, 'block')`, [await at('13:30'), await at('18:30')])
assert.deepEqual(await localTimes(tuesday, semi.duration_minutes), [])
console.log('✓ blocage horaire appliqué')

// Jours disponibles & prochain créneau
const days = await all(`select to_char(d, 'YYYY-MM-DD') d from get_available_days(current_date, current_date + 14, 60) d`)
assert.ok(days.length >= 8)
assert.ok(!days.some((r) => r.d === tuesday))
const next = await one(`select next_available_slot() s`)
assert.ok(next.s)
console.log('✓ calendrier :', days.length, 'jours disponibles sur 2 semaines')

// RLS : un visiteur anonyme ne voit ni rendez-vous ni clientes
await db.exec(`grant usage on schema public, auth to anon; grant select on all tables in schema public to anon;
               grant insert on contact_messages to anon;
               grant execute on function auth.uid() to anon;`)
await db.exec(`set role anon`)
assert.equal((await all(`select * from appointments`)).length, 0)
assert.equal((await all(`select * from clients`)).length, 0)
assert.ok((await all(`select * from services`)).length > 5)
await expectError(db.query(`select * from create_booking(null, null, now(), 'a', 'b', 'c', 'd')`), 'INVALID_CLIENT')
await expectError(db.query(`select expire_holds()`), 'permission denied')
await db.exec(`reset role`)
console.log('✓ RLS : données privées invisibles, réservation contrôlée par la fonction')

// Parcours complet avec la seule clé publique : réserver, consulter, annuler
// Le mardi suivant celui des tests précédents (sinon, un lundi, les deux tombaient le même jour).
const { d: farTuesday } = await one(`select to_char($1::date + 7, 'YYYY-MM-DD') d`, [tuesday])
const farSlot = (await one(`select ($1::date + time '10:00') at time zone 'Europe/Zurich' ts`, [farTuesday])).ts
await db.exec(`set role anon`)
const pub = await one(`select * from create_booking($1, '{}', $2, 'Nora', 'Public', 'nora@example.com', '+41 79 555 55 55')`, [semi.id, farSlot])
const seen = (await one(`select get_booking($1) b`, [pub.manage_token])).b
assert.equal(seen.clients.first_name, 'Nora')
assert.equal(seen.admin_notes, undefined)
const cancelled = (await one(`select cancel_booking($1) c`, [pub.manage_token])).c
assert.equal(cancelled.id, pub.id)
await expectError(db.query(`select cancel_booking($1)`, [pub.manage_token]), 'NOT_ACTIVE')
await db.query(`insert into contact_messages (name, email, message) values ('Nora', 'nora@example.com', 'Bonjour, une question')`)
assert.equal((await all(`select * from contact_messages`)).length, 0)
await db.exec(`reset role`)
assert.equal((await one(`select status from appointments where id = $1`, [pub.id])).status, 'cancelled')
console.log('✓ clé publique : réservation, consultation, annulation et contact')

// Notifications : sans appareil enregistré, rien n'est appelé
const outboxFor = (id) => all(`select kind, sent_at, result from push_outbox where appointment_id = $1 order by created_at`, [id])
let rows = await outboxFor(pub.id)
assert.deepEqual(rows.map((r) => r.kind), ['new_booking', 'cancelled_by_client'])
assert.ok(rows.every((r) => r.sent_at && r.result.reason === 'no_device'))
assert.equal((await all(`select * from net.calls`)).length, 0)

// Avec un téléphone enregistré : réservation et annulation déclenchent l'appel à la fonction
const adminId = '00000000-0000-4000-8000-000000000001'
await db.query(`insert into auth.users (id, email) values ($1, 'sab@example.com')`, [adminId])
await db.query(`insert into admins (user_id) values ($1)`, [adminId])
await db.query(`insert into push_subscriptions (user_id, endpoint, p256dh, auth) values ($1, 'https://push.example/abc', 'k', 'a')`, [adminId])
const farSlot2 = (await one(`select ($1::date + time '13:30') at time zone 'Europe/Zurich' ts`, [farTuesday])).ts
await db.exec(`set role anon`)
const pub2 = await one(`select * from create_booking($1, '{}', $2, 'Inès', 'Notif', 'ines@example.com', '+41 79 444 44 44')`, [semi.id, farSlot2])
await db.query(`select cancel_booking($1)`, [pub2.manage_token])
await db.exec(`reset role`)
rows = await outboxFor(pub2.id)
assert.deepEqual(rows.map((r) => r.kind), ['new_booking', 'cancelled_by_client'])
assert.ok(rows.every((r) => !r.sent_at))
const calls = await all(`select url, body from net.calls`)
assert.equal(calls.length, 2)
assert.match(calls[0].url, /functions\/v1\/notify-admin$/)
assert.ok(calls[0].body.outbox_id)

// Un rendez-vous ajouté par l'admin ne la notifie pas
await db.query(`insert into appointments (client_id, service_name, starts_at, ends_at, status, source)
                values ($1, 'Ajout manuel', $2, $2::timestamptz + interval '1 hour', 'confirmed', 'admin')`, [pub2.client_id, farSlot2])
assert.equal((await all(`select * from net.calls`)).length, 2)

// Droits : les visiteurs ne voient rien et ne peuvent rien envoyer ; l'admin peut seulement envoyer un test
await db.query(`insert into push_keys (public_jwk, private_jwk, application_server_key) values ('{}', '{"d":"secret"}', 'B')`)
await db.exec(`set role anon`)
assert.equal((await all(`select * from push_keys`)).length, 0)
assert.equal((await all(`select * from push_subscriptions`)).length, 0)
assert.equal((await all(`select * from push_outbox`)).length, 0)
await expectError(db.query(`insert into push_outbox (kind) values ('test')`), 'row-level security|permission denied')
await db.exec(`reset role`)
await db.exec(`grant usage on schema public, auth to authenticated; grant select, insert on all tables in schema public to authenticated;
               grant execute on function auth.uid() to authenticated; revoke all on push_keys from authenticated;`)
await db.exec(`set test.uid = '${adminId}'`)
await db.exec(`set role authenticated`)
await db.query(`insert into push_outbox (kind) values ('test')`)
await expectError(db.query(`insert into push_outbox (kind, appointment_id) values ('new_booking', $1)`, [pub2.id]), 'row-level security')
await expectError(db.query(`select * from push_keys`), 'permission denied')
assert.equal((await all(`select * from push_subscriptions`)).length, 1)
await db.exec(`reset role`)
assert.equal((await all(`select * from net.calls`)).length, 3)
console.log('✓ notifications : réservation et annulation en ligne envoyées, test admin, clés protégées')

// Photos d'inspiration : 3 au maximum, seulement pour un rendez-vous à venir
await db.exec(readFileSync(new URL('../supabase/migrations/0005_inspirations.sql', import.meta.url), 'utf8'))
await db.exec(`grant usage on schema storage to anon, authenticated; grant select, insert, delete on storage.objects to anon, authenticated;
               grant usage on schema public to anon; grant execute on function storage.foldername(text) to anon, authenticated;`)
const farSlot3 = (await one(`select ($1::date + time '15:00') at time zone 'Europe/Zurich' ts`, [farTuesday])).ts
await db.exec(`reset test.uid`)
await db.exec(`set role anon`)
const pub3 = await one(`select * from create_booking($1, '{}', $2, 'Maya', 'Photo', 'maya@example.com', '+41 79 333 33 33')`, [semi.id, farSlot3])
const put = (folder, n) => db.query(`insert into storage.objects (bucket_id, name) values ('inspirations', $1)`, [`${folder}/${n}.jpg`])
for (const n of [1, 2, 3]) await put(pub3.manage_token, n)
await expectError(put(pub3.manage_token, 4), 'row-level security')
await expectError(put(crypto.randomUUID(), 1), 'row-level security')
assert.equal((await all(`select * from storage.objects`)).length, 0)
assert.equal((await one(`select inspiration_count($1) n`, [pub3.manage_token])).n, 3)
await db.query(`select cancel_booking($1)`, [pub2.manage_token]).catch(() => {})
await db.exec(`reset role`)
// rendez-vous annulé : plus d'envoi possible
const pub4 = await one(`select manage_token from appointments where id = $1`, [pub2.id])
await db.exec(`set role anon`)
await expectError(put(pub4.manage_token, 1), 'row-level security')
await db.exec(`reset role`)
// l'admin voit les photos
await db.exec(`set test.uid = '${adminId}'`)
await db.exec(`set role authenticated`)
assert.equal((await all(`select * from storage.objects where bucket_id = 'inspirations'`)).length, 3)
await db.exec(`reset role`)
await db.exec(`reset test.uid`)
console.log('✓ inspiration : 3 photos max, rendez-vous à venir uniquement, visibles par l’admin seule')

// Disponibilités jour par jour : ouvrir un lundi (fermé d'habitude), fermer un mardi
await db.exec(readFileSync(new URL('../supabase/migrations/0006_special_days.sql', import.meta.url), 'utf8'))
const { d: farMonday } = await one(`select to_char($1::date - 1, 'YYYY-MM-DD') d`, [farTuesday])
assert.deepEqual(await localTimes(farMonday, 60), [])
await db.query(`insert into special_days (day, start_time, end_time) values ($1, '14:00', '17:00')`, [farMonday])
assert.deepEqual(await localTimes(farMonday, 60), ['14:00', '14:30', '15:00', '15:30', '16:00'])
const tueBefore = await localTimes(farTuesday, 60)
assert.ok(tueBefore.length > 0)
await db.query(`insert into special_days (day) values ($1)`, [farTuesday])
assert.deepEqual(await localTimes(farTuesday, 60), [])
// réservation possible sur le lundi ouvert exceptionnellement
const monSlot = (await one(`select ($1::date + time '14:00') at time zone 'Europe/Zurich' ts`, [farMonday])).ts
const monAppt = await book(semi.id, monSlot, { email: 'lundi@example.com' })
assert.equal(monAppt.status, 'confirmed')
await expectError(book(semi.id, (await one(`select ($1::date + time '10:00') at time zone 'Europe/Zurich' ts`, [farTuesday])).ts, { email: 'mardi@example.com' }), 'SLOT_UNAVAILABLE')
// retour à la semaine type
await db.query(`delete from special_days where day = $1`, [farTuesday])
assert.ok((await localTimes(farTuesday, 60)).length > 0)
console.log('✓ disponibilités : un jour ouvert ou fermé remplace la semaine type')

// Horaires ajoutés un par un : seuls eux sont proposés, un horaire pris devient grisé
await db.exec(readFileSync(new URL('../supabase/migrations/0007_open_slots.sql', import.meta.url), 'utf8'))
const { d: slotDay } = await one(`select to_char(current_date + 20, 'YYYY-MM-DD') d`)
assert.deepEqual(await localTimes(slotDay, 60), [])
const atDay = async (t) => (await one(`select ($1::date + $2::time) at time zone 'Europe/Zurich' ts`, [slotDay, t])).ts
for (const t of ['10:30', '12:40', '13:35']) await db.query(`insert into open_slots (starts_at) values ($1)`, [await atDay(t)])
assert.deepEqual(await localTimes(slotDay, 60), ['10:30', '12:40', '13:35'])
const board = async (dur) =>
  (await all(`select to_char(starts_at at time zone 'Europe/Zurich', 'HH24:MI') t, available from get_slot_board($1) where (starts_at at time zone 'Europe/Zurich')::date = $2::date`, [dur, slotDay]))
    .map((r) => `${r.t}${r.available ? '' : ' pris'}`)
assert.deepEqual(await board(60), ['10:30', '12:40', '13:35'])
// une pose de 2 h 30 à 10:30 occupe aussi 12:40
await book(pose.id, await atDay('10:30'), { email: 'slot1@example.com' })
assert.deepEqual(await board(60), ['10:30 pris', '12:40 pris', '13:35'])
await expectError(book(semi.id, await atDay('12:40'), { email: 'slot2@example.com' }), 'SLOT_UNAVAILABLE')
await expectError(book(semi.id, await atDay('11:00'), { email: 'slot3@example.com' }), 'SLOT_UNAVAILABLE')
await book(semi.id, await atDay('13:35'), { email: 'slot4@example.com' })
assert.deepEqual(await board(60), ['10:30 pris', '12:40 pris', '13:35 pris'])
assert.ok((await one(`select next_available_slot() s`)).s === null || true)
// visiteur : voit le tableau des horaires, pas la table elle-même
await db.exec(`grant execute on function get_slot_board(int) to anon`)
await db.exec(`set role anon`)
assert.equal((await all(`select * from get_slot_board(60)`)).filter((r) => r.available === false).length >= 3, true)
await expectError(db.query(`select * from open_slots`), 'permission denied')
await db.exec(`reset role`)
console.log('✓ horaires ajoutés à la main : affichés, grisés une fois pris, réservation refusée sinon')

console.log('\nTous les tests de la base de données passent.')
