// Runs the real migration and seed in an in-memory Postgres.
// Only the parts Supabase normally provides (auth, roles, publication) are stubbed.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { after, before, beforeEach, test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';

const root = new URL('..', import.meta.url);
const migrations = readdirSync(new URL('migrations/', root))
  .sort()
  .map((name) => readFileSync(new URL(`migrations/${name}`, root), 'utf8'));
const seed = readFileSync(new URL('seed.sql', root), 'utf8');

const ALICE = '00000000-0000-0000-0000-00000000000a';
const BOB = '00000000-0000-0000-0000-00000000000b';
const STAFF = '00000000-0000-0000-0000-00000000000f';

const supabaseStub = `
  create role anon; create role authenticated;
  create schema auth;
  grant usage on schema auth to anon, authenticated;
  create table auth.users (id uuid primary key);
  create function auth.jwt() returns jsonb language sql stable as
    $$ select nullif(current_setting('request.jwt.claims', true), '')::jsonb $$;
  create function auth.uid() returns uuid language sql stable as
    $$ select (auth.jwt() ->> 'sub')::uuid $$;
  create publication supabase_realtime;
  alter default privileges in schema public grant all on tables to anon, authenticated;
  insert into auth.users values ('${ALICE}'), ('${BOB}'), ('${STAFF}');
`;

let db;

before(async () => {
  db = new PGlite();
  await db.exec(supabaseStub);
  for (const sql of migrations) await db.exec(sql);
  await db.exec(seed);
});

beforeEach(() => db.exec('truncate public.sessions'));
after(() => db.close());

async function as(role, claims, sql, params = []) {
  return db.transaction(async (tx) => {
    await tx.query(`select set_config('request.jwt.claims', $1, true)`, [
      claims ? JSON.stringify(claims) : '',
    ]);
    await tx.exec(`set local role ${role}`);
    return (await tx.query(sql, params)).rows;
  });
}

const player = (id) => (sql, params) => as('authenticated', { sub: id, is_anonymous: true }, sql, params);
const alice = player(ALICE);
const bob = player(BOB);
const staff = (sql, params) =>
  as('authenticated', { sub: STAFF, app_metadata: { role: 'staff' } }, sql, params);
const signedOut = (sql, params) => as('anon', null, sql, params);

const start = async (who, code, name) =>
  (await who('select * from public.start_session($1, $2)', [code, name]))[0];
const end = async (who, id) => (await who('select * from public.end_session($1)', [id]))[0];

test('seeds the four stations and can be run twice', async () => {
  await db.exec(seed);
  const rows = await alice('select code from public.stations order by code');
  assert.deepEqual(rows.map((r) => r.code), ['PS5-01', 'PS5-02', 'PS5-03', 'PS5-04']);
});

test('a player starts a session as themselves', async () => {
  const session = await start(alice, ' ps5-01 ', '  Alice ');
  assert.equal(session.player_id, ALICE);
  assert.equal(session.nickname, 'Alice');
  assert.equal(session.ended_at, null);
});

test('a second player cannot take an occupied station', async () => {
  await start(alice, 'PS5-01', 'Alice');
  await assert.rejects(start(bob, 'PS5-01', 'Bob'), /STATION_OCCUPIED/);
  await assert.rejects(start(staff, 'PS5-01', 'Walk-in'), /STATION_OCCUPIED/);
});

test('scanning the same station twice returns the same session', async () => {
  const first = await start(alice, 'PS5-01', 'Alice');
  const second = await start(alice, 'PS5-01', 'Alice');
  assert.equal(second.id, first.id);
});

test('a player cannot run two stations at once', async () => {
  await start(alice, 'PS5-01', 'Alice');
  await assert.rejects(start(alice, 'PS5-02', 'Alice'), /ALREADY_PLAYING/);
});

test('rejects unknown stations and bad nicknames', async () => {
  await assert.rejects(start(alice, 'PS5-99', 'Alice'), /STATION_NOT_FOUND/);
  await assert.rejects(start(alice, null, 'Alice'), /STATION_NOT_FOUND/);
  for (const name of ['', '   ', null, 'x'.repeat(25)]) {
    await assert.rejects(start(alice, 'PS5-01', name), /INVALID_NICKNAME/);
  }
});

test('staff can start several walk-ins, which belong to no player', async () => {
  const one = await start(staff, 'PS5-01', 'Walk-in 1');
  const two = await start(staff, 'PS5-02', 'Walk-in 2');
  assert.equal(one.player_id, null);
  assert.equal(two.player_id, null);
});

test('players see only their own sessions and staff see all', async () => {
  await start(alice, 'PS5-01', 'Alice');
  await start(bob, 'PS5-02', 'Bob');
  await start(staff, 'PS5-03', 'Walk-in');
  const names = async (who) =>
    (await who('select nickname from public.sessions order by nickname')).map((r) => r.nickname);
  assert.deepEqual(await names(alice), ['Alice']);
  assert.deepEqual(await names(bob), ['Bob']);
  assert.deepEqual(await names(staff), ['Alice', 'Bob', 'Walk-in']);
});

test('a player can end only their own session', async () => {
  const session = await start(alice, 'PS5-01', 'Alice');
  await assert.rejects(end(bob, session.id), /SESSION_NOT_FOUND/);
  assert.notEqual((await end(alice, session.id)).ended_at, null);
});

test('staff can end any session, which frees the station', async () => {
  const session = await start(alice, 'PS5-01', 'Alice');
  await end(staff, session.id);
  assert.equal((await start(bob, 'PS5-01', 'Bob')).player_id, BOB);
});

test('a repeated end cannot stop the next player', async () => {
  const first = await start(alice, 'PS5-01', 'Alice');
  const ended = await end(staff, first.id);
  const next = await start(bob, 'PS5-01', 'Bob');
  const again = await end(staff, first.id);
  assert.deepEqual(again.ended_at, ended.ended_at);
  const [row] = await bob('select ended_at from public.sessions where id = $1', [next.id]);
  assert.equal(row.ended_at, null);
});

test('clients cannot write to the tables directly', async () => {
  const session = await start(alice, 'PS5-01', 'Alice');
  for (const who of [alice, staff, signedOut]) {
    await assert.rejects(
      who(`insert into public.sessions (station_id, nickname) select id, 'x' from public.stations limit 1`),
      /permission denied/,
    );
    await assert.rejects(who('update public.sessions set ended_at = now()'), /permission denied/);
    await assert.rejects(who('delete from public.sessions where id = $1', [session.id]), /permission denied/);
    await assert.rejects(who(`insert into public.stations (code) values ('X')`), /permission denied/);
  }
});

test('signed-out clients can read nothing and call nothing', async () => {
  await assert.rejects(signedOut('select * from public.stations'), /permission denied/);
  await assert.rejects(signedOut('select * from public.sessions'), /permission denied/);
  await assert.rejects(start(signedOut, 'PS5-01', 'Eve'), /permission denied/);
  await assert.rejects(end(signedOut, ALICE), /permission denied/);
});

test('a role in user_metadata does not make someone staff', async () => {
  await start(alice, 'PS5-01', 'Alice');
  const rows = await as(
    'authenticated',
    { sub: BOB, user_metadata: { role: 'staff' } },
    'select * from public.sessions',
  );
  assert.equal(rows.length, 0);
});
