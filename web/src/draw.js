/* All the pictures. Each view fills `marks` with what can be tapped, and asks for labels, which are placed so that they never overlap. */
import { RAD, TAU, RE, unit, dot, look, position, toGround, turn, sun } from './orbit.js';
import { colorOf } from './browse.js';
import { nameOf, inSky } from './things.js';
import { eyes, night, over } from './far.js';
import { craftOf, sketch } from './craft.js';
import { ICE, frozen, terrain } from './terrain.js';
export const INK = '#f6f2ff', SOFT = '#c3bae3', GOLD = '#ffd36b', DUSK = '#1b1636', LINE = '#6a61a3';
const SEA = '#241e4a', LAND = '#463e7a';
const FACE = '"Alegreya Sans", system-ui, sans-serif';

export function begin(v) { v.marks = []; v.labels = []; v.taken = []; v.g.setTransform(v.dpr, 0, 0, v.dpr, 0, 0); v.g.fillStyle = DUSK; v.g.fillRect(0, 0, v.W, v.H); }
export const disc = (g, x, y, r, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
export const say = (v, text, x, y, r, color = SOFT, rank = 1) => v.labels.push({ text, x, y, r, color, rank });
/** Everything that can be tapped goes through here, in every view, except the thousands of plain dots in `crowd`, and stars that are only there to fill the sky. It leaves a mark to tap, a gold ring if it is the chosen one, and a name if there is one to show. */
export function put(v, item, x, y, r, { on = false, name = '', color = SOFT, rank = 2, halo = Math.max(r + 6, 10), ...more } = {}) {
  v.marks.push({ x, y, r, item, ...more }); if (on) ring(v.g, x, y, halo); if (name) say(v, name, x, y, on ? halo : r, on ? GOLD : color, on ? -.8 : rank);
}
/** The chosen satellite, drawn as itself if we know its looks, or else as a gold dot. Gives back how wide its ring should be. */
export function chosenOne(g, s, x, y, size = 20) { const shapes = craftOf(s); if (!shapes) { disc(g, x, y, 6, DUSK); disc(g, x, y, 5, GOLD); return 11; } disc(g, x, y, size + 5, 'rgba(27,22,54,.8)'); sketch(g, shapes, x, y, size); return size + 6; }
/** Put labels where they fit, most important first. Names never cover each other. The most important may cover small dots, and the rest are left out if there is no room. Whatever the pointer is over always says its name. */
export function finish(v) {
  const { g, W, H } = v, over = v.over && v.marks.find(m => m.item === v.over);
  if (over) { const r = Math.max(over.r + 4, 7); if (!v.over.figure) { g.strokeStyle = INK; g.lineWidth = 1.5; g.beginPath(); g.arc(over.x, over.y, r, 0, TAU); g.stroke(); } const known = v.labels.find(l => l.x === over.x && l.y === over.y); if (known) known.rank = -1; else say(v, nameOf(v.over), over.x, over.y, r, INK, -1); }
  const used = v.marks.filter(m => m.r > 2 && !m.quiet).map(m => [m.x - m.r, m.y - m.r, m.r * 2, m.r * 2, m]).concat(v.taken);
  v.labels.sort((a, b) => a.rank - b.rank); const names = [...v.taken];
  for (const l of v.labels) {
    g.font = `500 16px ${FACE}`; const w = g.measureText(l.text).width, d = l.r + 6;
    const spots = [[l.x + d, l.y - 9], [l.x - d - w, l.y - 9], [l.x - w / 2, l.y - d - 18], [l.x - w / 2, l.y + d - 2]].map(q => [...q, used]); if (l.rank < 1) spots.push(...spots.map(([x, y]) => [x, y, names]));
    for (const [x, y, full] of spots) {
      if (x < 6 || y < 4 || x + w > W - 6 || y + 18 > H - (v.foot || 0)) continue;
      if (full.some(u => x < u[0] + u[2] + 3 && x + w > u[0] - 3 && y < u[1] + u[3] && y + 18 > u[1] && !(u[4] && Math.hypot(u[4].x - l.x, u[4].y - l.y) < 1))) continue;
      used.push([x, y, w, 18]); names.push([x, y, w, 18]); g.lineWidth = 4; g.lineJoin = 'round'; g.strokeStyle = DUSK; g.strokeText(l.text, x, y + 14); g.fillStyle = l.color; g.fillText(l.text, x, y + 14); break;
    }
  }
}
export const ring = (g, x, y, r, color = GOLD, wide = 2) => { g.strokeStyle = color; g.lineWidth = wide; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); };
/** A soft light that fades to nothing, from `near` to `far`. `alpha` is how strong it starts, as two hex digits. */
export function glow(g, x, y, near, far, color, alpha = '88') { const q = g.createRadialGradient(x, y, near, x, y, far); q.addColorStop(0, color + alpha); q.addColorStop(1, color + '00'); disc(g, x, y, far, q); }
/** A small ring to tap, for something too big to have one place of its own. */
export const marker = (g, x, y, color) => { disc(g, x, y, 4, DUSK); ring(g, x, y, 3.5, color, 1.5); };
/** A straight line from one point to another, in dashes if there are any. */
export function link(g, a, b, color, wide = 1, dash = []) { g.strokeStyle = color; g.lineWidth = wide; g.setLineDash(dash); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); g.setLineDash([]); }

