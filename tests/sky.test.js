/* The layers that can be drawn over your sky: the constellations, the Milky Way and the path of the planets. */
import test from 'node:test'; import assert from 'node:assert/strict';
import { text, json } from './helpers.js'; import * as b from './browser.js';
import { figures, overlay } from '../web/src/layers.js'; import { rows } from '../web/src/data.js'; import { bodyAt, headings, led } from '../web/src/paths.js'; import { everything, flip, makeRoom, showing, sunFor } from '../web/src/shown.js'; import { over, spread, tilted, stars } from '../web/src/far.js'; import { dot, look, makePlace, position, toDays, toGround, turn, unit } from '../web/src/orbit.js';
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
test('each type can be switched off and on, and the lists follow the picture', async () => {
  await b.open('#sky'); if (b.html().includes('data-go="layer c" aria-pressed="true"')) await b.press('layer c'); const on = k => b.html().includes(`data-go="${k}" aria-pressed="true"`); for (const k of ['s', 'p', 'm', 't']) assert.ok(on(`type ${k}`), k); assert.ok(!on('paths'));
  assert.ok(b.buttons('sat ').length); await b.press('type s'); assert.ok(!on('type s')); assert.equal(b.buttons('sat ').length, 0); b.frames(3); await b.press('type s'); assert.ok(b.buttons('sat ').length);
  for (const k of ['p', 'm', 't']) await b.press(`type ${k}`); assert.equal(b.buttons('body ').length + b.buttons('star ').length + b.buttons('galaxy ').length, 0); b.frames(3); await b.press('paths'); assert.ok(on('paths')); b.frames(3);
  for (const k of ['p', 'm', 't']) await b.press(`type ${k}`); b.frames(3); await b.press('paths'); assert.ok(!on('paths')); assert.deepEqual(b.bad, []);
});
test('by day the daylight can be switched off, and the stars come out', async () => {
  assert.equal(sunFor({ night: false }, 40), 40); assert.equal(sunFor({ night: true }, 40), -30); assert.equal(sunFor({ night: true }, -50), -50);
  await b.open('#sky'); const slide = document.getElementById('slide'), go = async m => { slide.value = m; b.fire('slide', 'input', { target: slide }); await b.wait(5); await b.press('type p'); await b.press('type p'); };
  let sunny = false; for (let m = -720; m <= 720 && !(sunny = b.title() === 'The Sun is up'); m += 60) await go(m); assert.ok(sunny, 'some hour has daylight');
  assert.match(b.html(), /Bright stars after dark/); await b.press('type t'); await b.press('night'); assert.equal(b.title(), 'Your sky without the daylight'); assert.ok(b.buttons('star ').length, 'pressing it brings the stars back if they were off'); assert.match(b.html(), /tars[^<]* up now/); b.frames(3);
  await b.press('night'); assert.equal(b.title(), 'The Sun is up'); b.frames(3); assert.deepEqual(b.bad, []); await go(0);
});
test('the constellations put the satellites away, and give them back unless someone had switched them off', () => {
  const sky = everything(); makeRoom(sky, true); assert.ok(sky.hidden.has('s')); makeRoom(sky, false); assert.ok(!sky.hidden.has('s'));
  flip(sky, 's'); makeRoom(sky, true); makeRoom(sky, false); assert.ok(sky.hidden.has('s')); flip(sky, 's');
  makeRoom(sky, true); assert.ok(flip(sky, 's')); makeRoom(sky, false); assert.ok(!sky.hidden.has('s'));
  assert.deepEqual(showing({ hidden: new Set('ptm') }, [['sat 1'], ['body Mars'], ['body Moon'], ['star Vega'], ['galaxy Andromeda'], ['figure Orion']]), [['sat 1'], ['figure Orion']]);
});
test('paths start at the thing itself, stay above the horizon and only go forward', () => {
  const sats = rows(text('tests/fixtures/core-2026-12-26.csv')), up = sats.map(s => ({ s, l: look(place, toGround(position(s, d), turn(d))) })).filter(x => x.l.el > 5).slice(0, 40);
  const bodies = ['Sun', 'Moon', 'Mars', 'Jupiter', 'Saturn'].map(name => ({ name, color: name, l: bodyAt(place, name, d) })).filter(x => x.l.el > 5), got = headings(place, up.map(x => x.s), bodies, d);
  assert.equal(got.sats.length, up.length); got.sats.forEach((l, i) => { assert.ok(Math.abs(l[0].el - up[i].l.el) < .01); assert.ok(l.length <= 21 && l.every(q => q.el >= 0)); });
  assert.equal(got.bodies.length, bodies.length); assert.ok(bodies.length); for (const l of got.bodies) assert.ok(l.points.at(-1).el < 4, 'down to the horizon');
  assert.ok(led(sats).length < sats.length && led(sats).every(s => s.topics.includes('l')));
});
