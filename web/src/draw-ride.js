/* The view from a satellite. Directions are drawn so that circles stay circles, which keeps the edge of Earth round however wide the view is. */
import { RAD, TAU, RE, dot, sun, toGround, unit } from './orbit.js';
import { from, outward, seat } from './ride.js';
import { num } from './words.js';
import { colorOf } from './browse.js';
import { chosenOne, INK, SOFT, GOLD, disc, ring, say, room, ground, outline, put } from './draw.js';
import { details } from './draw-ground.js';
import { ICE, inside, landscape, terrain } from './terrain.js';
const SEA = '#241e4a', LAND = '#463e7a', SHALLOW = '#3f3a80', EDGE = '#8d83cf'; export const HALF = 50;       // half the narrow side of the picture, in degrees
/** Lines every 10 degrees, so that the ground can be seen to move even over open sea. */
const GRID = [], along = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i));
for (let lat = -80; lat <= 80; lat += 10) GRID.push(along(90, i => unit(lat, i * 4)));
for (let lon = 0; lon < 360; lon += 10) GRID.push(along(40, i => unit(i * 4 - 80, lon)));
const mix = (...parts) => [0, 1, 2].map(i => parts.reduce((n, [a, k]) => n + a[i] * k, 0));

/** `flat` keeps the horizon a straight line however far up the view tilts, by sliding the picture instead of leaning it. That suits someone who stands on the ground.
    Turns a direction from the seat into a point on the canvas. The third number is how far in front it is, 1 to -1. */
