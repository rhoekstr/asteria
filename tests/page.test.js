/* Drives the real page the way a person would. Opens on a satellite from the full list, held back at first, as on a slow connection. */
import test from 'node:test'; import assert from 'node:assert/strict';
import * as b from './browser.js';
let release; b.gate.crowd = new Promise(r => { release = r; }); await b.open('#globe//sat:900');
const near = (x, y, by) => assert.ok(Math.abs(x - y) < by, `${x} is not close to ${y}`);

test('a link to a satellite in the full list shows the page at once, and does not drag back someone who moved on', async () => {
  assert.match(b.title(), /Look up|Above/); assert.ok(b.frames() > 50); await b.view('sky'); assert.equal(location.hash, '#sky'); const sky = b.title();
  release(); await b.wait(400); assert.equal(b.title(), sky); assert.equal(location.hash, '#sky');
});
for (const [name, kind] of [['globe', 'sat'], ['sky', 'sat'], ['ride', 'sat'], ['probes', 'body']]) test(`${name}: open a card, step along, and go back to the list`, async () => {
  await b.view(name); await b.wait(30); const list = b.title(), items = b.buttons(kind); await b.press(items[1]); assert.notEqual(b.title(), list); assert.match(b.place(), /^\d+ of \d+$/);
  const was = b.title(), depth = b.depth(); await b.press('step 1'); assert.notEqual(b.title(), was); assert.equal(b.depth(), depth, 'stepping adds nothing to the browser history'); await b.press('step -1'); assert.equal(b.title(), was);
  await b.press('back'); assert.equal(b.title(), list); assert.ok(!location.hash.includes(':')); await b.browser(-1); assert.equal(b.title(), was); b.frames(2);
});
test('the small window on a card leads to riding it, and Back leads to the card', async () => {
  await b.view('globe'); await b.press('sat 20580'); assert.match(b.html(), /id="peek"/); await b.press('ride 20580'); assert.equal(b.title(), 'Riding Hubble'); assert.equal(location.hash, '#ride/20580'); await b.browser(-1); assert.equal(b.title(), 'Hubble');
});
test('a name chosen in the full list does not empty the next one', async () => {
  await b.view('globe'); const all = b.count(); await b.press('topic a'); await b.wait(50); await b.choose('who', 'Starlink'); assert.match(b.count(), /of 1\d,\d+/); await b.view('ride'); await b.view('globe'); assert.equal(b.count(), all);
  await b.press('topic a'); await b.choose('who', 'Starlink'); await b.browser(-1); assert.equal(b.count(), all);
});
test('the kind carries over to the sky', async () => { await b.view('globe'); await b.press('topic g'); await b.view('sky'); assert.equal(location.hash, '#sky/g'); assert.match(b.count(), /up now/); await b.press('topic '); });
test('balloons: Back keeps the map, reopens the card, and asks SondeHub only once', async () => {
  await b.view('balloons'); await b.wait(50); const map = b.frames(60), id = b.buttons('balloon ')[0]; await b.press(id); const card = b.title(); assert.ok(!location.hash.includes(id.split(' ')[1]), 'a balloon would give their region away');
  await b.browser(-1); near(b.frames(60), map, 2); await b.press(id); await b.view('globe'); await b.browser(-1); await b.wait(1400); assert.equal(b.title(), card); assert.equal(b.asked.filter(u => u.includes('sondehub')).length, 1);
});
test('riding beside something docked never breaks the picture', async () => {
  await b.view('globe'); await b.press('sat 48274'); await b.press('ride 48274'); await b.wait(20); const docked = /tell apart: <button[^>]*data-go="([^"]+)/.exec(b.html())?.[1];
  if (docked) await b.press(docked); b.frames(5); b.fire('c', 'keydown', { key: 'ArrowUp' }); b.frames(5); assert.deepEqual(b.bad.slice(0, 3), []);
});
test('arrows follow the list the card was opened from, also after Back', async () => {
  await b.view('globe'); await b.press('sat 25544'); const was = b.place(); await b.press('topic h'); await b.browser(-1); assert.equal(b.place(), was);
});
test('one tap is one step back', async () => { await b.view('sky'); await b.press('sat 25544').catch(() => b.press(b.buttons('sat')[0])); let n = b.depth(); await b.press('surprise'); assert.equal(b.depth(), n + 1); await b.view('probes'); });
test('nothing drawn along the way had a bad number', () => assert.deepEqual(b.bad.slice(0, 3), []));
