/* Everything a person can tap: satellites, balloons, all that circles the Sun, stars and galaxies. One set of rules covers them all.
   Each has a key, a name, the views it belongs in, and a few others to go to next. */
import { onward } from './onward.js';
import { nearest } from './place.js';
import { milesBetween } from './orbit.js';
import { lightYears, num } from './words.js';
import { groupOf } from './system.js';
import { around, eyes } from './far.js';

const HOMES = { sat: ['globe', 'sky', 'ride'], balloon: ['balloons'], body: ['solar'], star: ['stars'], galaxy: ['galaxies'] };
export const typeOf = x => x.mm ? 'sat' : x.galaxy ? 'galaxy' : x.ly ? 'star' : 'alt' in x ? 'balloon' : 'body';
export const nameOf = x => x.title || x.name || 'Balloon';
/** The key a button carries for this thing, such as "sat 25544" or "body Titan". */
export const keyOf = x => !x ? '' : `${typeOf(x)} ${x.name && !x.mm ? x.name : x.id}`;

/** The Sun, our Moon and every planet but Earth. Neptune takes a telescope, so the lists of things to look for leave it out. */
export const inSky = b => b.group === 'star' || b.group === 'planet' && b.name !== 'Earth' || b.name === 'Moon';
/** Can this view show it? If not, choosing it leads to the first view that can. */
export const fits = (view, x) => HOMES[typeOf(x)].includes(view) || (view === 'sky' ? x.ly ? eyes(x) : typeOf(x) === 'body' && inSky(x) : x.name === 'Sun' && ['stars', 'galaxies'].includes(view));
export const homeOf = x => HOMES[typeOf(x)][0];

export function find(S, key) {
  const [type, ...rest] = key.split(' '), id = rest.join(' ');
  if (type === 'sat') return S.sats.find(s => s.id === +id) || S.crowd?.find(s => s.id === +id);
  if (type === 'star' || type === 'galaxy') return S.far.find(x => x.name === id && typeOf(x) === type);
  return type === 'body' ? S.bodies.find(b => b.name === id) : S.balloons?.balloons.find(b => b.id === id);
}
/** The mark under a finger or a pointer: the one whose edge is nearest, within reach. Where two overlap, the smaller one, so a moon in front of its planet can be tapped. */
export function pick(marks, x, y, reach = 22) {
  let best = null, near = reach; for (const { x: a, y: b, r = 0, item } of marks) { if (Math.abs(a - x) > r + reach || Math.abs(b - y) > r + reach) continue; const q = Math.max(0, Math.hypot(a - x, b - y) - r) + r / 1000; if (q < near) { near = q; best = item; } } return best;
}
/** What people call them, where the name here is shorter. */
const ALSO = { 25544: 'international space station iss', 48274: 'chinese space station css', 20580: 'hst space telescope' };
/** Anything whose name has these letters in it, ones that start with them first. Balloons only have serial numbers. */
export function search(S, q) {
  const has = x => nameOf(x).toLowerCase().includes(q) || x.mm && (x.name.toLowerCase().includes(q) || ALSO[x.id]?.includes(q)), first = x => nameOf(x).toLowerCase().startsWith(q) || ALSO[x.id]?.startsWith(q) ? 0 : 1;
  return [...S.bodies, ...S.far, ...S.crowd || S.sats].filter(has).sort((a, b) => first(a) - first(b));
}
/** Where to go from here: a few others, each with the reason. `why` takes the time, because distances change. */
export function next(S, x, d, mine) {
  if (typeOf(x) === 'sat') return onward(S.sats, x, d, S.seen, mine);
  if (x.ly) return around(S, x).map(({ o, ly }) => ({ item: o, why: () => ly ? `${lightYears(ly)} from it` : x.shape === 'hole' ? 'the galaxy around it' : 'in the middle of it' }));
  if (typeOf(x) === 'balloon') return nearest(x, S.balloons.balloons.filter(b => b.id !== x.id)).slice(0, 2).map(item => ({ item, why: () => `${num(milesBetween(x, item))} miles from it` }));
  const out = Object.entries(x.see || {}); if (x.of) out.unshift([x.of, 'what it circles']);
  for (const m of S.bodies) if (m.of === x.name || x.of && m.of === x.of && m !== x) out.push([m.name, m.of === x.name ? 'one of its moons' : 'a neighbor']);
  const belt = S.bodies.find(b => b.belt && b.see?.[x.name]); if (belt && !x.see?.[belt.name]) out.push([belt.name, 'where it circles']);
  if (out.length < 2 && !x.at) {                                // little to say, so offer the ones on either side of it
    const from = b => Math.hypot(...b.v), row = S.bodies.filter(b => groupOf(b) === groupOf(x) && !b.at).sort((a, b) => from(a) - from(b)), i = row.indexOf(x);
    if (row[i - 1]) out.push([row[i - 1].name, 'the next one in toward the Sun']); if (row[i + 1]) out.push([row[i + 1].name, 'the next one farther out']);
  }
  const seen = new Set(); return out.filter(([n]) => !seen.has(n) && seen.add(n)).map(([n, why]) => ({ item: S.bodies.find(b => b.name === n), why: () => why })).filter(o => o.item);
}
/** One with a story, for people who want to be led. From the solar system outward it is something in that view. */
export function surprise(S, random = Math.random) {
  const all = S.view === 'stars' || S.view === 'galaxies' ? S[S.view].filter(b => b !== S.sel) : S.view === 'solar' ? S.bodies.filter(b => b.text && b !== S.sel) : S.sats.filter(s => s.text), fresh = all.filter(x => !S.seen.has(x.id ?? x.name)), from = fresh.length ? fresh : all;
  return from[Math.floor(random() * from.length)];
}
