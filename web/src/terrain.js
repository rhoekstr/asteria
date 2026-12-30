/* The land and the sea floor, drawn simply. Each forest, desert or mountain range is a line on the map with a width. From afar it becomes a few flat shapes. From close by it is filled with single peaks, trees and dunes. */
import { RAD, unit } from './orbit.js';
const COLOR = { ice: '#7a73ab', desert: '#584a7e', forest: '#3d4a78', floor: '#2d275c', crest: '#393170', foot: '#4e4584', lit: '#675e9f', low: '#594f91', dim: '#3b346a' };
/** Points along a line, with a curve through its corners. About one for every `step` degrees. */
function smooth(line, step) {
  const p = []; for (let i = 0; i < line.length; i += 2) p.push([line[i], line[i + 1]]);
  const out = [];
  for (let i = 0; i + 1 < p.length; i++) {
    const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c, n = Math.max(2, Math.ceil(Math.hypot((c[0] - b[0]) * Math.cos(b[1] * RAD), c[1] - b[1]) / step));
    for (let k = 0; k < n; k++) { const t = k / n; out.push([0, 1].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - e[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + e[j]) * t * t * t))); }
  }
  return [...out, p.at(-1)];
}
/** Steady unevenness from 0 to 1, the same on every visit. */
const rough = i => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); };
/** The points along a line with, at each, a way to step aside from it, in degrees. Positive is to the left, looking along the line. */
function spine(line, step) {
  const c = smooth(line, step);
  return c.map((q, i) => { const a = c[Math.max(0, i - 1)], b = c[Math.min(c.length - 1, i + 1)], k = Math.cos(q[1] * RAD), x = (b[0] - a[0]) * k, y = b[1] - a[1], n = Math.hypot(x, y) || 1; return { t: i / (c.length - 1), left: [-y / n, x / n], aside: by => unit(q[1] + x / n * by, q[0] - y / n * by / k) }; });
}
/** How wide a patch is along its way: full in the middle, round at the ends. */
const swell = t => .1 + .9 * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 4)), taper = t => Math.min(1, .25 + 3 * Math.min(t, 1 - t));
const patch = ({ line, wide }, color, step = 3) => { const s = spine(line, step), wave = i => { const k = Math.floor(i), f = i - k, e = f * f * (3 - 2 * f); return rough(k) * (1 - e) + rough(k + 1) * e; }, w = (t, i) => wide * swell(t) * (.86 + .28 * wave(i * step / 3)); return { color, points: [...s.map((q, i) => q.aside(w(q.t, i))), ...s.map((q, i) => q.aside(-w(q.t, i + 50))).reverse()] }; };
const foot = ({ line, wide }, color, more = 1.25) => { const s = spine(line, Math.max(.8, wide * 1.6)); return { color, points: [...s.map(q => q.aside(wide * taper(q.t) * more)), ...s.map(q => q.aside(-wide * taper(q.t) * more)).reverse()] }; };
/** A range from afar: foothills, then an uneven crest, light on the side toward the top left of the map and dark on the other. */
function range(x) {
  const { line, wide, low } = x, s = spine(line, Math.max(.8, wide * .9)), crest = s.map((q, i) => q.aside(wide * (rough(i + wide * 9) - .5) * .7));
  const side = sign => s.map((q, i) => q.aside(sign * wide * taper(q.t) * (i % 2 ? 1 : .6) * (.7 + .5 * rough(i * 3 + sign + wide * 7))));
  const [lit, dim] = s.reduce((n, q) => n - q.left[0] + q.left[1], 0) > 0 ? [1, -1] : [-1, 1];
  return [foot(x, COLOR.foot), ...[[dim, COLOR.dim], [lit, low ? COLOR.low : COLOR.lit]].map(([sign, color]) => ({ color, points: [...crest, ...side(sign).reverse()] }))];
}
const each = (list, f) => (list || []).flatMap(f), patches = (info, step) => [...each(info?.forest, x => patch(x, COLOR.forest, step)), ...each(info?.desert, x => patch(x, COLOR.desert, step)), ...each(info?.ice, x => patch(x, COLOR.ice, step))];
let far = null, near = null;
/** Every shape as it looks from afar, in the order to draw them. Worked out once. */
export const terrain = info => !info ? [] : far ||= [...patches(info), ...each(info?.mountains, range)];

