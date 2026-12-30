/* A visit to one world, to see its famous places: the whole ball, turned so that the chosen place faces the viewer.
   The light always comes over the viewer's shoulder, because a place in the dark could not be seen. */
import { RAD } from './orbit.js';
import { GOLD, INK, SOFT, marker, put, ring, room } from './draw.js';
import { globe, placeOn } from './surface.js';
import { below } from './worlds.js';
import { rings } from './rings.js';

/** How far to zoom in for a visit, and how far out it goes before the solar system comes back. */
export const VISIT = 16, LEAST = 9;
const LIGHT = [-.42, .46, .78], FULL = .84, RINGS = .66;                       // FULL and RINGS: how much of the space the ball fills, and Saturn, which needs some room for its rings
/** What the places on a world are, in the order of the list. */
export const spotsOf = (S, name) => (S.spots || []).filter(x => x.world === name);
/** The three directions of a world on the screen, seen from above one point with north up. */
export function facing(lat, lon) { const a = lat * RAD, o = lon * RAD, sa = Math.sin(a), ca = Math.cos(a), so = Math.sin(o), co = Math.cos(o); return [[-so, -sa * co, ca * co], [co, -sa * so, ca * so], [0, ca, sa]]; }
const around = by => ((by % 360) + 540) % 360 - 180;
/** Turn part of the way to the chosen place, unless someone has turned the ball. A world just arrived at starts a little to one side, so that it turns into place. */
export function glide(S, k) {
  const { world, lat, lon } = S.sel; if (S.visit?.world !== world) S.visit = { world, lat: lat * .7, lon: lon - 30 };
  if (S.turned) return; const V = S.visit; V.lon += around(lon - V.lon) * k; V.lat += (Math.max(-72, Math.min(72, lat)) - V.lat) * k;
}
/** Drag it round by this many points on the screen. */
export function drag(S, x, y) { const V = S.visit; if (!V?.r) return; V.lon -= x / V.r / RAD / Math.max(.35, Math.cos(V.lat * RAD)); V.lat = Math.max(-88, Math.min(88, V.lat + y / V.r / RAD)); }
/** Is this point of the picture on the ball? */
export const onBall = (S, x, y) => !!S.visit?.r && Math.hypot(x - S.visit.x, y - S.visit.y) < S.visit.r;
/** The rings that mark places. Each is small to look at, and big enough for a finger. */
export function pins(v, S, spots, axes, spin, x, y, r, named) {
  for (const s of spots) {
    const p = placeOn(axes, spin, s.lat, s.lon), on = s === S.sel; if (p[2] < (on ? .02 : .16)) continue;
    const a = x + p[0] * r, b = y - p[1] * r; marker(v.g, a, b, on ? GOLD : INK); put(v, s, a, b, 5, { on, r: 12, quiet: true, name: on || named ? s.name : '', color: SOFT, rank: 2 });
  }
}
export function visit(v, S) {
  const V = S.visit; if (!V) return; const { g } = v, b = S.bodies.find(x => x.name === V.world), { H, Y } = room(v), ringed = V.world === 'Saturn', axes = facing(V.lat, V.lon), X = v.W / 2;
  const r = Math.min(v.W / 2 - 14, H / 2 - 10) * (ringed ? RINGS : FULL) * S.sun.zoom / VISIT, at = [X, Y]; Object.assign(V, { x: X, y: Y, r });
  if (ringed) rings(g, axes, at, false, k => k * r);
  globe(g, { name: below(V.world), color: b.color }, S.map, axes, 0, LIGHT, X, Y, r, v.dpr, true); ring(g, X, Y, r, 'rgba(246,242,255,.22)', 1);
  if (ringed) rings(g, axes, at, true, k => k * r);
  pins(v, S, spotsOf(S, V.world), axes, 0, X, Y, r, true);
}
