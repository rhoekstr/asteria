/* Places on other worlds, in the panel: the list on the card of a world, and the card of one place. */
import { SOURCE, SURPRISE, card, some, wide } from './panel.js';
import { shots } from './pictures.js';
import { cap } from './words.js';
import { keyOf } from './things.js';
import { lookUpFrom } from './stand-panel.js';
import { spotsOf } from './draw-visit.js';

const FEW = 4;
/** The places to see on a world, on its card. Nothing for a world that has none here. */
export function places(S, b) { const all = spotsOf(S, b.name); return all.length ? '<h3>Places to see</h3>' + some(S, all.map(x => [keyOf(x), x.name, x.kind]), FEW, 'allSpots') : ''; }
/** Where it is, the way a person would say it. */
export function whereOn({ world, lat, lon }) { const n = Math.abs(lat), half = n < 3 ? 'on the equator' : n > 80 ? `at the ${lat > 0 ? 'north' : 'south'} pole` : `${n < 25 ? 'just ' : n > 60 ? 'far ' : ''}${lat > 0 ? 'north' : 'south'} of the equator`; return `${world === 'Moon' ? 'The Moon' : world}, ${half}${world === 'Moon' && n < 80 && Math.abs(lon) > 100 ? ', on the far side' : ''}`; }
export function spotCard(S, d, x) {
  return card(S, d, { title: x.name, text: x.text, rows: [['What it is', cap(x.kind)], ['Where', whereOn(x)], x.km && ['Width', wide(x.km)]], act: lookUpFrom(S, x) + shots(S, x), after: (x.note ? `<p class="soft">${x.note}</p>` : '') + `<p class="more">${SURPRISE}</p>` + SOURCE(x) });
}
