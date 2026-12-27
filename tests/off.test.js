/* The same page with Balloons switched off in data/feeds.json. The page has to work as if that view did not exist. */
import test from 'node:test'; import assert from 'node:assert/strict';
import * as b from './browser.js'; import { json, text } from './helpers.js';
b.flags.balloons = false; localStorage.setItem('balloons heard', '{}'); localStorage.setItem('balloons wait', '{}'); await b.open('#balloons//balloon');

test('an old link to Balloons opens the globe', () => { assert.match(b.title(), /Look up|Above/); assert.equal(location.hash, ''); assert.ok(b.has('sat 25544')); });
test('readings saved before the switch are cleared', () => { for (const k of ['balloons heard', 'balloons wait']) assert.equal(localStorage.getItem(k), null); });
test('the zoom goes from your sky straight to the globe, and nothing contacts SondeHub', async () => {
  const seen = [], go = async (key, end) => { for (let i = 0; i < 60 && !location.hash.startsWith(end); i++) { await b.zoom(key); b.frames(3); if (seen.at(-1) !== location.hash) { seen.push(location.hash); await b.wait(620); } } };
  await b.view('sky'); b.frames(1); assert.equal(b.words('out'), 'Zoom out to the globe'); await go('-', '#solar'); await go('+', '#sky'); assert.deepEqual(seen, ['', '#solar', '', '#sky']);
  await b.view('balloons'); await b.wait(1400); assert.equal(location.hash, ''); assert.deepEqual(b.asked.filter(u => !u.startsWith('data/')), []); assert.ok(!b.asked.some(u => u.includes('balloons')));
});
test('the code for balloons is not even loaded, and the page may not contact anyone else', () => {
  assert.ok(json('web/data/feeds.json').balloons === false, 'if Balloons is back on, let SondeHub into connect-src in index.html and change this test');
  assert.match(text('web/index.html'), /connect-src 'self';/); for (const f of ['main', 'panel', 'draw']) assert.ok(!/^import .*balloon/m.test(text(`web/src/${f}.js`)), f);
});
test('until the switch is read, the page hides everything about balloons', () => {
  const rest = text('web/index.html').replace(/<(button|p)[^>]* data-balloons hidden>.*?<\/\1>/g, ''); assert.ok(!/balloon|sondehub/i.test(rest));
});
