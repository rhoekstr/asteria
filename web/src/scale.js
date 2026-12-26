/* Four of the views are one long zoom: your own sky, the balloons around you, the globe, and the solar system.
   Zoom past the end of one and the next one opens where this one left off. Balloons may be switched off, and then the zoom skips it. Riding along stands apart. */
import { CLOSE } from './draw-solar.js';
const SCALE = ['sky', 'balloons', 'globe', 'solar'], along = S => SCALE.filter(x => x !== 'balloons' || S.feeds.balloons);
export const WIDE = .72;                                                      // how much of the space the whole globe fills
const NAMES = { sky: 'your sky', balloons: 'balloons', globe: 'the globe', solar: 'the solar system' };
const RANGE = { sky: [1, 1], balloons: [2.5, 14], globe: [.1, 3], solar: [1, CLOSE], ride: [.55, 5] };
const FIRM = .5, PAUSE = 600, FORGET = 1000;                                 // how hard to push past an end, then the milliseconds to rest after it, and to forget a half push

/** 1 for closer to home, -1 for farther out, 0 for a move that is not along the scale. */
export const way = (from, to) => SCALE.includes(from) && SCALE.includes(to) ? Math.sign(SCALE.indexOf(from) - SCALE.indexOf(to)) : 0;
/** With something other than Earth or the Moon chosen in the solar system, zooming in looks closer at that instead of coming home. */
const away = S => S.view === 'solar' && S.sel && !['Earth', 'Moon'].includes(S.sel.name);
export const beyond = (S, closer) => S.view === 'ride' || closer && away(S) ? null : along(S)[along(S).indexOf(S.view) + (closer ? -1 : 1)] || null;
const range = S => away(S) ? [1, CLOSE * 2.5] : RANGE[S.view];
const level = S => S.view === 'solar' ? S.sun.to : S.view === 'ride' ? S.eye.zoom : S.view === 'sky' ? 1 : S.zoomTo;
function set(S, x) { if (S.view === 'solar') S.sun.to = x; else if (S.view === 'ride') S.eye.zoom = x; else S.zoomTo = x; }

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
  if (to === 'solar') { S.sun.snap = true; S.sun.zoom = how < 0 ? CLOSE : S.sun.zoom; S.sun.to = zoomed ? CLOSE * .8 : rest; }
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
