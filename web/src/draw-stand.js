/* The view from the ground of another world: its sky, with everything as wide as it would really look, and a skyline. */
import { DUSK, INK, SOFT, disc, glow, put, ring, say, shade } from './draw.js';
import { sketch } from './craft.js';
import { HALF, lens } from './draw-ride.js';
import { level } from './far.js';
import { RAD, TAU, dot } from './orbit.js';
import { portrait } from './portrait.js';
import { apart, axesOf, risen } from './stand.js';
import { frame, globe, painted } from './surface.js';
import { AU } from './deep.js';

const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), mix = (a, b, t) => a.map((x, i) => Math.round(x + (b[i] - x) * t)), css = (c, a = 1) => `rgba(${c},${a})`;
const NIGHT = rgb('#120e28'), DARK = rgb(DUSK), between = (lo, x, hi) => Math.max(lo, Math.min(hi, x));
/** Always the same "random" numbers for one world, so that its hills stay where they are. */
function chance(name) { let a = [...name].reduce((n, c) => Math.imul(n ^ c.charCodeAt(0), 16777619), 2166136261); return () => { a = Math.imul(a ^ a >>> 15, 2246822519) + 1831565813 | 0; return (a >>> 0) / 4294967296; }; }
/** How far up and down the view may tilt. */
export const HIGH = 78, LOW = -14;
/** Where to look first: at the planet from one of its moons, and from a planet to the south, where the moons go by. A planet that looks small is brought closer. */
export function facing(sky, name) {
  const one = name && name !== sky.home?.name && sky.all.find(x => x.b.name === name); if (one) return { yaw: one.az, pitch: between(LOW, Math.max(14, one.el - 8), HIGH), zoom: 1 };       // someone skipped ahead to see this
  const t = sky.all.find(x => x.b === sky.home) || sky.all.find(x => x.b.of && x.half > 1 && x.el > 0); if (!t || !risen(t)) {
    const yaw = sky.lat < 0 ? 0 : 180, up = sky.all.filter(x => x.el > 2 && x.el < 60 && !x.behind), aside = x => Math.abs((x.az - yaw + 540) % 360 - 180), wide = up.sort((a, b) => b.half - a.half)[0];
    return wide && !up.some(x => aside(x) < 40) ? { yaw: wide.az, pitch: Math.max(14, wide.el - 8), zoom: 1 } : { yaw, pitch: 26, zoom: 1 };       // rather than an empty sky, the widest thing that is up
  } let zoom = between(1, 9 / t.half / 2, 2.2), pitch;
  while ((pitch = between(8, t.el - 8 / zoom, 50), zoom > 1) && zoom * Math.tan(pitch * RAD / 2) > .7 * Math.tan(HALF * RAD / 2)) zoom = Math.max(1, zoom - .05);       // not so close that the ground is out of the picture
  return { yaw: t.az, pitch, zoom };
}

/** A direction from the ground, by the compass and by height. */
const toward = (sky, az, el) => { const a = az * RAD, e = el * RAD, c = Math.cos(e), n = c * Math.cos(a), r = c * Math.sin(a), u = Math.sin(e); return sky.up.map((x, i) => sky.ahead[i] * n + sky.right[i] * r + x * u); };
/** A round thing in the sky as a circle on the canvas. This lens keeps circles round. */
function circle(L, dir, half) {
  const q = L.to(dir), off = Math.acos(between(-1, q[2], 1)), h = half * RAD, a = L.k * Math.tan((off - h) / 2), b = L.k * Math.tan(Math.min(3, off + h) / 2), n = Math.hypot(q[0] - L.X, q[1] - L.Y) || 1;
  return { x: L.X + (q[0] - L.X) / n * (a + b) / 2, y: L.Y + (q[1] - L.Y) / n * (a + b) / 2, r: (b - a) / 2 };
}
/** Right, up and toward the viewer, at one point of the picture, for turning what is drawn there the right way. */
function local(L, dir) { const s = [0, 1, 2].map(i => L.front[i] + dir[i]), n = Math.max(1e-4, 1 + dot(L.front, dir)), by = v => { const k = dot(v, dir) / n; return v.map((x, i) => x - s[i] * k); }, r = by(L.right), u = by(L.up); return q => [dot(q, r), dot(q, u), -dot(q, dir)]; }

