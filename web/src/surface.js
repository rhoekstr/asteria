/* What a planet looks like close up. Each is painted once as a flat map, like an atlas page, then wrapped round a ball that can be seen from any side.
   Cartoons, but the famous things are in their true places. */
import { RAD, TAU, dot, turn } from './orbit.js';

const WIDE = 720, TALL = 360, MOST = 400;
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

const X = lon => (lon + 180) / 360 * WIDE, Y = lat => (90 - lat) / 180 * TALL;
/** Oval marks, given as [east, north, width, height, color, turned] in degrees. One at the edge of the map shows on both sides of it. */
function spots(g, list) { for (const [lon, lat, w, h, color, turned = 0] of list) for (const by of [0, -360, 360]) { if (Math.abs(lon + by) - w > 180) continue; g.fillStyle = color; g.beginPath(); g.ellipse(X(lon + by), Y(lat), w / 720 * WIDE, h / 360 * TALL, turned * RAD, 0, TAU); g.fill(); } }
/** Bands all the way round, as [from north, to south, color], with a gentle wave at the edges. */
function bands(g, list, wave = 1.4) { list.forEach(([a, b, color], n) => { g.fillStyle = color; g.beginPath(); for (let x = 0; x <= WIDE; x += 6) g.lineTo(x, Y(a + wave * Math.sin(x / WIDE * TAU * 5 + n))); for (let x = WIDE; x >= 0; x -= 6) g.lineTo(x, Y(b + wave * Math.sin(x / WIDE * TAU * 4 + n * 2))); g.fill(); }); }
function shapes(g, list, color) { g.fillStyle = color; for (const l of list) { g.beginPath(); for (let i = 0; i < l.length; i += 2) g.lineTo(X(l[i] / 10), Y(l[i + 1] / 10)); g.fill(); } }
function lines(g, list, color, wide) { g.strokeStyle = color; g.lineWidth = wide; g.lineJoin = g.lineCap = 'round'; for (const l of list) { g.beginPath(); l.forEach(([lon, lat]) => g.lineTo(X(lon), Y(lat))); g.stroke(); } }
/** Craters scattered the same way every time. */
function craters(g, many, dark, light, most = 9) { for (let i = 0; i < many; i++) { const r = k => { const x = Math.sin((i + 1) * k) * 43758.5; return x - Math.floor(x); }, lat = Math.asin(r(12.9) * 1.9 - .95) / RAD, h = 2 + r(7.7) ** 3 * most, w = h * 2 / Math.max(.3, Math.cos(lat * RAD)) / 2, lon = r(3.3) * 360 - 180; spots(g, [[lon, lat, w * 1.25, h * 1.25, light], [lon + w * .06, lat - h * .06, w, h, dark]]); } }

