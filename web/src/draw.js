/* All the pictures. Each view fills `marks` with what can be tapped, and asks for labels, which are placed so that they never overlap. */
import { RAD, TAU, RE, unit, dot, look, position, toGround, turn, sun, milesBetween } from './orbit.js';
import * as deep from './deep.js';
import { colorOf } from './browse.js';
export const INK = '#f6f2ff', SOFT = '#c3bae3', GOLD = '#ffd36b', DUSK = '#1b1636';
const SEA = '#241e4a', LAND = '#463e7a', LINE = '#6a61a3';
const FACE = '"Alegreya Sans", system-ui, sans-serif';

export function begin(v) { v.marks = []; v.labels = []; v.taken = []; v.g.setTransform(v.dpr, 0, 0, v.dpr, 0, 0); v.g.fillStyle = DUSK; v.g.fillRect(0, 0, v.W, v.H); }
export const disc = (g, x, y, r, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
export const say = (v, text, x, y, r, color = SOFT, rank = 1) => v.labels.push({ text, x, y, r, color, rank });
/** Put labels where they fit, most important first. A label with no room is left out. */
export function finish(v) {
  const { g, W, H } = v, used = v.marks.filter(m => m.r > 2).map(m => [m.x - m.r, m.y - m.r, m.r * 2, m.r * 2, m]).concat(v.taken);
  v.labels.sort((a, b) => a.rank - b.rank);
  for (const l of v.labels) {
    g.font = `500 16px ${FACE}`; const w = g.measureText(l.text).width, d = l.r + 6;
    for (const [x, y] of [[l.x + d, l.y - 9], [l.x - d - w, l.y - 9], [l.x - w / 2, l.y - d - 18], [l.x - w / 2, l.y + d - 2]]) {
      if (x < 6 || y < 4 || x + w > W - 6 || y + 18 > H - (v.foot || 0)) continue;
      if (used.some(u => x < u[0] + u[2] + 3 && x + w > u[0] - 3 && y < u[1] + u[3] && y + 18 > u[1] && !(u[4] && Math.hypot(u[4].x - l.x, u[4].y - l.y) < 1))) continue;
      used.push([x, y, w, 18]); g.lineWidth = 4; g.lineJoin = 'round'; g.strokeStyle = DUSK; g.strokeText(l.text, x, y + 14); g.fillStyle = l.color; g.fillText(l.text, x, y + 14); break;
    }
  }
}
export const ring = (g, x, y, r) => { g.strokeStyle = GOLD; g.lineWidth = 2; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); };

/** The part of the canvas between the place button and the time slider. */
export const room = v => { const top = v.head || 0, H = v.H - (v.foot || 0) - top; return { H, Y: top + H / 2 }; };

// ── The globe ──
export function projector(v, cam) {
  const a = cam.lat * RAD, o = cam.lon * RAD, r = [-Math.sin(o), Math.cos(o), 0], u = [-Math.sin(a) * Math.cos(o), -Math.sin(a) * Math.sin(o), Math.cos(a)], f = unit(cam.lat, cam.lon);
  const { H, Y } = room(v), R = Math.min(v.W, H) / 2 * cam.zoom, X = v.W / 2;
  return { R, X, Y, at: p => [X + R * dot(p, r), Y - R * dot(p, u), dot(p, f)] };
}
let shapes = null;
/** The map as points on the globe, worked out once. */
export const ground = map => shapes ||= { land: solid(map.land), lakes: solid(map.lakes), borders: solid(map.borders) };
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
export function earth(v, P, d, { borders = false, night = true } = {}) {
  const { g, map } = v, { R, X, Y, at } = P; ground(map);
  disc(g, X, Y, R, SEA); g.save(); g.beginPath(); g.arc(X, Y, R, 0, TAU); g.clip();
  const fill = (list, color) => {
    g.fillStyle = color;
    for (const ringPts of list) {
      let near = false; g.beginPath();
      for (const q of ringPts) { let p = at(q); if (p[2] < 0) { const h = Math.hypot(p[0] - X, p[1] - Y) || 1; p = [X + (p[0] - X) / h * R, Y + (p[1] - Y) / h * R]; } else near = true; g.lineTo(p[0], p[1]); }
      if (near) g.fill();
    }
  };
  fill(shapes.land, LAND); fill(shapes.lakes, SEA);
  if (borders) { g.strokeStyle = SEA; g.lineWidth = 1.2; g.beginPath(); for (const l of shapes.borders) { let pen = false; for (const q of l) { const p = at(q); if (p[2] < .2) { pen = false; continue; } pen ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); pen = true; } } g.stroke(); }
  if (night) {                                                  // eight faint steps from day to night, so no edge shows
    const s = at(toGround(sun(d), turn(d))), tilt = Math.atan2(s[1] - Y, s[0] - X);
    for (let step = 0; step < 8; step++) {
      const drop = step * .035;
      const k = Math.max(-1, Math.min(1, s[2])), w = k * R; g.save(); g.translate(X, Y); g.rotate(tilt); g.translate(-drop * R * Math.sqrt(1 - k * k), 0); g.fillStyle = 'rgba(18,13,40,.055)';
      g.beginPath(); g.arc(0, 0, R + 2, Math.PI / 2, Math.PI * 1.5); g.ellipse(0, 0, Math.abs(w), R + 2, 0, -Math.PI / 2, Math.PI / 2, k > 0); g.fill(); g.restore();
    }
  }
  g.restore(); g.strokeStyle = LINE; g.lineWidth = 1; g.beginPath(); g.arc(X, Y, R, 0, TAU); g.stroke();
}
const hidden = (p, P) => p[2] < 0 && Math.hypot(p[0] - P.X, p[1] - P.Y) < P.R;
const scale = p => [p[0] / RE, p[1] / RE, p[2] / RE];
export function here(v, P, place) { const p = P.at(place.u); if (p[2] < 0) return null; disc(v.g, p[0], p[1], 7, DUSK); ring(v.g, p[0], p[1], 6); v.taken.push([p[0] - 6, p[1] - 6, 12, 12]); say(v, place.mine ? 'You' : place.name, p[0], p[1], 8, GOLD, 0); return p; }

