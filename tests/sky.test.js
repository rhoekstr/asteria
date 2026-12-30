/* The layers that can be drawn over your sky: the constellations, the Milky Way and the path of the planets. */
import test from 'node:test'; import assert from 'node:assert/strict';
import { json } from './helpers.js'; import * as b from './browser.js';
import { figures, overlay } from '../web/src/layers.js'; import { over, spread, tilted, stars } from '../web/src/far.js'; import { dot, makePlace, toDays, unit } from '../web/src/orbit.js';
const info = json('web/data/constellations.json'), all = figures(info), sky = json('web/data/stars.json'), named = stars(sky.stars), apart = (p, q) => Math.acos(Math.min(1, dot(p, q))) * 180 / Math.PI;
const d = toDays(Date.parse('2026-12-30T01:00:00Z')), place = makePlace(40.7, -74, 'x');
/** A canvas that writes down what is drawn. */
function board() { const colors = []; const g = new Proxy({ colors }, { get: (t, k) => k in t ? t[k] : () => ({ addColorStop() {} }), set: (t, k, x) => { if (k === 'strokeStyle') colors.push(x); t[k] = x; return true; } }); return { g, marks: [], labels: [] }; }
const paint = (layer, sel) => { const v = board(); overlay(v, { layer, figures: all, sel, place, d, at: (az, el) => [az, el], X: 0, Y: 0, R: 300, small: 1, sunEl: -30 }); return v; };

test('every figure has a meaning, a story and lines between real stars', () => {
  assert.equal(all.length, 33); const lights = [...named.map(s => s.dir), ...sky.bright.map(([ra, dec]) => unit(dec, ra)), ...all.flatMap(f => f.dots.map(s => s.dir))];
  for (const f of all) {
    assert.ok(f.is && f.text.length < 200, f.name); assert.ok(f.lines.every(l => l.length > 1), f.name);
    for (const l of f.lines) l.forEach((p, i) => { assert.ok(lights.some(q => apart(p, q) < .4), `${f.name} has a corner with no star in it`); if (i) assert.ok(apart(p, l[i - 1]) < 25, `${f.name} has a line that is too long`); });
    for (const n of f.stars) { const s = named.find(s => s.name === n); if (s) assert.ok(apart(s.dir, f.dir) < 30, `${n} is not in ${f.name}`); }
  }
});
test('the figures are where people see them', () => {
  const at = n => { const f = all.find(f => f.name === n); return over(place, f.dir, d); }, polaris = at('Ursa Minor');
  assert.ok(polaris.el > 20 && (polaris.az < 25 || polaris.az > 335), 'the Little Bear is in the north'); assert.ok(at('Crux').el < 0, 'the Southern Cross never rises over New York'); const orion = at('Orion'); assert.ok(orion.el > 20 && orion.az > 100 && orion.az < 160, `Orion ${orion.az}`);
});
test('the Milky Way goes through its middle and past Deneb, and the path of the planets past Regulus and Spica', () => {
  const round = f => Array.from({ length: 360 }, (_, i) => f(i * Math.PI / 180)), near = (f, n) => Math.min(...round(f).map(p => apart(p, named.find(s => s.name === n).dir)));
  assert.ok(apart(spread(0), unit(-28.9, 266.4)) < 1); assert.ok(near(spread, 'Deneb') < 4); assert.ok(near(spread, 'Arcturus') > 60); assert.ok(near(tilted, 'Regulus') < 1); assert.ok(near(tilted, 'Spica') < 3); assert.ok(near(tilted, 'Vega') > 55);
});
test('nothing is drawn until someone asks, and gold is only for the chosen one', () => {
  assert.deepEqual(paint(null).colors ?? paint(null).g.colors, []); const quiet = paint('c'); assert.ok(quiet.labels.length > 10 && quiet.marks.length > 100); assert.ok(!quiet.g.colors.includes('#ffd36b') && new Set(quiet.g.colors).size === 1);
  const orion = all.find(f => f.name === 'Orion'), only = paint(null, orion); assert.deepEqual(only.labels.map(l => l.text), ['Orion']); assert.ok(!quiet.g.colors.includes(only.g.colors[0])); assert.equal(new Set(paint('c', orion).g.colors).size, 2);
  for (const k of 'me') { const v = paint(k); assert.ok(v.g.colors.length); assert.equal(v.marks.length + v.labels.length, 0); }
});
test('one layer at a time, from the panel, and a second press takes it off', async () => {
  await b.open('#sky'); const on = () => [...b.html().matchAll(/data-go="layer (\w)" aria-pressed="true"/g)].map(m => m[1]);
  assert.deepEqual(on(), []); await b.press('layer c'); assert.deepEqual(on(), ['c']); assert.ok(b.buttons('figure ').length >= 5); b.frames(3); await b.press('layer m'); assert.deepEqual(on(), ['m']); assert.equal(b.buttons('figure ').length, 0); b.frames(3); await b.press('layer m'); assert.deepEqual(on(), []); assert.deepEqual(b.bad, []);
});
test('a constellation has a card, an address and a way back', async () => {
  await b.press('layer c'); const list = b.title(), go = b.buttons('figure ')[0]; await b.press(go); assert.equal(b.title(), go.slice(7)); assert.equal(decodeURIComponent(location.hash), `#sky//${go.replace(' ', ':')}`); assert.match(b.html(), /Look for it/); assert.match(b.html(), /Source: /); b.frames(3);
  await b.press('step 1'); assert.notEqual(b.title(), go.slice(7)); await b.press('back'); assert.equal(b.title(), list); assert.ok(b.has('layer c')); assert.deepEqual(b.bad, []);
});
