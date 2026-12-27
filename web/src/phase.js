/* How a moon looks in the sky of its own planet: how much of it is lit, which edge is bright, and whether it is in the planet's shadow.
   From Earth, the moons of the outer planets always look nearly full, so their phases are only worth seeing from home. */
import * as deep from './deep.js'; import { dot, RAD } from './orbit.js'; import { frame } from './surface.js'; import { aside, pathOf, round } from './system.js';

const SUN = 695700, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], one = v => { const n = Math.hypot(...v); return v.map(x => x / n); };
/** `lit` is from 0 to 1, `bright` is the way to the lit edge with north up, in degrees anticlockwise from the right. */
export function phaseOf(S, b, d) {
  const home = S.bodies.find(x => x.name === b.of), from = deep.along(pathOf(S, home, d)), out = one(from), m = aside(S, b, d), lit = (q => (1 + dot(one(q), out)) / 2), k = lit(m);
  const right = one(cross(m, frame(b.of)[2])), up = cross(right, one(m)), far = Math.hypot(...m), off = far * Math.sqrt(Math.max(0, 1 - dot(one(m), out) ** 2)) * deep.AU;
  const shadow = home.width / 2 - far / Math.hypot(...from) * (SUN - home.width / 2);        // how wide the planet's full shadow still is out there, in km
  return { lit: k, growing: lit(aside(S, b, d + round(S, b) / 500)) > k, bright: Math.atan2(-dot(out, up), -dot(out, right)) / RAD, dark: k > .5 && off < shadow };
}
