import test from 'node:test'; import assert from 'node:assert/strict';
import { text } from './helpers.js'; import { rows } from '../web/src/data.js'; import { RE, dot } from '../web/src/orbit.js';
import { ahead } from '../web/src/ahead.js'; import * as ride from '../web/src/ride.js'; import { lens, ride as picture } from '../web/src/draw-ride.js'; import { begin } from '../web/src/draw.js';
const sats = rows(text('tests/fixtures/core-2026-12-26.csv')), iss = sats.find(s => s.id === 25544), d = .3, at = ride.seat(iss, d);

test('the seat faces the way it moves, with Earth below', () => {
  for (const [a, b] of [[at.up, at.ahead], [at.up, at.right], [at.ahead, at.right]]) assert.ok(Math.abs(dot(a, b)) < 1e-9);
  const later = ride.from(at, iss, d + 10 / 86400); assert.equal(ride.side(later), 'ahead'); assert.ok(Math.abs(at.speed - 17100) < 200, `${at.speed} miles an hour`); assert.ok(at.edge > 68 && at.edge < 72);
});
test('Earth hides what is behind it', () => {
  const far = RE + 400; assert.ok(ride.blocked([far, 0, 0], [-far, 0, 0])); assert.ok(!ride.blocked([far, 0, 0], [far, 500, 0])); assert.ok(!ride.blocked([far, 0, 0], [far + 9000, 0, 0]));
});
test('neighbors come nearest first, in sight, and without the seat itself', () => {
  const { near, beside } = ride.around(sats, iss, d, 20), miles = near.map(s => ride.from(at, s).miles);
  assert.equal(near.length, 20); assert.deepEqual(miles, [...miles].sort((a, b) => a - b)); assert.ok(near.every(s => s !== iss && !ride.from(at, s).blocked)); assert.ok(!beside.includes(iss));
  const twin = { ...iss, id: 1 }; assert.deepEqual(ride.around([...sats, twin], iss, d).beside, [twin]);
  const f = ride.from(at, twin); assert.equal(f.miles, 0); assert.ok([...f.dir, f.yaw, f.pitch].every(Number.isFinite), 'docked craft share one position');
});
test('the picture never turns inside out, whatever you ride', () => {
  for (const s of sats) { const x = ride.seat(s, d); assert.ok(ride.highest(x) + 90 + x.edge < 179, s.title); const eye = ride.opening(x); assert.ok(eye.pitch <= ride.highest(x) && eye.pitch >= -89, s.title); }
});
test('ahead is in the middle, right is to the right, and up is up', () => {
  const L = lens({ W: 800, H: 600 }, at, { yaw: 0, pitch: 0, zoom: 1 }), turned = [.98, .1736481777]; const mix = side => at.ahead.map((x, i) => x * turned[0] + side[i] * turned[1]);
  assert.deepEqual(L.to(at.ahead).slice(0, 2).map(Math.round), [400, 300]); assert.ok(L.to(mix(at.right))[0] > 420); assert.ok(L.to(mix(at.up))[1] < 280);
});
test('the small window on a card can be drawn from every satellite', () => {
  let drawn = 0; const count = (...a) => { drawn++; for (const x of a) if (typeof x === 'number') assert.ok(Number.isFinite(x)); return { addColorStop() {} }; }, g = new Proxy({}, { get: () => count, set: () => true }), v = { g, W: 320, H: 160, dpr: 2, map: JSON.parse(text('web/data/map.json')) };
  for (const s of sats) { const x = ride.seat(s, d); begin(v); drawn = 0; picture(v, { d, at: x, eye: ride.glance(x), near: ride.around(sats, s, d).near, bodies: [], small: true }); assert.ok(drawn > 100, s.title); }
});
test('a ride can skip ahead to mountains or a desert in daylight, soonest first', () => {
  const info = JSON.parse(text('web/data/terrain.json')); let some = 0;
  for (let k = 0; k < 8; k++) { const day = d + k / 9, list = ahead(info, iss, day); some += list.length; assert.deepEqual(list.map(x => x.t), list.map(x => x.t).sort((a, b) => a - b)); assert.equal(new Set(list.map(x => x.name)).size, list.length); for (const x of list) assert.ok(x.t > day && x.t < day + .25); }
  const [first] = ahead(info, iss, d), then = ahead(info, iss, first.t); assert.ok(!then.some(x => x.name === first.name && x.t - first.t < 10 / 1440), 'the one just skipped to is not offered again');
  assert.ok(some > 16, `${some} sights`); const high = sats.find(s => ride.seat(s, d).edge < 20); assert.deepEqual(ahead(info, high, d), []); assert.deepEqual(ahead(undefined, iss, d), []);
});