/** Satellites on the globe, colored by kind. `lead` picks the ones drawn large, with a name and a trail. The rest are small, and get names when there is room for them. */
export function satellites(v, P, d, sats, { sel, lead, trails, names, lines, place }) {
  const { g } = v, G = turn(d), home = lines && P.at(place.u);
  for (const s of sats) {
    const pos = toGround(position(s, d), G), p = P.at(scale(pos)); if (hidden(p, P)) continue;
    if (lines && home[2] > -.1 && look(place, pos).el > 10) { g.strokeStyle = 'rgba(255,211,107,.45)'; g.lineWidth = 1; g.beginPath(); g.moveTo(home[0], home[1]); g.lineTo(p[0], p[1]); g.stroke(); }
    if (trails && lead(s)) { g.lineWidth = 2; g.lineCap = 'butt'; let a = p; const span = Math.min(8, 1440 / s.mm / 14) / 1440; for (let k = 1; k <= 8; k++) { const t = d - span * k / 8, b = P.at(scale(toGround(position(s, t), G))); if (hidden(b, P)) break; g.strokeStyle = `rgba(246,242,255,${.55 * (1 - k / 9)})`; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); a = b; } }
    const on = s === sel, big = lead(s), r = big || on ? 5 : 3; disc(g, p[0], p[1], r + 1, DUSK); disc(g, p[0], p[1], r, on ? GOLD : colorOf(s)); v.marks.push({ x: p[0], y: p[1], r, item: s });
    if (on) ring(g, p[0], p[1], 11);
    if (names || big || on) say(v, s.title, p[0], p[1], on ? 11 : r, on ? GOLD : big ? INK : SOFT, on ? 0 : big ? 1 : 2);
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
export function skyDome(v, { d, face, place, sats, bodies, sel, sunEl, aim }) {
  const { g } = v, { H, Y } = room(v), R = Math.min(v.W / 2 - 36, H / 2 - 30), X = v.W / 2, mix = (a, b, t) => a.map((q, i) => Math.round(q + (b[i] - q) * t));
  const t = Math.max(0, Math.min(1, (sunEl + 14) / 18)), top = mix([30, 24, 62], [72, 112, 184], t), edge = t < .55 ? mix([54, 45, 104], [236, 146, 120], t / .55) : mix([236, 146, 120], [156, 190, 230], (t - .55) / .45);
  const sh = g.createRadialGradient(X, Y, 0, X, Y, R); sh.addColorStop(0, `rgb(${top})`); sh.addColorStop(.6, `rgb(${mix(top, edge, .25)})`); sh.addColorStop(1, `rgb(${edge})`); disc(g, X, Y, R, sh);
  const at = (az, el) => { const a = (az - face) * RAD, r = R * (90 - el) / 90; return [X + r * Math.sin(a), Y + r * Math.cos(a)]; };       // you are looking up, so east is left of north
  g.textAlign = 'center'; g.font = '21px Marcellus, Georgia, serif';
  ['North', 'East', 'South', 'West'].forEach((n, i) => { const a = (i * 90 - face) * RAD, x = X + (R + 17) * Math.sin(a), y = Y + (R + 17) * Math.cos(a); g.fillStyle = INK; g.save(); g.translate(x, y); let q = -a; if (Math.cos(a) < -.01) q += Math.PI; g.rotate(q); g.fillText(n, 0, 7); g.restore(); v.taken.push([x - 13, y - 26, 26, 52]); }); g.textAlign = 'left';
  if (sel?.mm) { g.strokeStyle = GOLD; g.lineWidth = 1.5; g.setLineDash([5, 5]); g.beginPath(); let pen = false; const span = Math.min(.06, .3 / sel.mm); for (let k = -30; k <= 60; k++) { const q = d + span * k / 60, l = look(place, toGround(position(sel, q), turn(q))); if (l.el < 0) { pen = false; continue; } const p = at(l.az, l.el); pen ? g.lineTo(...p) : g.moveTo(...p); pen = true; } g.stroke(); g.setLineDash([]); }
  for (const b of bodies) { if (b.probe || b.name === 'Earth' || b.name === 'Neptune' && sel?.name !== 'Neptune' || b.el < 0) continue; const p = at(b.az, b.el), r = b.name === 'Sun' ? 15 : b.name === 'Moon' ? 11 : 6; disc(g, ...p, r + 2, DUSK); disc(g, ...p, r, b.color); v.marks.push({ x: p[0], y: p[1], r, item: b, el: b.el, az: b.az }); if (b === sel || b.name === sel?.name) ring(g, ...p, r + 5); say(v, b.name, ...p, r, INK, 0); }
  const G = turn(d); for (const s of sats) { const l = look(place, toGround(position(s, d), G)); if (l.el < 0) continue; const p = at(l.az, l.el), on = s === sel, big = on || !!s.topics?.includes('l'), r = big ? 4 : sats.length > 60 ? 1.5 : 2.5; disc(g, ...p, on ? 13 : r + 1.5, on ? 'rgba(27,22,54,.55)' : DUSK); disc(g, ...p, r, on ? GOLD : colorOf(s)); if (on) ring(g, ...p, 10); v.marks.push({ x: p[0], y: p[1], r, item: s, el: l.el, az: l.az, small: !big }); if (big || sats.length < 16) say(v, s.title, ...p, on ? 10 : r, on ? GOLD : big ? INK : SOFT, on ? 0 : big ? 2 : 3); }
  if (aim?.el > 0) { const [x, y] = at(aim.az, aim.el); g.strokeStyle = GOLD; g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, 26, 0, TAU); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.moveTo(x + i * 26, y + j * 26); g.lineTo(x + i * 34, y + j * 34); } g.stroke(); }   // where the phone points
}

