/* Standing on another world and looking up: what is in its sky, where, how wide it looks and what is coming.
   Good to a few degrees, and to several minutes for something that moves fast. That is close enough for watching. */
import * as deep from './deep.js';
import { RAD, dot, turn } from './orbit.js';
import { frame, placeOn } from './surface.js';
import { aside, moonsOf, pathOf, round } from './system.js';

const J2000 = 9855.5, less = (a, b) => a.map((x, i) => x - b[i]), size = a => Math.hypot(...a), one = a => { const n = size(a); return a.map(x => x / n); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** How far round each planet has turned: degrees on January 1, 2000 at noon, then degrees a day. From the International Astronomical Union, 2009, as NASA's navigators keep it:
    https://naif.jpl.nasa.gov/pub/naif/generic_kernels/pck/pck00010.tpc */
const SPIN = { Mercury: [329.5469, 6.1385025], Venus: [160.2, -1.4813688], Mars: [176.63, 350.89198226], Jupiter: [284.95, 870.536], Saturn: [38.9, 810.7939024], Uranus: [203.81, -501.1600928], Neptune: [253.18, 536.3128492], Pluto: [302.695, 56.3625225] };
export const spinOf = (name, d) => name === 'Earth' ? turn(d) : (SPIN[name][0] + SPIN[name][1] * (d + J2000)) % 360 * RAD;
/** A moon keeps one side to its planet, so that side is where its longitudes start. Ours rocks a little, because it moves faster when it is nearer. North is on the same side as its planet's, even for a moon that goes round the other way. */
function locked(S, b, d) {
  if (b.name === 'Moon') { const a = (218.316 + 481267.8813 * (d + J2000) / 36525) * RAD, u = [-Math.cos(a), -Math.sin(a), 0]; return [u, cross([0, 0, 1], u), [0, 0, 1]]; }
  const { u, w } = S.solar.moons[b.name], a = one(cross(u, w)), n = dot(a, frame(b.of)[2]) < 0 ? a.map(x => -x) : a, to = one(aside(S, b, d).map(x => -x)); return [to, cross(n, to), n];
}
/** The three directions fixed to a world, and how far round it has turned. */
export const axesOf = (S, b, d) => b.group === 'moon' ? [locked(S, b, d), 0] : [frame(b.name), spinOf(b.name, d)];

/** Can someone stand there? Earth has a view of its own. */
export const open = b => b.name in SPIN || b.group === 'moon';
/** Where to stand if nobody says: where the planet or the moons are well placed. A moon's planet stands above the horizon by its own width and some room. */
export function usual(S, b) {
  const at = S.skies[b.name]; if (at?.lat !== undefined) return at; if (b.group !== 'moon') return { lat: 35, lon: 0 };
  const home = S.bodies.find(x => x.name === b.of), high = 20 + Math.asin(home.width / 2 / deep.AU / size(aside(S, b, 0))) / RAD; return { lat: 20, lon: Math.acos(Math.sin(high * RAD) / Math.cos(20 * RAD)) / RAD };
}

const place = (S, b, d) => b.group === 'star' ? [0, 0, 0] : deep.along(pathOf(S, b, d));
/** Everything worth looking for from this world: the Sun, its planet, the moons of the same planet or its own, and the planets an eye could find. */
const FAINT = ['Uranus', 'Neptune'];
export function company(S, b) {
  const home = b.of || b.name, family = [...S.bodies.filter(x => x.name === home && x !== b), ...moonsOf(S, home).filter(x => x !== b)];
  return [S.bodies.find(x => x.name === 'Sun'), ...family, ...S.bodies.filter(x => x.group === 'planet' && x.name !== home && !FAINT.includes(x.name))];
}
/** The sky over one point of a world. Each thing has its direction, `el` and `az` in degrees, how far it is in AU, `half` its width in degrees, and how much of it is lit.
    `ahead`, `right` and `up` are north, east and overhead, so that the same lens can draw this as a ride. */
export function skyFrom(S, { world, lat, lon }, d, who = company(S, world)) {
  const [axes, spin] = axesOf(S, world, d), up = placeOn(axes, spin, lat, lon), pole = axes[2], h = dot(pole, up), ahead = one(pole.map((x, i) => x - up[i] * h)), right = cross(ahead, up);
  const home = world.of && S.bodies.find(x => x.name === world.of), base = place(S, home || world, d), mid = home ? base.map((x, i) => x + aside(S, world, d)[i]) : base, eye = mid.map((x, i) => x + up[i] * world.width / 2 / deep.AU);
  const all = who.map(b => {
    const c = b.of ? base.map((x, i) => x + aside(S, b, d)[i]) : b === home ? base : place(S, b, d), v = less(c, eye), far = size(v), dir = v.map(x => x / far), out = size(c);
    const half = Math.asin(Math.min(1, b.width / 2 / deep.AU / far)) / RAD, sun = out ? c.map(x => -x / out) : dir;
    return { b, v, far, dir, half, sun, el: Math.asin(dot(dir, up)) / RAD, az: (Math.atan2(dot(dir, right), dot(dir, ahead)) / RAD + 360) % 360, lit: out ? (1 - dot(dir, sun)) / 2 : 1, dark: false };
  });
  const big = home || world, from = one(base);                                   // the shadow of the planet, for the moons that go through it
  for (const t of all) if (t.b.of) { const m = aside(S, t.b, d), k = dot(m, from); t.dark = k > 0 && size(m.map((x, i) => x - from[i] * k)) * deep.AU < big.width / 2 - k / size(base) * 6e5; }
  for (const t of all) t.behind = all.find(o => o !== t && o.half > t.half && o.far < t.far && apart(o, t) < o.half - t.half)?.b.name;
  return { d, world, lat, lon, up, ahead, right, eye, all, sun: all.find(t => t.b.group === 'star')?.el ?? -90, base, home, away: world.of ? aside(S, world, d) : [0, 0, 0] };
}
/** The angle between two things in the sky, in degrees. */
export const apart = (a, b) => 2 * Math.asin(Math.min(1, size(less(a.dir, b.dir)) / 2)) / RAD;
/** Is any of it above the horizon? */
export const risen = t => t.el > -t.half;

/** How long the main show takes, in days: from one sunrise to the next, more or less. */
export const cycle = (S, b) => b.of ? round(S, b) : b.day ? b.day / 24 : 360 / Math.abs(SPIN[b.name][1]);
/** Minutes that pass each second when time plays: one turn in 40 seconds, but slow enough that no moon in the sky goes round in less than 6. */
export function pace(S, b) { const all = moonsOf(S, b.of || b.name).filter(x => x !== b).map(x => round(S, x)); return Math.min(cycle(S, b) / 40, ...all.map(t => t / 6)) * 1440; }

/** Does this ever come up over that point? Looked at over a few turns. */
export function everUp(S, at, name) { const who = [S.bodies.find(b => b.name === name)], T = cycle(S, at.world); for (let i = 0; i < 90; i++) if (risen(skyFrom(S, at, i * T / 29.3, who).all[0])) return true; return false; }

/** Clear of the hills, so that what someone skips ahead to can be seen. */
const CLEAR = 2.5;
/** The next things worth waiting for, soonest first, one of each kind: the Sun rising and setting, an eclipse, and moons that rise or cross the planet. */
export function coming(S, at, d, most = 5) {
  const { world } = at, home = world.of, family = company(S, world).filter(b => b.group === 'star' || b.name === home || b.of), quick = Math.min(cycle(S, world), ...family.filter(b => b.of).map(b => round(S, b))), dt = quick / 160, end = d + Math.min(cycle(S, world) * 1.2, dt * 3000);
  const out = new Map(), states = t => { const sky = skyFrom(S, at, t, family), planet = sky.all.find(x => x.b.name === home); return new Map(sky.all.flatMap(x => { const { name, group } = x.b, up = risen(x), high = x.el > CLEAR, show = [];
    if (group === 'star') show.push([high ? 'Sunrise' : 'Sunset', 'sun', high], ...home ? [[`The Sun goes behind ${home}`, 'hide', x.behind === home && up, true]] : []);
    else if (x.b.of && !planet) show.push([`${name} rises`, `up ${name}`, high, true]);
    else if (x.b.of) show.push([`${name} crosses in front of ${home}`, `over ${name}`, up && x.far < planet.far && apart(x, planet) < planet.half, true]);
    return show.map(([text, key, on, rising]) => [key, { text, on, rising, who: /^(Sun|.* rises)/.test(text) ? name : home }]); })); };
  let was = states(d);
  for (let t = d + dt; t < end && out.size < most; t += dt) {
    const now = states(t); for (const [key, x] of now) {
      const old = was.get(key); if (old.on === x.on || x.rising && !x.on || out.has(x.text)) continue;
      let lo = t - dt, hi = t; for (let i = 0; i < 9; i++) { const mid = (lo + hi) / 2; if (states(mid).get(key).on === x.on) hi = mid; else lo = mid; } out.set(x.text, { t: hi, text: x.text, who: x.who });
    } was = now;
  }
  return [...out.values()].sort((a, b) => a.t - b.t).slice(0, most);
}
