import test from 'node:test'; import assert from 'node:assert/strict';
import { json } from './helpers.js'; import * as deep from '../web/src/deep.js'; import { journey, stops, was } from '../web/src/journey.js'; import { craftOf } from '../web/src/craft.js'; import { toDate } from '../web/src/orbit.js'; import { straighten } from '../web/src/motion.js'; import { probeDays } from '../web/src/data.js'; import { EDGE } from '../web/src/bubble.js';
const { probes: trips } = json('web/data/journeys.json'), { probes } = json('web/data/probes.json'), bodies = json('web/data/bodies.json'), day = s => (Date.parse(s) - toDate(0)) / 864e5;
test('every probe has a drawing and a map of the way it came', () => {
  for (const n in bodies) if (bodies[n].probe) { assert.ok(craftOf({ name: n, ...bodies[n] })?.length, `${n} has no drawing`); assert.ok(trips[n]?.path.length > 5, `${n} has no path`); const svg = journey(trips[n], { v: probes[n].slice(0, 3) }, bodies); assert.ok(!/NaN|undefined|Infinity/.test(svg), n); for (const s of stops(trips[n])) assert.ok(s.text && !/Invalid/.test(s.text), n); }
});
test('each path passes the planets on the days it says it did', () => {
  let n = 0; for (const [name, t] of Object.entries(trips)) for (const [what, when] of t.stops) {
    if (!['Venus', 'Earth', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune'].includes(what)) continue;
    const d = day(when + 'T12:00Z'), p = deep.planet(what, d), off = Math.hypot(...was(t.path, d).map((x, i) => x - p[i])); assert.ok(off < .06, `${name} is ${off.toFixed(3)} AU from ${what} on ${when}`); n++;
  }
  assert.ok(n > 20, `${n} checked`);
});
test('the Voyagers cross the edge of the heliosphere near where it is drawn', () => {
  const days = probeDays(json('web/data/probes.json')); for (const [n, when, au] of [['Voyager 1', '2012-08-25', 121.6], ['Voyager 2', '2018-11-05', 119]]) {
    const r = Math.hypot(...deep.drift(probes[n], day(when) - days[n]).slice(0, 3)); assert.ok(Math.abs(r - au) < 2, `${n} at ${r.toFixed(1)}`); assert.ok(Math.abs(r - EDGE) < 5);
  }
});
test('setting the picture straight takes the short way round and arrives', () => {
  for (const S of [{ view: 'solar', sun: { yaw: 6.5, tilt: 48, to: 1 } }, { view: 'sky', face: -170 }, { view: 'ride', eye: { yaw: 350, pitch: 5 } }]) { let n = 0; while (!straighten(S, .2, { yaw: 10, pitch: -20 })) assert.ok(++n < 60, `${S.view} never arrives`); if (S.view === 'solar') assert.ok(Math.abs(S.sun.yaw - .6 - 2 * Math.PI) < .01); if (S.view === 'sky') assert.ok(Math.abs(S.face + 180) < .2); if (S.view === 'ride') assert.ok(Math.abs(S.eye.yaw - 370) < .2); }
});
