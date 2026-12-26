import test from 'node:test'; import assert from 'node:assert/strict';
import { json } from './helpers.js'; import * as deep from '../web/src/deep.js';
const R = Math.PI / 180;
test('planets within a tenth of a degree, the Moon within half', () => {
  for (const [n, d, ra, dec] of json('tests/fixtures/planets.json').directions) {
    const E = deep.planet('Earth', d), v = deep.sky(n === 'Moon' ? deep.moon(d) : deep.planet(n, d).map((x, i) => x - E[i])), r = Math.hypot(...v);
    const a = [Math.cos(dec * R) * Math.cos(ra * R), Math.cos(dec * R) * Math.sin(ra * R), Math.sin(dec * R)], off = Math.acos(Math.min(1, (a[0] * v[0] + a[1] * v[1] + a[2] * v[2]) / r)) / R;
    assert.ok(off < (n === 'Moon' ? .5 : .1), `${n} on day ${d} is ${off.toFixed(2)} degrees off`);
  }
});
test('Voyager 1 a month on matches NASA Horizons', () => { const p = deep.drift(json('tests/fixtures/probes-2026-12-26.json').probes['Voyager 1'], 30); [-32.30165, -137.7365, 99.65389].forEach((x, i) => assert.ok(Math.abs(p[i] - x) < 1e-4)); });
test("Jupiter's moons match the worked example in Meeus, Astronomical Algorithms, chapter 44", () => { const d = (Date.UTC(1992, 11, 16) - Date.UTC(2026, 11, 26)) / 864e5; deep.jup(d).forEach(([n, x], i) => assert.ok(Math.abs(x - [-3.44, 7.44, 1.24, 7.08][i]) < .05, n)); });
