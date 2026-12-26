import test from 'node:test'; import assert from 'node:assert/strict';
import { json } from './helpers.js'; import * as deep from '../web/src/deep.js'; import { probeAt } from '../web/src/system.js';
const R = Math.PI / 180;
test('planets within a tenth of a degree, the Moon within half', () => {
  for (const [n, d, ra, dec] of json('tests/fixtures/planets.json').directions) {
    const E = deep.planet('Earth', d), v = deep.sky(n === 'Moon' ? deep.moon(d) : deep.planet(n, d).map((x, i) => x - E[i])), r = Math.hypot(...v);
    const a = [Math.cos(dec * R) * Math.cos(ra * R), Math.cos(dec * R) * Math.sin(ra * R), Math.sin(dec * R)], off = Math.acos(Math.min(1, (a[0] * v[0] + a[1] * v[1] + a[2] * v[2]) / r)) / R;
    assert.ok(off < (n === 'Moon' ? .5 : .1), `${n} on day ${d} is ${off.toFixed(2)} degrees off`);
  }
});
const solar = json('web/data/solar.json');
test('moons are within six degrees of where NASA puts them, years on, seen from their planet', () => {
  for (const [n, rows] of Object.entries(json('tests/fixtures/moons.json'))) for (const [d, ...p] of rows) {
    const q = deep.moonAt(solar.moons[n], d), dot = q.reduce((t, x, i) => t + x * p[i], 0), off = Math.acos(Math.min(1, dot / Math.hypot(...q) / Math.hypot(...p))) / R; assert.ok(off < 6, `${n} on day ${d} is ${off.toFixed(1)} degrees off`);
  }
});
test('small worlds, even on wildly stretched paths, are within one percent of where NASA puts them 500 days on', () => {
  for (const [n, p] of Object.entries(json('tests/fixtures/worlds.json'))) { const q = deep.along(deep.worldPath(solar.worlds[n], 500)), off = Math.hypot(...q.map((x, i) => x - p[i])) / Math.hypot(...p); assert.ok(off < .01, `${n} is ${(off * 100).toFixed(2)} percent off`); }
});
test('Voyager 1 a month on matches NASA Horizons', () => { const p = deep.drift(json('tests/fixtures/probes-2026-12-26.json').probes['Voyager 1'], 30); [-32.30165, -137.7365, 99.65389].forEach((x, i) => assert.ok(Math.abs(p[i] - x) < 1e-4)); });
test('a probe followed day by day ends up where one long step puts it', () => {
  const p = json('tests/fixtures/probes-2026-12-26.json').probes, S = { probes: p, probeDay: Object.fromEntries(Object.keys(p).map(n => [n, 0])) };
  for (const name of Object.keys(p)) { let q; for (let d = 0; d <= 365; d += .7) q = probeAt(S, { name }, d); q = probeAt(S, { name }, 365); const whole = deep.drift(p[name], 365), off = Math.hypot(...[0, 1, 2].map(i => q[i] - whole[i])); assert.ok(off < 2e-3, `${name} is ${off} AU off`); }
});
test("Jupiter's moons match the worked example in Meeus, Astronomical Algorithms, chapter 44", () => { const d = (Date.UTC(1992, 11, 16) - Date.UTC(2026, 11, 26)) / 864e5; deep.jup(d).forEach(([n, x], i) => assert.ok(Math.abs(x - [-3.44, 7.44, 1.24, 7.08][i]) < .05, n)); });
