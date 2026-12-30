import test from 'node:test'; import assert from 'node:assert/strict';
import { json } from './helpers.js'; import * as things from '../web/src/things.js'; import { groupOf, people } from '../web/src/system.js';
import { drag, facing, glide, onBall, spotsOf } from '../web/src/draw-visit.js'; import { placeOn } from '../web/src/surface.js'; import { PAINT, below } from '../web/src/worlds.js';
import { places, spotCard, whereOn } from '../web/src/spot-panel.js'; import { read, write } from '../web/src/route.js'; import { button, push } from '../web/src/scale.js'; import { SOURCES, shots } from '../web/src/pictures.js';
const raw = json('web/data/spots.json'), info = json('web/data/bodies.json'), S = { view: 'solar', group: 'planet', bodies: people(info), spots: raw.map(x => ({ ...x, spot: true })), far: [], figures: [], sats: [], row: [], next: [], lost: new Set(), sun: { zoom: 16, to: 16 }, feeds: {} };
const worlds = [...new Set(raw.map(x => x.world))], near = (a, b, by = 1e-9) => a.every((x, i) => Math.abs(x - b[i]) < by);

test('every place has a world with a painted map, a true position, a few plain words and a source', () => {
  assert.equal(new Set(raw.map(x => x.name)).size, raw.length); assert.ok(raw.length >= 20);
  for (const x of raw) {
    assert.ok(info[x.world], x.name); assert.ok(below(x.world) in PAINT, x.name); assert.ok(Math.abs(x.lat) <= 90 && Math.abs(x.lon) <= 180, x.name); assert.ok(x.km === undefined || x.km > 0, x.name);
    assert.ok(x.text.length > 30 && x.text.length <= 240 && !x.text.includes('\u2014'), `${x.name}: ${x.text.length}`); assert.match(x.kind, /^[a-z]/); assert.match(x.checked, /^20\d\d-\d\d-\d\d$/, x.name); assert.ok([x.source].flat().every(a => /^https:\/\//.test(a)), x.name);
    if (x.picture) { assert.match(x.picture.credit, /NASA/, x.name); assert.ok(x.picture.alt.length > 15 && x.picture.w > 0 && x.picture.h > 0 && x.picture.file.startsWith(x.picture.id), x.name); }
  }
  for (const w of worlds) assert.ok(spotsOf(S, w).length <= 9, `${w} has too many to show at once`);
});
test('every map can be painted, and none uses gold', () => {
  const seen = []; const g = new Proxy({}, { get: (_, k) => (...a) => { for (const x of a) assert.ok(typeof x !== 'number' || Number.isFinite(x), `${String(k)} ${a}`); }, set: (_, k, x) => { seen.push(String(x)); return true; } });
  for (const [name, paint] of Object.entries(PAINT)) { seen.length = 0; paint(g, { land: [], lakes: [] }); assert.ok(seen.length > 3, name); assert.ok(!seen.some(c => /ffd36b|NaN|undefined/i.test(c)), name); }
});
test('a visit turns the chosen place to the viewer, with north up and east on the right', () => {
  assert.ok(near(placeOn(facing(18, -134), 0, 18, -134), [0, 0, 1])); const [e] = placeOn(facing(18, -134), 0, 18, -130), [, n] = placeOn(facing(18, -134), 0, 24, -134); assert.ok(e > 0 && n > 0);
  for (const x of S.spots) { const T = { sel: x }; for (let i = 0; i < 200; i++) glide(T, .1); const p = placeOn(facing(T.visit.lat, T.visit.lon), 0, x.lat, x.lon); assert.ok(p[2] > .9, `${x.name} ${p}`); }
});
test('dragging a world turns it with the finger, never over the pole, and it stays there', () => {
  const T = { sel: S.spots[0], visit: { world: S.spots[0].world, lat: 0, lon: 0, r: 100, x: 200, y: 200 }, turned: true }; drag(T, 20, 10); assert.ok(T.visit.lon < 0 && T.visit.lat > 0); glide(T, 1); assert.ok(T.visit.lon < 0); drag(T, 0, 9e3); assert.ok(T.visit.lat <= 88);
  assert.ok(onBall(T, 250, 200) && !onBall(T, 310, 200));
});
test('a place has an address, a way back to its world, and others beside it', () => {
  for (const x of S.spots) {
    const T = { ...S, sel: x, group: groupOf(S.bodies.find(b => b.name === x.world)) }, r = read(write(T)); assert.equal(things.find(S, `${r.kind} ${r.id}`), x); assert.equal(r.group, T.group); assert.equal(things.homeOf(x), 'solar'); assert.equal(things.typeOf(x), 'spot');
    const on = things.next(S, x, 0); assert.equal(on[0].item.name, x.world); assert.ok(on.every(o => o.item && o.item !== x && o.why(0)));
    const h = spotCard({ ...T, row: spotsOf(S, x.world).map(things.keyOf), at: 0 }, 0, x); assert.ok(!/undefined|NaN/.test(h), x.name); assert.ok(h.includes(`Back to ${x.world}`));
  }
  assert.ok(things.search(S, S.spots[0].name).includes(S.spots[0])); for (const q of ['pluto\u2019s heart', 'plutos heart']) assert.equal(things.search(S, q)[0]?.name, 'Sputnik Planitia'); assert.equal(things.search(S, 'apollo 11')[0]?.name, 'Sea of Tranquility');
});
test('the card of a world lists every place, so none is only in the picture', () => {
  for (const w of worlds) { const b = S.bodies.find(x => x.name === w), h = places({ ...S, allSpots: true }, b); for (const x of spotsOf(S, w)) assert.ok(h.includes(`data-go="spot ${x.name}"`), x.name); }
  assert.equal(places(S, S.bodies.find(b => b.name === 'Uranus')), '');
});
test('zooming out from a place leads back to the solar system, and in stops at the end', () => {
  const T = { ...S, sel: S.spots[0], sun: { zoom: 9, to: 9 } }; assert.equal(button(T, false).text, 'Zoom out to the solar system'); assert.equal(push(T, .5, 1e4, true), 'solar'); T.sun.to = 40; assert.ok(button(T, true).off);
});
test('where a place is reads as words', () => {
  assert.equal(whereOn({ world: 'Moon', lat: -20, lon: 129 }), 'The Moon, just south of the equator, on the far side'); assert.equal(whereOn({ world: 'Mars', lat: 73, lon: 165 }), 'Mars, far north of the equator'); assert.equal(whereOn({ world: 'Moon', lat: -89.7, lon: 130 }), 'The Moon, at the south pole'); assert.equal(whereOn({ world: 'Venus', lat: .5, lon: -165 }), 'Venus, on the equator');
});
test('a picture of a place waits for a yes, like any other', () => {
  const x = S.spots.find(x => x.picture); if (!x) return; assert.ok(!shots(S, x).includes('<img')); const open = shots({ ...S, shots: { id: x.name, at: 'open' } }, x), src = /src="([^"]+)"/.exec(open)[1]; assert.ok(SOURCES[new URL(src).host]);
});