/** A small diamond. Satellites in the sky are diamonds, so that none passes for a star. */
const gem = (g, x, y, r, fill) => { g.fillStyle = fill; g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.fill(); };

/** The part of the canvas between the place button and the time slider. */
export const room = v => { const top = v.head || 0, H = v.H - (v.foot || 0) - top; return { H, Y: top + H / 2 }; };

// ── The globe ──
export function projector(v, cam) {
  const a = cam.lat * RAD, o = cam.lon * RAD, r = [-Math.sin(o), Math.cos(o), 0], u = [-Math.sin(a) * Math.cos(o), -Math.sin(a) * Math.sin(o), Math.cos(a)], f = unit(cam.lat, cam.lon);
  const { H, Y } = room(v), R = Math.min(v.W, H) / 2 * cam.zoom, X = v.W / 2;
  return { R, X, Y, f, at: p => [X + R * dot(p, r), Y - R * dot(p, u), dot(p, f)], angle: p => Math.atan2(dot(p, u), dot(p, r)), rim: a => [X + R * Math.cos(a), Y - R * Math.sin(a)] };
}
let shapes = null;
/** The map as points on the globe, worked out once. */
export const ground = map => shapes ||= { land: solid(map.land), lakes: solid(map.lakes), borders: solid(map.borders), cold: map.land.map(frozen), ways: map.land.map(way) };
/** Map lines as points on the globe. Long edges get points along the way, or a border like the 49th parallel would cut a straight chord. */
const solid = list => list.map(l => {
  const out = [];
  for (let i = 0; i < l.length; i += 2) {
    const lon = l[i] / 10, lat = l[i + 1] / 10, east = i + 2 < l.length ? l[i + 2] / 10 - lon : 0, north = i + 2 < l.length ? l[i + 3] / 10 - lat : 0;
    const steps = Math.abs(east) > 180 ? 1 : Math.max(1, Math.ceil(Math.max(Math.abs(east), Math.abs(north)) / 3));
    for (let k = 0; k < steps; k++) out.push(unit(lat + north * k / steps, lon + east * k / steps));
  }
  return out;
});
/** Which way around the map an outline runs: 1 if the land is on the left, -1 if it is on the right. */
const way = l => { let area = 0; for (let i = 0, j = l.length - 2; i < l.length; j = i, i += 2) area += l[j] * l[i + 1] - l[i] * l[j + 1]; return Math.sign(area); };
/** The middle of an outline and how far it reaches from there, to skip it quickly when it is out of view. */
const cap = ring => { const m = [0, 1, 2].map(i => ring.reduce((n, p) => n + p[i], 0)), n = Math.hypot(...m) || 1, dir = m.map(x => x / n); return { dir, r: Math.acos(Math.max(-1, ring.reduce((w, p) => Math.min(w, dot(p, dir)), 1))) + .001 }; };
/** Fill an outline that may go around the far side of Earth. There it follows the edge of the disc, and never cuts across. `spot` gives a point its place, and whether it is in view. `angle` is its direction from the middle, `rim` a point on the edge.
    An outline that runs the wrong way around the middle has the far side of Earth in it, so what is in view is everything else. */