const PAINT = {
  Mercury(g) { spots(g, [[-20, 10, 120, 60, '#b8a99e'], [110, -30, 130, 70, '#cdc1b6'], [160, 30, 50, 44, '#d8ccbd']]); craters(g, 90, '#a3958b', '#d6cabf'); for (const [lon, lat] of [[-34, -11], [60, 50], [-120, -40]]) { lines(g, Array.from({ length: 11 }, (_, i) => [[lon, lat], [lon + 26 * Math.cos(i * .571), lat + 17 * Math.sin(i * .571)]]), 'rgba(246,238,228,.45)', 2); spots(g, [[lon, lat, 6, 6, '#fff6ea']]); } },
  Venus(g) { bands(g, [[78, 60, '#f3dca2'], [46, 30, '#f7e4b0'], [20, 4, '#eed494'], [-8, -22, '#f9e9bd'], [-34, -52, '#efd69a'], [-64, -80, '#f5dfa8']], 5); lines(g, [-170, -60, 50, 150].map(x => Array.from({ length: 13 }, (_, i) => [x + Math.abs(i - 6) * 7, (i - 6) * 9])), 'rgba(255,250,230,.55)', 13); },
  Earth(g, map) { shapes(g, map.land, '#8fcf9b'); spots(g, [[15, 23, 62, 17, '#e6d6a0'], [48, 23, 24, 16, '#e6d6a0'], [134, -25, 30, 16, '#dfca98'], [100, 42, 30, 9, '#d5cf9c']]); shapes(g, map.lakes, '#5aa6e8'); g.globalCompositeOperation = 'destination-over'; g.fillStyle = '#4f97e0'; g.fillRect(0, 0, WIDE, TALL); g.globalCompositeOperation = 'source-over';
    bands(g, [[90, 79, '#f6fbff'], [-70, -90, '#f6fbff']], 2); spots(g, [[-42, 73, 28, 18, '#f6fbff']]); spots(g, [[-150, 38, 46, 7, 'rgba(255,255,255,.72)', -8], [-122, 33, 30, 6, 'rgba(255,255,255,.72)', -8], [-35, 48, 44, 7, 'rgba(255,255,255,.72)', 10], [-100, -44, 56, 7, 'rgba(255,255,255,.72)', 6], [20, -48, 60, 7, 'rgba(255,255,255,.72)', -5], [120, -52, 54, 6, 'rgba(255,255,255,.72)', 5], [75, 2, 34, 6, 'rgba(255,255,255,.65)', 8], [160, 8, 48, 6, 'rgba(255,255,255,.65)', -6], [-20, 6, 36, 5, 'rgba(255,255,255,.65)', 4], [150, 46, 34, 6, 'rgba(255,255,255,.7)', -10]]); },
  Mars(g) { spots(g, [[70, 8, 26, 34, '#a9513f', 12], [20, -8, 70, 14, '#b75d48'], [-20, -14, 40, 16, '#b75d48'], [-80, -28, 60, 14, '#b9604b'], [150, -30, 100, 20, '#b35944'], [-30, 46, 50, 22, '#b9604b'], [100, 45, 50, 14, '#c66e55'], [70, -42, 44, 22, '#ffc09f']]); craters(g, 34, 'rgba(160,74,56,.5)', 'rgba(255,190,160,.4)', 5);
    lines(g, [[[-100, -7], [-86, -8], [-72, -11], [-60, -13], [-46, -13], [-36, -9]]], '#7d3427', 6); for (const [lon, lat, r] of [[-134, 18, 13], [-112, 11, 7], [-113, 1, 7], [-120, -9, 7]]) spots(g, [[lon, lat, r, r, '#ffc3a3'], [lon, lat, r * .4, r * .4, '#a9513f']]); bands(g, [[90, 80, '#fff7f0'], [-83, -90, '#fff7f0']], 1.6); },
  Jupiter(g) { bands(g, [[90, 66, '#b89a86'], [56, 46, '#d8ae8a'], [38, 32, '#cf9c78'], [19, 7, '#b8785a'], [-7, -20, '#bd8062'], [-32, -36, '#d0a07c'], [-46, -54, '#d5ab88'], [-66, -90, '#b0927f']]); bands(g, [[14, 12, '#d79f7c'], [-12, -14, '#dba582']], 2.4); spots(g, [[-60, -22, 40, 22, '#f7dcbc'], [-60, -22, 30, 16, '#d9694f'], [-60, -22, 18, 8, '#e88a6c'], [40, -33, 9, 6, '#fff3e2'], [62, -33, 9, 6, '#fff3e2'], [84, -33, 9, 6, '#fff3e2'], [106, -33, 9, 6, '#fff3e2'], [10, 15, 14, 4, '#8f5842'], [130, 15, 18, 4, '#8f5842']]); },
  Saturn(g) { bands(g, [[90, 74, '#c9b98c'], [62, 52, '#dcc990'], [42, 34, '#f4e7bd'], [22, 10, '#d9c288'], [4, -6, '#f8eecb'], [-14, -26, '#dcc68c'], [-44, -56, '#d6c28a'], [-72, -90, '#c6b588']], .8); },
  Uranus(g) { bands(g, [[90, 48, '#c6f0f2'], [20, 4, '#9bdbe2'], [-40, -90, '#93d3dc']], .5); spots(g, [[30, 32, 18, 4, 'rgba(255,255,255,.7)'], [-110, 26, 14, 3, 'rgba(255,255,255,.6)']]); },
  Neptune(g) { bands(g, [[90, 62, '#7f97f2'], [40, 28, '#a6bbff'], [10, -8, '#839bf5'], [-30, -40, '#a3b8ff'], [-58, -90, '#768eec']], 1.8); spots(g, [[-30, -20, 32, 14, '#5c74d6'], [-30, -28, 26, 4, '#eef3ff'], [70, 28, 34, 3, '#eef3ff'], [100, 22, 24, 3, '#eef3ff'], [150, -44, 26, 3, '#eef3ff']]); },
  Pluto(g) { spots(g, [[-20, 70, 360, 40, '#d9b48f'], [100, -8, 110, 26, '#7a4a3c'], [-140, -10, 60, 22, '#7a4a3c'], [40, -14, 60, 20, '#8a5747']]); craters(g, 40, 'rgba(150,110,88,.55)', 'rgba(250,232,212,.4)', 5); g.fillStyle = '#fff3e4'; g.beginPath(); const x = X(178) - 60, y = Y(16); g.moveTo(x, y + 62); g.bezierCurveTo(x - 74, y + 14, x - 52, y - 38, x - 8, y - 18); g.bezierCurveTo(x + 34, y - 44, x + 70, y + 4, x, y + 62); g.fill(); },
  Sun(g) { craters(g, 150, '#ffeec2', '#fffbe9', 12); spots(g, [[-40, 18, 10, 5, '#e8b87a'], [-28, 16, 6, 3, '#e8b87a'], [80, -14, 9, 5, '#e8b87a'], [150, 22, 7, 4, '#e8b87a']]); },
};
export const painted = name => name in PAINT;

