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

beforeEach(() => db.exec('truncate public.sessions, public.stations;' + seed));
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

const addStation = async (who, code, rate) =>
  (await who('select * from public.add_station($1, $2)', [code, rate]))[0];
const setRate = async (who, id, rate) =>
  (await who('select * from public.set_station_rate($1, $2)', [id, rate]))[0];
const station = async (code) =>
  (await db.query('select * from public.stations where code = $1', [code])).rows[0];

test('staff add a station with its own rate, and customers can play on it', async () => {
  const added = await addStation(staff, ' ps5-05 ', 150);
  assert.equal(added.code, 'PS5-05');
  assert.equal(added.hourly_rate, 150);
  assert.equal((await start(alice, 'PS5-05', 'Alice')).hourly_rate, 150);
});

test('rejects bad and duplicate station names and bad rates', async () => {
  await assert.rejects(addStation(staff, 'ps5-01', 100), /STATION_EXISTS/);
  for (const code of ['', '  ', null, 'PS5 05', '-1', 'X'.repeat(13), "A'B"]) {
    await assert.rejects(addStation(staff, code, 100), /INVALID_STATION_CODE/);
  }
  const { id } = await station('PS5-01');
  for (const rate of [-1, 100001, null]) {
    await assert.rejects(addStation(staff, 'PS5-05', rate), /INVALID_RATE/);
    await assert.rejects(setRate(staff, id, rate), /INVALID_RATE/);
  }
});

test('each station has a separate rate', async () => {
  await setRate(staff, (await station('PS5-01')).id, 120);
  await setRate(staff, (await station('PS5-02')).id, 200);
  assert.equal((await station('PS5-01')).hourly_rate, 120);
  assert.equal((await station('PS5-02')).hourly_rate, 200);
  assert.equal((await station('PS5-03')).hourly_rate, 0);
});

test('the rate is locked while someone is playing, for customers and walk-ins', async () => {
  const { id } = await station('PS5-01');
  await setRate(staff, id, 120);
  for (const who of [alice, staff]) {
    const session = await start(who, 'PS5-01', 'Player');
    await assert.rejects(setRate(staff, id, 500), /RATE_LOCKED/);
    assert.equal((await station('PS5-01')).hourly_rate, 120);
    await end(staff, session.id);
  }
  assert.equal((await setRate(staff, id, 500)).hourly_rate, 500);
});

test('another station can still be changed while one is in use', async () => {
  await start(alice, 'PS5-01', 'Alice');
  assert.equal((await setRate(staff, (await station('PS5-02')).id, 90)).hourly_rate, 90);
});

test('a finished session keeps the rate it was played at', async () => {
  const { id } = await station('PS5-01');
  await setRate(staff, id, 120);
  const session = await start(alice, 'PS5-01', 'Alice');
  await end(alice, session.id);
  await setRate(staff, id, 300);
  const [row] = await alice('select hourly_rate from public.sessions where id = $1', [session.id]);
  assert.equal(row.hourly_rate, 120);
});

test('customers cannot add stations or change rates', async () => {
  const { id } = await station('PS5-01');
  await assert.rejects(addStation(alice, 'PS5-05', 1), /NOT_STAFF/);
  await assert.rejects(setRate(alice, id, 1), /NOT_STAFF/);
  await assert.rejects(addStation(signedOut, 'PS5-05', 1), /permission denied/);
  await assert.rejects(setRate(signedOut, id, 1), /permission denied/);
  await assert.rejects(alice('update public.stations set hourly_rate = 1'), /permission denied/);
});

test('changing the rate of an unknown station fails', async () => {
  await assert.rejects(setRate(staff, ALICE, 100), /STATION_NOT_FOUND/);
});
