/* The solar system, from any side. Distance from the Sun is squeezed so that Mercury and Voyager both fit, and so is distance from a planet to its moons.
   Directions are true, so a tilted path looks tilted. */
import * as deep from './deep.js';
import { RAD, TAU } from './orbit.js';
import { pathOf, aside, far, moonsOf, probeAt } from './system.js';
import { INK, SOFT, GOLD, DUSK, LINE, disc, say, room, put, shade } from './draw.js';

const SHOW = 40, DAYLIGHT = 173.145, NEAR = .3, TOP = Math.log(1 + 190 / NEAR);
/* SHOW: once the farthest moon would be this many pixels from its planet, moons are drawn. Until then a chosen moon is marked at its planet. */
/** How far in the closest look at Earth is. One step farther and it is the globe. */
export const CLOSE = 16;
export const start = () => ({ zoom: 1, to: 1, yaw: .6, tilt: 48, on: [0, 0, 0], mid: [0, 0, 0] });
/** A true place, in AU, to a squeezed one, where 1 is the edge of the picture. */
function squeeze(p) { const r = Math.hypot(...p); if (r < 1e-9) return [0, 0, 0]; const k = Math.log(1 + r / NEAR) / TOP / r; return p.map(x => x * k); }

/** How far to zoom in for this thing: right up to a planet with moons, part way for the inner solar system, and all the way out for the rest. */
export function closeness(S, b) {
  if (!b) return 1; if (moonsOf(S, b.of || b.name).length) return CLOSE * .9;
  if (b.group === 'belt') return b.at < 4 ? 1.7 : b.at < 10 ? 1.4 : 1;
  return b.name === 'Sun' ? 2.4 : Math.hypot(...b.v) < 7 ? 4 : 1;
}
/** Bring the middle of the picture to the chosen thing as it gets closer, or to Earth when nothing is chosen. Zoomed all the way out, the Sun is in the middle. */
export function aim(S, k) {
  const c = S.sun, b = S.sel || S.bodies.find(b => b.name === 'Earth'), home = b?.of ? S.bodies.find(x => x.name === b.of) : b;
  c.zoom *= (c.to / c.zoom) ** k; const t = Math.min(1, Math.log(c.zoom) / Math.log(4)), w = t * t * (3 - 2 * t);
  const to = home && home.group !== 'belt' ? squeeze(home.v) : [0, 0, 0], by = c.snap ? 1 : 1 - (1 - k) * w;   // from far away the aim moves at once, unseen, so the chosen thing never slides out of the picture on the way in
  c.on = c.on.map((x, i) => x + (to[i] - x) * by); c.mid = c.on.map(x => x * w); c.snap = false;
}
/** Turns a squeezed place into a point on the canvas. The third number is how near it is to the viewer. */
export function camera(v, c) {
  const { H, Y } = room(v), R = Math.min(v.W / 2 - 18, H / 2 - 14), P = R * c.zoom ** 1.4, X = v.W / 2, cy = Math.cos(c.yaw), sy = Math.sin(c.yaw), ct = Math.cos(c.tilt * RAD), st = Math.sin(c.tilt * RAD);
  const turn = p => { const x = p[0] * cy - p[1] * sy, y = p[0] * sy + p[1] * cy; return [x, y * st + p[2] * ct, p[2] * st - y * ct]; };
  return { R, P, X, Y, turn, reach: R * .92 * c.zoom / CLOSE, at: q => { const p = turn([q[0] - c.mid[0], q[1] - c.mid[1], q[2] - c.mid[2]]); return [X + p[0] * P, Y - p[1] * P, p[2] * P]; } };
}
const sent = (g, x, y, q, fill) => { g.fillStyle = fill; g.beginPath(); g.moveTo(x, y - q); g.lineTo(x + q, y); g.lineTo(x, y + q); g.lineTo(x - q, y); g.fill(); };
/** Paths barely change, so each is worked out once a month of sky time. */
const kept = new Map();
function trail(S, b, d) {
  const key = Math.round(d / 30), had = kept.get(b.name); if (had?.key === key) return had.points;
  const el = pathOf(S, b, d), points = Array.from({ length: 361 }, (_, i) => squeeze(deep.along([...el.slice(0, 5), i * RAD], true))); kept.set(b.name, { key, points }); return points;
}
function line(g, C, points, color, wide = 1) { g.strokeStyle = color; g.lineWidth = wide; g.beginPath(); points.forEach((q, i) => { const p = C.at(q); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }); g.stroke(); }
/** Where a probe is going over the next 500 days, worked out again once a day of sky time. */
let route = null;
function ahead(S, b, d) {
  const key = `${b.name} ${Math.floor(d)}`; if (route?.key !== key) { const points = []; deep.drift(probeAt(S, b, Math.ceil(d)), 500, points); route = { key, points: points.map(p => squeeze(p.slice(0, 3))) }; } return route.points;
}
let dust = null;
/** The belts: real asteroids, too many and too small to name, so they are one thing to tap. */
function belts(v, S, C, d) {
  if (!S.belt) return; const { g } = v; if (!dust || Math.abs(dust.d - d) > 1) dust = { d, at: S.belt.map(x => squeeze(deep.along(deep.worldPath(x.row, d)))) };
  const chosen = S.sel?.belt, color = Object.fromEntries(S.bodies.filter(b => b.belt).map(b => [b.belt, b.color])); S.belt.forEach((x, i) => { const p = C.at(dust.at[i]); if (p[0] < 0 || p[1] < 0 || p[0] > v.W || p[1] > v.H) return; const on = x.belt === chosen, r = on ? 2 : 1.5; g.globalAlpha = on ? 1 : .6; g.fillStyle = on ? GOLD : color[x.belt]; g.fillRect(p[0] - r / 2, p[1] - r / 2, r, r); }); g.globalAlpha = 1;
}
const ONE = [1, 0, 0], TWO = [0, 1, 0];
/** The way a planet's north points, from the path of a moon that circles above its equator. */
const POLES = { Mars: 'Phobos', Jupiter: 'Io', Saturn: 'Rhea', Uranus: 'Ariel' };
function equator(S, name) { const m = S.solar.moons[POLES[name]]; return m ? [m.u, m.w] : [ONE, TWO]; }
const BANDS = { Jupiter: [[-.62, .16], [-.28, .2], [.16, .17], [.5, .12]], Saturn: [[-.4, .16], [.12, .2], [.56, .12]] };
function ball(v, S, C, b, p, r) {
  const { g } = v; disc(g, p[0], p[1], r, b.color); if (r < 10) return;
  if (BANDS[b.name]) {
    const [u, w] = equator(S, b.name).map(C.turn), up = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2]], a = Math.atan2(-up[1], up[0]) + Math.PI / 2, tall = Math.hypot(...up);
    g.save(); g.beginPath(); g.arc(p[0], p[1], r, 0, TAU); g.clip(); g.translate(p[0], p[1]); g.rotate(a); g.fillStyle = 'rgba(122,72,52,.26)'; for (const [y, h] of BANDS[b.name]) g.fillRect(-r, y * r * tall, r * 2, h * r * tall); g.restore();
  }
  if (b.group !== 'star') { const s = C.turn(b.v.map(x => -x)), n = Math.hypot(...s); shade(g, p[0], p[1], r, [s[0] / n, -s[1] / n, s[2] / n], 5, .12); }
}
/** Saturn's rings, from 1.24 to 2.27 times as wide as the planet. The far half is drawn before the planet and the near half after it. */
function rings(v, S, C, p, near, size) {
  const [u, w] = equator(S, 'Saturn').map(C.turn), { g } = v;
  for (const [from, to, color] of [[1.24, 1.52, 'rgba(234,217,164,.35)'], [1.53, 1.95, 'rgba(244,230,190,.75)'], [2.03, 2.27, 'rgba(234,217,164,.55)']]) {
    const mid = size((from + to) / 2), wide = size(to) - size(from); g.strokeStyle = color; g.lineWidth = Math.max(.8, wide * .9); g.beginPath(); let pen = false;
    for (let i = 0; i <= 96; i++) { const a = i / 96 * TAU, c = Math.cos(a), s = Math.sin(a), z = u[2] * c + w[2] * s; if (z >= 0 !== near) { pen = false; continue; } const x = p[0] + (u[0] * c + w[0] * s) * mid, y = p[1] - (u[1] * c + w[1] * s) * mid; pen ? g.lineTo(x, y) : g.moveTo(x, y); pen = true; } g.stroke();
  }
}
/** What gets a name before anyone taps: the Sun and the kind chosen in the panel, and Voyager 1 beside the planets. Closer in there is room for more. */
const named = (S, b) => b.group === S.group || b.group === 'star' || S.sun.zoom > 3 || b.group === 'planet' && (S.group === 'moon' || S.sun.zoom > 1.6) || b.name === 'Voyager 1' && S.group === 'planet';

