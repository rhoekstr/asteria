import test from 'node:test'; import assert from 'node:assert/strict';
import { json, text } from './helpers.js';
import { rows } from '../web/src/data.js';
import { position, nextPass, makePlace, look } from '../web/src/orbit.js';
// The fixtures match the data as it was on 2026-12-26, so this reads a frozen copy, not the live file.
const sats = new Map(rows(text('tests/fixtures/core-2026-12-26.csv')).map(s => [s.id, s])), ref = json('tests/fixtures/sgp4.json');
test('positions stay close to the standard model for three days', () => {
  // Satellites about to fall feel strong drag, so they are only good for half a day. Data refreshes three times a day.
  let n = 0; for (const [id, d, x, y, z] of ref.positions) { const s = sats.get(id); if (s.topics.includes('f') && d > .5) continue; const p = position(s, d), off = Math.hypot(p[0] - x, p[1] - y, p[2] - z); assert.ok(off < 90, `${s.name} on day ${d} is ${off.toFixed(0)} km off`); n++; }
  assert.ok(n > 75);
});
test('Space Station passes start within a minute of the standard model', () => {
  const iss = sats.get(25544), here = makePlace(38.25, -85.76, 'Louisville');
  for (const [start] of ref.issPassesOverLouisville.slice(0, 8)) { const got = nextPass(iss, here, start - 20 / 1440).first; assert.ok(Math.abs(got.start - start) * 1440 < 1, `off by ${((got.start - start) * 1440).toFixed(1)} minutes`); }
});
test('straight up is straight up', () => { const p = makePlace(10, 20); assert.ok(look(p, p.u.map(v => v * 7000)).el > 89.9); });
