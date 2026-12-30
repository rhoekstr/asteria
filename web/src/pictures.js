/* Pictures on a card: what a satellite took lately, NASA's maps of Earth for one day, or how a planet, a moon or a galaxy looks.
   They come straight from NASA and NOAA, so nothing is asked for until someone has read a warning and said yes. */
import { RAD, sunHeight, toDays } from './orbit.js';
import { dated, esc } from './words.js';

/** Every place a picture may come from. The warning names them, index.html lets in only these, and adding one asks everyone again.
    `open` ones answer without cookies when asked to. */
export const SOURCES = { 'assets.science.nasa.gov': { who: 'NASA', open: true }, 'sdo.gsfc.nasa.gov': { who: 'NASA' }, 'cdn.star.nesdis.noaa.gov': { who: 'NOAA', open: true },
  'images-assets.nasa.gov': { who: 'NASA' }, 'wvs.earthdata.nasa.gov': { who: 'NASA', open: true } };
export const WHO = [...new Set(Object.values(SOURCES).map(s => s.who))].join(' and ');
const KEY = 'asteria pictures', AGREED = Object.keys(SOURCES).sort().join(' ');
export const allowed = store => store.get(KEY) === AGREED;
export const allow = (store, yes) => store.set(KEY, yes ? AGREED : null);

const goes = (n, title, alt) => [{ title, alt, live: 'Minutes old', credit: 'CSU/CIRA & NOAA', src: `https://cdn.star.nesdis.noaa.gov/GOES${n}/ABI/FD/GEOCOLOR/678x678.jpg`, page: `https://www.star.nesdis.noaa.gov/goes/fulldisk.php?sat=G${n}` }];
const sun = (file, title, alt) => ({ title, alt, live: 'Minutes old', credit: 'Courtesy of NASA/SDO and the AIA, EVE, and HMI science teams', src: `https://sdo.gsfc.nasa.gov/assets/img/latest/latest_512_${file}.jpg`, page: 'https://sdo.gsfc.nasa.gov/data/' });
/** Pictures that keep one address and change behind it. The others are listed in pictures.json, which scripts/update_pictures.py writes every day. */
export const LIVE = {
  60133: goes(19, 'The Americas and the Atlantic', 'One whole side of Earth, with North and South America and the clouds over them.'),
  51850: goes(18, 'The Pacific and western North America', 'One whole side of Earth, mostly the Pacific Ocean and the clouds over it.'),
  36395: [sun('0171', 'Gas looping above the Sun', 'The Sun in ultraviolet light, colored gold, with bright loops of hot gas.'), sun('HMIIC', 'The face of the Sun', 'The Sun in ordinary light, a smooth orange disk with any dark sunspots.')],
};
/** Maps that NASA makes for every day from what these satellites see. pictures.json says which day is the newest whole one. `near` ones are sharp enough to show one area. */
export const DAILY = {
  27424: { layers: 'MODIS_Aqua_CorrectedReflectance_TrueColor', title: 'The whole Earth in one day', alt: 'A flat map of Earth in natural color, put together from strips. Clouds cover much of it.', text: 'Black gaps are places it did not pass over, or where the Sun did not rise.' },
  54234: { layers: 'VIIRS_NOAA21_CorrectedReflectance_TrueColor', title: 'The whole Earth in one day', alt: 'A flat map of Earth in natural color, with clouds over much of it.', text: 'Black at the top or bottom is where the Sun did not rise.', near: true },
  58928: { layers: 'OCI_PACE_Chlorophyll_a,Coastlines_15m', title: 'Tiny plants in the sea', alt: 'A flat map of the oceans, colored from purple through blue and green to red.', text: 'Purple and blue water has little plankton. Green, yellow and red has more. Black is land, cloud or no data.' },
  39574: { layers: 'BlueMarble_NextGeneration,IMERG_Precipitation_Rate', title: 'Rain and snow around the world', alt: 'A flat map of Earth with bands and swirls of rain in green, yellow and red.', text: 'Measured by GPM and its partner satellites. Green is light rain, red is heavy, and pale blue is snow.' },
  40376: { layers: 'SMAP_L4_Analyzed_Surface_Soil_Moisture,Coastlines_15m', title: 'How wet the ground is', alt: 'A flat map of the land, yellow over the deserts and green to blue elsewhere.', text: 'Yellow is dry and blue is wet. A computer fills the gaps between its passes.' },
};
const BACK = 30, DAY = 864e5, WHOLE = [-90, -180, 90, 180];
const iso = (day, back) => new Date(Date.parse(day) - back * DAY).toISOString().slice(0, 10);
/** The area around a place, in whole degrees, so that it says no more than roughly where someone is: south, west, north, east. */
export function areaOf({ lat, lon }) { const y = Math.max(-80, Math.min(80, Math.round(lat))), h = 3, w = Math.min(15, Math.round(h / Math.cos(y * RAD))), x = Math.max(w - 180, Math.min(180 - w, Math.round(lon))); return [y - h, x - w, y + h, x + w]; }
function map(id, day, box = WHOLE) {
  const m = DAILY[id], whole = box === WHOLE;
  return { title: whole ? m.title : 'Your area', alt: whole ? m.alt : 'The land, sea and clouds around you, seen from above.', text: whole ? m.text : 'About 400 miles across. If it is cloudy, try the day before.', taken: day, credit: 'NASA EOSDIS GIBS', w: 800, h: whole ? 400 : 800,
    src: `https://wvs.earthdata.nasa.gov/api/v1/snapshot?REQUEST=GetSnapshot&TIME=${day}&BBOX=${box}&CRS=EPSG:4326&LAYERS=${m.layers}&FORMAT=image/jpeg&WIDTH=800&HEIGHT=${whole ? 400 : 800}`,
    page: `https://worldview.earthdata.nasa.gov/?v=-180,-90,180,90&l=${m.layers}&t=${day}` };   // always the whole map, so that only the button gives an area away
}
/** Is there daylight there on that day, for a picture in natural color? */
const daylight = (place, day) => { const d = toDays(Date.parse(day)); for (let h = 0; h < 24; h++) if (sunHeight(place, d + h / 24) > 8) return true; return false; };