export function outline(g, ring, way, color, { spot, angle, rim, whole, up, reach }) {
  const c = ring.cap ||= cap(ring); if (Math.acos(Math.max(-1, Math.min(1, dot(c.dir, up)))) > reach + c.r) return false;
  let near = false, last = null, out = false, sum = 0; g.beginPath();
  for (let i = 0; i <= ring.length; i++) {
    const q = ring[i % ring.length], p = spot(q), a = angle(q);
    if (last !== null) { const by = a - last - Math.round((a - last) / TAU) * TAU; sum += by; if (out && !p[2]) for (let k = 1, n = Math.ceil(Math.abs(by) / .05); k < n; k++) g.lineTo(...rim(last + by * k / n)); }
    g.lineTo(p[0], p[1]); last = a; out = !p[2]; near ||= p[2];
  }
  if (!near) return false; g.closePath(); if (Math.round(sum / TAU) * way < 0) whole(); g.fillStyle = color; g.fill('evenodd'); return true;
}
/** The dark side of a ball lit from `s`, in faint steps, so that no edge shows. The third number of `s` points at the viewer. */
export function shade(g, X, Y, R, s, steps = 8, alpha = .055) {
  const tilt = Math.atan2(s[1], s[0]), k = Math.max(-1, Math.min(1, s[2])); g.save(); g.beginPath(); g.arc(X, Y, R, 0, TAU); g.clip();
  for (let step = 0; step < steps; step++) {
    g.save(); g.translate(X, Y); g.rotate(tilt); g.translate(-step * .28 / steps * R * Math.sqrt(1 - k * k), 0); g.fillStyle = `rgba(18,13,40,${alpha})`;
    g.beginPath(); g.arc(0, 0, R + 2, Math.PI / 2, Math.PI * 1.5); g.ellipse(0, 0, Math.abs(k * R), R + 2, 0, -Math.PI / 2, Math.PI / 2, k > 0); g.fill(); g.restore();
  }
  g.restore();
}
export function earth(v, P, d, { borders = false, night = true } = {}) {
  const { g, map } = v, { R, X, Y, at } = P; ground(map);
  disc(g, X, Y, R, SEA); g.save(); g.beginPath(); g.arc(X, Y, R, 0, TAU); g.clip();
  const how = { spot: q => { const p = at(q); return p[2] < 0 ? [...P.rim(P.angle(q)), false] : [p[0], p[1], true]; }, angle: P.angle, rim: P.rim, up: P.f, reach: Math.PI / 2, whole: () => { g.moveTo(X + R + 2, Y); g.arc(X, Y, R + 2, 0, TAU); } };
  shapes.land.forEach((l, i) => outline(g, l, shapes.ways[i], shapes.cold[i] ? ICE : LAND, how)); for (const x of terrain(v.terrain)) outline(g, x.points, 0, x.color, how); for (const l of shapes.lakes) outline(g, l, 0, SEA, how);
  if (borders) { g.strokeStyle = SEA; g.lineWidth = 1.2; g.beginPath(); for (const l of shapes.borders) { let pen = false; for (const q of l) { const p = at(q); if (p[2] < .2) { pen = false; continue; } pen ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); pen = true; } } g.stroke(); }
  if (night) { const s = at(toGround(sun(d), turn(d))); shade(g, X, Y, R, [(s[0] - X) / R, (s[1] - Y) / R, s[2]], 4, .05); }
  g.restore(); g.strokeStyle = LINE; g.lineWidth = 1; g.beginPath(); g.arc(X, Y, R, 0, TAU); g.stroke();
}
const hidden = (p, P) => p[2] < 0 && Math.hypot(p[0] - P.X, p[1] - P.Y) < P.R;
const scale = p => [p[0] / RE, p[1] / RE, p[2] / RE];
export function here(v, P, place) { const p = P.at(place.u); if (p[2] < 0) return; disc(v.g, p[0], p[1], 7, DUSK); ring(v.g, p[0], p[1], 6); v.taken.push([p[0] - 6, p[1] - 6, 12, 12]); say(v, place.mine ? 'You' : place.name, p[0], p[1], 8, GOLD, 0); }