export function lens(v, at, { yaw, pitch, zoom, flat }) {
  const y = yaw * RAD, p = flat ? 0 : pitch * RAD, { H, Y: mid } = room(v), X = v.W / 2, k = Math.min(v.W, H) / 2 / Math.tan(HALF * RAD / 2) * zoom, Y = mid + (flat ? k * Math.tan(pitch * RAD / 2) : 0);
  const right = mix([at.right, Math.cos(y)], [at.ahead, -Math.sin(y)]), front = mix([at.ahead, Math.cos(y) * Math.cos(p)], [at.right, Math.sin(y) * Math.cos(p)], [at.up, Math.sin(p)]);
  const up = mix([at.ahead, -Math.cos(y) * Math.sin(p)], [at.right, -Math.sin(y) * Math.sin(p)], [at.up, Math.cos(p)]);
  return { X, Y, k, front, right, up, to: q => { const z = dot(q, front), m = k / (1 + Math.max(z, -.9999)); return [X + dot(q, right) * m, Y - dot(q, up) * m, z]; } };
}
/** Everything the picture needs to draw Earth: a function from a point on the ground to the canvas, with points beyond the edge moved onto it. */
function globeBelow(at, L) {
  const c = Math.cos(at.edge * RAD), s = Math.sin(at.edge * RAD), limit = RE / at.r;
  const down = [-dot(at.up, L.right), dot(at.up, L.up)], n = Math.hypot(...down) || 1, off = Math.acos(Math.max(-1, Math.min(1, -dot(at.up, L.front))));
  const a = L.k * Math.tan((off - at.edge * RAD) / 2), b = L.k * Math.tan(Math.min(3.1, off + at.edge * RAD) / 2), mid = (a + b) / 2;
  return {
    x: L.X + down[0] / n * mid, y: L.Y + down[1] / n * mid, r: (b - a) / 2,
    /** A point on the edge of Earth, by its angle around straight down. `angle` gives that angle for a point beyond the edge. */
    rim: a => L.to(at.up.map((x, i) => (at.ahead[i] * Math.cos(a) + at.right[i] * Math.sin(a)) * s - x * c)),
    angle: q => Math.atan2(dot(q, at.right), dot(q, at.ahead)),
    spot(q) {
      const h = dot(q, at.up); if (h >= limit) { const w = q.map((x, i) => x * RE - at.p[i]), m = Math.hypot(...w); return [...L.to(w.map(x => x / m)), true]; }
      const side = q.map((x, i) => x - at.up[i] * h), m = Math.hypot(...side) || 1; return [...L.to(side.map((x, i) => x / m * s - at.up[i] * c)), false];
    },
  };
}
/** Shallow water along the coasts, as two soft bands. */
function shore(g, land, E, at) {
  g.lineJoin = g.lineCap = 'round'; g.strokeStyle = SHALLOW; g.beginPath(); const limit = RE / at.r;
  for (const l of land) { let pen = false; for (const q of l) { if (dot(q, at.up) < limit) { pen = false; continue; } const p = E.spot(q); pen ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); pen = true; } }
  for (const [wide, alpha] of [[26, .3], [12, .45]]) { g.globalAlpha = alpha; g.lineWidth = wide; g.stroke(); } g.globalAlpha = 1;
}
function earth(v, at, L, E, d) {
  const { g } = v, shapes = ground(v.map), how = { spot: q => { const p = E.spot(q); return [p[0], p[1], p[3]]; }, angle: q => -E.angle(q), rim: a => E.rim(-a), up: at.up, reach: Math.acos(RE / at.r), whole: () => { g.moveTo(E.x + E.r, E.y); g.arc(E.x, E.y, E.r, 0, TAU); } };
  const close = at.edge > 45 && details(v, at, L, E.spot), all = close && landscape(v.terrain, v.map); if (close) close.behind();      // from high up there is nothing small to see
  for (const [wide, alpha] of [[14, .07], [7, .12], [2, .5]]) { g.strokeStyle = EDGE; g.globalAlpha = alpha; g.lineWidth = wide; g.beginPath(); g.arc(E.x, E.y, E.r + wide / 2, 0, TAU); g.stroke(); } g.globalAlpha = 1;
  disc(g, E.x, E.y, E.r, SEA);
  const lon = Math.atan2(at.up[1], at.up[0]) / RAD * 10, lat = Math.asin(at.up[2]) / RAD * 10;
  if (close) { for (const x of all.floor) outline(g, x.points, 0, x.color, how); close.sea(toGround(sun(d), at.G), E); shore(g, shapes.land, E, at); }
  shapes.land.forEach((l, i) => { const color = shapes.cold[i] ? ICE : LAND; if (!outline(g, l, shapes.ways[i], color, how) && inside(v.map.land[i], lon, lat)) disc(g, E.x, E.y, E.r, color); });   // far inland no coast is in view, and it is land all round
  if (close) close.hills(); for (const x of close ? all.patches : terrain(v.terrain)) outline(g, x.points, 0, x.color, how); for (const l of shapes.lakes) outline(g, l, 0, SEA, how); if (close) close.front();
  g.strokeStyle = 'rgba(141,131,207,.2)'; g.lineWidth = 1; g.beginPath();
  for (const l of GRID) { let pen = false; for (const q of l) { if (dot(q, at.up) < RE / at.r) { pen = false; continue; } const p = E.spot(q); pen ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); pen = true; } } g.stroke();
  // Night: the half of Earth facing away from the Sun, in eight soft steps
  const dark = toGround(sun(d), at.G).map(x => -x), k = dot(dark, at.up), across = at.up.map((x, i) => x - dark[i] * k), n = Math.hypot(...across) || 1;
  for (let step = 0; step < 8; step++) {
    const t = step * 2 * RAD, pole = dark.map((x, i) => x * Math.cos(t) - across[i] / n * Math.sin(t)), one = across.map((x, i) => x / n * Math.cos(t) + dark[i] * Math.sin(t));
    const two = [pole[1] * one[2] - pole[2] * one[1], pole[2] * one[0] - pole[0] * one[2], pole[0] * one[1] - pole[1] * one[0]];
    g.fillStyle = 'rgba(14,10,32,.062)'; g.beginPath(); if (dot(pole, at.up) < 0) { g.arc(E.x, E.y, E.r, 0, TAU); g.closePath(); }
    let last = null;                                                          // the angle of the point before, if that was beyond the edge too
    for (let i = 0; i <= 120; i++) {
      const a = i / 120 * TAU, q = one.map((x, j) => x * Math.cos(a) + two[j] * Math.sin(a)), p = E.spot(q), now = p[3] ? null : E.angle(q);
      if (last !== null && now !== null) { const by = ((now - last) % TAU + TAU * 1.5) % TAU - TAU / 2, n = Math.ceil(Math.abs(by) / .05); for (let k = 1; k < n; k++) { const e = E.rim(last + by * k / n); g.lineTo(e[0], e[1]); } }   // follow the edge, never cut across
      i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); last = now;
    }
    g.fill('evenodd');
  }
  if (close) close.lights(dark);
}
const onCanvas = (v, p) => p[2] > -.6 && p[0] > -20 && p[0] < v.W + 20 && p[1] > -20 && p[1] < v.H + 20;

