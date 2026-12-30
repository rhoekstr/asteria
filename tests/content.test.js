import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { json, text } from './helpers.js'; import { rows } from '../web/src/data.js'; import { TOPICS } from '../web/src/browse.js';
const stories = json('web/data/stories.json'), core = rows(text('web/data/core.csv')), bodies = json('web/data/bodies.json'), { stars } = json('web/data/stars.json'), galaxies = json('web/data/galaxies.json'), figures = json('web/data/constellations.json');
test('every highlight and story has a satellite and some words', () => { const ids = new Set(core.map(s => s.id)); for (const id of stories.highlights) { assert.ok(ids.has(id), `highlight ${id} is missing from the data`); assert.ok(stories.satellites[id]?.story || stories.useful[id]?.text); } for (const id in stories.satellites) assert.ok(ids.has(+id), `story ${id} has no satellite`); });
test('every satellite that shares its pictures or data is in that group, says what it shares, and has a way there', () => {
  const open = Object.keys(stories.useful).filter(id => stories.useful[id].gives); assert.deepEqual(core.filter(s => s.topics.includes('d')).map(s => `${s.id}`).sort(), open.sort());
  for (const id of open) { const u = stories.useful[id], to = [u.link, ...(u.links || []).map(l => l.url)].filter(Boolean); assert.ok(to.length, id); for (const a of to) assert.match(a, /^https:/); assert.ok(u.gives.length < 26, id); for (const l of u.links || []) assert.ok(l.text, id); }
});
test('everything in the solar system has a real position, and nothing has a position but no card', () => {
  const p = json('web/data/probes.json').probes, { moons, worlds } = json('web/data/solar.json'), group = g => Object.keys(bodies).filter(n => g.includes(bodies[n].group)).sort();
  for (const n in bodies) { if (bodies[n].group === 'probe') assert.equal(p[n]?.length, 6, n); if (bodies[n].of) assert.ok(bodies[bodies[n].of], n); for (const to in bodies[n].see || {}) assert.ok(bodies[to], `${n} leads to ${to}`); }
  assert.deepEqual(group(['moon']).filter(n => n !== 'Moon'), Object.keys(moons).sort()); assert.deepEqual(group(['dwarf', 'small']), Object.keys(worlds).sort());
  const belts = new Set(text('web/data/belt.csv').trim().split('\n').slice(1).map(l => l.split(',').at(-1))); assert.deepEqual(group(['belt']).map(n => bodies[n].belt).sort(), [...belts].sort());
});
test('the first screen stays calm and light', () => { assert.ok(stories.highlights.length <= 12, 'no more than 12 highlights'); assert.ok(text('web/data/core.csv').length < 60000); });
test('what search engines and shared links read matches the real files', () => {
  const h = text('web/index.html'), size = f => { const b = readFileSync(new URL(`../web/${f}`, import.meta.url)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; }, tag = p => +h.match(new RegExp(`property="og:image:${p}" content="(\\d+)"`))[1];
  assert.deepEqual([tag('width'), tag('height')], size('share.png')); assert.match(h, /rel="apple-touch-icon" href="apple-touch-icon.png"/); assert.deepEqual(size('apple-touch-icon.png'), [180, 180]);
  const site = JSON.parse(h.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1]); assert.equal(site['@type'], 'WebSite'); assert.equal(site.name, 'Asteria'); assert.equal(site.url, h.match(/rel="canonical" href="([^"]+)"/)[1]);
});
test('no outside code', () => { const h = text('web/index.html'); assert.ok(!/<(script|link rel="(stylesheet|preload)")[^>]+="https?:/.test(h)); assert.ok(!/https?:/.test(text('web/style.css'))); const p = json('package.json'); assert.ok(!p.dependencies && !p.devDependencies); });
/** Everything the page says about a real thing. Everything in the solar system, every named star and every galaxy is included. */
const claims = [...Object.entries(figures), ...Object.entries(stories.satellites).map(([id, s]) => [s.name || id, s]), ...Object.entries(stories.useful).filter(([, u]) => u.text).map(([id, u]) => [u.name || id, u]),
  ...Object.entries(bodies), ...json('web/data/spots.json').map(x => [x.name, x]), ...Object.entries(json('web/data/skies.json')).map(([n, x]) => [`the sky from ${n}`, x]), ...Object.entries(stars), ...Object.entries(galaxies), ...['g', 'p', 'w'].map(k => [TOPICS[k].title, TOPICS[k]])];
test('every claim has a source', () => { for (const [name, c] of claims) { const from = [c.source ?? []].flat(); assert.ok(from.length && from.every(a => /^https:\/\/[^\s"<>]+$/.test(a)), `${name} needs a source`); } });
test('claims that can change were checked in the last three months', { skip: !process.env.RELEASE && 'only checked by npm run release' }, () => {
  const old = claims.filter(([, c]) => c.checked && !(Date.now() - Date.parse(c.checked) < 92 * 864e5)).map(([n]) => n); assert.deepEqual(old, []);
});
test('links are not gold, because gold means you or what you chose', () => {
  const css = readFileSync(new URL('../web/style.css', import.meta.url), 'utf8'); for (const [rule, name] of css.matchAll(/(?:^|})\s*(a(?::hover)?|\.link(?::hover)?){[^}]*}/gm)) assert.ok(!/gold/.test(rule), name);
  assert.match(css, /\.link{/);
});
