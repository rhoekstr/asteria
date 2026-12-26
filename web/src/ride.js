/* Riding along on a satellite: where you sit, which way you face, and what is near.
   Everything here is measured from the seat: right, ahead and up. Good to about 10 miles, so two dots that meet are not a near miss. */
import { RAD, RE, dot, position, toGround, turn } from './orbit.js';
const MILE = 1.609344, less = (a, b) => a.map((x, i) => x - b[i]), times = (a, k) => a.map(x => x * k), size = a => Math.hypot(...a);
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const BESIDE = 10;                                                    // miles. Closer than this is docked, or too close for this data to tell apart

/** The seat, in axes fixed to the ground. `edge` is the angle from straight down to the edge of Earth. */
export function seat(s, d) {
  const G = turn(d), a = position(s, d), b = position(s, d + 1 / 86400), p = toGround([...a], G), move = toGround(less(b, a), G);
  const r = size(p), up = times(p, 1 / r), flat = less(move, times(up, dot(move, up))), ahead = times(flat, 1 / size(flat));
  return { s, d, G, p, r, up, ahead, right: cross(ahead, up), speed: size(move) / MILE * 3600, edge: Math.asin(Math.min(1, RE / r)) / RAD };
}
/** A direction as it looks from the seat (right, ahead, up), put back into axes fixed to the ground. */
export const outward = (at, [r, a, u]) => at.right.map((x, i) => x * r + at.ahead[i] * a + at.up[i] * u);
/** Is Earth in the way between two points? */
export function blocked(a, b) { const u = less(b, a), t = Math.max(0, Math.min(1, -dot(a, u) / dot(u, u))); return size(a.map((x, i) => x + u[i] * t)) < RE; }
/** Where another satellite is from the seat. `yaw` is degrees to the right of ahead, `pitch` degrees above level. */
export function from(at, s, d = at.d) {
  const p = toGround(position(s, d), at.G), x = less(p, at.p), n = size(x); if (n < 1e-6) return { dir: at.ahead, seen: [0, 1, 0], miles: 0, yaw: 0, pitch: 0, blocked: false };   // docked craft can share one position
  const right = dot(x, at.right), ahead = dot(x, at.ahead), up = dot(x, at.up);
  return { dir: times(x, 1 / n), seen: [right / n, ahead / n, up / n], miles: n / MILE, yaw: Math.atan2(right, ahead) / RAD, pitch: Math.asin(up / n) / RAD, blocked: blocked(at.p, p) };
}
const SIDES = ['ahead', 'ahead, to the right', 'to the right', 'behind, to the right', 'behind', 'behind, to the left', 'to the left', 'ahead, to the left'];
export const side = f => f.pitch > 55 ? 'above you' : f.pitch < -55 ? 'below you' : SIDES[Math.round(f.yaw / 45 + 8) % 8];

/** The nearest others that Earth does not hide, and any that are right beside the seat. */
export function around(list, s, d, most = 40) {
  const a = position(s, d), o = [0, 0, 0], all = [];
  for (const x of list) { if (x.id === s.id) continue; position(x, d, o); all.push([(o[0] - a[0]) ** 2 + (o[1] - a[1]) ** 2 + (o[2] - a[2]) ** 2, x]); }
  all.sort((x, y) => x[0] - y[0]); const beside = [], near = [], limit = (BESIDE * MILE) ** 2;
  for (const [q, x] of all) { if (q < limit) beside.push(x); else if (!blocked(a, position(x, d))) { near.push(x); if (near.length === most) break; } }
  return { near, beside };
}
export const SHOWS = { all: 'Everything', other: 'Without Starlink', known: 'Best known' };
export const company = (S, show) => show === 'known' ? S.sats.filter(s => s.text) : (S.crowd || S.sats).filter(s => show !== 'other' || s.kind !== 's');
/** How far up the view may tilt before the picture would turn inside out. */
export const highest = at => Math.min(60, 86 - at.edge);
/** Where to look first: ahead, with the edge of Earth low in the picture. From very high up, partway down toward Earth. */
export const glance = at => ({ yaw: 0, pitch: Math.max(-80, Math.min(highest(at), at.edge - 82)), zoom: at.edge < 30 ? 2.4 : 1 });      // for the small window: always the edge of Earth
export const opening = at => ({ yaw: 0, pitch: Math.max(-45, Math.min(highest(at), at.edge - 90 + 14)) });