// ── Balloons: a stem shows how high each one is ──
const height = b => { const m = Math.round(b.alt / 1609.344); return m === 1 ? '1 mile up' : `${m} miles up`; };
const TALL = 78, TOP = 35000;
export function balloons(v, P, list, { sel, path, place, cities, stateOf }) {
  const { g } = v;
  for (const c of cities) { const p = P.at(c.u); if (p[2] < .3 || c.name === place.name) continue; g.fillStyle = SOFT; g.fillRect(p[0] - 1.5, p[1] - 1.5, 3, 3); say(v, c.name, p[0], p[1], 2, SOFT, 3); }
  if (path?.length) { g.strokeStyle = GOLD; g.setLineDash([5, 5]); g.lineWidth = 1.5; g.beginPath(); path.forEach((q, i) => { const p = P.at(unit(q[0], q[1])); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }); g.stroke(); g.setLineDash([]); const e = P.at(unit(...path.at(-1))); g.lineWidth = 3; g.beginPath(); g.moveTo(e[0] - 6, e[1] - 6); g.lineTo(e[0] + 6, e[1] + 6); g.moveTo(e[0] + 6, e[1] - 6); g.lineTo(e[0] - 6, e[1] + 6); g.stroke(); }
  const named = new Set(), spots = [];                                       // where balloons crowd together, only the one nearest home says its height
  for (const b of [...list].sort((a, c) => milesBetween(place, a) - milesBetween(place, c))) { const p = P.at(unit(b.lat, b.lon)), y = p[1] - b.alt / TOP * TALL; if (spots.every(q => Math.hypot(q[0] - p[0], (q[1] - y) * 2) > 90)) { spots.push([p[0], y]); named.add(b.id); } }
  for (const b of [...list].sort((a, c) => c.lat - a.lat)) {
    const p = P.at(unit(b.lat, b.lon)); if (p[2] < .3) continue; const on = b === sel || b.id === sel?.id, st = stateOf(b), h = st === 'quiet' ? 0 : b.alt / TOP * TALL, x = p[0], y = p[1] - h, color = on ? GOLD : st === 'down' || st === 'quiet' ? SOFT : INK;
    if (st === 'down' || st === 'quiet') { g.strokeStyle = color; g.lineWidth = 1.6; g.beginPath(); g.arc(x, y, 3.5, 0, TAU); g.stroke(); v.marks.push({ x, y, r: 5, item: b }); if (on) { ring(g, x, y, 11); say(v, 'Last heard here', x, y, 11, GOLD, 0); } continue; }
    g.strokeStyle = color; g.globalAlpha = .55; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, p[1]); g.lineTo(x, y); g.stroke(); g.globalAlpha = 1; g.fillStyle = color; g.beginPath(); g.ellipse(x, p[1], 4, 1.6, 0, 0, TAU); g.fill();
    g.beginPath(); if (st !== 'falling') { g.ellipse(x, y - 7, 6.5, 8, 0, 0, TAU); g.fill(); } else { g.arc(x, y - 5, 8, Math.PI, 0); g.closePath(); g.fill(); g.strokeStyle = color; g.lineWidth = 1; g.beginPath(); g.moveTo(x - 8, y - 5); g.lineTo(x, y + 4); g.lineTo(x + 8, y - 5); g.stroke(); }
    v.marks.push({ x, y: y - 6, r: 9, item: b }); if (on) ring(g, x, y - 5, 15); if (on || named.has(b.id)) say(v, height(b), x, y - 6, on ? 15 : 8, on ? GOLD : INK, on ? 0 : 1);
  }
}

