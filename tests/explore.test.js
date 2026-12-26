import test from 'node:test'; import assert from 'node:assert/strict';
import { json, text } from './helpers.js'; import { rows, probeDays } from '../web/src/data.js'; import { onward } from '../web/src/onward.js'; import * as things from '../web/src/things.js'; import { people } from '../web/src/system.js';
import * as motion from '../web/src/motion.js'; import { state } from '../web/src/balloons.js'; import { toDays } from '../web/src/orbit.js'; import { setZone, clock, whereabouts } from '../web/src/words.js';
const stories = json('web/data/stories.json'), sats = rows(text('web/data/core.csv')); for (const s of sats) s.text = stories.satellites[s.id]?.story;
const worlds = { sats, bodies: people(json('web/data/bodies.json')), seen: new Set() };
const now = toDays(Date.parse('2026-12-26T06:00:00Z'));

test('every satellite leads to others, each once and with a reason', () => {
  for (const s of sats) { const next = onward(sats, s, now); assert.ok(next.length >= 2, s.title); assert.ok(next.every(o => o.item !== s && o.why(now) && !/NaN|undefined/.test(o.why(now))), s.title); assert.equal(new Set(next.map(o => o.item.id)).size, next.length); }
});
test('everything that can be tapped has a key that finds it again, a name, a view to open in, and somewhere to go next', () => {
  const S = { ...worlds, balloons: { balloons: [{ id: 'A b', alt: 1, lat: 0, lon: 0 }, { id: 'C', name: 'C', alt: 1, lat: 1, lon: 0 }] } };
  for (const x of [...sats, ...S.bodies, ...S.balloons.balloons]) {
    assert.equal(things.find(S, things.keyOf(x)), x); assert.ok(things.nameOf(x)); assert.ok(things.fits(things.homeOf(x), x));
    assert.ok(things.next(S, x, now).length, things.nameOf(x));
    for (const o of things.next(S, x, now)) assert.ok(o.item !== x && o.why(now) && !/undefined|NaN/.test(o.why(now)), things.nameOf(x));
  }
  assert.ok(!things.fits('sky', S.bodies.find(b => b.name === 'Titan'))); assert.ok(things.fits('sky', S.bodies.find(b => b.name === 'Saturn')));
});
test('a tap picks the nearest thing within reach, and nothing beyond it', () => {
  const marks = [{ x: 0, y: 0, item: 'a' }, { x: 20, y: 0, item: 'b' }]; assert.equal(things.pick(marks, 12, 0), 'b'); assert.equal(things.pick(marks, 60, 0), null);
  const planet = [{ x: 0, y: 0, r: 60, item: 'planet' }, { x: 30, y: 0, r: 4, item: 'moon' }]; assert.equal(things.pick(planet, 55, 0), 'planet'); assert.equal(things.pick(planet, 31, 0), 'moon');
});
test('surprise avoids ones already seen until all are', () => {
  const told = sats.filter(s => s.text), seen = new Set(told.slice(1).map(s => s.id)), S = { view: 'globe', sats, seen }; assert.equal(things.surprise(S), told[0]); seen.add(told[0].id); assert.ok(things.surprise(S).text);
  assert.ok(things.surprise({ view: 'solar', bodies: worlds.bodies, seen: new Set() }).name);
});
const page = extra => ({ view: 'globe', topic: null, sel: null, choosing: false, still: false, playing: false, offset: 0, touched: -1e9, speed: 0, sun: { yaw: 0 }, cam: { lat: 20, lon: 0 }, place: { lon: 0 }, ...extra });
const run = (S, seconds = 5, aim) => { for (let i = 0; i < seconds * 20; i++) motion.step(S, i * 50, .05, aim); return S; };
test('the globe turns by itself, but not when it was paused or just touched', () => {
  assert.ok(run(page()).cam.lon < -3); assert.equal(run(page({ still: true })).cam.lon, 0); assert.equal(run(page({ touched: 0 })).cam.lon, 0); assert.equal(run(page({ view: 'sky' })).cam.lon, 0);
});
test('nothing turns while a hand is on it, and it carries on as soon as the hand is off', () => {
  const S = page({ gripped: true }); assert.equal(run(S).cam.lon, 0); S.gripped = false; assert.ok(run(S).cam.lon < -3);
});
test('the view stays near home while lines point there, and follows a chosen satellite the short way round', () => {
  const S = page({ topic: 'g' }); for (let i = 0; i < 20; i++) { run(S); assert.ok(Math.abs(S.cam.lon) < 30); }
  const T = run(page({ sel: { mm: 15 }, cam: { lat: 0, lon: 170 } }), 5, { lat: 10, lon: -170 }); assert.ok(Math.abs(T.cam.lon - 190) < 1 && Math.abs(T.cam.lat - 10) < 1);
});
test('an old balloon reading is not passed off as news', () => {
  const at = Date.parse('2026-12-26T06:00:00Z'), b = (alt, up, minutes) => ({ alt, up, time: new Date(at - minutes * 6e4).toISOString() });
  assert.equal(state(b(9000, -10, 2), at), 'falling'); assert.equal(state(b(9000, -10, 30), at), 'down'); assert.equal(state(b(9000, 5, 2), at), 'up'); assert.equal(state(b(9000, 5, 120), at), 'quiet');
});
test('a probe that kept an older position is dated by that position', () => {
  const d = probeDays({ epoch: '2026-12-26T00:00Z', behind: { B: '2026-12-19T00:00Z' }, probes: { A: [], B: [] } }); assert.equal(Math.round(d.A - d.B), 7);
});
test('times are those of the chosen place', () => { setZone('Asia/Tokyo'); assert.match(clock(now), /3:00/); setZone('America/New_York'); assert.match(clock(now), /1:00/); setZone(); });
test('directions read as words', () => { assert.equal(whereabouts({ el: -3, az: 0 }), 'not up now'); assert.equal(whereabouts({ el: 20, az: 90 }, true), 'partway up (20°) in the east'); });
