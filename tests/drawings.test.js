import test from 'node:test'; import assert from 'node:assert/strict';
import { json, text } from './helpers.js'; import { rows } from '../web/src/data.js'; import { craftOf, picture } from '../web/src/craft.js'; import { portrait } from '../web/src/portrait.js';
const bodies = Object.keys(json('web/data/bodies.json')).map(name => ({ name })), sats = rows(text('web/data/core.csv')), stories = json('web/data/stories.json');
/** Every number in a drawing can be drawn, and no gold is used: on the picture, gold means you or your choice. */
const sound = (shapes, who) => { const s = picture(shapes, true); assert.ok(!/NaN|undefined|Infinity/.test(s), who); assert.ok(!/ffd36b/i.test(s), who); };
test('every satellite named on the first screen has a drawing, and unknown ones have none', () => {
  for (const id of stories.highlights) { const s = sats.find(s => s.id === id); assert.ok(craftOf(s), `${id}`); sound(craftOf(s), id); }
  assert.equal(craftOf({ id: 1, mm: 15, topics: '', title: 'Thing' }), null);
});
test('a portrait is only for a world in the list, and only for one that has been seen', () => {
  const seen = bodies.filter(b => portrait(b.name)).map(b => b.name); assert.equal(seen.length, 25); seen.forEach(n => sound(portrait(n), n));
  for (const n of ['Eris', 'Makemake', 'Sedna', 'Quaoar', 'Gonggong', 'Pallas']) { assert.ok(bodies.some(b => b.name === n), n); assert.equal(portrait(n), null, n); }
});
test('the dark part of a moon is on the correct side', () => {
  const dark = (lit, bright, dark) => portrait('Io', { lit, bright, dark }).at(-1)[0];   // bright 0 is the right-hand edge
  assert.equal(dark(.9, 0), 'M0 -36A36 36 0 0 0 0 36A28.8 36 0.0 0 1 0 -36Z'); assert.match(dark(.1, 0), /A28\.8 36 \S+ 0 0 0 -36Z$/);   // nearly full: a thin dark edge on the left. Nearly new: all but the right edge
  assert.match(dark(.9, 180), /^M0 36A36 36 0 0 0 0 -36/); assert.match(dark(.9, 90), /^M-36 0A36 36 0 0 0 36 0/);   // bright on the left, and bright at the top
  assert.match(dark(1, 0, true), /A36\.0 36 \S+ 0 0 /);                          // in shadow: all dark
});
