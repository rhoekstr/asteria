/* What stands on the ground below a satellite: peaks that rise over the edge of Earth, trees, dunes, rivers, and the lights of cities at night. */
import { RAD, RE, TAU, dot } from './orbit.js';
import { cross } from './ride.js';
import { disc, glow } from './draw.js';
import { landscape } from './terrain.js';
const LIT = '#8f86c8', DIM = '#3a336c', SNOW = '#d9d4f2', TREE = '#4f649a', SHADOW = '#333f69', DUNE = '#7d679b', WATER = '#2a2358', WAVE = 'rgba(141,131,207,.42)', HILL = 'rgba(141,131,207,.5)';
const sum = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], scaled = q => { const n = Math.hypot(...q) || 1; return [q[0] / n, q[1] / n, q[2] / n]; };

/** `at` is the seat, `L` the lens, and `spot` puts a point on the ground into the picture. Give back the steps, because some belong behind Earth and some in front of it. */
export function details(v, at, L, spot) {
  const { g, W, H } = v, all = landscape(v.terrain, v.map), limit = RE / at.r, reach = Math.acos(limit);
  const lift = (q, h) => L.to(scaled(q.map((x, i) => x * RE * (1 + h) - at.p[i]))), inView = p => p[2] > -.6 && p[0] > -60 && p[0] < W + 60 && p[1] > -60 && p[1] < H + 60;
  /** Things in reach, the farthest first, each with the way across the picture and the way toward us. */
  const seen = (list, beyond) => { const from = Math.cos(reach + beyond); const out = []; for (const x of list) { const c = dot(x.at, at.up); if (c > from) out.push({ x, c }); } return out.sort((a, b) => a.c - b.c); };
  const shape = (points, color) => { g.fillStyle = color; g.beginPath(); points.forEach(p => g.lineTo(p[0], p[1])); g.fill(); };
  function peak({ at: q, size, high, snow }) {
    const r = size * RAD, side = scaled(cross(q, at.up)), front = scaled(cross(side, q)), toward = dot(front, at.up) > 0 ? 1 : -1, top = lift(q, high * RAD); if (!inView(top)) return;
    const a = lift(sum(q, side, r), 0), b = lift(sum(q, side, -r), 0), [left, right] = a[0] < b[0] ? [a, b] : [b, a], foot = lift(sum(q, front, r * .55 * toward), 0), big = Math.hypot(right[0] - left[0], right[1] - left[1]); if (big < 2.5) return;
    shape([left, top, foot], LIT); shape([foot, top, right], DIM);
    if (snow && big > 16) { const to = (p, k) => [top[0] + (p[0] - top[0]) * k, top[1] + (p[1] - top[1]) * k]; shape([top, to(left, .34), to(foot, .2), to(foot, .34)], SNOW); shape([top, to(foot, .34), to(foot, .2), to(right, .3)], '#8e86ba'); }
  }
  const wide = (q, size) => { const side = scaled(cross(q, at.up)), a = spot(sum(q, side, size * RAD)), b = spot(sum(q, side, -size * RAD)); return [a, b]; };
  const peaks = seen(all.peaks, .09);
  /** A row of small curved strokes, one for each thing in the list. */
  const strokes = (list, color, bend, most) => { g.strokeStyle = color; g.lineWidth = most; g.lineCap = 'round'; g.beginPath(); for (const { x } of seen(list, -.03)) { const p = spot(x.at); if (!inView(p)) continue; const [a, b] = wide(x.at, x.size), n = Math.hypot(a[0] - b[0], a[1] - b[1]); if (n < 6) continue; g.moveTo(a[0], a[1]); g.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + n * bend, b[0], b[1]); } g.stroke(); };
  return {
    /** Waves, and the shine of the Sun on the water where it would bounce up to us. */
    sea(sunward, E) {
      const q = scaled(sum(sunward, at.up, 1)); if (dot(sunward, at.up) > -.1 && dot(q, at.up) > limit) { const p = spot(q); g.save(); g.beginPath(); g.arc(E.x, E.y, E.r, 0, TAU); g.clip(); glow(g, p[0], p[1], 0, Math.min(W, H) * .42, '#b9b2ee', '40'); g.restore(); }
      strokes(all.waves, WAVE, .22, 1.4);
    },
    behind: () => peaks.filter(o => o.c < limit).forEach(o => peak(o.x)),
    /** Low hills, which forests, deserts and ranges then cover. */
    hills: () => strokes(all.hills, HILL, -.4, 1.4),
    front() {
      const w = Math.min(3, Math.max(1, 1.2 * 20 / (at.edge > 60 ? 10 : 24))); g.strokeStyle = WATER; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.beginPath();
      for (const l of all.rivers) { let pen = false; for (const q of l) { if (dot(q, at.up) < limit) { pen = false; continue; } const p = spot(q); pen ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); pen = true; } } g.stroke();
      strokes(all.dunes, DUNE, -.35, 1.8);
      for (const { x } of seen(all.trees, -.03)) { const p = spot(x.at); if (!inView(p)) continue; const [a, b] = wide(x.at, x.size), n = Math.hypot(a[0] - b[0], a[1] - b[1]) / 2; if (n < 1.5) continue; g.fillStyle = SHADOW; g.beginPath(); g.ellipse(p[0], p[1], n * 1.1, n * .5, 0, 0, TAU); g.fill(); g.fillStyle = TREE; g.beginPath(); g.ellipse(p[0], p[1] - n * .35, n * .9, n * .6, 0, 0, TAU); g.fill(); }
      peaks.filter(o => o.c >= limit).forEach(o => peak(o.x));
    },
    /** `dark` points away from the Sun. A city lights up as the night comes over it. */
    lights(dark) {
      for (const q of all.cities) { if (dot(q, at.up) < limit) continue; const a = Math.min(1, (dot(q, dark) + .02) * 6), p = spot(q); if (a <= 0 || !inView(p)) continue; const r = Math.max(1.2, 7 * (1 - Math.hypot(...sum(q, at.up, -1)) / Math.max(.2, reach) * .75)); g.globalAlpha = a; glow(g, p[0], p[1], 0, r * 3, '#ffe6d8', '55'); disc(g, p[0], p[1], r * .38, '#fff3ea'); for (let i = 0; i < 5; i++) disc(g, p[0] + Math.cos(i * 2.4 + q[0] * 9) * r * (.7 + i * .16), p[1] + Math.sin(i * 2.4 + q[0] * 9) * r * .55, r * .14, '#ffe6d8'); }
      g.globalAlpha = 1;
    },
  };
}
