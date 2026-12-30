/* Mountains, deserts and ice on the globe. */
import test from 'node:test'; import assert from 'node:assert/strict';
import { json, text } from './helpers.js'; import { unit } from '../web/src/orbit.js'; import { earth, projector } from '../web/src/draw.js'; import { frozen, inside, landscape, terrain } from '../web/src/terrain.js';
const info = json('web/data/terrain.json'), map = json('web/data/map.json'), shapes = terrain(info);
const land = p => { const lon = Math.atan2(p[1], p[0]) * 1800 / Math.PI, lat = Math.asin(p[2]) * 1800 / Math.PI; return map.land.some(l => inside(l, lon, lat)); };
test('every range, desert and ice sheet lies on land', () => {
  for (const k of ['forest', 'desert', 'ice', 'mountains', 'rivers']) for (const x of info[k]) for (let i = 0; i < x.line.length; i += 2) assert.ok(map.land.some(l => inside(l, x.line[i] * 10, x.line[i + 1] * 10)), `${x.name}: ${x.line[i]}, ${x.line[i + 1]} is at sea`);
  const all = shapes.flatMap(s => s.points), wet = all.filter(p => !land(p)).length; assert.ok(wet / all.length < .06, `${wet} of ${all.length} points hang over the sea`);
});
test('the shapes are sound, and few enough for a phone', () => {
  const points = shapes.flatMap(s => s.points); assert.ok(points.length < 4200, `${points.length} points`); assert.ok(text('web/data/terrain.json').length < 16000);
  for (const p of points) assert.ok(Math.abs(Math.hypot(...p) - 1) < 1e-9);
});
test('only Antarctica is ice from coast to coast', () => { const cold = map.land.filter(frozen); assert.ok(cold.length > 4 && cold.every(l => l[1] < -600)); assert.ok(cold.some(l => l.length > 600)); });
test('the sea floor lies under the sea', () => { for (const x of info.seafloor) for (let i = 0; i < x.line.length; i += 2) { const lon = (x.line[i] + 540) % 360 - 180; assert.ok(!map.land.some(l => inside(l, lon * 10, x.line[i + 1] * 10)), `${x.name}: ${lon}, ${x.line[i + 1]}`); } });
test('riding along, there are peaks, trees, dunes, rivers, waves and lights to see, all in place', () => {
  const near = landscape(info, map); for (const k of ['peaks', 'trees', 'dunes', 'waves', 'hills', 'rivers', 'cities']) assert.ok(near[k].length > 30, k); for (const p of near.peaks) assert.ok(p.high < p.size && p.size < 1.2);
  assert.ok(near.peaks.filter(p => !land(p.at)).length / near.peaks.length < .06); assert.ok(near.waves.every(w => !land(w.at))); assert.ok(near.hills.every(h => land(h.at)));
});
test('the sea stays sea from every side, also where a coast goes around the back of the globe', () => {
  const fills = []; let path; const g = new Proxy({}, { get: (t, k) => k in t ? t[k] : (...a) => { if (k === 'beginPath') path = []; if (k === 'lineTo') path.push(a); if (k === 'arc') path.push('disc'); if (k === 'fill') fills.push([g.fillStyle, path]); return { addColorStop() {} }; }, set: (t, k, x) => { t[k] = x; return true; } });
  const v = { g, map, W: 400, H: 400, dpr: 1 }, land1 = '#463e7a';
  const wet = (x, y) => !fills.some(([c, p]) => { if (c !== land1) return false; const q = p.filter(a => a !== 'disc'); let yes = p.includes('disc'); for (let i = 0, j = q.length - 1; i < q.length; j = i++) if ((q[i][1] > y) !== (q[j][1] > y) && x < (q[j][0] - q[i][0]) * (y - q[i][1]) / (q[j][1] - q[i][1]) + q[i][0]) yes = !yes; return yes; });
  for (const [lat, lon] of [[20, -150], [-35, -150], [0, -120], [-35, -45], [-37, 175], [40, -170], [-20, 85], [-60, -100], [45, -30]]) {
    fills.length = 0; const P = projector(v, { lat, lon, zoom: 1 }); earth(v, P, 0, { night: false });
    for (const s of [[-40, -140], [20, -150], [0, -120], [40, -170], [-10, -20], [35, -45], [-30, 75], [-50, 120], [15, 165]]) { const p = P.at(unit(...s)); if (p[2] > .3) assert.ok(wet(p[0], p[1]), `the sea at ${s} is land, seen from ${lat}, ${lon}`); }
  }
});
test('a picture drawn before the terrain has arrived does not leave the ground bare for good', async () => {
  const fresh = await import('../web/src/terrain.js?fresh'); assert.deepEqual(fresh.terrain(undefined), []); assert.equal(fresh.landscape(undefined, map).peaks.length, 0);
  assert.ok(fresh.terrain(info).length > 100); assert.ok(fresh.landscape(info, map).peaks.length > 1000); assert.equal(fresh.landscape(info, map), fresh.landscape(info, map));
});
