/* The stars and the galaxies: where they are, how they are sorted into lists, and whether an eye can find them. They stay put, so all this is worked out once. */
import { RAD, look, toGround, turn, unit } from './orbit.js';

const OB = 23.4393 * RAD, SKY = 1e13;                                       // how Earth leans, and a distance in km that is as good as endless
/** From the sky's own axes to the solar system's, so that both views look at things from the same side. */
export const level = ([x, y, z]) => [x, y * Math.cos(OB) + z * Math.sin(OB), z * Math.cos(OB) - y * Math.sin(OB)];
/** From the sky's own axes to the Milky Way's: toward its middle, the way it turns, and up. */
const DISK = [[-.0548755604, -.8734370902, -.4838350155], [.4941094279, -.4448296300, .7469822445], [-.8676661490, -.1980763734, .4559837762]];
export const galactic = p => DISK.map(r => r[0] * p[0] + r[1] * p[1] + r[2] * p[2]);
/** The other way: a point all around the middle line of the Milky Way, and one all around the plane the planets keep to. */
export const spread = a => [0, 1, 2].map(i => DISK[0][i] * Math.cos(a) + DISK[1][i] * Math.sin(a));
export const tilted = a => [Math.cos(a), Math.sin(a) * Math.cos(OB), Math.sin(a) * Math.sin(OB)];
/** From the Sun to the middle of the Milky Way, in light-years. */
export const MIDDLE = 27000;

/** One object for each. `dir` points to it from here, and `v` is its place in light-years: stars from the Sun, galaxies from the middle of the Milky Way. */
export const stars = info => Object.entries(info || {}).map(([name, s]) => { const dir = unit(s.dec, s.ra); return { ...s, name, dir, v: level(dir).map(x => x * s.ly), el: -90, az: 0 }; });
export const galaxies = info => Object.entries(info || {}).map(([name, s]) => { const dir = unit(s.dec, s.ra), inside = s.shape === 'home' || s.shape === 'hole', p = galactic(dir).map(x => x * s.ly); return { ...s, name, galaxy: true, inside, dir, v: inside ? [0, 0, 0] : [p[0] - MIDDLE, p[1], p[2]], el: -90, az: 0 }; });
/** The stars that only show as dots. Bright ones are for the sky, and ones with planets are for the view of the stars. */
export const dots = file => ({ bright: (file?.bright || []).map(([ra, dec, mag]) => ({ dir: unit(dec, ra), mag })), planets: (file?.planets || []).map(([ra, dec, ly, color]) => ({ v: level(unit(dec, ra)).map(x => x * ly), color })) });

/** Where one is in the sky over a place. */
export const over = (place, dir, d) => look(place, toGround(dir.map(x => x * SKY), turn(d)));
/** Move them all across the sky. */
export function rise(S, d) { for (const x of [...S.far, ...S.figures]) Object.assign(x, over(S.place, x.dir, d)); }

/** How much light a star really gives off, from how bright it looks and how far it is. A bigger number is more light. */
export const light = s => 6 - (s.mag - 5 * Math.log10(s.ly / 32.6)) * .34;

/** The lists of stars. One star can be in several. */
export const LISTS = {
  b: { short: 'Bright', text: 'The best ones to find for yourself.' },
  n: { short: 'Nearest', text: 'Most of our neighbors are too faint to see.' },
  p: { short: 'With planets', text: 'And the quiet dots are more stars within 100 light-years that have known planets.' },
  l: { short: 'Worth a look', text: 'Good places to point your eyes, binoculars or a small telescope.' },
};
const ORDER = { b: (a, b) => a.mag - b.mag };
export const listed = (S, k = S.group) => S.stars.filter(s => s.in.includes(k)).sort(ORDER[k] || ((a, b) => a.ly - b.ly));
/** Can bare eyes find it? Then it can be shown in the sky. */
export const eyes = x => x.galaxy ? !!x.eyes : x.mag <= 6;
/** How far below the horizon the Sun must be before an eye can find it, in degrees. Faint and hazy things need real darkness. */
export const night = x => x.galaxy || x.cloud || x.mag > 3 ? -15 : x.mag < 1 ? -6 : -8;
/** What it takes to see it. */
export const help = x => x.see || (x.mag <= 3.5 ? 'With bare eyes' : x.mag <= 6 ? 'With bare eyes, somewhere dark' : x.varies ? 'Sometimes with bare eyes' : x.mag <= 8.5 ? 'With binoculars' : x.mag < 15 ? 'With a telescope' : 'Only with a very big telescope');
/** The three nearest to it, with how far they are from it, in light-years. In the sky, only ones that are up and that an eye can find. */
export const around = (S, x) => (x.galaxy ? S.galaxies : S.stars).filter(o => o !== x && (S.view !== 'sky' || eyes(o) && o.el > 0)).map(o => ({ o, ly: Math.hypot(...o.v.map((q, i) => q - x.v[i])) })).sort((a, b) => a.ly - b.ly).slice(0, 3);
