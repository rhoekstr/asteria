/* Where everything in the solar system is. Each thing is one lasting object that moves, so a chosen one stays chosen. */
import * as deep from './deep.js';
import { look, toGround, turn } from './orbit.js';

/** One object for each entry in bodies.json. The belts and the heliosphere are spread out, so they have `at`, a distance from the Sun, and no one place. */
export const people = info => Object.entries(info).map(([name, b]) => ({ ...b, name, v: [0, 0, 0], au: 0, el: -90, az: 0 }));

/** The list it is in. The Sun and its bubble go with the planets, and the belts with the asteroids. */
export const groupOf = b => ({ star: 'planet', edge: 'planet', belt: 'small' })[b.group] || b.group;
/** Its path around the Sun on one day, if it has one that can be drawn. */
export const pathOf = (S, b, d) => b.group === 'planet' ? deep.path(b.name, d) : S.solar.worlds[b.name] ? deep.worldPath(S.solar.worlds[b.name], d) : null;
/** From the middle of its planet, in AU. */
export const aside = (S, b, d) => b.name === 'Moon' ? deep.moon(d) : deep.moonAt(S.solar.moons[b.name], d);

/** A probe's place and speed. It carries on from the last day worked out, if that is nearer than the day it was measured, because a year is thousands of steps. */
const last = new Map();
export function probeAt(S, b, d) {
  const known = { d: S.probeDay[b.name], at: S.probes[b.name] }, had = last.get(b.name), from = had && had.of === known.at && Math.abs(d - had.d) < Math.abs(d - known.d) ? had : known, at = deep.drift(from.at, d - from.d);
  if (Math.abs(d - from.d) > 1) last.set(b.name, { d, at, of: known.at }); return at;
}
export function move(S, d) {
  const E = deep.planet('Earth', d), G = turn(d), at = new Map();
  for (const b of S.bodies) if (b.group !== 'moon') {
    if (b.group === 'probe') b.v = probeAt(S, b, d).slice(0, 3); else if (b.group !== 'star' && !b.at) b.v = deep.along(pathOf(S, b, d));
    at.set(b.name, b.v);
  }
  for (const b of S.bodies) {
    let e; if (b.group === 'moon') { const m = aside(S, b, d), home = at.get(b.of) || E; b.v = home.map((x, i) => x + m[i]); if (b.name === 'Moon') e = m; }
    e ||= b.v.map((x, i) => x - E[i]); b.au = Math.hypot(...e); if (b.name === 'Earth' || b.at) continue;
    Object.assign(b, look(S.place, toGround(deep.sky(e), G)));
  }
}
/** Its moons, nearest first. The farthest one sets the scale of the close-up. */
export const moonsOf = (S, name) => S.bodies.filter(b => b.of === name).sort((a, b) => far(S, a) - far(S, b));
const LUNAR = 384400;
export const far = (S, b) => b.name === 'Moon' ? LUNAR : S.solar.moons[b.name].a;                 // km from its planet
export const round = (S, b) => b.name === 'Moon' ? 27.32 : 360 / S.solar.moons[b.name].rate;       // days for one trip round it