/** The sky itself. Without air it is dark even by day. With air it takes the color of the day, and turns toward the Sun's own color near a low Sun. */
function air(v, sky, L, look) {
  const { g } = v, day = look.day ? between(0, (sky.sun + 10) / 18, 1) : 0, top = mix(NIGHT, look.day ? rgb(look.day) : NIGHT, day * .3), low = mix(DARK, look.day ? rgb(look.day) : DARK, day * .5), mid = L.to(toward(sky, look.yaw, 0))[1], high = mid - L.k * 1.1;
  const q = g.createLinearGradient(0, high, 0, mid); q.addColorStop(0, css(top)); q.addColorStop(1, css(low)); g.fillStyle = q; g.fillRect(0, 0, v.W, v.H); return day;
}
const levels = new WeakMap(), flat = dots => { if (!levels.has(dots)) levels.set(dots, dots.map(s => ({ dir: level(s.dir), mag: s.mag }))); return levels.get(dots); };
function stars(v, sky, L, dots, dim) {
  const { g } = v; for (const s of flat(dots)) { if (dot(s.dir, sky.up) < 0) continue; const p = L.to(s.dir); if (p[2] < -.5 || p[0] < 0 || p[1] < 0 || p[0] > v.W || p[1] > v.H) continue; g.globalAlpha = dim * between(.25, .95 - s.mag * .16, .9); disc(g, p[0], p[1], between(.7, 2.1 - s.mag * .36, 2.4), '#e6e6ff'); } g.globalAlpha = 1;
}

/** Saturn's rings as they lie in space, so they are right from outside, from their own edge, and from under them. `near` is the part on this side of the planet. */
const BANDS = [[1.24, 1.52, .35], [1.53, 1.95, .75], [2.03, 2.27, .55]], PARTS = 144;
function rings(v, sky, L, mid, near) {
  const { g } = v, [u, w] = frame('Saturn'), R = 60268 / AU, to = sky.base.map(x => -x / Math.hypot(...sky.base)), n = Math.hypot(...mid), at = [];
  for (let i = 0; i <= PARTS; i++) { const a = i / PARTS * TAU, q = u.map((x, k) => x * Math.cos(a) + w[k] * Math.sin(a)), s = dot(q, to); at.push({ q, near: dot(q, mid) < 0, out: s < 0 ? Math.sqrt(1 - s * s) : 9 }); }
  for (const [inner, outer, alpha] of BANDS) for (let i = 0; i < PARTS;) {
    const from = i, dark = at[i].out * inner < 1, part = at[i].near; while (i < PARTS && at[i].near === part && at[i].out * inner < 1 === dark) i++;
    if (n > R * 1.01 && part !== near || n <= R * 1.01 && near) continue; const line = k => at.slice(from, i + 1).map(x => { const p = mid.map((m, j) => m + x.q[j] * k * R), z = Math.hypot(...p); return L.to(p.map(m => m / z)); });
    g.beginPath(); [...line(outer), ...line(inner).reverse()].forEach(p => g.lineTo(p[0], p[1])); g.closePath(); g.fillStyle = g.strokeStyle = css(dark ? [94, 82, 110] : [238, 221, 176], dark ? alpha * .3 : alpha); g.lineWidth = .9; g.fill(); g.stroke();
  }
}

const FACE = 9, SHARP = 190;                                                  // from this many points across half of it, a moon gets its features, and a big planet a sharper map
function body(v, S, sky, L, t, day) {
  const { g } = v, { b } = t, c = circle(L, t.dir, t.half), on = S.sel === b, star = b.group === 'star', least = star ? 5 : b.group === 'planet' ? 2.4 : 3, r = Math.max(least, c.r); if (c.x + r < -40 || c.x - r > v.W + 40 || c.y + r < -40 || c.y - r > v.H + 40 || dot(t.dir, L.front) < -.6) return;
  const turned = local(L, t.dir), way = t.dark ? [0, 0, -1] : turned(t.sun);
  if (star) { glow(g, c.x, c.y, r * .6, r + 34, '#fff1c8', 'aa'); disc(g, c.x, c.y, r, '#fff8e4'); }
  else if (painted(b.name) && r > FACE) { const [axes, spin] = axesOf(S, b, sky.d); globe(g, b, v.map || S.map, axes.map(turned), spin, way, c.x, c.y, r, v.dpr, r > SHARP); }
  else {
    const face = r > FACE && portrait(b.name, { lit: 1, bright: 0 }); disc(g, c.x, c.y, r, day ? css(mix(rgb(b.color), DARK, day * .2)) : b.color);
    if (face) { const n = turned(axesOf(S, b, sky.d)[0][2]); g.save(); g.translate(c.x, c.y); g.rotate(Math.atan2(n[0], n[1])); sketch(g, face, 0, 0, r / 36 * 60); g.restore(); }
    if (r > 3.5) shade(g, c.x, c.y, r, [way[0], -way[1], way[2]], 6, .16); else if (t.dark) disc(g, c.x, c.y, r, 'rgba(18,14,40,.6)');
  }
  if (on) ring(g, c.x, c.y, r + 5); if (t.el < 0 && !on) return;
  const main = b === sky.home || star || !!b.of; put(v, b, c.x, c.y, Math.min(r, 400), { on, name: on || main || b.name === 'Earth' || !v.small && t.el > 4 && apart(t, sky.all[0]) > 15 ? b.name : '', color: SOFT, rank: on ? 0 : b === sky.home ? .4 : star ? .6 : b.of ? 1 : 3, quiet: r > 60 });
}