/** Satellites on the globe, colored by kind. `lead` picks the ones drawn large, with a name and a trail. The rest are small, and get names when there is room for them. */
export function satellites(v, P, d, sats, { sel, lead, trails, names, lines, place }) {
  const { g } = v, G = turn(d), home = lines && P.at(place.u);
  for (const s of sats) {
    const pos = toGround(position(s, d), G), p = P.at(scale(pos)); if (hidden(p, P) || s !== sel && p[1] > v.H - (v.foot || 0)) continue;
    if (lines && home[2] > -.1 && look(place, pos).el > 10) { g.strokeStyle = 'rgba(255,211,107,.45)'; g.lineWidth = 1; g.beginPath(); g.moveTo(home[0], home[1]); g.lineTo(p[0], p[1]); g.stroke(); }
    if (trails && lead(s)) { g.lineWidth = 2; g.lineCap = 'butt'; let a = p; const span = Math.min(8, 1440 / s.mm / 14) / 1440; for (let k = 1; k <= 8; k++) { const t = d - span * k / 8, b = P.at(scale(toGround(position(s, t), G))); if (hidden(b, P)) break; g.strokeStyle = `rgba(246,242,255,${.55 * (1 - k / 9)})`; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); a = b; } }
    const on = s === sel, big = lead(s), r = big || on ? 5 : 3; let halo; if (on) halo = chosenOne(g, s, p[0], p[1]); else { disc(g, p[0], p[1], r + 1, DUSK); disc(g, p[0], p[1], r, colorOf(s)); }
    put(v, s, p[0], p[1], r, { on, halo, name: names || big || on ? s.title : '', color: big ? INK : SOFT, rank: big ? 1 : 2 });
  }
  if (sel) { g.strokeStyle = 'rgba(255,211,107,.8)'; g.lineWidth = 1.4; g.beginPath(); let pen = false; for (let k = 0; k <= 180; k++) { const p = P.at(scale(toGround(position(sel, d + k / 180 / sel.mm), G))); if (hidden(p, P)) { pen = false; continue; } pen ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); pen = true; } g.stroke(); }
}
/** Long lists: thousands of plain dots. */
export function crowd(v, P, d, list) {
  const { g } = v, G = turn(d), c = Math.cos(G), s = Math.sin(G), o = [0, 0, 0];
  const big = list.length > 3000 ? 1.6 : 2.6;
  for (const [kind, color] of [['o', SOFT], ['s', '#8fa9ff']]) { g.fillStyle = color; for (const q of list) { if (q.kind !== kind) continue; position(q, d, o); const p = P.at([(o[0] * c + o[1] * s) / RE, (o[1] * c - o[0] * s) / RE, o[2] / RE]); if (hidden(p, P) || p[0] < 0 || p[0] > v.W) continue; g.fillRect(p[0] - big / 2, p[1] - big / 2, big, big); v.marks.push({ x: p[0], y: p[1], r: 1, item: q }); } }
}

