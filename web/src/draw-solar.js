/* The solar system, from any side. Distance from the Sun is squeezed so that Mercury and Voyager both fit, and so is distance from a planet to its moons.
   Directions are true, so a tilted path looks tilted. */
import * as deep from './deep.js';
import { RAD, TAU } from './orbit.js';
import { pathOf, aside, far, moonsOf, probeAt, round } from './system.js';
import { SOLAR } from './motion.js';
import { bubble } from './bubble.js';
import { craftOf, sketch } from './craft.js';
import { frame, globe, painted, spun } from './surface.js';
import { INK, SOFT, GOLD, DUSK, LINE, disc, say, room, put, shade } from './draw.js';

const SHOW = 40, FULL = .3, DAYLIGHT = 173.145, NEAR = .3, TOP = Math.log(1 + 190 / NEAR);
/* Saturn's moons start farther out (`lead`), to clear its rings.
   FULL: how wide a planet is in its close-up, unless a moon or the rings need the room.
   SHOW: once the farthest moon would be this many pixels from its planet, moons are drawn. Until then a chosen moon is marked at its planet. */
/** How far in the closest look at Earth is. One step farther and it is the globe. */
export const CLOSE = 16;
export const start = () => ({ zoom: 1, to: 1, yaw: SOLAR.yaw, tilt: SOLAR.tilt, on: [0, 0, 0], mid: [0, 0, 0] });
/** A true place, in AU, to a squeezed one, where 1 is the edge of the picture. */
function squeeze(p) { const r = Math.hypot(...p); if (r < 1e-9) return [0, 0, 0]; const k = Math.log(1 + r / NEAR) / TOP / r; return p.map(x => x * k); }

