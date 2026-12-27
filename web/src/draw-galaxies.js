/* The Milky Way from outside, with you in it, and its neighbors. Nobody has seen it from out there. This drawing follows the arms that Reid and others measured in 2019,
   and carries each arm on, by the same curve, to parts nobody has measured. Distances are squeezed a little. Galaxies keep their size next to each other, except the smallest, which would be too small to see. */
import { RAD, TAU, unit } from './orbit.js';
import { camera, face, squeezer, travel } from './camera.js';
import { MIDDLE, galactic } from './far.js';
import { SOLAR } from './motion.js';
import { INK, SOFT, GOLD, DUSK, disc, put, ring, say } from './draw.js';

/** How far in the closest look is. One step farther and it is the stars. */
export const INSIDE = 12;
/** Where this view likes to be: the Milky Way fills it. Zooming out shows the neighbors. */
export const REST = 4.2;
const space = squeezer(1e5, 4.4e6), LY = 3261.56, FARTHEST = 3000;           // light-years in a kiloparsec, and to just past the farthest star in the view of the stars
/** Each arm: the angle and the distance from the middle where it bends, in degrees and kiloparsecs, how steeply it winds before and after, how far round to draw it, and where its name goes. */
const ARMS = {
  'Norma Arm': [18, 4.46, -1, 19.5, -260, 60, 0], 'Scutum-Centaurus Arm': [23, 4.91, 14.1, 12.1, -290, 104, -120], 'Sagittarius-Carina Arm': [24, 6.04, 17.1, 1, -330, 97, 80],
  'Orion Arm': [9, 8.26, 11.4, 11.4, -8, 34, 0], 'Perseus Arm': [40, 8.87, 10.3, 8.7, -150, 215, 40], 'Outer Arm': [18, 12.24, 3, 9.4, -80, 170, 165],
};
const BAR = { long: 5, wide: 1.5, turn: 30 };
const on = (a, r) => [-r * Math.cos(a * RAD), r * Math.sin(a * RAD), 0];     // a is measured from the Sun's side, the way the galaxy turns
const bend = ([k, R, before, after], a) => R * Math.exp(-(a - k) * RAD * Math.tan((a < k ? before : after) * RAD));
/** The same scatter every time, so that the picture never flickers. */
const dice = seed => () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; };
const bell = d => (d() + d() + d() - 1.5) * .8;

let home = null;
/** The Milky Way as lines and dots, squeezed, worked out when the view first opens. */
function milky() {
  const d = dice(7), arms = [], dust = [], add = (p, color, r) => dust.push({ at: space.at(p.map(x => x * LY)), color, r });
  for (const [name, arm] of Object.entries(ARMS)) {
    const line = [], small = name === 'Orion Arm'; for (let a = arm[4]; a <= arm[5]; a += 2) { const r = bend(arm, a); if (r > 2.6 && r < 15.5) line.push([a, r]); }
    arms.push({ name, small, sign: arm[6] && space.at(on(arm[6], bend(arm, arm[6])).map(x => x * LY)), line: line.map(([a, r]) => space.at(on(a, r).map(x => x * LY))) });
    for (let i = 0; i < line.length * (small ? 4 : 5); i++) { const [a, r] = line[Math.floor(d() * line.length)], p = on(a + d() * 4, r + bell(d) * .75), q = d(); p[2] = bell(d) * .16; add(p, q < .07 ? '#ffa9c8' : q < .5 ? '#a9c8ff' : '#e6eeff', q < .07 ? 1.5 : .6 + d() * .6); }
  }
  for (let i = 0; i < 500; i++) { const r = 15 * Math.sqrt(d()) * (.5 + d() * .5), p = on(d() * 360, r); p[2] = bell(d) * .3; add(p, '#c9c2e8', .5 + d() * .4); }
  const t = BAR.turn; for (let i = 0; i < 520; i++) { const x = bell(d) * BAR.long * 1.15, y = bell(d) * BAR.wide, a = Math.atan2(y, x) / RAD + t, p = on(a, Math.hypot(x, y)); p[2] = bell(d) * .9 * Math.exp(-Math.abs(x) / 3); add(p, d() < .5 ? '#ffe2b0' : '#fff0d2', .6 + d() * .6); }
  return { arms, dust };
}
/** Work in the flat plane of a galaxy: circles drawn in here come out leaning the right way. u and w are two directions across it, already turned to the screen. */
function flat(g, x, y, u, w, k, draw) { g.save(); g.transform(u[0] * k, -u[1] * k, w[0] * k, -w[1] * k, x, y); draw(); g.restore(); }
function haze(g, r, color, alpha) { const q = g.createRadialGradient(0, 0, 0, 0, 0, r), a = x => Math.round(x * 255).toString(16).padStart(2, '0'); q.addColorStop(0, color + a(alpha)); q.addColorStop(.45, color + a(alpha * .45)); q.addColorStop(1, color + '00'); disc(g, 0, 0, r, q); }

