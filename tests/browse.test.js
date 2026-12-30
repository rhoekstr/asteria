import test from 'node:test'; import assert from 'node:assert/strict';
import { json, text } from './helpers.js'; import { rows } from '../web/src/data.js'; import { toDays, makePlace, look, position, toGround, turn } from '../web/src/orbit.js';
import { chosen, kind, sift, noFilter, TOPICS } from '../web/src/browse.js'; import { keyOf, search } from '../web/src/things.js'; import * as route from '../web/src/route.js';
const stories = json('web/data/stories.json'), sats = rows(text('web/data/core.csv')), crowd = rows(text('web/data/crowd.csv')); for (const s of sats) { s.text = stories.satellites[s.id]?.story; s.year = stories.satellites[s.id]?.year; }
const d = toDays(Date.parse('2026-12-26T06:00:00Z')), page = (extra = {}, filter = {}) => ({ view: 'globe', topic: null, sats, far: [], figures: [], crowd: null, place: makePlace(38.25, -85.76, 'Louisville'), filter: { ...noFilter(), ...filter }, ...extra });

test('the first screen has plenty to see, but only a dozen at most are drawn large and named', () => {
  const list = chosen(page(), d); assert.ok(list.length > 60 && list.length < 250, `${list.length} dots`);
  const large = list.filter(s => s.topics.includes('l')); assert.ok(large.length >= 8 && large.length <= 12); assert.deepEqual(list.slice(0, large.length), large);
});
test('every kind has something in it, and filters only take away', () => {
  for (const k of Object.keys(TOPICS)) { const S = page({ topic: k, crowd: [...sats, ...crowd] }), all = kind(S); assert.ok(all.length > 3, k); for (const f of [{ up: true }, { high: 'low' }, { high: 'mid' }, { high: 'high' }]) assert.ok(chosen({ ...S, picked: null, filter: { ...noFilter(), ...f } }, d).every(s => all.includes(s))); }
});
test('heights split everything with none left over', () => { const n = high => chosen(page({ topic: 'a', crowd }, { high }), d).length; assert.equal(n('low') + n('mid') + n('high'), crowd.length); });
test('in my sky means above the horizon', () => { const S = page({}, { up: true }), list = chosen(S, d); assert.ok(list.length); assert.ok(list.every(s => look(S.place, toGround(position(s, d), turn(d))).el > 0)); });
test('who runs it, or the name they share', () => {
  assert.ok(chosen(page({}, { who: 'PRC' }), d).every(s => s.owner === 'PRC')); const S = page({ topic: 'a', crowd }, { who: 'Starlink' }); assert.ok(chosen(S, d).length > 9000); assert.match(sift(S, d), /Starlink.*of/s); assert.match(sift(page({}, { who: 'nobody' }), d), /Nothing matches/);
});
test('an address opens what it was made from, and never says where the person is', () => {
  const iss = sats.find(s => s.id === 25544), moon = { name: 'Moon' };
  for (const [S, to] of [[page(), ''], [page({ topic: 'w', sel: iss }), '#globe/w/sat:25544'], [page({ view: 'ride', ride: iss }), '#ride/25544'], [page({ view: 'sky', sel: moon }), '#sky//body:Moon'], [page({ view: 'solar', sel: { name: 'Voyager 1' } }), '#solar//body:Voyager%201'], [page({ view: 'solar', topic: 'g', sel: { name: "Halley's Comet" } }), "#solar//body:Halley's%20Comet"], [page({ view: 'solar', group: 'moon' }), '#solar/moon']]) {
    const url = route.write(S), r = route.read(url); assert.equal(url, to); assert.equal(r.view, S.view); assert.equal(r.topic, S.view === 'solar' ? null : S.topic); assert.equal(r.ride, S.view === 'ride' ? 25544 : null); assert.equal(r.kind ? `${r.kind} ${r.id}` : '', keyOf(S.sel)); assert.ok(!/38|85|Louis/.test(url));
  }
  assert.deepEqual([route.read('#probes//body:Voyager%201')].map(r => [r.view, r.id]), [['solar', 'Voyager 1']], 'links from before the new name still work');
  for (const k of Object.keys(TOPICS)) assert.equal(route.read(`#globe/${k}`).topic, k);
  for (const bad of ['#nowhere/z/sat', '#%E0%A4%A', '#globe/__proto__/x:1']) assert.deepEqual(route.read(bad), { view: 'globe', group: 'planet', topic: null, ride: null, stand: null, kind: undefined, id: undefined });
});
test('people find the Space Station by the names they use', () => {
  const S = { bodies: [], far: [], figures: [], sats: [{ id: 5, mm: 15, name: 'STATIONARY THING', title: 'Stationary thing' }, { id: 25544, mm: 15, name: 'ISS (ZARYA)', title: 'Space Station' }] };
  for (const q of ['international space station', 'iss', 'space st']) assert.equal(search(S, q)[0]?.id, 25544, q);
});
