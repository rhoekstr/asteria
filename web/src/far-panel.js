/* The lists and cards for the stars and the galaxies. */
import { LISTS, eyes, help, listed } from './far.js';
import { big, cap, dir, esc, lightYears, num, when, whereabouts } from './words.js';
import { keyOf } from './things.js';
import { picture } from './craft.js';
import { farFace } from './far-portrait.js';
import { FIND, SOURCE, SURPRISE, card, evening, head, keep, list } from './panel.js';

const PACE = 3.5 / 63241;                                                   // Voyager 1's speed, in light-years a year: 3.5 AU, says NASA
/** The year the light set out, or how long ago. */
const left = ly => ly < 1900 ? `around ${Math.round((new Date().getFullYear() - ly) / (ly < 60 ? 1 : 10)) * (ly < 60 ? 1 : 10)}` : `about ${big(ly)} years ago`;

export function starList(S) {
  const v = S.bodies.find(b => b.name === 'Voyager 1');
  return head('The stars') + `<p>Now the whole solar system is one dot, and the Sun is one star among many. Distances are squeezed, and bigger dots give off more light.</p>`
    + (v ? `<p>Voyager\u00a01 left in 1977 and is the farthest thing we have sent. On this picture it is still inside the Sun’s dot.</p>` : '')
    + `<div class="chips groups" role="group" aria-label="What to list">${Object.entries(LISTS).map(([k, l]) => `<button data-go="group ${k}" aria-pressed="${S.group === k}">${l.short}</button>`).join('')}</div><p class="soft">${LISTS[S.group].text}</p>`
    + list(keep(S, listed(S).map(s => [keyOf(s), s.name, S.group === 'p' ? `${s.planets} planet${s.planets > 1 ? 's' : ''}` : lightYears(s.ly)]))) + `<p class="more">${SURPRISE}</p>` + FIND;
}
export function galaxyList(S) {
  const near = [...S.galaxies].sort((a, b) => (a.shape === 'home' ? -1 : a.ly) - (b.shape === 'home' ? -1 : b.ly));
  return head('Galaxies') + `<p>This is our galaxy from outside, as well as anyone can draw it from in here. Every star in the last view fits inside the small gold ring.</p><p>Zoom out to see the neighbors. Galaxies come in groups, and these are some of ours.</p>`
    + list(keep(S, near.map(b => [keyOf(b), b.name, b.shape === 'home' ? 'you are inside it' : lightYears(b.ly)]))) + `<p class="more">${SURPRISE}</p>` + FIND;
}
export function farCard(S, d, b) {
  const seen = eyes(b), home = b.shape === 'home', { found: ev, dark } = seen ? evening(S, b, d) : {}, face = farFace(b), up = b.el > 0;
  return card(S, d, { title: b.name, text: b.text, badge: face ? picture(face, true) : '', rows: [
    b.width && ['Width', `about ${num(b.width)} light-years`], b.stars && ['Stars', b.stars], home ? ['Its middle', `${num(b.ly)} light-years from you`] : ['From you', `${b.ly >= 200 ? 'about ' : ''}${lightYears(b.ly)}`],
    !home && ['Its light', `left ${left(b.ly)}`], !b.galaxy && ['At Voyager\u00a01’s speed', `${big(b.ly / PACE)} years to get there`], b.planets && ['Known planets', num(b.planets)],
    !home && b.shape !== 'hole' && ['See it', help(b)], seen && [S.offset ? 'At this time' : 'Right now', cap(whereabouts(b, true))],
    seen && ['Look for it', ev ? ev.t - d < .01 ? 'Now' : `${cap(when(ev.t))}, ${dir(ev.az)}` : dark ? `Never well up tonight over ${esc(S.place.name)}` : 'The sky does not get dark enough today'],
  ], act: seen && S.view !== 'sky' && up ? `<button class="act" data-go="face ${esc(keyOf(b))}">Show it in my sky</button>` : '', after: `<p class="more">${SURPRISE}</p>` + SOURCE(b) });
}
