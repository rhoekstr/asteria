/* Mountains, deserts and ice, drawn simply. Each one is a line on the map with a width, and becomes a few flat shapes, so that the globe and the view from a satellite can draw them like any other land. */
import { RAD, unit } from './orbit.js';
const COLOR = { ice: '#7a73ab', desert: '#57477a', foot: '#4e4584', lit: '#675e9f', dim: '#3b346a' };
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
/** Steady unevenness, the same on every visit. */
const rough = i => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); };
/** The points along a line with, at each, a way to step aside from it, in degrees. Positive is to the left, looking along the line. */
function spine(line, step) {
  const c = smooth(line, step);
  return c.map((q, i) => { const a = c[Math.max(0, i - 1)], b = c[Math.min(c.length - 1, i + 1)], k = Math.cos(q[1] * RAD), x = (b[0] - a[0]) * k, y = b[1] - a[1], n = Math.hypot(x, y) || 1; return { t: i / (c.length - 1), left: [-y / n, x / n], aside: by => unit(q[1] + x / n * by, q[0] - y / n * by / k) }; });
}
/** A soft patch, round at the ends. */
const patch = ({ line, wide }, color) => { const s = spine(line, 3), w = (t, i) => wide * (.45 + .55 * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 4))) * (.88 + .24 * rough(i)); return { color, points: [...s.map((q, i) => q.aside(w(q.t, i))), ...s.map((q, i) => q.aside(-w(q.t, i + 50))).reverse()] }; };
/** A range: foothills, then a crest that zigzags, light on the side toward the top left of the map and dark on the other. */
function range({ line, wide }) {
  const s = spine(line, Math.max(.8, wide * .9)), few = s.filter((_, i) => i % 2 === 0 || i === s.length - 1), w = t => wide * Math.min(1, .25 + 3 * Math.min(t, 1 - t)), crest = s.map((q, i) => q.aside(wide * (rough(i + wide * 9) - .5) * .7));
  const side = sign => s.map((q, i) => q.aside(sign * w(q.t) * (i % 2 ? 1 : .6) * (.7 + .5 * rough(i * 3 + sign + wide * 7))));
  const mean = s.reduce((n, q) => n - q.left[0] + q.left[1], 0) > 0, [lit, dim] = mean ? [1, -1] : [-1, 1];
  return [{ color: COLOR.foot, points: [...few.map(q => q.aside(w(q.t) * 1.25)), ...few.map(q => q.aside(-w(q.t) * 1.25)).reverse()] }, ...[[dim, COLOR.dim], [lit, COLOR.lit]].map(([sign, color]) => ({ color, points: [...crest, ...side(sign).reverse()] }))];
}
let made = null;
/** Every shape, in the order to draw them. Worked out once. */
export const terrain = info => made ||= [...(info?.desert || []).map(x => patch(x, COLOR.desert)), ...(info?.ice || []).map(x => patch(x, COLOR.ice)), ...(info?.mountains || []).flatMap(range)];
/** Is this outline all in the far south, and so under ice? In tenths of degrees, as in the map file. */
export const frozen = l => l.every((x, i) => i % 2 === 0 || x < -600);
export const ICE = COLOR.ice;
