/* The lists and cards for the stars and the galaxies. */
import { LISTS, eyes, help, listed } from './far.js';
import { big, cap, dir, esc, lightYears, num, when, whereabouts } from './words.js';
import { keyOf } from './things.js';
import { picture } from './craft.js';
import { farFace } from './far-portrait.js';
import { homeOf } from './sky-panel.js';
import { shots } from './pictures.js';
import { FIND, SOURCE, SURPRISE, card, evening, head, keep, list, toSky } from './panel.js';

const PACE = 3.5 / 63241;                                                   // Voyager 1's speed, in light-years a year: 3.5 AU, says NASA
/** The year the light set out, or how long ago. */
const left = ly => ly < 1000 ? `around ${Math.floor((1970 + Date.now() / 31556952e3 - ly) / (ly < 60 ? 1 : 10)) * (ly < 60 ? 1 : 10)}` : `about ${big(ly)} years ago`;

const ARCHIVE = { source: 'https://exoplanetarchive.ipac.caltech.edu/' };                 // where the quiet dots come from
const YOU = ['body Sun', 'Sun', 'you are here'];
/** Why there is no time to look for it: it never comes up here, or never far, or not in this season. */
export function never(S, b, dark) {
  const top = 90 - Math.abs(S.place.lat - b.dec), here = esc(S.place.name); return top <= 0 ? `Never rises over ${here}` : top <= 10 ? `Never more than low over ${here}` : dark ? 'Not tonight. Try another time of year.' : 'The sky does not get dark enough today';
}

export function starList(S) {
  return head('The stars') + `<p>Now the whole solar system is one dot, and the Sun is one star among many. Distances are squeezed, and bigger dots give off more light.</p>`
    + `<p>Choose a star to see how far it is, and when to look for it.</p>`
    + `<div class="chips groups" role="group" aria-label="What to list">${Object.entries(LISTS).map(([k, l]) => `<button data-go="group ${k}" aria-pressed="${S.group === k}">${l.short}</button>`).join('')}</div><p class="soft">${LISTS[S.group].text}</p>`
    + list(keep(S, [YOU, ...listed(S).map(s => [keyOf(s), s.name, S.group === 'p' ? `${s.planets} planet${s.planets > 1 ? 's' : ''}` : lightYears(s.ly)])])) + `<p class="more">${SURPRISE}</p>` + FIND + (S.group === 'p' ? SOURCE(ARCHIVE) : '');
}
export function galaxyList(S) {
  const near = [...S.galaxies].sort((a, b) => a.ly - b.ly);
  return head('The galaxies') + `<p>This is our galaxy from outside, as well as anyone can draw it from in here. Every star in Stars fits inside the small gold ring.</p><p>Zoom out to see the neighbors. Galaxies come in groups, and these are some of ours.</p>`
    + list(keep(S, [YOU, ...near.map(b => [keyOf(b), b.name, b.shape === 'home' ? 'you are inside it' : lightYears(b.ly)])])) + `<p class="more">${SURPRISE}</p>` + FIND;
}
export function farCard(S, d, b) {
  const seen = eyes(b), home = b.shape === 'home', { found: ev, dark } = seen ? evening(S, b, d) : {};
  return card(S, d, { title: b.name, text: b.text, badge: picture(farFace(b), true), rows: [
    b.width && ['Width', `about ${num(b.width)} light-years`], b.stars && ['Stars', b.stars], home ? ['Its middle', `${num(b.ly)} light-years from you`] : ['From you', `${b.ly >= 200 ? 'about ' : ''}${lightYears(b.ly)}`],
    !home && ['Its light', `left ${left(b.ly)}`], !b.galaxy && ['At Voyager\u00a01’s speed', `${big(b.ly / PACE)} years`], b.planets && ['Known planets', num(b.planets)],
    !b.inside && ['See it', help(b)], seen && [S.offset ? 'At this time' : 'Right now', cap(whereabouts(b, true))],
    seen && ['Look for it', ev ? ev.t - d < .01 ? 'Now' : `${cap(when(ev.t))}, ${dir(ev.az)}` : never(S, b, dark)],
  ], act: toSky(S, d, b, ev) + shots(S, b), also: homeOf(S, b), after: `<p class="more">${SURPRISE}</p>` + SOURCE(b) });
}