/** One planet and its moons, close up. */
function family(v, S, C, d, b, p, moons) {
  const { g } = v, most = far(S, moons.at(-1)), size = km => C.reach * Math.sqrt(km / most), radius = size(b.width / 2), r = Math.max(b.group === 'planet' ? 6 : 4, radius), show = Math.min(1, (C.reach - SHOW) / 40);
  const place = (q, n = Math.hypot(...q)) => { const t = C.turn(q.map(x => x / n)), k = size(n * deep.AU); return [p[0] + t[0] * k, p[1] - t[1] * k, t[2] * k]; };
  const spots = show > 0 ? moons.map(m => ({ m, at: place(aside(S, m, d)) })) : [], saturn = b.name === 'Saturn', ringed = k => size(k * b.width / 2) * r / radius;
  if (show > 0) for (const m of moons) {
    g.globalAlpha = show * .9; g.strokeStyle = m === S.sel ? GOLD : '#4d447f'; g.lineWidth = 1; g.beginPath(); const el = S.solar.moons[m.name];
    for (let i = 0; i <= 90; i++) { const q = place(el ? deep.moonAt(el, d, i * 4) : deep.moon(d + i / 90 * 27.32)); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); } g.stroke(); g.globalAlpha = 1;
  }
  const moon = ({ m, at }) => { const q = Math.max(3, Math.min(9, r * Math.sqrt(m.width / b.width))), on = m === S.sel; g.globalAlpha = show; disc(g, at[0], at[1], q + 1, DUSK); disc(g, at[0], at[1], q, m.color); g.globalAlpha = 1; if (show > .4 || on) put(v, m, at[0], at[1], q, { on, name: C.reach > 90 ? m.name : '', color: INK, rank: 3 }); };
  spots.filter(s => s.at[2] < 0).forEach(moon); if (saturn) rings(v, S, C, p, false, ringed); ball(v, S, C, b, p, r); if (saturn) rings(v, S, C, p, true, ringed); spots.filter(s => s.at[2] >= 0).forEach(moon);
  return saturn ? ringed(2.27) : r;
}