/** Single things spread over a patch, every `gap` degrees or so. `wide` and `size` are in degrees on the ground. */
function scatter({ line, wide }, gap, shape, make) {
  return spine(line, gap).flatMap((q, i) => { const w = wide * shape(q.t), n = Math.max(1, Math.round(w * 2 / gap)); return Array.from({ length: n }, (_, k) => { const id = i * 31 + k * 7 + line[0], by = ((k + .5 + (rough(id) - .5) * .8) / n * 2 - 1) * w; return make(q.aside(by), Math.abs(by / wide), rough(id + 3)); }); });
}
/** Is a place inside this outline? Both in tenths of degrees, as in the map file. */
export function inside(l, lon, lat) { let yes = false; for (let i = 0, j = l.length - 2; i < l.length; j = i, i += 2) if ((l[i + 1] > lat) !== (l[j + 1] > lat) && lon < (l[j] - l[i]) * (lat - l[i + 1]) / (l[j + 1] - l[i + 1]) + l[i]) yes = !yes; return yes; }
/** Places for small waves and low hills, so that even an empty sea or a plain can be seen to go by. */
function plain(map) {
  const waves = [], hills = [], land = (map?.land || []).map(l => { let w = 1e9, e = -1e9, s = 1e9, n = -1e9; for (let i = 0; i < l.length; i += 2) { w = Math.min(w, l[i]); e = Math.max(e, l[i]); s = Math.min(s, l[i + 1]); n = Math.max(n, l[i + 1]); } return { l, w, e, s, n }; });
  for (let lat = -76; lat < 80; lat += 2.6) for (let lon = -180, step = 2.6 / Math.cos(lat * RAD); lon < 180; lon += step) { const id = lat * 7 + lon, x = ((lon + rough(id) * step * .8 + 180) % 360 - 180) * 10, y = (lat + rough(id + 5) * 2) * 10; const on = land.some(b => x > b.w && x < b.e && y > b.s && y < b.n && inside(b.l, x, y)); (on ? hills : waves).push({ at: unit(y / 10, x / 10), size: (on ? .16 : .22) + .18 * rough(id + 9) }); }
  return { waves, hills };
}
/** Everything as it looks from close by, worked out the first time someone rides along. Peaks are tallest along the middle of a range. */
export const landscape = (info, map) => near && near.of === info ? near : near = {
  of: info,
  floor: each(info?.seafloor, x => [foot(x, COLOR.floor, 1.6), foot(x, COLOR.crest, .45)]), patches: [...patches(info, .8), ...each(info?.mountains, x => foot(x, COLOR.foot))],
  peaks: each(info?.mountains, x => scatter(x, Math.max(.55, x.wide * .5), taper, (at, out, r) => { const size = (.34 + x.wide * .16) * (1.15 - .6 * out) * (.75 + .5 * r); return { at, size, high: size * (x.low ? .3 : .52), snow: !x.low && out < .6 }; })),
  trees: each(info?.forest, x => scatter(x, 1.05, swell, (at, _, r) => ({ at, size: .16 + .14 * r }))),
  dunes: each(info?.desert, x => scatter(x, 1, t => swell(t) * .85, (at, _, r) => ({ at, size: .2 + .16 * r }))),
  rivers: each(info?.rivers, x => [smooth(x.line, .8).map(([lon, lat], i, l) => unit(lat + (i && i < l.length - 1 ? (rough(i + x.line[0]) - .5) * .25 : 0), lon))]),
  ...plain(map),
  cities: Array.from({ length: (info?.cities?.length || 0) / 2 }, (_, i) => unit(info.cities[i * 2 + 1], info.cities[i * 2])),
};
/** Is this outline all in the far south, and so under ice? In tenths of degrees, as in the map file. */
export const frozen = l => l.every((x, i) => i % 2 === 0 || x < -600);
export const ICE = COLOR.ice;