/** How far to zoom in for this thing: right up to a planet or its moons, part way for the inner solar system, and all the way out for the rest. */
export function closeness(S, b) {
  if (!b) return 1; if (b.group === 'planet' || moonsOf(S, b.of || b.name).length) return CLOSE * .9;
  if (b.at) return b.at < 4 ? 1.7 : b.at < 10 ? 1.4 : 1;
  return b.name === 'Sun' ? 2.4 : Math.hypot(...b.v) < 7 ? 4 : 1;
}
/** Where to look at a planet from: a little to one side of the Sun, so that most of its face is lit, and low enough to see more than its top. Saturn is seen from higher up, for its rings. */
function seat(b) { const rings = b.name === 'Saturn', a = Math.atan2(-b.v[1], -b.v[0]) + (rings ? -.9 : .9); return { a, yaw: Math.atan2(-Math.cos(a), -Math.sin(a)), tilt: rings ? 38 : 22 }; }
/** Bring the middle of the picture to the chosen thing as it gets closer, or to Earth when nothing is chosen. Zoomed all the way out, the Sun is in the middle. */
export function aim(S, k) {
  const c = S.sun, b = S.sel || S.bodies.find(b => b.name === 'Earth'), home = b?.of ? S.bodies.find(x => x.name === b.of) : b;
  if (!S.turned) { const to = c.to > 8 && home && home.group !== 'star' ? seat(home) : SOLAR; c.tilt += (to.tilt - c.tilt) * k; if (to.a) c.yaw += Math.atan2(Math.sin(to.yaw - c.yaw), Math.cos(to.yaw - c.yaw)) * k; }
  c.zoom *= (c.to / c.zoom) ** k; const t = Math.min(1, Math.log(c.zoom) / Math.log(4)), w = t * t * (3 - 2 * t);
  const to = home && !home.at ? squeeze(home.v) : [0, 0, 0], by = c.snap ? 1 : 1 - (1 - k) * w;   // from far away the aim moves at once, unseen, so the chosen thing never slides out of the picture on the way in
  c.on = c.on.map((x, i) => x + (to[i] - x) * by); c.mid = c.on.map(x => x * w); c.snap = false;
}
/** Turns a squeezed place into a point on the canvas. The third number is how near it is to the viewer. */
function camera(v, c) {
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
/** How far from the Sun each Voyager was, and where, on the day it crossed the edge of the Sun's wind. */
const CROSSED = { 'Voyager 1': -5236, 'Voyager 2': -2973 }; let crossings = null;
/** The heliosphere, drawn behind everything. It is too big to be anywhere once the picture is close in. Tap its edge at the top left. */
function edge(v, S, C, sun) {
  const b = S.bodies.find(b => b.group === 'edge'), alpha = Math.min(1, (3.4 - S.sun.zoom) / 1.6); if (!b || alpha <= 0) return; const { g } = v, on = b === S.sel, scale = r => Math.log(1 + r / NEAR) / TOP * C.P;
  const line = bubble(g, sun[0], sun[1], C.turn, scale, on ? { alpha, line: GOLD, wide: 1.6 } : { alpha }), p = line[Math.round(line.length * .34)], x = sun[0] + p[0], y = sun[1] + p[1];
  disc(g, x, y, 4, DUSK); g.strokeStyle = on ? GOLD : b.color; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, 3.5, 0, TAU); g.stroke();
  if (alpha > .5) put(v, b, x, y, 4, { on, name: on || S.group === 'planet' ? b.name : '', rank: 2 });
  if (on) { crossings ||= Object.entries(CROSSED).map(([name, day]) => { const p = S.bodies.find(b => b.name === name); return { name, at: squeeze(deep.drift(S.probes[name], day - S.probeDay[name]).slice(0, 3)), year: day < -4e3 ? 2012 : 2018, p }; }); for (const c of crossings) { const q = C.at(c.at), to = C.at(squeeze(c.p.v)); g.setLineDash([2, 4]); g.strokeStyle = SOFT; g.lineWidth = 1; g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(to[0], to[1]); g.stroke(); g.setLineDash([]); disc(g, q[0], q[1], 3, INK); say(v, `Crossed in ${c.year}`, q[0], q[1], 4, SOFT, 1); } }
}
/** A comet: a bright head, a wide pale tail and a thin blue one, both pointing away from the Sun. */
function comet(g, x, y, sun, r, on) {
  const n = Math.hypot(x - sun[0], y - sun[1]) || 1, a = Math.atan2(y - sun[1], x - sun[0]), long = r * 9; g.save(); g.translate(x, y); g.rotate(n > 2 ? a : 0);
  const dust = g.createLinearGradient(0, 0, long, 0); dust.addColorStop(0, 'rgba(255,246,226,.75)'); dust.addColorStop(1, 'rgba(255,246,226,0)'); g.fillStyle = dust; g.beginPath(); g.moveTo(0, -r * .9); g.quadraticCurveTo(long * .5, -r * .6, long * .92, r * 2.6); g.quadraticCurveTo(long * .4, r * 1.7, 0, r * .9); g.fill();
  const gas = g.createLinearGradient(0, 0, long * 1.15, 0); gas.addColorStop(0, 'rgba(150,205,255,.9)'); gas.addColorStop(1, 'rgba(150,205,255,0)'); g.fillStyle = gas; g.beginPath(); g.moveTo(0, -r * .7); g.lineTo(long * 1.15, -r * .9); g.lineTo(long * 1.15, -r * .3); g.lineTo(0, r * .3); g.fill();
  const head = g.createRadialGradient(0, 0, 0, 0, 0, r * 2.4); head.addColorStop(0, 'rgba(226,244,255,.95)'); head.addColorStop(.35, 'rgba(190,226,255,.5)'); head.addColorStop(1, 'rgba(190,226,255,0)'); g.fillStyle = head; g.beginPath(); g.arc(0, 0, r * 2.4, 0, TAU); g.fill(); g.restore(); disc(g, x, y, r * .7, on ? '#ffffff' : '#eef8ff');
}
/** Close up, planets have faces, and each has its best side to the viewer. Far off they are plain. */
function ball(v, S, C, b, p, r, d) {
  const s = C.turn(b.v.map(x => -x)), n = Math.hypot(...s), light = b.group === 'star' ? null : s.map(x => x / n), moon = moonsOf(S, b.name)[0], from = light ? seat(b).a : -Math.PI / 2 - SOLAR.yaw;
  if (r >= 9 && painted(b.name)) globe(v.g, b, S.map, C.turn, spun(b.name, d, d - S.offset / 1440, moon ? round(S, moon) * 3 : 60, [Math.cos(from), Math.sin(from), .4]), light, p[0], p[1], r, v.dpr);
  else { disc(v.g, p[0], p[1], r, b.color); if (r >= 10 && light) shade(v.g, p[0], p[1], r, [light[0], -light[1], light[2]], 5, .12); }
}
/** Saturn's rings, from 1.24 to 2.27 times as wide as the planet. The far half is drawn before the planet and the near half after it. */
function rings(v, C, p, near, size) {
  const [u, w] = frame('Saturn').map(C.turn), { g } = v, from = Math.atan2(-u[2], w[2]) + (near ? 0 : Math.PI);
  for (const [inner, outer, color] of [[1.24, 1.52, 'rgba(234,217,164,.35)'], [1.53, 1.95, 'rgba(244,230,190,.75)'], [2.03, 2.27, 'rgba(234,217,164,.55)']]) {
    g.fillStyle = color; g.beginPath();
    for (const [k, way] of [[size(outer), 1], [size(inner), -1]]) for (let i = 0; i <= 48; i++) { const a = from + (way > 0 ? i : 48 - i) / 48 * Math.PI, c = Math.cos(a), s = Math.sin(a); g.lineTo(p[0] + (u[0] * c + w[0] * s) * k, p[1] - (u[1] * c + w[1] * s) * k); }
    g.fill();
  }
}
/** What gets a name before anyone taps: the Sun and the kind chosen in the panel, and Voyager 1 beside the planets. Closer in there is room for more. */
const named = (S, b) => b.group === S.group || b.group === 'star' || S.sun.zoom > 3 || b.group === 'planet' && (S.group === 'moon' || S.sun.zoom > 1.6) || b.name === 'Voyager 1' && S.group === 'planet';