// ── The solar system, seen from above. Distance is squeezed so that Voyager and Mercury both fit. ──
const squeeze = r => Math.log(1 + r / .3) / Math.log(1 + 190 / .3), DAYLIGHT = 173.145;
export function solar(v, { d, bodies, sel, turnBy, zoom, path }) {
  const { g } = v, { H, Y } = room(v), R = Math.min(v.W / 2 - 18, H / 2 - 14) * zoom, X = v.W / 2;
  const at = p => { const a = Math.atan2(p[1], p[0]) + turnBy, q = R * squeeze(Math.hypot(...p)); return [X + q * Math.cos(a), Y - q * Math.sin(a)]; };
  g.lineWidth = 1; for (const n in deep.EL) { g.strokeStyle = sel?.name === n ? GOLD : '#40386f'; g.beginPath(); for (let k = 0; k <= 120; k++) { const p = at(deep.planet(n, d, k / 120 * TAU)); k ? g.lineTo(...p) : g.moveTo(...p); } g.stroke(); }
  const L = R * squeeze(DAYLIGHT); g.setLineDash([2, 7]); g.strokeStyle = LINE; g.beginPath(); g.arc(X, Y, L, 0, TAU); g.stroke(); g.setLineDash([]);
  say(v, 'One day at the speed of light', X - L * .5, Y - L * .8, 2, SOFT, 2);
  if (path) { g.strokeStyle = GOLD; g.setLineDash([4, 5]); g.beginPath(); path.forEach((p, i) => i ? g.lineTo(...at(p)) : g.moveTo(...at(p))); g.stroke(); g.setLineDash([]); }
  for (const b of bodies) {
    if (b.name === 'Moon') continue; const p = at(b.v), on = b.name === sel?.name, r = b.name === 'Sun' ? 9 : b.probe ? 5 : 6;
    if (b.far) { g.strokeStyle = on ? GOLD : 'rgba(246,242,255,.22)'; g.lineWidth = 1; g.beginPath(); g.moveTo(X, Y); g.lineTo(...p); g.stroke(); }
    if (b.probe) { g.fillStyle = on ? GOLD : INK; g.beginPath(); const q = b.far ? 6 : 4; g.moveTo(p[0], p[1] - q); g.lineTo(p[0] + q, p[1]); g.lineTo(p[0], p[1] + q); g.lineTo(p[0] - q, p[1]); g.fill(); } else disc(g, ...p, r, b.color);
    if (on) ring(g, ...p, 13); v.marks.push({ x: p[0], y: p[1], r, item: b });
    if (on || b.far || !['Mercury', 'Venus', 'Mars'].includes(b.name) && !b.probe || zoom > 1.6) say(v, b.name, ...p, on ? 13 : r, on ? GOLD : b.probe ? INK : SOFT, on ? 0 : b.probe ? 1 : 2);
  }
}
