/* The heliosphere: the bubble that the Sun's wind blows in the thin gas between the stars. Its edge is where that wind stops.
   Voyager 1 and 2 are the only ones to have crossed it, at 122 and 119 times Earth's distance from the Sun. It has a blunt front, into the wind from the stars.
   Nobody has seen the back, and scientists disagree about its shape, so here it fades away. */
import { RAD, TAU } from './orbit.js';
export const EDGE = 120;
/** The front faces where the gas between the stars comes from: 255.7 degrees round and 5.1 up, measured by NASA's IBEX. */
const FRONT = [Math.cos(255.7 * RAD) * Math.cos(5.1 * RAD), Math.sin(255.7 * RAD) * Math.cos(5.1 * RAD), Math.sin(5.1 * RAD)];
const STEPS = 96, LAYERS = 12;
/** `turn` puts a direction on the screen, `scale` squeezes a distance to pixels, and x, y is the Sun. Returns its outline. */
export function bubble(g, x, y, turn, scale, { alpha = 1, color = '159,180,255', line = `rgba(${color},.8)`, wide = 1.2 } = {}) {
  const f = turn(FRONT), out = [];
  for (let i = 0; i < STEPS; i++) {                                          // the outline is the farthest it reaches in each direction, front or back
    const a = i / STEPS * TAU, c = Math.cos(a), s = Math.sin(a); let far = 0;
    for (let k = -6; k <= 6; k++) { const t = k * .17, cs = Math.cos(t), facing = (c * f[0] + s * f[1]) * cs + Math.sin(t) * f[2], back = Math.acos(Math.max(-1, Math.min(1, facing))) / Math.PI; far = Math.max(far, scale(EDGE * (1 + 1.1 * back ** 3)) * cs); }
    out.push([c * far, -s * far]);
  }
  const path = k => { out.forEach((p, i) => i ? g.lineTo(x + p[0] * k, y + p[1] * k) : g.moveTo(x + p[0] * k, y + p[1] * k)); g.closePath(); };
  const R = scale(EDGE), flat = Math.hypot(f[0], f[1]), tone = strong => { const t = g.createLinearGradient(x + f[0] * R, y - f[1] * R, x - f[0] * R, y + f[1] * R); t.addColorStop(0, `rgba(${color},${strong})`); t.addColorStop(.55, `rgba(${color},${strong * (1 - .45 * flat)})`); t.addColorStop(1, `rgba(${color},${strong * (1 - flat) ** .7})`); return t; };
  g.save(); g.fillStyle = tone(1);
  for (let i = 0; i < LAYERS; i++) { const a = .72 + .28 * i / LAYERS, b = .72 + .28 * (i + 1) / LAYERS; g.globalAlpha = alpha * .17 * ((i + 1) / LAYERS) ** 2.4; g.beginPath(); path(b); path(a); g.fill('evenodd'); }
  g.globalAlpha = alpha; g.strokeStyle = line.startsWith('rgba') ? tone(.75) : line; g.lineWidth = wide; g.beginPath(); path(1); g.stroke(); g.restore(); return out;
}
