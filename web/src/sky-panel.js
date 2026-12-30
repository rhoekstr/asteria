/* The part of the panel about what is drawn over your sky: the buttons for the layers, the list of constellations, and the card for one. */
import { sunHeight } from './orbit.js';
import { over } from './far.js';
import { LAYERS } from './layers.js';
import { cap, dir, when, whereabouts } from './words.js';
import { keyOf } from './things.js';
import { SOURCE, card, evening, keep, some, toSky } from './panel.js';
import { never } from './far-panel.js';

const HIGH = 15, FEW = 6;                                                   // degrees up, so that most of a figure clears the trees
/** The next moment that is dark enough for bright stars, up to a day ahead. */
function dusk(S, d) { for (let t = d; t < d + 1; t += 1 / 144) if (sunHeight(S.place, t) < -8) return t; return null; }
function upThen(S, d) {
  const t = dusk(S, d), now = t !== null && t - d < .01; if (t === null) return '<p class="soft">The sky does not get dark enough today.</p>';
  const list = S.figures.map(f => ({ f, l: now ? f : over(S.place, f.dir, t) })).filter(x => x.l.el > HIGH).sort((a, b) => b.l.el - a.l.el);
  return `<h3>${now ? 'Constellations up now' : 'Constellations after dark'}</h3>` + some(S, keep(S, list.map(({ f, l }) => [keyOf(f), f.name, whereabouts(l)])), FEW, 'allFigures');
}
/** One layer at a time. Pressing the one that is on takes it off. */
export const layers = (S, d) => `<h3>Draw on the sky</h3><div class="chips" role="group" aria-label="Draw on the sky">${Object.entries(LAYERS).map(([k, l]) => `<button data-go="layer ${k}" aria-pressed="${S.layer === k}">${l.short}</button>`).join('')}</div>`
  + (S.layer ? `<p class="soft">${LAYERS[S.layer].text}</p>` : '') + (S.layer === 'c' ? upThen(S, d) : '');

export function figureCard(S, d, f) {
  const { found: ev, dark } = evening(S, f, d);
  return card(S, d, { title: f.name, text: `${cap(f.is)}. ${f.text}`, rows: [
    [S.offset ? 'At this time' : 'Right now', cap(whereabouts(f, true))], ['Look for it', ev ? ev.t - d < .01 ? 'Now' : `${cap(when(ev.t))}, ${dir(ev.az)}` : never(S, f, dark)],
  ], act: toSky(S, d, f, ev), after: SOURCE(f) });
}
/** The constellation a star or a galaxy is in, as a line for its card. */
export const homeOf = (S, b) => { const f = S.figures.find(f => f.stars.includes(b.name)); return f ? [[keyOf(f), f.name, 'its constellation']] : []; };
