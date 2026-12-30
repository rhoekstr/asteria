/* Recent pictures: nothing may come from outside until someone has read the warning and said yes. */
import test from 'node:test'; import assert from 'node:assert/strict';
import * as b from './browser.js'; import { json, text } from './helpers.js';
import { makePlace } from '../web/src/orbit.js';
import { DAILY, LIVE, SEEN, SOURCES, WHO, allow, allowed, areaOf, press, shots, some } from '../web/src/pictures.js';
const { of, days } = json('web/data/pictures.json'), gallery = json('web/data/gallery.json').of, hosts = Object.keys(SOURCES), images = () => b.html().match(/<img [^>]+>/g) || [];
await b.open('#globe/d/sat:20580');

test('a card offers pictures, and asks for none until someone has said yes', async () => {
  assert.ok(b.has('pictures see')); assert.equal(images().length, 0); await b.press('pictures see'); assert.equal(images().length, 0); assert.ok(b.html().includes(`straight from ${WHO}.`)); assert.match(b.html(), /doesn.t track you, but those sites will see your internet address/);
  await b.press('pictures no'); assert.equal(images().length, 0); assert.ok(!localStorage.getItem('asteria pictures')); await b.press('pictures see'); assert.ok(b.has('pictures yes'), 'no means it asks again');
});
test('after a yes it shows them, and never says where the person came from', async () => {
  await b.press('pictures yes'); assert.equal(images().length, of[20580].length); for (const i of images()) { assert.match(i, /referrerpolicy="no-referrer"/); assert.match(i, /alt="[^"]{10,}"/); assert.match(i, /loading="lazy"/); } assert.match(b.html(), /Credit: /);
});
test('another card waits for its button, but does not warn again', async () => { await b.press('back'); await b.press('all'); await b.press('sat 36395'); assert.equal(images().length, 0); await b.press('pictures see'); assert.equal(images().length, 2); assert.match(b.html(), /Minutes old/); });
test('images can be turned off, and then it asks again', async () => { await b.press('pictures off'); assert.equal(images().length, 0); assert.equal(localStorage.getItem('asteria pictures'), null); await b.press('pictures see'); assert.ok(b.has('pictures yes')); });
test('a world shows its famous picture first and two others, then three more at a time', async () => {
  localStorage.clear(); await b.view('solar'); b.frames(2); await b.press('body Jupiter'); assert.ok(!b.asked.includes('data/gallery.json'), 'the list waits too'); await b.press('pictures see'); assert.equal(images().length, 0); await b.press('pictures yes'); await b.wait(20);
  const shown = () => images().map(i => i.match(/image\/([^/]+)\//)[1]), first = shown(); assert.equal(first.length, 3); assert.equal(first[0], gallery.Jupiter[0].id); assert.match(b.html(), /Credit: NASA/);
  await b.press('pictures more'); const next = shown(); assert.equal(next.length, 3); assert.ok(next.every(x => !first.includes(x)), 'no repeats until all have been seen');
  await b.press('back'); await b.press('body Jupiter'); assert.deepEqual(shown(), next, 'coming back to it finds the same pictures');
});
test('going through the pictures of a world shows every one, three at a time', () => {
  for (const [name, all] of Object.entries(gallery)) { const seen = new Set(); for (let t = 0; t < Math.ceil(all.length / 3); t++) { const l = some(name, all, t); assert.ok(l.length && l.length <= 3); l.forEach(p => { assert.ok(!seen.has(p), 'no picture twice in one round'); seen.add(p); }); } assert.equal(seen.size, all.length, name); assert.deepEqual(some(name, all)[0], all[0]); }
});
test('every world in the list has a card, and every picture says what it is and whose it is', () => {
  assert.deepEqual(Object.keys(gallery).sort(), [...SEEN].sort()); const cards = { ...json('web/data/bodies.json'), ...json('web/data/stars.json').stars, ...json('web/data/galaxies.json') };
  for (const [name, all] of Object.entries(gallery)) { assert.ok(cards[name], name); assert.ok(all.length && all.length <= 24, name); assert.equal(new Set(all.map(p => p.id)).size, all.length, name); for (const p of all) { assert.match(p.file, /^[\w.-]+~(small|thumb)\.(jpe?g|png)$/); assert.ok(p.file.startsWith(p.id)); assert.ok(p.title && p.alt.length >= 10 && Date.parse(p.date || p.taken), p.id); assert.match(p.credit, /NASA/); assert.ok(!/\u00e2\u20ac|\u00c3|<|&\w+;|https?:/.test(p.title + p.alt + p.credit), p.id); } }
  const page = { lost: new Set() }; assert.match(shots(page, { name: 'Eris', group: 'dwarf' }), /No spacecraft has been there/); assert.equal(shots(page, { name: "Halley's Comet", group: 'small', comet: true }), ''); assert.equal(shots(page, { name: 'Voyager 1', group: 'probe' }), '');
});
test('the list of pictures can fail, and says so', () => { const page = { lost: new Set(), shots: { id: 'Io', at: 'open' } }; assert.match(shots(page, { name: 'Io' }), /Loading/); const h = shots({ ...page, galleryFailed: true }, { name: 'Io' }); assert.match(h, /did not load/); assert.match(h, /data-go="pictures see"/); });
test('the daily maps can be turned back a day at a time, and an area is only shown after its own button', () => {
  const store = { get: () => [...hosts].sort().join(' '), set() {} }, page = { lost: new Set(), pictures: { of, days }, place: makePlace(40.71, -74.01, 'x') }, s = { id: 54234 }, src = () => [...shots(page, s).matchAll(/src="([^"]+)"/g)].map(m => m[1]);
  page.shots = press(store, s, 'see'); assert.equal(src().length, 1); assert.ok(src()[0].includes(`TIME=${days[54234]}`)); assert.ok(src()[0].includes('BBOX=-90,-180,90,180')); assert.match(shots(page, s), /tells NASA roughly where you are/);
  page.shots = press(store, s, 'area', page.shots); assert.equal(src().length, 2); assert.ok(src()[1].includes('BBOX=38,-78,44,-70')); assert.ok(!/href="[^"]*-78/.test(shots(page, s)), 'the link does not carry the area'); assert.ok(!/40\.7|74\.0/.test(shots(page, s)));
  page.shots = press(store, s, 'day 1', page.shots); assert.ok(!src()[0].includes(days[54234])); assert.ok(src().every(a => a.includes('TIME=') && a.match(/TIME=[\d-]+/)[0] === src()[0].match(/TIME=[\d-]+/)[0])); page.shots = press(store, s, 'day -1', page.shots); assert.ok(src()[0].includes(days[54234])); assert.ok(!shots(page, s).includes('pictures day -1'));
  assert.equal(press(store, { id: 27424 }, 'see', page.shots).area, undefined, 'another card starts over'); page.place = makePlace(days[54234].slice(5) < '03-21' || days[54234].slice(5) > '09-23' ? 85 : -85, 0, 'x'); page.shots = press(store, s, 'see'); assert.ok(!shots(page, s).includes('pictures area'), 'no daylight, no picture');
});
test('choosing another place takes the area away until its button is pressed again', async () => {
  localStorage.clear(); const areas = () => [...b.html().matchAll(/BBOX=([-\d,]+)/g)].map(m => m[1]).filter(x => x !== '-90,-180,90,180');
  await b.browser(1 - b.depth()); await b.view('globe'); await b.press('topic d'); await b.press('sat 54234'); await b.press('pictures see'); await b.press('pictures yes'); assert.deepEqual(areas(), []); if (!b.has('pictures area')) return assert.fail('no button for the area');
  await b.press('pictures area'); const first = areas(); assert.equal(first.length, 1); b.fire('place', 'click'); await b.wait(5); await b.press(b.buttons('place ').find(x => !/New York|Washington/.test(x))); if (!b.has('pictures area')) { await b.press('topic d'); await b.press('sat 54234'); }
  assert.deepEqual(areas(), [], 'a yes for one place is not a yes for another'); assert.ok(b.has('pictures area')); await b.press('pictures area'); assert.notDeepEqual(areas(), first);
});
test('an area is whole degrees and stays on the map', () => { for (const [lat, lon] of [[0, 0], [40.71, -74.01], [-36.85, 174.76], [-18.1, -179.9], [78.2, 15.6], [-90, 180]]) { const [s, w, n, e] = areaOf({ lat, lon }); for (const x of [s, w, n, e]) assert.ok(Number.isInteger(x)); assert.ok(s >= -90 && n <= 90 && w >= -180 && e <= 180 && s < n && w < e, `${lat} ${lon}`); if (Math.abs(lat) < 80) assert.ok(s < lat && lat < n && w <= lon && lon <= e, `${lat} ${lon}`); } });
test('a new source asks everyone again', () => { const kept = {}, store = { get: k => kept[k] ?? null, set: (k, x) => { kept[k] = x; } }; allow(store, true); assert.ok(allowed(store)); kept['asteria pictures'] = hosts.slice(1).sort().join(' '); assert.ok(!allowed(store)); });
test('a satellite without pictures says nothing about them, and one that fails says so', () => {
  const page = { pictures: { of }, shots: { id: 20580, at: 'open' }, lost: new Set([of[20580][0].src]) }; assert.equal(shots(page, { id: 5 }), ''); const h = shots(page, { id: 20580 }); assert.match(h, /This picture did not load/); assert.equal(h.match(/<img/g)?.length ?? 0, of[20580].length - 1);
  const odd = { title: '<b>x', date: '2026-12-01', alt: '"><script>', credit: '<i>', src: 'https://assets.science.nasa.gov/a.jpg', page: 'https://science.nasa.gov/' }; assert.ok(!/<script|<b>|<i>/.test(shots({ ...page, pictures: { of: { 7: [odd] } }, shots: { id: 7, at: 'open' } }, { id: 7 })));
  assert.equal(shots({ ...page, pictures: { of: { 7: [{ ...odd, src: 'https://example.com/a.jpg' }] } } }, { id: 7 }), '', 'nor may a picture come from anywhere else');
});
test('the browser lets in exactly the places the warning is built from', () => {
  assert.deepEqual(text('web/index.html').match(/img-src 'self' ([^;]+);/)[1].split(' ').sort(), hosts.map(h => `https://${h}`).sort());
  const useful = json('web/data/stories.json').useful, all = { ...of, ...LIVE }; for (const id in all) { assert.ok(useful[id]?.gives, `${id} is not in the group`); assert.ok(all[id].length <= 4); for (const p of all[id]) { assert.ok(hosts.includes(new URL(p.src).host), p.src); assert.match(p.page, /^https:/); assert.ok(p.title && p.alt && p.credit && (p.live || Date.parse(p.date))); } }
  const used = new Set([...Object.values(all).flat().map(p => new URL(p.src).host), 'images-assets.nasa.gov', 'wvs.earthdata.nasa.gov']); assert.deepEqual([...used].sort(), [...hosts].sort());
  const job = text('scripts/update_pictures.py'); for (const id in DAILY) { assert.ok(useful[id]?.gives, id); assert.ok(days[id], `${id} has no day`); assert.ok(DAILY[id].layers.split(',').some(l => job.includes(`${id}: "${l}"`)), `${id}: the daily job watches another map`); }
});