/** The worlds that gallery.json has pictures of. The file waits until someone asks for it, so the names are here too. */
export const SEEN = new Set(['Sun', 'Mercury', 'Venus', 'Earth', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Moon', 'Phobos', 'Deimos', 'Io', 'Europa', 'Ganymede', 'Callisto', 'Mimas', 'Enceladus', 'Tethys', 'Dione', 'Rhea', 'Titan', 'Iapetus', 'Miranda', 'Ariel', 'Umbriel', 'Titania', 'Oberon', 'Triton', 'Charon', 'Ceres', 'Pluto', 'Vesta', 'Andromeda', 'Triangulum', 'Large Magellanic Cloud', 'Small Magellanic Cloud', 'Orion Nebula', 'Pleiades', 'Milky Way']);
const AT_ONCE = 3, orders = new Map();
/** The famous one first and the rest shuffled, the same way until the page is opened again. */
function shuffled(name, all) {
  if (!orders.has(name)) { const rest = all.slice(1); for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; } orders.set(name, [all[0], ...rest]); }
  return orders.get(name);
}
/** Three at a time. The last turn may have fewer, and after it they start again. */
export function some(name, all, turn = 0) { const from = turn % Math.ceil(all.length / AT_ONCE) * AT_ONCE; return shuffled(name, all).slice(from, from + AT_ONCE); }
const world = p => ({ ...p, src: `https://images-assets.nasa.gov/image/${p.id}/${p.file}`, page: `https://images.nasa.gov/details/${p.id}` });

const known = p => SOURCES[new URL(p.src).host], recent = (S, s) => (LIVE[s.id] || S.pictures?.of?.[s.id] || []).filter(known);
const idOf = x => x.id ?? x.name, isFar = x => !x.id;
const button = (go, text, how = '', name = '') => `<button class="${how}" data-go="pictures ${go}"${name && ` aria-label="${name}"`}>${text}</button>`;
export const LOST = '<p class="soft">This picture did not load.</p>';
const figure = (S, p, more = '') => `<figure>${S.lost.has(p.src) ? LOST
  : `<img src="${esc(p.src)}" alt="${esc(p.alt)}" loading="lazy" decoding="async" referrerpolicy="no-referrer"${known(p).open ? ' crossorigin="anonymous"' : ''}${p.w ? ` width="${+p.w}" height="${+p.h}"` : ''}>`}<figcaption><a href="${esc(p.page)}">${esc(p.title)}</a>. ${p.text ? esc(p.text) + ' ' : ''}${p.live || (p.taken ? `Taken ${dated(p.taken)}` : `Published ${dated(p.date)}`)}. <span>Credit: ${esc(p.credit)}</span></figcaption>${more}</figure>`;
/** NASA's map of one day, the way to other days and, where it is sharp enough, the person's own area. */
function daily(S, s, { back = 0, area }) {
  const newest = S.pictures?.days?.[s.id]; if (!newest || !DAILY[s.id]) return ''; const day = iso(newest, back), turn = `<p class="more">${back < BACK ? button('day 1', 'The day before', 'link') : ''}${back ? button('day -1', 'The day after', 'link') : ''}</p>`;
  const offer = !DAILY[s.id].near || !daylight(S.place, day) ? '' : area ? `<div id="area" tabindex="-1">${figure(S, map(s.id, day, areaOf(S.place)))}</div>` : `<div class="near"><p>It can show your area too. That tells NASA roughly where you are, to about 70 miles.</p>${button('area', 'Show my area', 'act quiet')}</div>`;
  return figure(S, map(s.id, day), turn) + offer;
}
function gallery(S, b, { turn }) {
  if (b.picture) return figure(S, world(b.picture)); const all = S.gallery?.of[b.name]; if (!all) return `<p class="soft">${S.galleryFailed ? `The list of images did not load. ${button('see', 'Try again', 'link')}` : 'Loading the images.'}</p>`;
  return some(b.name, all, turn).map(p => figure(S, world(p))).join('');
}
/** The little button that brings the next ones. It sits by the heading, so that it stays put while the pictures change below it. */
function again(name, all, turn = 0) {
  if (!(all?.length > AT_ONCE)) return ''; const n = some(name, all, turn + 1).length;
  return button('more', `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12a7 7 0 1 1-2-5l2 2M19 4v5h-5"/></svg>${n} more`, 'again', `${n} more images`);
}
/** The part of a card about pictures: a button, then the warning the first time, then the pictures. Nothing at all where there are none. */
export function shots(S, x) {
  const far = isFar(x); if (x.spot ? !x.picture : far ? !SEEN.has(x.name) : !recent(S, x).length && !(DAILY[x.id] && S.pictures?.days?.[x.id])) return far && ['dwarf', 'small'].includes(x.group) && !x.comet ? '<p class="soft">No spacecraft has been there yet, so there are no close images of it.</p>' : '';
  const now = S.shots?.id === idOf(x) ? S.shots : { at: '' }, what = x.spot ? 'an image' : far ? 'images' : 'recent images';
  const body = now.at === 'open' ? `<div class="top"><h3 tabindex="-1" id="images">${x.spot ? 'Image' : far ? 'Images' : 'Recent images'}</h3>${far ? again(x.name, S.gallery?.of[x.name], now.turn) : ''}</div>${far ? gallery(S, x, now) : daily(S, x, now) + recent(S, x).map(p => figure(S, p)).join('')}<p class="more">${button('off', 'Turn off images', 'link')}</p>`
    : now.at === 'asking' ? `<p tabindex="-1">These images come straight from ${WHO}. Asteria doesn\u2019t track you, but those sites will see your internet address and may collect data of their own.</p><p class="more">${button('yes', 'Show images', 'act')}${button('no', 'Not now', 'act quiet')}</p>`
    : button('see', `See ${what}`, 'act quiet');
  return `<div class="shots" id="shots">${body}</div>`;
}
/** What the buttons do. Give back what the card shows next. */
export function press(store, x, go, was) {
  const now = was?.id === idOf(x) ? was : { id: idOf(x), at: '' }, [what, by] = go.split(' ');
  if (what === 'more') return { ...now, turn: (now.turn || 0) + 1 };
  if (what === 'day') return { ...now, back: Math.max(0, Math.min(BACK, (now.back || 0) + +by)) };
  if (what === 'area') return { ...now, area: true };
  if (what === 'off') allow(store, false); if (what === 'yes') allow(store, true);                  // also in a browser that keeps nothing, and then it asks again next time
  return { id: now.id, at: what === 'yes' || what === 'see' && allowed(store) ? 'open' : what === 'see' ? 'asking' : '' };
}
