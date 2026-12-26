import test from 'node:test'; import assert from 'node:assert/strict';
import { json, text } from './helpers.js'; import { rows } from '../web/src/data.js'; import { TOPICS } from '../web/src/browse.js';
const stories = json('web/data/stories.json'), core = rows(text('web/data/core.csv')), bodies = json('web/data/bodies.json');
test('every highlight and story has a satellite and some words', () => { const ids = new Set(core.map(s => s.id)); for (const id of stories.highlights) { assert.ok(ids.has(id), `highlight ${id} is missing from the data`); assert.ok(stories.satellites[id]?.story || stories.useful[id]?.text); } for (const id in stories.satellites) assert.ok(ids.has(+id), `story ${id} has no satellite`); });
test('every probe has a position', () => { const p = json('web/data/probes.json').probes; for (const n in bodies) if (bodies[n].probe) assert.equal(p[n]?.length, 6, n); });
test('the first screen stays calm and light', () => { assert.ok(stories.highlights.length <= 12, 'no more than 12 highlights'); assert.ok(text('web/data/core.csv').length < 60000); });
test('no outside code', () => { const h = text('web/index.html'); assert.ok(!/<(script|link rel="(stylesheet|preload)")[^>]+="https?:/.test(h)); assert.ok(!/https?:/.test(text('web/style.css'))); const p = json('package.json'); assert.ok(!p.dependencies && !p.devDependencies); });
/** Everything the page says about a real thing. The Sun, Moon and Earth cards only describe your own sky. */
const claims = [...Object.entries(stories.satellites).map(([id, s]) => [s.name || id, s]), ...Object.entries(stories.useful).filter(([, u]) => u.text).map(([id, u]) => [u.name || id, u]),
  ...Object.entries(bodies).filter(([n]) => !['Sun', 'Moon', 'Earth'].includes(n)), ...['g', 'p', 'w'].map(k => [TOPICS[k].title, TOPICS[k]])];
test('every claim has a source', () => { for (const [name, c] of claims) { const from = [c.source ?? []].flat(); assert.ok(from.length && from.every(a => /^https:\/\/[^\s"<>]+$/.test(a)), `${name} needs a source`); } });
test('claims that can change were checked in the last three months', { skip: !process.env.RELEASE && 'only checked by npm run release' }, () => {
  const old = claims.filter(([, c]) => c.checked && !(Date.now() - Date.parse(c.checked) < 92 * 864e5)).map(([n]) => n); assert.deepEqual(old, []);
});
