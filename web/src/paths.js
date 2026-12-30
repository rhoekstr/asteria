/* Where the things in your sky are headed, drawn when someone asks: satellites over the next ten minutes, and the Sun, the Moon and the planets on their way down to the horizon. */
import * as deep from './deep.js';
import { TAU, look, position, toGround, turn } from './orbit.js';
const STEP = 1 / 2880, AHEAD = 20, SLOW = 1 / 144, MANY = 60, PARTS = 5;     // half a minute, ten minutes' worth of those, ten minutes, and the most satellites that all get a line
/** Where the Sun, the Moon or a planet is in the sky of a place. */
export function bodyAt(place, name, t) { const E = deep.planet('Earth', t), v = name === 'Moon' ? deep.moon(t) : name === 'Sun' ? E.map(x => -x) : deep.planet(name, t).map((x, i) => x - E[i]); return look(place, toGround(deep.sky(v), turn(t))); }
const satAt = (place, s, t) => look(place, toGround(position(s, t), turn(t)));
/** Points from now on, until it goes below the horizon. */
function run(where, d, step, most) { const out = []; for (let k = 0; k <= most; k++) { const l = where(d + k * step); if (l.el < 0) break; out.push(l); } return out; }
/** The satellites that get a line: all of them, or only the best known when the sky is crowded. */
export const led = sats => sats.length > MANY ? sats.filter(s => s.topics?.includes('l')) : sats;
let kept = {};
/** The lines, worked out again only when time has moved on enough to see, or something else shows. */
export function headings(place, sats, bodies, d) {
  const key = `${place.lat} ${place.lon} ${bodies.map(b => b.name)} ${sats.map(s => s.id)}`;
  if (kept.key !== key || Math.abs(d - kept.d) > STEP / 6) kept = { ...kept, key, d, sats: sats.map(s => run(t => satAt(place, s, t), d, STEP, AHEAD)).filter(l => l.length > 1) };
  if (kept.slowKey !== key || Math.abs(d - kept.slow) > SLOW / 5) kept = { ...kept, slowKey: key, slow: d, bodies: bodies.map(b => ({ color: b.color, points: run(t => bodyAt(place, b.name, t), d, SLOW, 144) })).filter(l => l.points.length > 1) };
  return kept;
}
/** Satellites get a line that fades as it goes. The others get dots in their own color. */
export function paths(v, { place, sats, bodies, d, sunEl, at, X, Y, R }) {
  const { g } = v, day = sunEl > -8, lines = headings(place, led(sats), bodies, d), spots = lines.sats.map(l => l.map(q => at(q.az, q.el)));
  g.save(); g.beginPath(); g.arc(X, Y, R, 0, TAU); g.clip(); g.lineCap = 'butt'; g.lineJoin = 'round';
  for (let part = 0; part < PARTS; part++) {
    const from = part * AHEAD / PARTS; g.beginPath();
    for (const l of spots) for (let i = from; i < Math.min(l.length - 1, from + AHEAD / PARTS); i++) { if (i === from) g.moveTo(...l[i]); g.lineTo(...l[i + 1]); }
    if (day) { g.strokeStyle = `rgba(27,22,54,${.4 * (1 - part / PARTS)})`; g.lineWidth = 3.5; g.stroke(); }      // by day a pale line needs a dark one under it
    g.strokeStyle = `rgba(246,242,255,${.6 * (1 - part / PARTS)})`; g.lineWidth = 1.5; g.stroke();
  }
  g.setLineDash([1, 6]); g.lineCap = 'round';
  for (const { color, points } of lines.bodies) for (const [ink, wide] of day ? [['rgba(27,22,54,.5)', 4.5], [color, 2]] : [[color, 2]]) { g.strokeStyle = ink; g.lineWidth = wide; g.beginPath(); points.forEach((q, i) => i ? g.lineTo(...at(q.az, q.el)) : g.moveTo(...at(q.az, q.el))); g.stroke(); }
  g.restore();
}