// ── The sky over one place ──
/** Which way the Sun lights the Moon, as seen in the dome: across the picture, down it, and toward the viewer. */
function moonlight(moon, sun, at) {
  const m = unit(moon.el, moon.az), s = unit(sun.el, sun.az), c = dot(m, s), q = m.map((x, i) => x + (s[i] - x) * .02), n = Math.hypot(...q), here = at(moon.az, moon.el);
  const there = at(Math.atan2(q[1], q[0]) / RAD, Math.asin(q[2] / n) / RAD), a = Math.atan2(there[1] - here[1], there[0] - here[0]), w = Math.sqrt(Math.max(0, 1 - c * c)); return [Math.cos(a) * w, Math.sin(a) * w, -c];
}
/** The stars of the night. Each comes out when it is dark enough for it, as in the list beside the picture. The brightest few have names. A chosen one shows by day as well, so that people know where it is. */
function starlight(v, { at, small, quiet, place, stars, galaxies, dots, sel, sunEl, d }) {
  const { g } = v, up = q => { const l = over(place, q.dir, d); return l.el > 0 && at(l.az, l.el); }, size = mag => Math.max(.9, 3.1 - mag * .62) * small, strength = b => sunEl < night(b) ? Math.min(1, .35 + (night(b) - sunEl) / 6) : 0;
  for (const q of dots) { const a = strength(q); if (!a || small < .6 && q.mag > 3) continue; const p = up(q); g.globalAlpha = a * .8; if (p) disc(g, ...p, size(q.mag), '#e6e6ff'); }
  const show = b => { const on = b === sel, a = on ? 1 : strength(b); if (b.el < 0 || !a || !eyes(b)) return; const p = at(b.az, b.el), r = b.galaxy ? 4.5 * small : Math.max(1.6, size(b.mag)); g.globalAlpha = a;
    if (b.galaxy || b.cloud) glow(g, ...p, 0, r * 1.6, '#e6ecff', '80'); else { disc(g, ...p, r * 2.1, b.color + '33'); disc(g, ...p, r, b.color); }
    g.globalAlpha = 1; put(v, b, ...p, r, { on, name: on || few.has(b) && !quiet ? b.name : '', color: SOFT, rank: 1, el: b.el, az: b.az, small: !few.has(b) }); };
  const few = new Set([...stars].filter(s => s.el > 8).sort((a, b) => a.mag - b.mag).slice(0, 4)); [...stars, ...galaxies].forEach(show); g.globalAlpha = 1;
}
export function skyDome(v, { d, face, place, sats, bodies, stars, galaxies, dots, sel, sunEl, aim, overlay, quiet, hidden = new Set() }) {
  const { g } = v, { H, Y } = room(v), R = Math.min(v.W / 2 - (v.W > 480 ? 50 : 36), H / 2 - 30), X = v.W / 2, mix = (a, b, t) => a.map((q, i) => Math.round(q + (b[i] - q) * t));
  const t = Math.max(0, Math.min(1, (sunEl + 14) / 18)), top = mix([30, 24, 62], [72, 112, 184], t), edge = t < .55 ? mix([54, 45, 104], [236, 146, 120], t / .55) : mix([236, 146, 120], [156, 190, 230], (t - .55) / .45);
  const sh = g.createRadialGradient(X, Y, 0, X, Y, R); sh.addColorStop(0, `rgb(${top})`); sh.addColorStop(.6, `rgb(${mix(top, edge, .25)})`); sh.addColorStop(1, `rgb(${edge})`); disc(g, X, Y, R, sh);
  const small = Math.max(.5, Math.min(1, R / 300));                            // on a phone, or the Moon would cover its neighbors
  const at = (az, el) => { const a = (az - face) * RAD, r = R * (90 - el) / 90; return [X + r * Math.sin(a), Y + r * Math.cos(a)]; };       // you are looking up, so east is left of north
  g.textAlign = 'center'; g.font = '21px Marcellus, Georgia, serif';
  ['North', 'East', 'South', 'West'].forEach((n, i) => { const a = (i * 90 - face) * RAD, x = X + (R + 17) * Math.sin(a), y = Y + (R + 17) * Math.cos(a); g.fillStyle = INK; g.save(); g.translate(x, y); let q = -a; if (Math.cos(a) < -.01) q += Math.PI; g.rotate(q); g.fillText(n, 0, 7); g.restore(); v.taken.push([x - 13, y - 26, 26, 52]); }); g.textAlign = 'left';
  if (sel?.mm) { g.strokeStyle = GOLD; g.lineWidth = 1.5; g.setLineDash([5, 5]); g.beginPath(); let pen = false; const span = Math.min(.06, .3 / sel.mm); for (let k = -30; k <= 60; k++) { const q = d + span * k / 60, l = look(place, toGround(position(sel, q), turn(q))); if (l.el < 0) { pen = false; continue; } const p = at(l.az, l.el); pen ? g.lineTo(...p) : g.moveTo(...p); pen = true; } g.stroke(); g.setLineDash([]); }
  overlay?.({ at, X, Y, R, small, sunEl });
  starlight(v, { at, small, quiet, place, ...hidden.has('t') ? { stars: [sel].filter(x => x?.ly && !x.galaxy), galaxies: [sel].filter(x => x?.galaxy), dots: [] } : { stars, galaxies, dots }, sel, sunEl, d });
  for (const b of bodies) { if (!inSky(b) || b !== sel && hidden.has(b.name === 'Sun' || b.name === 'Moon' ? 'm' : 'p') || b.name === 'Neptune' && b !== sel || b.el < 0) continue; const p = at(b.az, b.el), r = small * (b.name === 'Sun' ? 15 : b.name === 'Moon' ? 11 : 6); disc(g, ...p, r + 2, DUSK); disc(g, ...p, r, b.color); if (b.name === 'Moon') shade(g, ...p, r, moonlight(b, bodies.find(x => x.name === 'Sun'), at), 1, .78); put(v, b, ...p, r, { on: b === sel, name: b.name, color: INK, rank: b.name === 'Moon' ? -.5 : 0, el: b.el, az: b.az }); }
  const G = turn(d); for (const s of sats) { const l = look(place, toGround(position(s, d), G)); if (l.el < 0) continue; const p = at(l.az, l.el), on = s === sel, big = on || !!s.topics?.includes('l'), r = big ? 4 : sats.length > 60 ? 1.5 : 2.5; let halo; if (on) halo = chosenOne(g, s, ...p, 17); else { gem(g, ...p, r + 2.2, DUSK); gem(g, ...p, r + 1, colorOf(s)); } put(v, s, ...p, r, { on, halo, name: big || sats.length < 16 ? s.title : '', color: big ? INK : SOFT, rank: big ? 2 : 3, el: l.el, az: l.az, small: !big }); }
  if (aim?.el > 0) { const [x, y] = at(aim.az, aim.el); g.strokeStyle = GOLD; g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, 26, 0, TAU); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.moveTo(x + i * 26, y + j * 26); g.lineTo(x + i * 34, y + j * 34); } g.stroke(); }   // where the phone points
}
