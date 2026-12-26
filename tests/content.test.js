import test from 'node:test'; import assert from 'node:assert/strict';
import { json, text } from './helpers.js'; import { rows } from '../web/src/data.js';
const stories = json('web/data/stories.json'), core = rows(text('web/data/core.csv')), bodies = json('web/data/bodies.json');
test('every highlight and story has a satellite and some words', () => { const ids = new Set(core.map(s => s.id)); for (const id of stories.highlights) { assert.ok(ids.has(id), `highlight ${id} is missing from the data`); assert.ok(stories.satellites[id]?.story || stories.useful[id]?.text); } for (const id in stories.satellites) assert.ok(ids.has(+id), `story ${id} has no satellite`); });
test('every probe has a position', () => { const p = json('web/data/probes.json').probes; for (const n in bodies) if (bodies[n].probe) assert.equal(p[n]?.length, 6, n); });
test('the first screen stays calm and light', () => { assert.ok(stories.highlights.length <= 12, 'no more than 12 highlights'); assert.ok(text('web/data/core.csv').length < 60000); });
test('no outside code', () => { const h = text('web/index.html'); assert.ok(!/<script[^>]+src="https?:/.test(h)); const p = json('package.json'); assert.ok(!p.dependencies && !p.devDependencies); });
test('every story has a source', { skip: !process.env.RELEASE && 'only checked by npm run release' }, () => { const bare = [...Object.values(stories.satellites).filter(s => !s.source).map(s => s.name), ...Object.entries(bodies).filter(([n, b]) => b.probe && !b.source).map(([n]) => n)]; assert.deepEqual(bare, []); });
