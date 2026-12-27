import test from 'node:test'; import assert from 'node:assert/strict';
import { json } from './helpers.js'; import { phaseOf } from '../web/src/phase.js'; import { people, round } from '../web/src/system.js'; import { toDays } from '../web/src/orbit.js';
const S = { bodies: people(json('web/data/bodies.json')), solar: json('web/data/solar.json') }, at = (name, when) => phaseOf(S, S.bodies.find(b => b.name === name), typeof when === 'string' ? toDays(Date.parse(when)) : when);
test('the Moon is right at known phases, seen with north up', () => {
  const full = at('Moon', '2026-12-24T01:28Z'), first = at('Moon', '2027-01-15T20:34Z'), last = at('Moon', '2026-12-30T18:59Z');
  assert.ok(full.lit > .99 && !full.dark); assert.ok(Math.abs(first.lit - .5) < .02 && first.growing && Math.abs(first.bright) < 35); assert.ok(Math.abs(last.lit - .5) < .02 && !last.growing && Math.abs(last.bright) > 145);
});
test('lunar eclipses fall when they should', () => { for (const t of ['2026-03-03T11:34Z', '2028-12-31T16:52Z', '2029-06-26T03:22Z']) { assert.ok(at('Moon', t).dark, t); assert.ok(!at('Moon', Date.parse(t) && toDays(Date.parse(t)) + .5).dark, t); } });
test('every moon goes from new to full and back once a trip', () => {
  for (const b of S.bodies.filter(b => b.of)) { const T = round(S, b), all = Array.from({ length: 73 }, (_, i) => phaseOf(S, b, i / 72 * T)), turns = all.filter((x, i) => i && x.growing !== all[i - 1].growing).length; assert.ok(all.every(x => x.lit >= 0 && x.lit <= 1 && Number.isFinite(x.bright)), b.name); assert.ok(turns >= 1 && turns <= 3, `${b.name} turned ${turns} times`); }
});
test('Io is in the shadow of Jupiter for about two hours of every trip', () => { const T = round(S, S.bodies.find(b => b.name === 'Io')), n = 4000, hours = Array.from({ length: n }, (_, i) => at('Io', i / n * T).dark).filter(Boolean).length / n * T * 24; assert.ok(hours > 1.8 && hours < 2.6, `${hours}`); });
