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
test('the dark part of the Moon is on the correct side', () => {
  const dark = (lit, growing) => portrait('Moon', { lit, growing }).at(-1)[0];
  assert.match(dark(.9, false), /^M0 -36A36 36 0 0 1 0 36A28\.8 36 0 0 0 0 -36Z$/); assert.match(dark(.9, true), /^M0 -36A36 36 0 0 0 0 36A28\.8 36 0 0 1 0 -36Z$/);   // nearly full: a thin dark edge on the right when shrinking, on the left when growing
  assert.match(dark(.1, false), /36A28\.8 36 0 0 1 0 -36Z$/); assert.match(dark(.1, true), /36A28\.8 36 0 0 0 0 -36Z$/);
});
