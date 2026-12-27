/* The Sun among the stars. Directions are true and distances are squeezed, so that the nearest star and one 2,800 light-years away both fit. Bigger dots give off more light. */
import { TAU } from './orbit.js';
import { camera, face, squeezer, travel } from './camera.js';
import { light, listed } from './far.js';
import { INK, SOFT, GOLD, DUSK, disc, glow, link, put, say } from './draw.js';

/** How far in the closest look is. One step farther and it is the solar system. */
export const INNER = 5;
const space = squeezer(3, 3000), NAMED = 11, FAINT = { r: '#ffb09a', o: '#ffd9b0', w: '#eef2ff' };
/** Zoom so that the chosen star is well inside the picture. The Sun stays in the middle, because every distance here is from the Sun. */
export const reach = b => b?.ly ? Math.max(1, Math.min(INNER, (.66 / space.scale(b.ly)) ** (1 / 1.4))) : b ? 2.4 : 1;
export function aim(S, k) { face(S, k); travel(S.sun, [0, 0, 0], k); }

const size = s => Math.max(2.4, Math.min(8.5, light(s)));
function ringAt(v, C, ly, name) {
  const { g } = v, r = space.scale(ly); g.strokeStyle = '#3a3266'; g.lineWidth = 1; g.beginPath(); let low = [0, -1e9];
  for (let i = 0; i <= 90; i++) { const a = i / 90 * TAU, p = C.at([r * Math.cos(a), r * Math.sin(a), 0]); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); if (p[1] > low[1]) low = p; } g.stroke();
  say(v, name, low[0], low[1] - 12, -2, SOFT, 4);
}
export function starField(v, S) {
  const { g } = v, C = camera(v, S.sun), small = Math.max(.5, Math.min(1, C.R / 290)), sun = C.at([0, 0, 0]), on = S.sel, planets = S.group === 'p', first = new Set(listed(S).slice(0, S.sun.zoom > 1.8 ? 99 : NAMED));
  for (const [ly, name] of [[10, '10 light-years'], [100, '100 light-years'], [1000, '1,000 light-years']]) ringAt(v, C, ly, name);
  g.globalAlpha = planets ? .6 : .45; const w = (planets ? 2 : 1.6) * Math.max(.7, small); for (const q of S.dots.planets) { const p = C.at(q.at ||= space.at(q.v)); g.fillStyle = FAINT[q.color]; g.fillRect(p[0] - w / 2, p[1] - w / 2, w, w); } g.globalAlpha = 1;
  if (on?.ly) {                                                              // the way there, and a line down to the plane of the rings, to show how far above or below it is
    const at = space.at(on.v), p = C.at(at), foot = C.at([at[0], at[1], 0]); link(g, sun, p, GOLD, 1.5, [5, 5]); link(g, p, foot, SOFT, 1, [2, 4]); disc(g, foot[0], foot[1], 2, SOFT);
  }
  const all = S.stars.map(b => ({ b, p: C.at(b.at ||= space.at(b.v)), there: b === on || S.over === b || first.has(b) })); all.push({ b: S.bodies.find(b => b.name === 'Sun'), p: sun, there: true }); all.sort((a, b) => a.there - b.there || a.p[2] - b.p[2]);
  for (const { b, p, there } of all) {
    if (!b || p[0] < -20 || p[1] < -20 || p[0] > v.W + 20 || p[1] > v.H + 20) continue;
    const home = !b.ly, here = b === on, r = home ? 5 * small : there ? size(b) * small : Math.min(3, size(b) * .6) * small, name = home ? 'The Sun' : there ? b.name : '';
    if (!there) { g.globalAlpha = .5; disc(g, p[0], p[1], r, b.color); g.globalAlpha = 1; put(v, b, p[0], p[1], r, { quiet: true }); continue; }   // not in the open list, or no room for its name yet
    disc(g, p[0], p[1], r + 1.5, DUSK); if (b.cloud || b.cluster) for (let i = 0; i < 6; i++) disc(g, p[0] + Math.cos(i * 2.4) * r * (.4 + i * .16), p[1] + Math.sin(i * 2.4) * r * (.4 + i * .16), b.cloud ? r * .7 : r * .34, b.cloud ? b.color + '66' : b.color); else { const c = home ? GOLD : b.color; glow(g, p[0], p[1], r * .5, r * 3, c); disc(g, p[0], p[1], r, c); }
    put(v, b, p[0], p[1], r, { on: here, name, color: home ? GOLD : INK, rank: home ? -.5 : 1 });
  }
}