const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const maps = new Map(); let stage = null, last = '';
function atlas(b, map) {
  if (!maps.has(b.name)) { const c = canvas(WIDE, TALL), g = c.getContext('2d'); g.fillStyle = b.color; if (b.name !== 'Earth') g.fillRect(0, 0, WIDE, TALL); PAINT[b.name](g, map); maps.set(b.name, new Uint32Array(g.getImageData(0, 0, WIDE, TALL).data.buffer)); }
  return maps.get(b.name);
}
/** Which row of the map each height on the ball falls in, worked out once. */
const ROW = Int32Array.from({ length: 2049 }, (_, i) => Math.min(TALL - 1, Math.floor((90 - Math.asin(i / 1024 - 1) / RAD) / 180 * TALL)) * WIDE);
/** Draw it at x, y. `look` turns a direction in space into one on the screen, `spin` is how far round it has turned, in radians, and `light` is the way to the Sun on the screen, if it has a dark side. */
export function globe(g, b, map, look, spin, light, x, y, r, dpr) {
  const N = Math.min(MOST, Math.ceil(r * 2 * dpr)), [u, w, n] = frame(b.name).map(look), key = [b.name, N, spin.toFixed(3), ...u.concat(n, light || []).map(q => q.toFixed(3))].join();
  stage ||= { c: canvas(MOST, MOST) }; const s = stage.c.getContext('2d');
  if (key !== last) {                                                        // nothing has moved, so the last one still stands
    last = key; const from = atlas(b, map), img = s.createImageData(N, N), out = new Uint32Array(img.data.buffer), k = WIDE / TAU, h = N / 2;
    for (let j = 0; j < N; j++) { const py = (h - j - .5) / h; for (let i = 0; i < N; i++) {
      const px = (i + .5 - h) / h, q = px * px + py * py, pz = q < 1 ? Math.sqrt(1 - q) : 0, up = (px * n[0] + py * n[1] + pz * n[2]) / (q > 1 ? Math.sqrt(q) : 1);
      const lon = Math.atan2(px * w[0] + py * w[1] + pz * w[2], px * u[0] + py * u[1] + pz * u[2]) - spin; let a = Math.floor(lon * k + WIDE / 2) % WIDE; if (a < 0) a += WIDE; const c = from[ROW[Math.round((up + 1) * 1024)] + a];
      let t = light ? Math.max(0, Math.min(1, (px * light[0] + py * light[1] + pz * light[2] + .12) / .34)) : 1; t = .36 + .64 * t * t * (3 - 2 * t);   // night is dusk-colored, not black, so that nothing is lost
      out[j * N + i] = t > .999 ? c : 255 << 24 | (c >> 16 & 255) * t + 54 * (1 - t) << 16 | (c >> 8 & 255) * t + 22 * (1 - t) << 8 | (c & 255) * t + 27 * (1 - t);
    } }
    s.clearRect(0, 0, MOST, MOST); s.putImageData(img, 0, 0);
  }
  g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip(); g.drawImage(stage.c, 0, 0, N, N, x - r - .5, y - r - .5, r * 2 + 1, r * 2 + 1); g.restore();
}
/** The side worth seeing first, in degrees east: a canyon, a red spot, a heart. */
const BEST = { Mercury: -34, Venus: -40, Mars: -88, Jupiter: -60, Neptune: -30, Pluto: 172, Sun: -30 };
/** How far round it has turned. Earth is right for this moment. The rest start with their best side to `eye`, the way to the viewer. When time plays, all turn slowly enough to watch: once in `days`. */
export function spun(name, d, now, days, eye) {
  const [u, w] = frame(name), start = name === 'Earth' ? turn(now) : Math.atan2(dot(eye, w), dot(eye, u)) - (BEST[name] || 0) * RAD; return (start + (d - now) / days * TAU) % TAU;
}
