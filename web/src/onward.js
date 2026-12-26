/* Where to go from one satellite: a few others, each with the reason it is next. `why` takes the time, because distances change. Ones already seen come last. */
import { position } from './orbit.js';
import { num } from './words.js';
const OWNERS = { US: 'United States', PRC: 'China', UK: 'United Kingdom', CIS: 'Russia', JPN: 'Japan', IT: 'Italy', IND: 'India', FR: 'France', GER: 'Germany', ESA: 'European Space Agency', CA: 'Canada', SKOR: 'South Korea', GLOB: 'Globalstar', SAUD: 'Saudi Arabia', EUME: 'Europe', EUTE: 'Eutelsat' };
export const owner = code => OWNERS[code];
const withThe = name => /^(United|European)/.test(name) ? 'the ' + name : name;
const least = (list, f) => list.reduce((best, x) => !best || f(x) < f(best) ? x : best, null);

/** `mine` is the list someone is looking through, if they chose one. The nearest from it comes first. */
export function onward(sats, s, d, seen = new Set(), mine = []) {
  const known = sats.filter(x => x !== s && (x.text || x.topics.includes('w'))), fresh = known.filter(x => !seen.has(x.id)), pool = fresh.length > 3 ? fresh : known;
  const miles = (x, d) => { const at = [...position(s, d)], p = position(x, d); return Math.hypot(p[0] - at[0], p[1] - at[1], p[2] - at[2]) * .621371; };
  const born = x => Date.parse(x.launched), out = [];
  const add = (among, f, why) => { const x = least(among.filter(y => !out.some(o => o.sat === y)), f); if (x) out.push({ sat: x, why: d => why(x, d) }); };
  if (mine.length) add(mine.filter(x => x !== s), x => miles(x, d), (x, d) => `${num(miles(x, d))} miles from it, in your list`);
  add(pool, x => miles(x, d), (x, d) => `${num(miles(x, d))} miles from it`);
  add(pool.filter(x => x.a > s.a * 1.02), x => x.a, () => 'the next one higher');
  if (owner(s.owner)) add(pool.filter(x => x.owner === s.owner), x => Math.abs(born(x) - born(s)) || 0, () => `also from ${withThe(owner(s.owner))}`);
  if (s.launched) add(pool.filter(x => x.launched), x => Math.abs(born(x) - born(s)), x => `launched ${x.launched.slice(0, 4)}`);
  return out;
}
/** One satellite with a story, for people who want to be led. */
export function surprise(sats, seen, random = Math.random) { const all = sats.filter(s => s.text), fresh = all.filter(s => !seen.has(s.id)), from = fresh.length ? fresh : all; return from[Math.floor(random() * from.length)]; }