/** One planet and its moons, close up. It keeps its `plain` size until the picture is close, because each family has its own scale and Mars would look bigger than Jupiter. */
function family(v, S, C, d, b, p, moons, plain) {
  const { g } = v, most = far(S, moons.at(-1)), saturn = b.name === 'Saturn', lead = saturn ? .2 : 0, size = km => C.reach * (lead + (1 - lead) * Math.sqrt(km / most)), radius = Math.min(FULL * C.reach, .8 * size(far(S, moons[0])) / (saturn ? 1.5 : 1)), near = Math.max(0, Math.min(1, (C.reach / C.R - .2) / .4)), r = plain + (Math.max(plain, radius) - plain) * near, show = Math.min(1, (C.reach - SHOW) / 40);
  const place = (q, n = Math.hypot(...q)) => { const t = C.turn(q.map(x => x / n)), k = size(n * deep.AU); return [p[0] + t[0] * k, p[1] - t[1] * k, t[2] * k]; };
  const spots = show > 0 ? moons.map(m => ({ m, at: place(aside(S, m, d)) })) : [], ringed = k => Math.sqrt(k) * r;
  if (show > 0) for (const m of moons) {
    g.globalAlpha = show * .9; g.strokeStyle = m === S.sel ? GOLD : '#4d447f'; g.lineWidth = 1; g.beginPath(); const el = S.solar.moons[m.name];
    for (let i = 0; i <= 90; i++) { const q = place(el ? deep.moonAt(el, d, i * 4) : deep.moon(d + i / 90 * 27.32)); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); } g.stroke(); g.globalAlpha = 1;
  }
  const s = C.turn(b.v.map(x => -x)), n = Math.hypot(...s), sunny = [s[0] / n, -s[1] / n, s[2] / n];   // the way to the Sun, as good as the same for the planet and its moons
  const moon = ({ m, at }) => { const q = Math.max(3, Math.min(9, r * Math.sqrt(m.width / b.width))), on = m === S.sel; g.globalAlpha = show; disc(g, at[0], at[1], q + 1, DUSK); disc(g, at[0], at[1], q, m.color); if (q >= 4) shade(g, at[0], at[1], q, sunny, 1, .62); g.globalAlpha = 1; if (show > .4 || on) put(v, m, at[0], at[1], q, { on, name: on || C.reach > 90 ? m.name : '', color: INK, rank: 3 }); };
  spots.filter(s => s.at[2] < 0).forEach(moon); if (saturn) rings(v, C, p, false, ringed); ball(v, S, C, b, p, r, d); if (saturn) rings(v, C, p, true, ringed); spots.filter(s => s.at[2] >= 0).forEach(moon);
  return saturn ? ringed(2.27) : r;
}

