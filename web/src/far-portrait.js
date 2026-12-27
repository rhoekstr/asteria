/* Small pictures of stars and galaxies for their cards, made of the same kind of shapes as the spacecraft in craft.js.
   A star shows its color, how much light it gives off, and what goes round it. A galaxy shows its shape. */
import { disc, many } from './parts.js';

const EDGE = 'rgba(246,242,255,.35)', arc = (r, from, to) => { const p = a => `${(r * Math.cos(a)).toFixed(1)} ${(r * Math.sin(a)).toFixed(1)}`; return `M${p(from)}A${r} ${r} 0 0 1 ${p(to)}`; };
const ball = (x, y, r, wide, color) => [[disc(x, y, r * 1.55, wide * 1.55), color + '22'], [disc(x, y, r * 1.25, wide * 1.25), color + '44'], [disc(x, y, r, wide), color], [disc(x - r * .25, y - wide * .25, r * .5, wide * .5), '#ffffff66']];
function star(s) {
  if (s.cluster) return [[-24, 4, 7], [-6, -12, 6], [8, 6, 9], [26, -6, 6], [18, 20, 5], [-12, 20, 5], [34, 14, 3.5]].flatMap(([x, y, r]) => ball(x, y, r, r, s.color));
  if (s.cloud) return [[disc(-10, -4, 40, 26), '#8f6fd833'], [disc(8, 6, 34, 22), s.color + '55'], [disc(-6, 0, 20, 14), s.color + '77'], ...[[-2, -3], [6, 2], [-7, 5], [3, 9]].flatMap(([x, y]) => ball(x, y, 2.6, 2.6, '#e6eeff'))];
  const light = 6 - (s.mag - 5 * Math.log10(s.ly / 32.6)) * .34, r = Math.max(9, Math.min(24, light * 2.6)), at = s.planets ? -40 : s.pair ? -12 : 0, out = [];
  if (s.ring) out.push([disc(at, 0, 52, 13), null, EDGE], [disc(at, 0, 44, 10), null, 'rgba(246,242,255,.18)']);
  const n = s.planets || 0; for (let i = 0; i < n; i++) { const q = r + 9 + (i + .5) * (92 - r) / Math.max(n, 3), a = .5 * Math.sin(i * 2.3); out.push([arc(q, -.42, .42).replace(/(-?[\d.]+) (-?[\d.]+)(?=A|$)/g, (m, x, y) => `${(+x + at).toFixed(1)} ${y}`), null, EDGE], [disc(at + q * Math.cos(a * .7), q * Math.sin(a * .7), 2.8), '#f6f2ff']); }
  out.push(...ball(at, 0, s.flat ? r * 1.18 : r, s.flat ? r * .9 : r, s.color)); if (s.pair) out.push(...ball(at + r + 17, -9, Math.max(3.5, r * .32), Math.max(3.5, r * .32), s.mate || '#eef2ff')); return out;
}
const spiral = (turns, lean, by = 0) => many(2, k => { let p = ''; for (let i = 0; i <= 30; i++) { const a = by + k * Math.PI + i * turns / 30, r = 9 * Math.exp(i * turns / 30 * .36); p += `${i ? 'L' : 'M'}${(r * Math.cos(a) * 1.25).toFixed(1)} ${(r * Math.sin(a) * lean).toFixed(1)}`; } return p; });
function galaxy(b) {
  if (b.shape === 'hole') return [[disc(0, 0, 34), '#ff9d8022'], [disc(0, 0, 27), null, '#ffb27a'], [disc(0, 0, 24), '#ffc58f'], [disc(0, 2, 13), '#0c0918']];
  if (b.shape === 'smudge') return [[disc(0, 0, 40, 30), b.color + '1c'], [disc(0, 0, 28, 21), b.color + '2c'], [disc(0, 0, 15, 11), b.color + '55'], [many(18, i => disc(Math.cos(i * 2.4) * (4 + i * 1.7), Math.sin(i * 2.4) * (3 + i * 1.2), 1)), b.color]];
  if (b.shape === 'cloud') return [[disc(-4, 2, 44, 24), b.color + '22'], [disc(6, -2, 28, 13), b.color + '55'], [many(20, i => disc(Math.cos(i * 2.4) * (6 + i * 1.8), Math.sin(i * 2.4) * (3 + i), 1.4)), '#ffffff'], [disc(-24, 8, 4) + disc(20, -8, 3), '#ffa9c8']];
  const lean = b.name === 'Andromeda' ? .34 : .62; return [[disc(0, 0, 56, 56 * lean), '#8f9ae033'], ...[-.5, -.35, -.2, 0, .15, .3].map((by, i) => [spiral(3.7, lean, by), null, i === 3 ? '#f0f4ff' : 'rgba(190,205,255,.5)']), [disc(0, 0, b.shape === 'home' ? 17 : 12, 12 * lean + 2), '#fff0d2']];
}
export const farFace = b => b.galaxy ? galaxy(b) : star(b);