export function solar(v, S, d) {
  const { g } = v, C = camera(v, S.sun), sel = S.sel, shown = S.bodies.filter(b => b.group !== 'moon' && b.group !== 'belt').map(b => ({ b, p: C.at(squeeze(b.v)) })).sort((a, b) => a.p[2] - b.p[2]);
  g.globalAlpha = Math.max(.25, 1 - (S.sun.zoom - 4) / 12);
  for (const { b } of shown) if (b.group === 'planet' || b.group === 'dwarf' && S.group === 'dwarf' || b.name === 'Pluto' || b === sel || S.over === b) if (pathOf(S, b, d)) line(g, C, trail(S, b, d), b === sel ? GOLD : b.group === 'planet' ? '#463e78' : b.group === 'dwarf' && S.group !== 'dwarf' ? '#322b5c' : LINE, b === sel ? 1.6 : 1);
  g.globalAlpha = 1; belts(v, S, C, d);
  const sun = C.at([0, 0, 0]), L = C.P * Math.log(1 + DAYLIGHT / NEAR) / TOP; if (S.sun.zoom < 2) { g.setLineDash([2, 7]); g.strokeStyle = LINE; g.lineWidth = 1; g.beginPath(); g.arc(sun[0], sun[1], L, 0, TAU); g.stroke(); g.setLineDash([]); say(v, 'One day at the speed of light', sun[0] - L * .5, sun[1] - L * .8, 2, SOFT, 4); }
  if (sel?.probe) { g.setLineDash([4, 5]); line(g, C, [squeeze(sel.v), ...ahead(S, sel, d)], GOLD); g.setLineDash([]); }
  const close = C.reach > SHOW ? shown.filter(({ b }) => moonsOf(S, b.name).length) : [];
  for (const { b, p } of shown) {
    if (p[0] < -C.reach || p[1] < -C.reach || p[0] > v.W + C.reach || p[1] > v.H + C.reach) continue;
    if (b !== sel && b.group !== 'planet' && close.some(c => c.b !== b && Math.hypot(c.p[0] - p[0], c.p[1] - p[1]) < C.reach * 1.06)) continue;   // moons are drawn on a wider scale, so anything else in there would look like one of them
    const lost = sel?.of === b.name && C.reach <= SHOW, on = b === sel || lost, grow = Math.min(2.2, S.sun.zoom ** .4), moons = moonsOf(S, b.name); let r = b.group === 'star' ? 9 * grow : b.probe ? 5 : b.group === 'planet' ? 6 * grow : 3.5 * Math.min(1.6, grow);
    if (b.far) { g.strokeStyle = on ? GOLD : 'rgba(246,242,255,.2)'; g.lineWidth = 1; g.beginPath(); g.moveTo(sun[0], sun[1]); g.lineTo(p[0], p[1]); g.stroke(); }
    if (moons.length) r = family(v, S, C, d, b, p, moons); else if (b.probe) sent(g, p[0], p[1], b.far ? 6 : 4, on ? GOLD : INK); else { disc(g, p[0], p[1], r + 1, DUSK); ball(v, S, C, b, p, r); }
    put(v, b, p[0], p[1], r, { on, name: lost ? sel.name : on || named(S, b) ? b.name : '', color: b.probe || b.group === S.group ? INK : SOFT, rank: b.group === 'star' || b.group === S.group ? 1 : b.far || b.group === 'planet' ? 2 : 3 });
  }
  if (S.belt && S.sun.zoom < 4) for (const b of S.bodies) if (b.belt) {        // each belt has one place to tap, a small ring: at the front of it, or in the nearer swarm for the Trojans
    const front = -S.sun.yaw - Math.PI / 2, J = S.bodies.find(x => x.name === 'Jupiter')?.v, swarms = J && [1, -1].map(s => Math.atan2(J[1], J[0]) + s * 60 * RAD).sort((a, b) => Math.cos(a - front) - Math.cos(b - front));
    const a = b.belt === 't' ? swarms?.[1] ?? front : front + (b.belt === 'b' ? .5 : -.45), q = C.at(squeeze([b.at * Math.cos(a), b.at * Math.sin(a), 0])), on = b === sel;
    disc(g, q[0], q[1], 4, DUSK); g.strokeStyle = on ? GOLD : b.color; g.lineWidth = 1.5; g.beginPath(); g.arc(q[0], q[1], 3.5, 0, TAU); g.stroke();
    put(v, b, q[0], q[1], 4, { on, name: on || S.group === 'small' || S.group === 'planet' && b.belt !== 't' ? b.name : '', rank: 3 });
  }
}
