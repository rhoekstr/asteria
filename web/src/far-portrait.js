/* Small pictures of stars and galaxies for their cards, made of the same kind of shapes as the spacecraft in craft.js.
   A star shows its color, how much light it gives off, and what goes round it. A galaxy shows its shape. */
import { disc, many } from './parts.js';
import { light } from './far.js';

const EDGE = 'rgba(246,242,255,.35)', arc = (x, r, a) => { const p = a => `${(x + r * Math.cos(a)).toFixed(1)} ${(r * Math.sin(a)).toFixed(1)}`; return `M${p(-a)}A${r} ${r} 0 0 1 ${p(a)}`; };
const ball = (x, y, r, wide, color) => [[disc(x, y, r * 1.55, wide * 1.55), color + '22'], [disc(x, y, r * 1.25, wide * 1.25), color + '44'], [disc(x, y, r, wide), color], [disc(x, y, r * .55, wide * .55), '#ffffff44']];
function star(s) {
  if (s.cluster) return [[-24, 4, 7], [-6, -12, 6], [8, 6, 9], [26, -6, 6], [18, 20, 5], [-12, 20, 5], [34, 14, 3.5]].flatMap(([x, y, r]) => ball(x, y, r, r, s.color));
  if (s.cloud) return [[disc(-10, -4, 40, 26), '#8f6fd833'], [disc(8, 6, 34, 22), s.color + '55'], [disc(-6, 0, 20, 14), s.color + '77'], ...[[-2, -3], [6, 2], [-7, 5], [3, 9]].flatMap(([x, y]) => ball(x, y, 2.6, 2.6, '#e6eeff'))];
  const r = Math.max(9, Math.min(24, light(s) * 2.6)), at = s.planets ? s.ring ? -10 : -40 : s.pair === 2 ? -20 : s.pair ? -12 : 0, out = [];
  if (s.ring) out.push([disc(at, 0, 52, 13), null, EDGE], [disc(at, 0, 44, 10), null, 'rgba(246,242,255,.18)']);
  const n = s.planets || 0; for (let i = 0; i < n; i++) { const q = r + 9 + (i + .5) * (92 - r) / Math.max(n, 3), a = .5 * Math.sin(i * 2.3); out.push([arc(at, q, .42), null, EDGE], [disc(at + q * Math.cos(a * .7), q * Math.sin(a * .7), 2.8), '#f6f2ff']); }
  out.push(...ball(at, 0, s.flat ? r * 1.18 : r, s.flat ? r * .9 : r, s.color)); const m = s.pair === 2 ? r * .85 : Math.max(3.5, r * .32); if (s.pair) out.push(...ball(at + r + m + 10, -9, m, m, s.mate || '#eef2ff')); return out;
}
const spiral = (arms, lean, by) => many(arms, k => { let p = ''; for (let i = 0; i <= 30; i++) { const a = by + k * 2 * Math.PI / arms + i * 4.4 / 30, r = 9 * Math.exp(i * 4.4 / 30 * .36); p += `${i ? 'L' : 'M'}${(r * Math.cos(a) * 1.25).toFixed(1)} ${(r * Math.sin(a) * lean).toFixed(1)}`; } return p; });
/** The smudges and clouds share a drawing, so size and scatter tell them apart. */
function galaxy(b) {
  const k = Math.max(.6, Math.min(1.15, .55 + (b.width || 0) / 5e4)), from = b.name.length, spot = (i, w, h) => [Math.cos(from + i * 2.4) * w * k, Math.sin(from + i * 2.4) * h * k];
  if (b.shape === 'hole') return [[disc(0, 0, 34), '#ff9d8022'], [disc(0, 0, 27), null, '#ffb27a'], [disc(0, 0, 24), '#ffc58f'], [disc(0, 2, 13), '#0c0918']];
  if (b.shape === 'smudge') return [[disc(0, 0, 44 * k, 33 * k), b.color + '1c'], [disc(0, 0, 31 * k, 23 * k), b.color + '2c'], [disc(0, 0, 16 * k, 12 * k), b.color + '55'], [many(18, i => disc(...spot(i, 4 + i * 1.8, 3 + i * 1.3), 1)), b.color]];
  if (b.shape === 'cloud') return [[disc(-4 * k, 2, 46 * k, 26 * k), b.color + '22'], [disc(6 * k, -2, 30 * k, 14 * k), b.color + '55'], [many(20, i => disc(...spot(i, 6 + i * 1.8, 3 + i), 1.4)), '#ffffff'], [disc(...spot(3, 26, 13), 4) + disc(...spot(8, 24, 12), 3), '#ffa9c8']];
  const home = b.shape === 'home', lean = b.name === 'Andromeda' ? .34 : .62; return [[disc(0, 0, 56, 56 * lean), '#8f9ae033'], ...[-.2, .2, 0].map((by, i) => [spiral(home ? 4 : 2, lean, by), null, i === 2 ? '#f0f4ff' : 'rgba(190,205,255,.45)']), [disc(0, 0, home ? 21 : b.name === 'Andromeda' ? 13 : 6, home ? 8 : b.name === 'Andromeda' ? 7 : 5), '#fff0d2']];
}
export const farFace = b => b.galaxy ? galaxy(b) : star(b);