export function solar(v, S, d) {
  const { g } = v, C = camera(v, S.sun), sel = S.sel, shown = S.bodies.filter(b => b.group !== 'moon' && !b.at).map(b => ({ b, p: C.at(squeeze(b.v)) })).sort((a, b) => a.p[2] - b.p[2]);
  const sun = C.at([0, 0, 0]); edge(v, S, C, sun); const dim = Math.max(.25, 1 - (S.sun.zoom - 4) / 12);
  for (const { b } of shown) if (b.group === 'planet' || b.group === 'dwarf' && S.group === 'dwarf' || b.name === 'Pluto' || b === sel || S.over === b) if (pathOf(S, b, d)) { g.globalAlpha = b === sel ? Math.max(.7, dim) : dim; line(g, C, trail(S, b, d), b === sel ? GOLD : b.group === 'planet' ? '#463e78' : b.group === 'dwarf' && S.group !== 'dwarf' ? '#322b5c' : LINE, b === sel ? 1.6 : 1); }
  g.globalAlpha = 1; belts(v, S, C, d);
  const L = C.P * Math.log(1 + DAYLIGHT / NEAR) / TOP; if (S.sun.zoom < 2 && S.group === 'probe') { g.setLineDash([2, 7]); g.strokeStyle = LINE; g.lineWidth = 1; g.beginPath(); g.arc(sun[0], sun[1], L, 0, TAU); g.stroke(); g.setLineDash([]); say(v, 'One day at the speed of light', sun[0] + L * .5, sun[1] - L * .8, 2, SOFT, 4); }
  if (sel?.group === 'probe') { g.setLineDash([4, 5]); line(g, C, [squeeze(sel.v), ...ahead(S, sel, d)], GOLD); g.setLineDash([]); }
  const close = C.reach > SHOW ? shown.filter(({ b }) => moonsOf(S, b.name).length) : [];
  for (const { b, p } of shown) {
    if (p[0] < -C.reach || p[1] < -C.reach || p[0] > v.W + C.reach || p[1] > v.H + C.reach) continue;
    if (b !== sel && b.group !== 'planet' && close.some(c => c.b !== b && Math.hypot(c.p[0] - p[0], c.p[1] - p[1]) < C.reach * 1.06)) continue;   // moons are drawn on a wider scale, so anything else in there would look like one of them
    const lost = sel?.of === b.name && C.reach <= SHOW, on = b === sel || lost, small = Math.max(.6, Math.min(1, C.R / 290)), grow = Math.min(2.2, S.sun.zoom ** .4) * small, moons = moonsOf(S, b.name); let r = b.group === 'star' ? 9 * grow : b.group === 'probe' ? 5 * small : b.group === 'planet' ? 6 * grow : 3.5 * Math.min(1.6, grow), quiet = !on && S.sun.zoom < 3 && b.group !== 'planet' && b.group !== 'star' && b.group !== S.group && b.name !== 'Voyager 1'; if (!moons.length && (b.group === 'planet' || b.group === 'star')) r = Math.max(r, C.reach * FULL);
    if (quiet) g.globalAlpha = .55;                                           // the ones that are not in the list stand back, and give way to names
    if (b.far) { g.strokeStyle = on ? GOLD : 'rgba(246,242,255,.2)'; g.lineWidth = 1; g.beginPath(); g.moveTo(sun[0], sun[1]); g.lineTo(p[0], p[1]); g.stroke(); }
    if (moons.length) r = family(v, S, C, d, b, p, moons, r); else if (b.group === 'probe') { if (on || S.sun.zoom > 3.2) sketch(g, craftOf(b), p[0], p[1], r = on ? 30 : 14, DUSK); else sent(g, p[0], p[1], (b.far ? 6 : 4) * small, INK); } else if (b.comet) comet(g, p[0], p[1], sun, r = on ? 6 : r, on); else { if (b.group === 'star') { const glow = g.createRadialGradient(p[0], p[1], r * .8, p[0], p[1], r * 2.6); glow.addColorStop(0, 'rgba(255,240,200,.5)'); glow.addColorStop(1, 'rgba(255,240,200,0)'); disc(g, p[0], p[1], r * 2.6, glow); } else disc(g, p[0], p[1], r + 1, DUSK); ball(v, S, C, b, p, r, d); }
    g.globalAlpha = 1; put(v, b, p[0], p[1], r, { on, quiet, name: lost ? sel.name : on || named(S, b) ? b.name : '', color: b.group === 'probe' || b.group === S.group ? INK : SOFT, rank: b.group === 'star' || b.group === S.group ? 1 : b.far || b.group === 'planet' ? 2 : 3 });
  }
  if (S.belt && S.sun.zoom < 4) for (const b of S.bodies) if (b.belt) {        // each belt has one place to tap, a small ring: at the front of it, or in the nearer swarm for the Trojans
    const front = -S.sun.yaw - Math.PI / 2, J = S.bodies.find(x => x.name === 'Jupiter')?.v, swarms = J && [1, -1].map(s => Math.atan2(J[1], J[0]) + s * 60 * RAD).sort((a, b) => Math.cos(a - front) - Math.cos(b - front));
    const a = b.belt === 't' ? swarms?.[1] ?? front : front + (b.belt === 'b' ? .5 : -.45), q = C.at(squeeze([b.at * Math.cos(a), b.at * Math.sin(a), 0])), on = b === sel;
    disc(g, q[0], q[1], 4, DUSK); g.strokeStyle = on ? GOLD : b.color; g.lineWidth = 1.5; g.beginPath(); g.arc(q[0], q[1], 3.5, 0, TAU); g.stroke();
    put(v, b, q[0], q[1], 4, { on, name: on || S.group === 'small' || S.group === 'planet' && b.belt !== 't' ? b.name : '', rank: 3 });
  }
}
