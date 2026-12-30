/* All but one of the views are one long zoom: your own sky, the balloons around you, the globe, the solar system, the stars and the galaxies.
   Zoom past the end of one and the next one opens where this one left off. Balloons may be switched off, and then the zoom skips it. Riding along and standing on another world stand apart. */
import { faraway } from './motion.js';
import { CLOSE } from './draw-solar.js';
import { LEAST } from './draw-visit.js';
import { INNER } from './draw-stars.js';
import { INSIDE } from './draw-galaxies.js';
const SCALE = ['sky', 'balloons', 'globe', 'solar', 'stars', 'galaxies'], along = S => SCALE.filter(x => x !== 'balloons' || S.feeds.balloons);
export const WIDE = .72;                                                      // how much of the space the whole globe fills
const NAMES = { sky: 'your sky', balloons: 'balloons', globe: 'the globe', solar: 'the solar system', stars: 'the stars', galaxies: 'the galaxies' };
const RANGE = { sky: [1, 1], balloons: [2.5, 14], globe: [.1, 3], solar: [1, CLOSE], stars: [1, INNER], galaxies: [1, INSIDE], ride: [.55, 5], stand: [.7, 14] };
const FIRM = .5, PAUSE = 600, FORGET = 1000;                                 // how hard to push past an end, then the milliseconds to rest after it, and to forget a half push

/** 1 for closer to home, -1 for farther out, 0 for a move that is not along the scale. */
export const way = (from, to) => SCALE.includes(from) && SCALE.includes(to) ? Math.sign(SCALE.indexOf(from) - SCALE.indexOf(to)) : 0;
/** With something other than home chosen in the solar system or among the galaxies, zooming in looks closer at that instead of coming home. */
const HOME = { solar: ['Earth', 'Moon'], galaxies: ['Sun', 'Milky Way'] };
const away = S => !!S.sel && !!HOME[S.view] && !HOME[S.view].includes(S.sel.name);
/** Riding a satellite and standing on another world: the picture is what an eye sees from there. */
export const looking = S => S.view === 'ride' || S.view === 'stand';
/** Zooming out from a place on another world leads back to the solar system. */
const beyond = (S, closer) => S.sel?.spot ? closer ? null : 'solar' : looking(S) || closer && away(S) ? null : along(S)[along(S).indexOf(S.view) + (closer ? -1 : 1)] || null;
const range = S => S.sel?.spot ? [LEAST, CLOSE * 2.5] : away(S) && S.view === 'solar' ? [1, CLOSE * 2.5] : RANGE[S.view];
const level = S => faraway(S.view) ? S.sun.to : looking(S) ? S.eye.zoom : S.view === 'sky' ? 1 : S.zoomTo;
function set(S, x) { if (faraway(S.view)) S.sun.to = x; else if (looking(S)) S.eye.zoom = x; else S.zoomTo = x; }

/** Zoom by a factor. Gives back the name of the next view once someone has pushed past the end of this one. A press of a button counts as a firm push, and a key held down never goes past the end. */
export function push(S, k, now, firm = false) {
  if (now < (S.settle || 0) || k === 1) return null;
  const [lo, hi] = range(S), was = level(S), to = Math.max(lo, Math.min(hi, was * k)), closer = k > 1; if (Math.abs(to / was - 1) > 1e-6) { set(S, to); S.pushed = 0; return null; }
  const next = beyond(S, closer); if (!next || firm === 'held') return null;
  if (now - (S.pushedAt || 0) > FORGET || Math.sign(S.pushed || 0) !== Math.sign(k - 1)) S.pushed = 0;
  S.pushed += Math.log(k); S.pushedAt = now; if (!firm && Math.abs(S.pushed) < FIRM) return null;
  S.pushed = 0; S.settle = now + PAUSE; return next;
}
/** Where the zoom starts in the view just opened, so that it carries on from the one before, and where it goes from there. `rest` is where that view likes to be. */
export function arrive(S, from, rest, zoomed) {
  const to = S.view, how = way(from, to), c = S.cam;
  if (faraway(to)) { const [lo, hi] = RANGE[to]; S.sun.snap = true; S.sun.zoom = how < 0 ? hi : how > 0 ? lo : S.sun.zoom; S.sun.to = !zoomed ? rest : how < 0 ? hi * .8 : lo * 1.25; }
  else if (to === 'globe') { c.zoom = how > 0 ? RANGE.globe[0] : how < 0 ? from === 'sky' ? 8 : c.zoom : c.zoom > 3 ? WIDE : c.zoom; S.zoomTo = !zoomed ? rest : how > 0 ? .14 : 2.4; }
  else if (to === 'balloons') { c.zoom = from === 'globe' ? c.zoom : how > 0 ? WIDE : how < 0 ? 14 : 5; S.zoomTo = !zoomed ? 5 : how > 0 ? 3.4 : 11; }
}
/** What a screen reader says after a zoom has opened another view. */
export const announce = (view, title) => { const name = NAMES[view][0].toUpperCase() + NAMES[view].slice(1); return name === title ? name : `${name}. ${title}`; };
/** What the zoom buttons do now, in words, and whether they can. */
export function button(S, closer) {
  const [lo, hi] = range(S), x = level(S), end = closer ? x >= hi * .9999 : x <= lo * 1.0001, next = end && beyond(S, closer), word = closer ? 'Zoom in' : 'Zoom out';
  return { text: next ? `${word} to ${NAMES[next]}` : word, off: end && !next };
}
