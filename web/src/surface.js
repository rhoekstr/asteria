/* What a world looks like close up: its painted map from worlds.js, wrapped round a ball that can be seen from any side. */
import { RAD, TAU, dot, turn } from './orbit.js';
import { TALL, WIDE } from './brush.js';
import { PAINT } from './worlds.js';

/** How many points across a ball is worked out at, at most: beside its moons, and on a visit, when it is `fine`. */
const MOST = 400, FINE = 640;
/** Which way each north pole points: right ascension and declination, from the International Astronomical Union. */
const NORTH = { Sun: [286.13, 63.87], Mercury: [281.01, 61.41], Venus: [272.76, 67.16], Earth: [0, 90], Mars: [317.68, 52.89], Jupiter: [268.06, 64.5], Saturn: [40.59, 83.54], Uranus: [257.31, -15.18], Neptune: [299.36, 43.46], Pluto: [132.99, -6.16] };
const axes = new Map();
/** Three directions fixed to the planet's equator: two in it, and north. In the same frame as the orbits. */
export function frame(name) {
  if (axes.has(name)) return axes.get(name); const [ra, dec] = (NORTH[name] || NORTH.Earth).map(x => x * RAD), c = Math.cos(23.43928 * RAD), s = Math.sin(23.43928 * RAD);
  const tip = ([x, y, z]) => [x, y * c + z * s, z * c - y * s], n = tip([Math.cos(dec) * Math.cos(ra), Math.cos(dec) * Math.sin(ra), Math.sin(dec)]);
  const u = name === 'Earth' ? [1, 0, 0] : tip([-Math.sin(ra), Math.cos(ra), 0]), w = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
  const f = [u, w, n]; axes.set(name, f); return f;
}

/** Is there a map of it? */
export const painted = name => name in PAINT;

const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const maps = new Map(); let stage = null, last = '';
/** The painted map as colors, twice as sharp for a visit. */
function atlas({ name, color }, map, sharp) {
  const key = name + sharp; if (!maps.has(key)) { const c = canvas(WIDE * sharp, TALL * sharp), g = c.getContext('2d'); g.scale(sharp, sharp); g.fillStyle = color; if (name !== 'Earth') g.fillRect(0, 0, WIDE, TALL); PAINT[name](g, map); maps.set(key, new Uint32Array(g.getImageData(0, 0, c.width, c.height).data.buffer)); }
  return maps.get(key);
}
/** Which row of the map each height on the ball falls in, worked out once. The steps are small, because near a pole a little height is a long way. */
const STEPS = 32768, rows = sharp => Int32Array.from({ length: STEPS * 2 + 1 }, (_, i) => Math.min(TALL * sharp - 1, Math.floor((90 - Math.asin(i / STEPS - 1) / RAD) / 180 * TALL * sharp)) * WIDE * sharp), ROWS = {};
/** Draw it at x, y. `axes` are the three directions of its frame as they lie on the screen, `spin` is how far round it has turned, in radians, and `light` is the way to the Sun on the screen, if it has a dark side. */
export function globe(g, b, map, axes, spin, light, x, y, r, dpr, fine = false) {
  const N = Math.min(fine ? FINE : MOST, Math.ceil(r * 2 * (fine ? Math.max(1.5, dpr) : dpr))), [u, w, n] = axes, sharp = fine ? 2 : 1, wide = WIDE * sharp, key = [b.name, N, spin.toFixed(3), sharp, ...u.concat(n, light || []).map(q => q.toFixed(3))].join();
  stage ||= { c: canvas(FINE, FINE) }; const s = stage.c.getContext('2d');
  if (key !== last) {                                                        // nothing has moved, so the last one still stands
    last = key; const from = atlas(b, map, sharp), row = ROWS[sharp] ||= rows(sharp), img = s.createImageData(N, N), out = new Uint32Array(img.data.buffer), k = wide / TAU, h = N / 2;
    for (let j = 0; j < N; j++) { const py = (h - j - .5) / h; for (let i = 0; i < N; i++) {
      const px = (i + .5 - h) / h, q = px * px + py * py, pz = q < 1 ? Math.sqrt(1 - q) : 0, up = (px * n[0] + py * n[1] + pz * n[2]) / (q > 1 ? Math.sqrt(q) : 1);
      const lon = Math.atan2(px * w[0] + py * w[1] + pz * w[2], px * u[0] + py * u[1] + pz * u[2]) - spin; let a = Math.floor(lon * k + wide / 2) % wide; if (a < 0) a += wide; const c = from[row[Math.round((up + 1) * STEPS)] + a];
      let t = light ? Math.max(0, Math.min(1, (px * light[0] + py * light[1] + pz * light[2] + .12) / .34)) : 1; t = .36 + .64 * t * t * (3 - 2 * t);   // night is dusk-colored, not black, so that nothing is lost
      out[j * N + i] = t > .999 ? c : 255 << 24 | (c >> 16 & 255) * t + 54 * (1 - t) << 16 | (c >> 8 & 255) * t + 22 * (1 - t) << 8 | (c & 255) * t + 27 * (1 - t);
    } }
    s.clearRect(0, 0, FINE, FINE); s.putImageData(img, 0, 0);
  }
  g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip(); g.drawImage(stage.c, 0, 0, N, N, x - r - .5, y - r - .5, r * 2 + 1, r * 2 + 1); g.restore();
}
/** The side worth seeing first, in degrees east: a canyon, a red spot, a heart. */
const BEST = { Mercury: -34, Venus: -40, Mars: -88, Jupiter: -60, Neptune: -30, Pluto: 172, Sun: -30 };
/** How far round it has turned. Earth is right for this moment. The rest start with their best side to `eye`, the way to the viewer. When time plays, all turn slowly enough to watch: once in `days`. */
export function spun(name, d, now, days, eye) {
  const [u, w] = frame(name), start = name === 'Earth' ? turn(now) : Math.atan2(dot(eye, w), dot(eye, u)) - (BEST[name] || 0) * RAD; return (start + (d - now) / days * TAU) % TAU;
}
/** Where a place on it comes out on the screen, as a direction from its middle. The third number is positive on the side that faces the viewer. */
export function placeOn([u, w, n], spin, lat, lon) { const a = lon * RAD + spin, c = Math.cos(lat * RAD), x = c * Math.cos(a), y = c * Math.sin(a), z = Math.sin(lat * RAD); return [0, 1, 2].map(i => u[i] * x + w[i] * y + n[i] * z); }
