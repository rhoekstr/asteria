/* One camera for the three views from far away: the solar system, the stars and the galaxies. It turns, tilts and zooms around a middle point.
   Each view squeezes its distances, so that near and far things fit in one picture. Directions stay true. */
import { RAD } from './orbit.js';
import { SOLAR } from './motion.js';
import { room } from './draw.js';

export const start = () => ({ zoom: 1, to: 1, yaw: SOLAR.yaw, tilt: SOLAR.tilt, on: [0, 0, 0], mid: [0, 0, 0] });
/** Makes the squeeze for one view. `near` is about where the squeezing starts, and `far` lands on the edge of the picture. It has the plain number too, for drawing sizes. */
export function squeezer(near, far) {
  const top = Math.log(1 + far / near), scale = r => Math.log(1 + r / near) / top;
  return { scale, at: p => { const r = Math.hypot(...p); if (r < 1e-9) return [0, 0, 0]; const k = scale(r) / r; return p.map(x => x * k); } };
}
/** Turns a squeezed place into a point on the canvas. The third number is how near it is to the viewer. */
export function camera(v, c) {
  const { H, Y } = room(v), R = Math.min(v.W / 2 - 18, H / 2 - 14), P = R * c.zoom ** 1.4, X = v.W / 2, cy = Math.cos(c.yaw), sy = Math.sin(c.yaw), ct = Math.cos(c.tilt * RAD), st = Math.sin(c.tilt * RAD);
  const turn = p => { const x = p[0] * cy - p[1] * sy, y = p[0] * sy + p[1] * cy; return [x, y * st + p[2] * ct, p[2] * st - y * ct]; };
  return { R, P, X, Y, turn, at: q => { const p = turn([q[0] - c.mid[0], q[1] - c.mid[1], q[2] - c.mid[2]]); return [X + p[0] * P, Y - p[1] * P, p[2] * P]; } };
}
/** Turn part of the way to a side to look from, unless someone has turned the picture. Usually only the tilt matters, and the picture may go on drifting round. */
export function face(S, k, to = { tilt: SOLAR.tilt }) { if (S.turned) return; const c = S.sun; c.tilt += (to.tilt - c.tilt) * k; if (to.yaw !== undefined) c.yaw += Math.atan2(Math.sin(to.yaw - c.yaw), Math.cos(to.yaw - c.yaw)) * k; }
/** Zoom part of the way, and bring the middle of the picture to a squeezed place as it gets closer: not at all at `from`, and fully at `full`. */
export function travel(c, place, k, from = 1, full = 4) {
  c.zoom *= (c.to / c.zoom) ** k; const t = Math.max(0, Math.min(1, Math.log(c.zoom / from) / Math.log(full / from))), w = t * t * (3 - 2 * t), by = c.snap ? 1 : 1 - (1 - k) * w;   // from far away the aim moves at once, unseen, so the chosen thing never slides out of the picture on the way in
  c.on = c.on.map((x, i) => x + (place[i] - x) * by); c.mid = c.on.map(x => x * w); c.snap = false;
}
