/* The sky of other worlds: checked against NASA/JPL Horizons, and for every world that can be stood on. */
import test from 'node:test'; import assert from 'node:assert/strict';
import { json } from './helpers.js'; import * as stand from '../web/src/stand.js'; import { people } from '../web/src/system.js'; import { dot, toDays } from '../web/src/orbit.js';
import { FIRST, clear, looks, standing } from '../web/src/stand-panel.js'; import { spotsOf } from '../web/src/draw-visit.js'; import { facing } from '../web/src/draw-stand.js'; import { HALF, lens } from '../web/src/draw-ride.js';
const S = { bodies: people(json('web/data/bodies.json')), solar: json('web/data/solar.json'), skies: json('web/data/skies.json'), spots: json('web/data/spots.json').map(x => ({ ...x, spot: true })) }, R = Math.PI / 180;
const named = n => S.bodies.find(b => b.name === n), over = (n, d, more = {}) => stand.skyFrom(S, { world: named(n), ...stand.usual(S, named(n)), ...more }, d), of = (sky, n) => sky.all.find(t => t.b.name === n), worlds = S.bodies.filter(b => clear(S, b));

test('things stand where NASA says they do, and look as wide', () => {
  const file = json('tests/fixtures/skies.json'), most = { Enceladus: 7, Triton: 3.5 }; let n = 0;
  for (const [w, at] of Object.entries(file.from)) for (const [name, rows] of Object.entries(at.see)) rows.forEach(([az, el, wide], i) => {
    const t = of(over(w, file.days[i], { lat: at.lat, lon: at.lon }), name), off = Math.acos(Math.min(1, Math.sin(el * R) * Math.sin(t.el * R) + Math.cos(el * R) * Math.cos(t.el * R) * Math.cos((az - t.az) * R))) / R; n++;
    assert.ok(off < (most[w] || 2), `${name} from ${w} is ${off.toFixed(1)} degrees off on day ${file.days[i]}`); if (!['Phobos', 'Deimos'].includes(name)) assert.ok(Math.abs(t.half * 2 / wide - 1) < .05, `${name} from ${w} is ${(t.half * 2).toFixed(2)} degrees wide, not ${wide}`);
  }); assert.ok(n > 120, `${n} compared`);
});
test('every planet but Earth and every moon here has a sky, with sound numbers and a usual place where its planet is up', () => {
  assert.equal(worlds.length, 7 + 1 + S.bodies.filter(b => b.group === 'moon').length); assert.ok(FIRST.every(n => worlds.includes(named(n)))); assert.ok(!clear(S, named('Earth')) && !clear(S, named('Voyager 1')) && !clear(S, named('Asteroid belt')));
  for (const b of worlds) for (const d of [0, 4.4, 300]) {
    const sky = over(b.name, d), eye = facing(sky); for (const [x, y] of [[sky.up, sky.ahead], [sky.up, sky.right], [sky.ahead, sky.right]]) assert.ok(Math.abs(dot(x, y)) < 1e-9);
    for (const t of sky.all) assert.ok([...t.dir, t.el, t.az, t.half, t.lit].every(Number.isFinite) && t.lit >= 0 && t.lit <= 1, `${t.b.name} from ${b.name}`); if (b.of) assert.ok(of(sky, b.of).el > 12, `${b.of} from ${b.name}`); assert.ok(eye.zoom >= 1 && eye.pitch > 0);
  }
});
test('a planet stays put over its moon, Charon stays put over Pluto, and Phobos rises in the west', () => {
  for (const [n, home, most] of [['Io', 'Jupiter', 1], ['Titan', 'Saturn', 1], ['Pluto', 'Charon', 1], ['Moon', 'Earth', 20]]) { const el = Array.from({ length: 60 }, (_, i) => of(over(n, i * .73), home)).map(t => t.el); assert.ok(Math.max(...el) - Math.min(...el) < most, `${home} from ${n}`); }
  let was = null, west = 0, east = 0; for (let d = 0; d < 6; d += .01) { const t = of(over('Mars', d), 'Phobos'); if (was && was.el < 0 && t.el >= 0) t.az > 180 ? west++ : east++; was = t; } assert.ok(west >= 10 && !east, `${west} times in the west`);
});
test('Earth is new from the Moon when the Moon is full, and the Sun goes behind it in a lunar eclipse', () => {
  const at = t => of(over('Moon', toDays(Date.parse(t))), 'Earth'), sun = t => of(over('Moon', toDays(Date.parse(t)), { lat: 0, lon: 0 }), 'Sun'); assert.ok(at('2026-12-24T01:28Z').lit < .01); assert.ok(at('2027-01-07T20:24Z').lit > .98); assert.equal(sun('2026-03-03T11:34Z').behind, 'Earth'); assert.equal(sun('2026-03-04T11:34Z').behind, undefined);
});
test('what is coming is true when it comes, soonest first', () => {
  for (const n of [...FIRST, 'Enceladus', 'Mercury', 'Uranus']) { const at = { world: named(n), ...stand.usual(S, named(n)) }, list = stand.coming(S, at, 4.5); assert.deepEqual(list.map(x => x.t), list.map(x => x.t).sort((a, b) => a - b)); assert.ok(list.length <= 5 && (list.length || n === 'Pluto'), n);
    for (const { t, text, who } of list) { assert.ok(t > 4.5); const sky = stand.skyFrom(S, at, t + 1e-4), before = stand.skyFrom(S, at, t - .002 * stand.cycle(S, at.world)), rises = /^(.+) rises$/.exec(text), over = /^(.+) crosses in front of (.+)$/.exec(text);
      if (text === 'Sunrise') assert.ok(of(sky, 'Sun').el > 2 && of(before, 'Sun').el < 2.6, n); if (rises) assert.ok(of(sky, rises[1]).el > 2, text); const eye = facing(sky, who), seen = of(sky, who); assert.ok(Math.abs((seen.az - eye.yaw + 540) % 360 - 180) < 1 && Math.abs(seen.el - eye.pitch) < 25, `${text} from ${n} is in the picture`); if (over) assert.ok(stand.apart(of(sky, over[1]), of(sky, over[2])) < of(sky, over[2]).half + .05, `${text} from ${n}`); if (/behind/.test(text)) assert.equal(of(sky, 'Sun').behind, at.world.of); } }
});
test('a moon has its north on the same side as its planet, and Charon shares the sunrise of Pluto', () => {
  for (const b of S.bodies.filter(b => b.of)) assert.ok(dot(stand.axesOf(S, b, 0)[0][2], stand.axesOf(S, named(b.of), 0)[0][2]) > .85, b.name); const [p, c] = ['Pluto', 'Charon'].map(n => stand.axesOf(S, named(n), 0)[0][2]); assert.ok(dot(p, c) > .999);
});
test('the words are true at every place that can be stood on', () => {
  for (const x of S.spots.filter(x => clear(S, x))) { const world = named(x.world), at = { world, name: x.name, lat: x.lat, lon: x.lon }, main = S.skies[x.world].main || world.of, page = standing({ ...S, stood: at, row: [], next: [] }, 3); if (!main) continue; assert.equal(/never rises here|never comes up/.test(page), !stand.everUp(S, at, main), x.name); }
  const away = S.spots.filter(x => clear(S, x) && /never/.test(standing({ ...S, stood: { ...x, world: named(x.world) }, row: [] }, 3).match(/<p>.*?<\/p>/)[0])).map(x => x.name); for (const n of ['Tsiolkovskiy', 'Sputnik Planitia', 'Korolev Crater']) assert.ok(away.includes(n), n); assert.ok(!away.includes('Tycho'));
});
test('from a moon with its planet up, the ground is in the opening picture', () => {
  for (const n of ['Moon', 'Callisto', 'Iapetus', 'Ganymede', 'Titan', 'Pluto']) { const { pitch, zoom } = facing(stand.skyFrom(S, { world: named(n), ...stand.usual(S, named(n)) }, 1)); assert.ok(zoom === 1 || zoom * Math.tan(pitch * Math.PI / 360) <= .7 * Math.tan(HALF * Math.PI / 360) + 1e-9, n); }
});
test('a sky with something up in it never opens on an empty part', () => {
  for (const b of worlds) for (let d = 0; d < 5; d += .37) { const sky = over(b.name, d), eye = facing(sky), up = sky.all.filter(x => x.el > 2 && x.el < 60 && !x.behind); if (up.length) assert.ok(up.some(x => Math.abs((x.az - eye.yaw + 540) % 360 - 180) < 40), `${b.name} on day ${d}`); }
});
test('from Pluto the picture opens on Charon, which hangs there', () => {
  for (const d of [0, 2, 4]) { const sky = stand.skyFrom(S, { world: named('Pluto'), ...stand.usual(S, named('Pluto')) }, d), c = of(sky, 'Charon'), eye = facing(sky); assert.ok(Math.abs((c.az - eye.yaw + 540) % 360 - 180) < 1, `day ${d}`); }
});
test('time plays slowly enough to watch, and no world is stuck', () => { for (const b of worlds) { const p = stand.pace(S, b); assert.ok(p > 5 && p < 2e4, `${b.name} ${p}`); } });
test('places with an open sky can be stood on, and ones under or on clouds cannot', () => { const far = spotsOf(S, 'Moon').find(x => x.name === 'Tsiolkovskiy'), can = S.spots.filter(x => clear(S, x)).map(x => x.world); assert.ok(can.includes('Moon') && can.includes('Mars') && can.includes('Io')); assert.ok(!can.some(w => ['Venus', 'Titan', 'Jupiter', 'Saturn'].includes(w))); assert.ok(!stand.risen(of(over('Moon', 3, { lat: far.lat, lon: far.lon }), 'Earth')), 'Earth never shows on the far side'); });
test('the horizon is a straight line however far up the view tilts', () => { const sky = over('Io', 2), L = lens({ W: 800, H: 600 }, sky, { yaw: 40, pitch: 35, zoom: 1.4, flat: true }), y = [-70, -20, 40, 100].map(a => L.to(sky.ahead.map((x, i) => x * Math.cos(a * R) + sky.right[i] * Math.sin(a * R)))[1]); assert.ok(Math.max(...y) - Math.min(...y) < 1e-6); assert.ok(y[0] > 300); });
test('the words for a world are short, sourced and dated, and widths read well', () => {
  for (const [n, x] of Object.entries(S.skies)) { assert.ok(named(n), n); assert.ok((!x.text || x.text.length < 260 && !/[—–]/.test(x.text)) && x.source && x.checked, n); assert.ok(!x.day || /^#[0-9a-f]{6}$/.test(x.day)); }
  assert.deepEqual(worlds.map(b => b.name).sort(), Object.keys(S.skies).sort(), 'every world has its source'); assert.equal(looks(1), '4 times as wide as the Moon does from Earth'); assert.equal(looks(.26), 'about as wide as the Moon does from Earth'); assert.equal(looks(.01), 'like a bright star');
});
