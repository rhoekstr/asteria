/* Recent pictures: nothing may come from outside until someone has read the warning and said yes. */
import test from 'node:test'; import assert from 'node:assert/strict';
import * as b from './browser.js'; import { json, text } from './helpers.js';
import { LIVE, SOURCES, WHO, allow, allowed, shots } from '../web/src/pictures.js';
const { of } = json('web/data/pictures.json'), hosts = Object.keys(SOURCES), images = () => b.html().match(/<img [^>]+>/g) || [];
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
test('a new source asks everyone again', () => { const kept = {}, store = { get: k => kept[k] ?? null, set: (k, x) => { kept[k] = x; } }; allow(store, true); assert.ok(allowed(store)); kept['asteria pictures'] = hosts.slice(1).sort().join(' '); assert.ok(!allowed(store)); });
test('a satellite without pictures says nothing about them, and one that fails says so', () => {
  const page = { pictures: { of }, shots: { id: 20580, at: 'open' }, lost: new Set([of[20580][0].src]) }; assert.equal(shots(page, { id: 5 }), ''); const h = shots(page, { id: 20580 }); assert.match(h, /This picture did not load/); assert.equal(h.match(/<img/g)?.length ?? 0, of[20580].length - 1);
  const odd = { title: '<b>x', date: '2026-12-01', alt: '"><script>', credit: '<i>', src: 'https://assets.science.nasa.gov/a.jpg', page: 'https://science.nasa.gov/' }; assert.ok(!/<script|<b>|<i>/.test(shots({ ...page, pictures: { of: { 7: [odd] } }, shots: { id: 7, at: 'open' } }, { id: 7 })));
  assert.equal(shots({ ...page, pictures: { of: { 7: [{ ...odd, src: 'https://example.com/a.jpg' }] } } }, { id: 7 }), '', 'nor may a picture come from anywhere else');
});
test('the browser lets in exactly the places the warning is built from', () => {
  assert.deepEqual(text('web/index.html').match(/img-src 'self' ([^;]+);/)[1].split(' ').sort(), hosts.map(h => `https://${h}`).sort());
  const useful = json('web/data/stories.json').useful, all = { ...of, ...LIVE }; for (const id in all) { assert.ok(useful[id]?.gives, `${id} is not in the group`); assert.ok(all[id].length <= 4); for (const p of all[id]) { assert.ok(hosts.includes(new URL(p.src).host), p.src); assert.match(p.page, /^https:/); assert.ok(p.title && p.alt && p.credit && (p.live || Date.parse(p.date))); } }
  for (const h of hosts) assert.ok(Object.values(all).flat().some(p => new URL(p.src).host === h), `${h} is not needed any more`);
});
