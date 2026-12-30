/* Mountains, deserts and ice on the globe. */
import test from 'node:test'; import assert from 'node:assert/strict';
import { json, text } from './helpers.js'; import { frozen, terrain } from '../web/src/terrain.js';
const info = json('web/data/terrain.json'), map = json('web/data/map.json'), shapes = terrain(info);
const inside = (l, lon, lat) => { let yes = false; for (let i = 0, j = l.length - 2; i < l.length; j = i, i += 2) if ((l[i + 1] > lat) !== (l[j + 1] > lat) && lon < (l[j] - l[i]) * (lat - l[i + 1]) / (l[j + 1] - l[i + 1]) + l[i]) yes = !yes; return yes; };
const land = p => { const lon = Math.atan2(p[1], p[0]) * 1800 / Math.PI, lat = Math.asin(p[2]) * 1800 / Math.PI; return map.land.some(l => inside(l, lon, lat)); };
test('every range, desert and ice sheet lies on land', () => {
  for (const x of Object.values(info).flat()) for (let i = 0; i < x.line.length; i += 2) assert.ok(map.land.some(l => inside(l, x.line[i] * 10, x.line[i + 1] * 10)), `${x.name}: ${x.line[i]}, ${x.line[i + 1]} is at sea`);
  const all = shapes.flatMap(s => s.points), wet = all.filter(p => !land(p)).length; assert.ok(wet / all.length < .06, `${wet} of ${all.length} points hang over the sea`);
});
test('the shapes are sound, and few enough for a phone', () => {
  const points = shapes.flatMap(s => s.points); assert.ok(points.length < 3500, `${points.length} points`); assert.ok(text('web/data/terrain.json').length < 8000);
  for (const p of points) assert.ok(Math.abs(Math.hypot(...p) - 1) < 1e-9);
});
test('only Antarctica is ice from coast to coast', () => { const cold = map.land.filter(frozen); assert.ok(cold.length > 4 && cold.every(l => l[1] < -600)); assert.ok(cold.some(l => l.length > 600)); });