const SHEET = 900, HALF = SHEET / 2;
/** The light of the whole disk, painted once on a sheet of its own, face on. After that it only has to be laid down leaning the right way. */
function paint(arms, wide) {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = SHEET; g.translate(HALF, HALF); g.scale(HALF / 1.2, HALF / 1.2);
  haze(g, 1.18, '#7f78cc', .42);
  for (const { line, small } of arms) line.forEach((p, i) => {
    const end = Math.min(1, (i + 1) / 9, (line.length - i) / 9), [x, y] = p.map(q => q / wide), k = small ? .6 : 1; g.save(); g.translate(x, y);
    haze(g, .13 * k, '#a9b6ff', .2 * end); haze(g, .05 * k, '#e8efff', .3 * end); g.restore();
  });
  g.save(); g.rotate(Math.PI - BAR.turn * RAD); g.scale(1, .42); haze(g, .46, '#ffdba0', .95); g.restore(); haze(g, .2, '#fff3d6', .95); return c;
}
function milkyWay(v, S, C) {
  const { g } = v, c = C.at([0, 0, 0]), wide = space.scale(5e4), close = Math.min(1, wide * C.P / 160); if (!home) { home = milky(); home.sheet = paint(home.arms, wide); }
  flat(g, c[0], c[1], C.turn([1, 0, 0]), C.turn([0, 1, 0]), C.P * wide, () => g.drawImage(home.sheet, -1.2, -1.2, 2.4, 2.4));
  const step = close > .75 ? 1 : close > .4 ? 3 : 12, big = Math.max(1, Math.min(2.2, S.sun.zoom / 4)); g.globalAlpha = .35 + close * .5;
  for (let i = 0; i < home.dust.length; i += step) { const q = home.dust[i], p = C.at(q.at), r = q.r * big; if (p[0] < 0 || p[1] < 0 || p[0] > v.W || p[1] > v.H) continue; g.fillStyle = q.color; g.fillRect(p[0] - r / 2, p[1] - r / 2, r, r); } g.globalAlpha = 1;
  if (S.sel?.shape === 'home' && close === 1) for (const { name, sign } of home.arms) if (sign) { const p = C.at(sign); say(v, name, p[0], p[1], -4, SOFT, 3); }
  return { c, wide: wide * C.P };
}
/** Two directions across a galaxy's disk, from how far it leans over as we see it and which way its long side points, in degrees. */
function across(b) {
  if (b.plane) return b.plane; const [tilt, side] = (b.lean || [40, 30]).map(x => x * RAD), s = b.dir, n = unit(b.dec + 90, b.ra), e = unit(0, b.ra + 90), long = n.map((x, i) => x * Math.cos(side) + e[i] * Math.sin(side));
  const cross = [s[1] * long[2] - s[2] * long[1], s[2] * long[0] - s[0] * long[2], s[0] * long[1] - s[1] * long[0]]; return b.plane = [long, cross.map((x, i) => x * Math.cos(tilt) + s[i] * Math.sin(tilt))].map(galactic);
}
/** One seen almost from the side would shrink to a line, so it is drawn a little fuller than that. */
function fuller(u, w) { const area = u[0] * w[1] - u[1] * w[0], n = Math.hypot(u[0], u[1]) || 1, more = .34 - Math.abs(area) / n; return more <= 0 ? w : [w[0] - u[1] / n * more * (area < 0 ? -1 : 1), w[1] + u[0] / n * more * (area < 0 ? -1 : 1), w[2]]; }
/** A neighbor, in the same style as the Milky Way: a spiral, a torn cloud or a round smudge. */
export function neighbor(g, b, x, y, r, u, w) {
  flat(g, x, y, u, w, r, () => {
    haze(g, 1.15, b.shape === 'spiral' ? '#9aa6f0' : b.color, .75); g.lineCap = 'round';
    if (b.shape === 'spiral') { for (const [width, color] of [[.26, 'rgba(180,195,255,.3)'], [.1, 'rgba(230,238,255,.6)']]) for (const from of [0, Math.PI]) { g.strokeStyle = color; g.lineWidth = width; g.beginPath(); for (let i = 0; i <= 40; i++) { const a = from + i * .13, q = .16 * Math.exp(i * .13 * .33); g.lineTo(q * Math.cos(a), q * Math.sin(a)); } g.stroke(); } haze(g, .34, '#fff0d2', 1); }
    else if (r > 7 && b.shape === 'cloud') { const d = dice(b.name.length * 31 + 5); for (let i = 0; i < 26; i++) { const a = d() * TAU, q = d() * .8; disc(g, q * Math.cos(a), q * Math.sin(a) * .6, .03 + d() * .05, i % 5 ? '#e6eeffcc' : '#ffa9c8cc'); } haze(g, .5, '#ffffff', .4); }
    else haze(g, .5, '#ffffff', .45);
  });
}
/** Zoom so that the chosen galaxy and ours both fit, or right up to the middle of ours. */
export const reach = b => !b || b.shape === 'home' ? REST : b.shape === 'hole' ? 6 : b.ly && b.galaxy ? Math.max(1, Math.min(REST, (.78 / space.scale(Math.hypot(...b.v))) ** (1 / 1.4))) : INSIDE * .6;
const YOU = space.at([-MIDDLE, 0, 0]), RIM = space.at(on(-128, 14.5).map(x => x * LY));
/** Zoomed far in, the middle of the picture is the chosen galaxy, or else you. */
export function aim(S, k) {
  if (!S.turned) face(S.sun, { tilt: SOLAR.tilt }, k); const b = S.sel, other = b?.galaxy && b.shape !== 'home', wide = other && b.shape !== 'hole' ? reach(b) : REST;
  travel(S.sun, other ? space.at(b.v) : YOU, k, wide * 1.15, wide * 2);
}
export function galaxyField(v, S) {
  const { g } = v, C = camera(v, S.sun), sel = S.sel, ours = milkyWay(v, S, C), you = C.at(YOU), close = S.sun.zoom > 2.6;
  for (const b of S.galaxies) {
    if (b.shape === 'home') {                                                  // close up it fills the picture, so it has one place to tap, a small ring on its rim, like the belts around the Sun
      const p = close ? C.at(RIM) : ours.c; if (close) { disc(g, p[0], p[1], 4, DUSK); g.strokeStyle = b === sel ? GOLD : INK; g.lineWidth = 1.5; g.beginPath(); g.arc(p[0], p[1], 3.5, 0, TAU); g.stroke(); }
      put(v, b, p[0], p[1], close ? 4 : ours.wide * .5, { on: b === sel, name: b.name, color: INK, rank: 0 }); continue;
    }
    if (b.shape === 'hole') { if (close || b === sel) { if (S.sun.zoom > 3) { disc(g, ours.c[0], ours.c[1], 3.5, DUSK); g.strokeStyle = b.color; g.lineWidth = 1.5; g.beginPath(); g.arc(ours.c[0], ours.c[1], 3.5, 0, TAU); g.stroke(); } put(v, b, ours.c[0], ours.c[1], 4, { on: b === sel, name: b.name, color: INK, rank: 1 }); } continue; }
    const here = b === sel, seen = here || sel && sel.galaxy && !['home', 'hole'].includes(sel.shape) ? 1 : Math.min(1, (3.6 - S.sun.zoom) / .8); if (seen <= 0) continue;   // up close they would seem to sit in our own disk
    const p = C.at(space.at(b.v)), r = Math.max(b.shape === 'spiral' ? 9 : 5, b.width / 1e5 * ours.wide); if (p[0] < -r || p[1] < -r || p[0] > v.W + r || p[1] > v.H + r) continue;
    if (here) { g.strokeStyle = GOLD; g.lineWidth = 1.5; g.setLineDash([5, 5]); g.beginPath(); g.moveTo(you[0], you[1]); g.lineTo(p[0], p[1]); g.stroke(); g.setLineDash([]); }
    const [u, w] = b.shape === 'smudge' ? [[1, 0, 0], [0, 1, 0]] : across(b).map(C.turn); g.globalAlpha = seen; neighbor(g, b, p[0], p[1], r, u, fuller(u, w)); g.globalAlpha = 1; put(v, b, p[0], p[1], r * .7, { on: here, halo: Math.max(10, r * .72 + 5), name: b.name, color: INK, rank: b.shape === 'spiral' ? 1 : 2 });
  }
  const r = Math.max(4, space.scale(FARTHEST) * C.P), sun = S.bodies.find(b => b.name === 'Sun'); ring(g, you[0], you[1], r); if (r > 7) disc(g, you[0], you[1], 2.5, GOLD); if (sun) put(v, sun, you[0], you[1], r, { on: sun === sel, name: close || sun === sel ? 'You are here' : '', color: GOLD, rank: -.5 });
}