/** `small` leaves out cities and directions, for the little window on a card. */
export function ride(v, { d, at, eye, near, sel, place, cities, bodies, small }) {
  const { g } = v, L = lens(v, at, eye), E = globeBelow(at, L); earth(v, at, L, E, d);
  for (const c of small ? [] : [place, ...cities]) {
    const home = c === place, p = E.spot(c.u); if (!p[3] || !onCanvas(v, p) || !home && (c.name === place.name || Math.hypot(p[0] - E.x, p[1] - E.y) > E.r - 8)) continue;
    if (home) { ring(g, p[0], p[1], 6); say(v, place.mine ? 'You' : place.name, p[0], p[1], 8, GOLD, 0); } else { g.fillStyle = SOFT; g.fillRect(p[0] - 1.5, p[1] - 1.5, 3, 3); say(v, c.name, p[0], p[1], 2, SOFT, 5); }
  }
  for (const b of bodies) { if (dot(b.dir, at.up) < -Math.cos(at.edge * RAD)) continue; const p = L.to(b.dir); if (!onCanvas(v, p)) continue; disc(g, p[0], p[1], b.name === 'Sun' ? 13 : 8, b.color); say(v, b.name, p[0], p[1], 13, SOFT, 3); }
  if (!small) [['Ahead', 0], ['Right', 90], ['Behind', 180], ['Left', 270]].forEach(([name, yaw]) => {
    const a = yaw * RAD, p = L.to(at.ahead.map((x, i) => x * Math.cos(a) + at.right[i] * Math.sin(a))); if (!onCanvas(v, p)) return;
    g.strokeStyle = SOFT; g.lineWidth = 1.5; g.beginPath(); g.moveTo(p[0] - 5, p[1]); g.lineTo(p[0] + 5, p[1]); g.moveTo(p[0], p[1] - 5); g.lineTo(p[0], p[1] + 5); g.stroke(); say(v, name, p[0], p[1], 6, INK, 1);
  });
  const was = seat(at.s, d - 12 / 86400);
  let named = 0; near.forEach(s => {
    const f = from(at, s); if (f.blocked) return; const p = L.to(f.dir); if (!onCanvas(v, p)) return;
    const on = s === sel, r = on ? 5 : 2 + 4 * Math.exp(-f.miles / 350), color = on ? GOLD : colorOf(s), b = L.to(outward(at, from(was, s).seen));
    if (Math.hypot(b[0] - p[0], b[1] - p[1]) < 200) { g.strokeStyle = color; g.globalAlpha = .45; g.lineWidth = r * .8; g.lineCap = 'round'; g.beginPath(); g.moveTo(b[0], b[1]); g.lineTo(p[0], p[1]); g.stroke(); g.globalAlpha = 1; }   // where it was 12 seconds ago, seen from the same seat
    let halo; if (on) halo = chosenOne(g, s, p[0], p[1], 24); else disc(g, p[0], p[1], r, color); put(v, s, p[0], p[1], r, { on, halo, name: on || named++ < 10 ? `${s.title}, ${num(f.miles)} mi` : '', color: INK, rank: 2 + named / 10 });
  });
}