/** The skyline, and the ground or the clouds below it. */
const lands = new Map();
function landOf(world, cloud) {
  if (lands.has(world.name)) return lands.get(world.name); const r = chance(world.name), waves = Array.from({ length: 7 }, (_, i) => [cloud ? 2 + i * 2 : 3 + i * 5 + Math.floor(r() * 4), r() * TAU, (cloud ? .5 : 1) / (1 + i * (cloud ? .8 : .45))]);
  const land = { hill: (az, k) => waves.reduce((n, [f, p, a]) => n + a * Math.sin(az * RAD * f + p * k), 0), pits: Array.from({ length: cloud ? 0 : 34 }, () => [r() * 360, -4 - 26 * r() ** 1.3, .8 + 2.6 * r()]) }; lands.set(world.name, land); return land;
}
function ground(v, sky, L, look, eye) {
  const { g } = v, cloud = look.floor === 'cloud', land = landOf(sky.world, cloud), light = between(.25, .3 + sky.sun / 40, .72), own = mix(DARK, rgb(sky.world.color), light), far = v.W * 4;
  const layer = (el, tall, k, color) => { g.fillStyle = css(color); g.beginPath(); let p, first; for (let a = -140; a <= 140; a += 2) { const az = eye.yaw + a; p = L.to(toward(sky, az, el + tall * land.hill(az, k))); first ||= p; g.lineTo(p[0], p[1]); } g.lineTo(far, p[1]); g.lineTo(far, far); g.lineTo(-far, far); g.lineTo(-far, first[1]); g.fill(); };
  if (cloud) [[.2, .35, 1, 0], [-3, .5, 2, .16], [-7.5, .8, 3, .3], [-14, 1.2, 4, .44]].forEach(([el, tall, k, dim]) => layer(el, tall, k, mix(own, DARK, dim)));
  else {
    layer(.8, .4, 1, mix(own, DARK, .34)); layer(-1.6, .4, 2, own);
    for (const [az, el, wide] of land.pits) { const off = ((az - eye.yaw) % 360 + 540) % 360 - 180; if (Math.abs(off) > 100) continue; const flat = Math.sin(-el * RAD) * wide * 1.1, hole = (k, dy, color) => { g.fillStyle = css(color); g.beginPath(); for (let i = 0; i < 28; i++) { const a = i / 28 * TAU, p = L.to(toward(sky, az + wide * k * Math.cos(a) / Math.cos(el * RAD), el + dy + flat * k * Math.sin(a))); g.lineTo(p[0], p[1]); } g.fill(); }; hole(1.18, flat * .12, mix(own, [255, 255, 255], .1)); hole(1, 0, mix(own, DARK, .36)); }
  }
}
/** Bright ground would hide the date and the slider, so it darkens softly behind them. */
function dusk(v) { const { g } = v, top = v.H - v.foot - 34, shade = g.createLinearGradient(0, top, 0, v.H); shade.addColorStop(0, css(DARK, 0)); shade.addColorStop(40 / (v.foot + 34), css(DARK, .8)); shade.addColorStop(1, css(DARK, .88)); g.fillStyle = shade; g.fillRect(0, top, v.W, v.H - top); }
/** `small` is for the window on a card: no compass and no quiet names. */
export function stand(v, S, sky, eye) {
  const L = lens(v, sky, { ...eye, flat: true }), look = { ...S.skies[sky.world.name], yaw: eye.yaw }, day = air(v, sky, L, look); stars(v, sky, L, S.dots.bright, 1 - day * .75);
  const own = sky.world.name === 'Saturn', mid = own ? sky.up.map(x => -x * 60268 / AU) : sky.all.find(t => t.b.name === 'Saturn' && t.b === sky.home)?.v, order = [...sky.all].sort((a, b) => b.far - a.far), home = sky.home;
  const seen = order.filter(t => t.el > -t.half - 3);
  for (const t of seen) { if (t.b === home && mid) rings(v, sky, L, mid, false); if (t.behind && t.b !== S.sel) continue; body(v, S, sky, L, t, day); if (t.b === home && mid) rings(v, sky, L, mid, true); }
  if (own) rings(v, sky, L, mid, false);
  ground(v, sky, L, look, eye); if (!v.small && v.foot) dusk(v);
  if (!v.small) ['North', 'East', 'South', 'West'].forEach((name, i) => { const p = L.to(toward(sky, i * 90, -3.4)); if (p[2] > 0 && p[0] > 20 && p[0] < v.W - 20 && p[1] < v.H - v.foot) say(v, name, p[0], p[1], 0, INK, 2); });
}
