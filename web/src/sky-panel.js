/* The part of the panel about what is drawn over your sky: the buttons for the layers, the list of constellations, and the card for one. */
import { sunHeight } from './orbit.js';
import { over } from './far.js';
import { LAYERS } from './layers.js'; import { TYPES } from './shown.js';
import { cap, dir, esc, when, whereabouts } from './words.js';
import { keyOf } from './things.js';
import { SOURCE, card, evening, keep, some, toSky } from './panel.js';
import { never } from './far-panel.js';

const HIGH = 15, FEW = 6;                                                   // degrees up, so that most of a figure clears the trees
/** The next moment that is dark enough for bright stars, up to a day ahead. */
function dusk(S, d) { for (let t = d; t < d + 1; t += 1 / 144) if (sunHeight(S.place, t) < -8) return t; return null; }
/** Every constellation the picture shows now, the well placed ones first. */
function upNow(S, d) {
  const t = dusk(S, d), top = f => Math.max(...f.lines.flat().map(p => over(S.place, p, d).el)), list = S.figures.filter(f => top(f) > 0).sort((a, b) => (b.el > HIGH) - (a.el > HIGH) || b.el - a.el);
  return `<h3>In the picture now</h3>` + (t === null ? '<p class="soft">The sky does not get dark enough to see them today.</p>' : t - d > .01 ? `<p class="soft">It is too light to see them. It gets dark enough ${esc(when(t))}, and each card says where to look then.</p>` : '')
    + some(S, keep(S, list.map(f => [keyOf(f), f.name, f.el > 0 ? whereabouts(f) : 'partly up'])), FEW, 'allFigures');
}
/** The switches for each type, and for the lines that show where things are headed. */
export const types = S => `<h3>Show</h3><div class="chips" role="group" aria-label="What the sky shows">${Object.entries(TYPES).map(([k, t]) => `<button data-go="type ${k}" aria-pressed="${!S.dome.hidden.has(k)}">${esc(t)}</button>`).join('')}<button data-go="paths" aria-pressed="${S.dome.paths}">Paths</button></div>`
  + (S.dome.paths ? '<p class="soft">Each line shows where something is headed: a satellite over the next ten minutes, and the Sun, the Moon or a planet on its way down to the horizon.' + (S.topic === 'a' ? ' With every satellite out, only the best known get a line.' : '') + '</p>' : '');
/** One layer at a time. Pressing the one that is on takes it off. */
export const layers = (S, d) => `<h3>Draw on the sky</h3><div class="chips" role="group" aria-label="Draw on the sky">${Object.entries(LAYERS).filter(([k]) => k !== 'c' || S.figures.length).map(([k, l]) => `<button data-go="layer ${k}" aria-pressed="${S.layer === k}">${l.short}</button>`).join('')}</div>`
  + (S.layer ? `<p class="soft">${LAYERS[S.layer].text}</p>` : '') + (S.layer === 'c' ? upNow(S, d) : '');

export function figureCard(S, d, f) {
  const { found: ev, dark } = evening(S, f, d);
  return card(S, d, { title: f.name, text: `${cap(f.is)}. ${f.text}`, rows: [
    [S.offset ? 'At this time' : 'Right now', cap(whereabouts(f, true))], ['Look for it', ev ? ev.t - d < .01 ? 'Now' : `${cap(when(ev.t))}, ${dir(ev.az)}` : never(S, f, dark)],
  ], act: toSky(S, d, f, ev), after: SOURCE(f) });
}
/** The constellation a star or a galaxy is in, as a line for its card. */
export const homeOf = (S, b) => { const f = S.figures.find(f => f.stars.includes(b.name)); return f ? [[keyOf(f), f.name, 'its constellation']] : []; };
