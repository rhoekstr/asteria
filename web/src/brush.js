/* Brushes for painting a world as a flat map, like an atlas page: 720 wide and 360 tall, with 0 degrees east in the middle and north at the top.
   Places are given in degrees, east and north. */
import { RAD, TAU } from './orbit.js';

export const WIDE = 720, TALL = 360;
export const X = lon => (lon + 180) / 360 * WIDE, Y = lat => (90 - lat) / 180 * TALL;
/** Oval marks, given as [east, north, width, height, color, turned] in degrees. One at the edge of the map shows on both sides of it. */
export function spots(g, list) { for (const [lon, lat, w, h, color, turned = 0] of list) for (const by of [0, -360, 360]) { if (Math.abs(lon + by) - w > 180) continue; g.fillStyle = color; g.beginPath(); g.ellipse(X(lon + by), Y(lat), w / 720 * WIDE, h / 360 * TALL, turned * RAD, 0, TAU); g.fill(); } }
/** Bands all the way round, as [from north, to south, color], with a gentle wave at the edges. One that ends at a pole covers it. */
export function bands(g, list, wave = 1.4) { list.forEach(([a, b, color], n) => { g.fillStyle = color; g.beginPath(); for (let x = 0; x <= WIDE; x += 6) g.lineTo(x, Y(a > 89 ? 91 : a + wave * Math.sin(x / WIDE * TAU * 5 + n))); for (let x = WIDE; x >= 0; x -= 6) g.lineTo(x, Y(b < -89 ? -91 : b + wave * Math.sin(x / WIDE * TAU * 4 + n * 2))); g.fill(); }); }
export function shapes(g, list, color) { g.fillStyle = color; for (const l of list) { g.beginPath(); for (let i = 0; i < l.length; i += 2) g.lineTo(X(l[i] / 10), Y(l[i + 1] / 10)); g.fill(); } }
export function lines(g, list, color, wide) { g.strokeStyle = color; g.lineWidth = wide; g.lineJoin = g.lineCap = 'round'; for (const l of list) { g.beginPath(); l.forEach(([lon, lat]) => g.lineTo(X(lon), Y(lat))); g.stroke(); } }
/** Craters scattered the same way every time. */
export function craters(g, many, dark, light, most = 9) { for (let i = 0; i < many; i++) { const r = k => { const x = Math.sin((i + 1) * k) * 43758.5; return x - Math.floor(x); }, lat = Math.asin(r(12.9) * 1.9 - .95) / RAD, h = 2 + r(7.7) ** 3 * most, w = h * 2 / Math.max(.3, Math.cos(lat * RAD)) / 2, lon = r(3.3) * 360 - 180; spots(g, [[lon, lat, w * 1.25, h * 1.25, light], [lon + w * .06, lat - h * .06, w, h, dark]]); } }
/** Bright streaks thrown out from a young crater. `far` is how far they reach, in degrees. */
export function rays(g, lon, lat, many, far, color, wide = 2) { const k = 1 / Math.max(.3, Math.cos(lat * RAD)); lines(g, Array.from({ length: many }, (_, i) => { const a = i / many * TAU + .3, r = far * (.7 + .3 * Math.sin(i * 2.4)); return [[lon, lat], [lon + r * k * Math.cos(a), Math.max(-89, Math.min(89, lat + r * Math.sin(a)))]]; }), color, wide); }
