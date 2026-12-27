/* Stars and galaxies: where they are, what is said about them, and how the zoom reaches them. */
import test from 'node:test'; import assert from 'node:assert/strict';
import { json } from './helpers.js'; import * as far from '../web/src/far.js'; import { makePlace, toDays } from '../web/src/orbit.js'; import { squeezer } from '../web/src/camera.js'; import { big, lightYears } from '../web/src/words.js'; import { fits, keyOf, typeOf } from '../web/src/things.js';
const file = json('web/data/stars.json'), stars = far.stars(file.stars), galaxies = far.galaxies(json('web/data/galaxies.json')), named = n => [...stars, ...galaxies].find(x => x.name === n), dots = far.dots(file);
const near = (a, b, by, what) => assert.ok(Math.abs(a - b) <= by, `${what}: ${a} is not within ${by} of ${b}`), apart = (a, b) => Math.hypot(...a.map((x, i) => x - b[i]));

test('the North Star is as high as the place is far north, and due north, all night', () => {
  for (const lat of [10, 40, 65]) for (const d of [0, .25, .6]) { const l = far.over(makePlace(lat, -74, 'x'), named('Polaris').dir, d); near(l.el, lat, .8, 'height'); assert.ok(Math.min(l.az, 360 - l.az) < 2.5, `azimuth ${l.az}`); }
});
test('Sirius is due south over Greenwich when the clock says so', () => {      // 6h 45m of star time falls at 00:28 UTC on December 26, 2026
  const l = far.over(makePlace(51.48, 0, 'Greenwich'), named('Sirius').dir, toDays(Date.parse('2026-12-26T00:27:00Z'))); near(l.az, 180, 1, 'azimuth'); near(l.el, 90 - 51.48 - 16.72, .3, 'height');
});
test('known gaps between stars and galaxies come out right', () => {
  near(apart(named('Sirius').v, named('Procyon').v), 5.2, .2, 'Sirius to Procyon'); near(apart(named('Alpha Centauri').v, named('Proxima Centauri').v), .2, .15, 'Alpha to Proxima Centauri');
  near(apart(named('Andromeda').v, named('Triangulum').v) / 1e6, .8, .2, 'Andromeda to Triangulum'); near(apart(named('Large Magellanic Cloud').v, named('Small Magellanic Cloud').v) / 1e3, 75, 12, 'the two clouds');
});
test('the Milky Way lies flat, with its middle in Sagittarius and the clouds below it', () => {
  const c = far.galactic(named('Sagittarius A*').dir); near(c[0], 1, .001, 'toward the middle'); near(c[2], 0, .002, 'height'); assert.ok(named('Large Magellanic Cloud').v[2] < -6e4); for (const n of ['Milky Way', 'Sagittarius A*']) assert.deepEqual(named(n).v, [0, 0, 0]);
});
test('squeezing keeps the order and the direction', () => {
  const q = squeezer(3, 3000); assert.deepEqual(q.at([0, 0, 0]), [0, 0, 0]); near(q.scale(3000), 1, 1e-9, 'edge'); let last = 0; for (const r of [1, 4, 30, 900, 2800]) { const p = q.at([0, r, 0]); assert.equal(p[0], 0); assert.ok(p[1] > last && p[1] < 1); last = p[1]; }
});
test('every star is in a list, inside the picture, and says something', () => {
  for (const s of stars) { assert.ok(s.in && [...s.in].every(k => far.LISTS[k]), s.name); assert.ok(s.ly > 4 && s.ly < 3000, s.name); assert.ok(s.text.length < 260, `${s.name} says too much`); assert.equal(!!s.planets, s.in.includes('p'), s.name); assert.equal(typeOf(s), 'star'); assert.equal(keyOf(s), `star ${s.name}`); }
  for (const k in far.LISTS) { const n = far.listed({ stars }, k).length; assert.ok(n >= 8 && n <= 20, `${k} has ${n}`); }
  for (const b of galaxies) { assert.equal(typeOf(b), 'galaxy'); assert.ok(b.ly < 3.2e6, `${b.name} is not a neighbor`); }
});
test('the sky offers only what eyes can find', () => { for (const [n, yes] of [['Sirius', true], ['Andromeda', true], ['Proxima Centauri', false], ['Wolf 359', false], ['IC 10', false], ['Milky Way', false]]) assert.equal(fits('sky', named(n)), yes, n); });
test('the quiet dots are real places, and none hides a named star', () => {
  assert.ok(dots.bright.length > 120 && dots.bright.every(q => q.mag <= 3.5 && Math.abs(Math.hypot(...q.dir) - 1) < 1e-9)); assert.ok(dots.planets.length > 250 && dots.planets.every(q => Math.hypot(...q.v) < 100 && Math.hypot(...q.v) > 8));
  for (const q of dots.bright) for (const s of stars) assert.ok(q.dir.reduce((t, x, i) => t + x * s.dir[i], 0) < Math.cos(.1 * Math.PI / 180), s.name);
});
test('distances in plain words', () => { assert.equal(lightYears(4.25), '4.3 light-years'); assert.equal(lightYears(860), '860 light-years'); assert.equal(lightYears(2500000), '2.5 million light-years'); assert.equal(big(76789), '77,000'); });
