/* Standing on another world, in the panel: what is in its sky, what is coming, and where else to stand. */
import { SOURCE, head, keep, list } from './panel.js';
import { coming, cycle, everUp, open, risen, skyFrom } from './stand.js';
import { cap, esc, num, whereabouts } from './words.js';
import { keyOf } from './things.js';

const the = name => name === 'Moon' ? 'the Moon' : name, MOON = .52;             // how wide our Moon looks from Earth, in degrees
/** Good ones to begin with, for people who do not know where to go. */
export const FIRST = ['Moon', 'Mars', 'Io', 'Jupiter', 'Saturn', 'Iapetus', 'Pluto'];
/** Where someone stands, in words. */
export const spotName = at => at.name || the(at.world.name);
/** How wide it looks, against something people know. */
export const looks = half => { const k = half * 2 / MOON, as = 'as the Moon does from Earth'; return k >= 1.9 ? `${num(k)} times as wide ${as}` : k >= 1.15 ? 'a bit wider than the Moon does from Earth' : k >= .85 ? `about as wide ${as}` : k >= .4 ? `about half as wide ${as}` : k >= .15 ? 'smaller than the Moon does from Earth' : 'like a bright star'; };
const where = (t, exact) => t.el > 0 ? whereabouts(t, exact) : risen(t) ? 'partly above the horizon' : 'below the horizon';
const wait = days => { const m = Math.max(1, Math.round(days * 1440)); return m < 100 ? `in ${m} min` : m < 2880 ? `in ${num(m / 60)} hours` : `in ${num(m / 1440)} days`; };
/** Can someone look up from here? Not under thick clouds, and not where a place is only a mark on the clouds. */
export const clear = (S, x) => x.spot ? open(S.bodies.find(b => b.name === x.world)) && !S.skies?.[x.world]?.floor : open(x) && !!x.width;
/** The next events, kept until the first of them has passed. */
function next(S, d) {
  const had = S.waits, at = S.stood; if (had?.at === at && d >= had.from && d < had.until) return had.found; const found = coming(S, at, d);
  S.waits = { at, from: d, until: Math.min(found[0]?.t ?? Infinity, d + cycle(S, at.world) / 4), found }; return found;
}
/** What to say about this sky. On the side that faces away from its planet, or from its one big moon, the usual words would not be true. */
function words(S, { world, name, ...at }) {
  const info = S.skies[world.name] || {}, main = info.main || world.of, the_ = the(world.name); if (!main) return info.text || '';
  if (name && !everUp(S, { world, ...at }, main)) return info.without || `${main} never rises here, because this side of ${the_} always faces away from it.`;
  return info.text || `${main} always stands in the same part of this sky, because ${the_} keeps one side turned to it.`;
}
export function standing(S, d) {
  const at = S.stood, { world } = at, sky = skyFrom(S, at, d), info = S.skies[world.name] || {}, up = sky.all.filter(t => risen(t) && !t.behind), low = sky.all.filter(t => !up.includes(t)), home = sky.all.find(t => t.b === sky.home);
  if (S.said?.at !== at) S.said = { at, text: words(S, at) }; const { text } = S.said, note = t => t.b.group === 'star' ? where(t) : `${where(t)}${t.dark ? ', in shadow' : ''}`;
  const weight = t => t.half * 1e4 + (t.b.group === 'star' ? 1e6 : 0) - t.far, sort = x => x.sort((a, b) => weight(b) - weight(a)), soon = next(S, d);
  return head(`The sky from ${spotName(at)}`) + (text ? `<p>${esc(text)}</p>` : '') + (home && !at.name ? `<p>From here, ${esc(home.b.name)} looks ${looks(home.half)}.</p>` : '')
    + (soon.length ? '<h3>Skip ahead to</h3>' + list(soon.map(x => [`wait ${x.t} ${x.who}`, x.text, wait(x.t - d)])) : '')
    + (up.length ? '<h3>Up now</h3>' + list(keep(S, sort(up).map(t => [keyOf(t.b), t.b.name, note(t)]))) : '')
    + (low.length ? '<h3>Out of sight now</h3>' + list(keep(S, sort(low).map(t => [keyOf(t.b), t.b.name, t.behind ? `behind ${the(t.behind)}` : 'below the horizon']))) : '')
    + `<h3>Stand somewhere else</h3><div class="chips">${FIRST.filter(n => n !== world.name && S.bodies.some(b => b.name === n)).map(n => `<button data-go="stand ${n}">${n}</button>`).join('')}<button class="lead" data-go="stand any">Surprise me</button></div>`
    + `<p class="more"><button class="link" data-go="leave">Back to ${esc(the(world.name))} in the solar system</button></p><small>Things stand within a few degrees of where they really are, and look as wide as they really would. The hills and craters are made up.</small>` + SOURCE(info);
}
/** On the card of something in this sky: where it is and how wide it looks from where you stand. */
export function fromHere(S, d, b) {
  const t = S.view === 'stand' && skyFrom(S, S.stood, d).all.find(t => t.b === b); if (!t) return [];
  return [['In this sky', t.behind ? `Behind ${esc(the(t.behind))}` : cap(where(t, true))], t.b.group !== 'star' && t.half > .02 && ['It looks', looks(t.half)]];
}
/** The window on the card of a world, the same as on a satellite's. main.js draws in it. */
export const lookUp = (S, b) => clear(S, b) && !(S.view === 'stand' && S.stood.world === b) ? `<button class="peek" data-go="stand ${esc(b.name)}" aria-label="Look up from ${esc(the(b.name))}: see its sky"><canvas id="peek" width="640" height="320"></canvas><span>Look up from here</span></button>` : '';
/** The button on the card of a place. */
export const lookUpFrom = (S, x) => clear(S, x) ? `<button class="act quiet" data-go="stand ${esc(x.name)}">Look up from here</button>` : '';
