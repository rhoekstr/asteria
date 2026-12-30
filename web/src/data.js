/* Loads the files beside the page. The big one, crowd.csv, waits until someone asks for it. */
import { prepare, toDays, unit } from './orbit.js';

/** Pass a spare if the page can live without the file. One that hangs counts as missing after a while, so it never holds up the page. */
async function get(file, kind = 'json', spare) {
  try { const r = await fetch('data/' + file, { signal: AbortSignal.timeout?.(spare === undefined ? 6e4 : 2e4) }); if (!r.ok) throw new Error(`${file} answered ${r.status}`); return await r[kind](); }
  catch (e) { if (spare === undefined) throw e; console.warn('Carrying on without', file, e); return spare; }
}
const SPARE = {
  stories: { highlights: [], satellites: {}, useful: {} }, bodies: {}, probes: { probes: {} }, solar: { moons: {}, worlds: {} }, updated: {}, fell: [], feeds: { balloons: false }, map: { land: [], lakes: [], borders: [] }, stars: { stars: {}, bright: [], planets: [] }, galaxies: {}, constellations: {}, terrain: {}, pictures: { of: {}, days: {} }, spots: [], skies: {},
  places: [{ name: 'New York', lat: 40.71, lon: -74.01, zones: [], zone: 'America/New_York' }],
};
/** Catalog names shout. Names that are really initials stay as they are. */
const INITIALS = /^(DMSP|NOAA|GOES|TIROS|INSAT|HST|ISS|SITRO|LES|EWS|MTG|OPS|MIR|RAVAN|HORS|GEO|LAGEOS)$/;
const nice = s => s.replace(/^NAVSTAR (\d+).*$/, 'GPS $1').replace(/\s*\((USA \d+|GPS.*|GOES.*)\)/, '').replace(/\b([A-Z])([A-Z]{3,})\b/g, (m, a, b) => INITIALS.test(m) ? m : a + b.toLowerCase());

export function rows(text) {
  const [keys, ...lines] = text.trim().split(/\r?\n/).map(l => l.split(','));
  return lines.filter(l => l.length === keys.length).map(l => {                // a line cut short is no use
    const s = {}; l.forEach((v, i) => { s[keys[i]] = i > 1 && i < 10 ? +v : v; });
    s.id = +s.id; s.title = nice(s.name); s.kind ||= s.name.startsWith('STARLINK') ? 's' : 'o';
    return prepare(s);
  });
}
/** Each probe's day is the day its position was true. One that Horizons could not answer for keeps an older one. */
export const probeDays = p => Object.fromEntries(Object.keys(p.probes).map(n => [n, toDays(Date.parse(p.behind?.[n] ?? p.epoch))]));

export async function loadCore() {
  const [core, ...rest] = await Promise.all([get('core.csv', 'text'), ...Object.keys(SPARE).map(f => get(f + '.json', 'json', SPARE[f]))]);
  const { stories, bodies, probes, solar, updated, fell, map, places, feeds, stars, galaxies, constellations, terrain, pictures, spots, skies } = Object.fromEntries(Object.keys(SPARE).map((f, i) => [f, rest[i]]));
  const sats = rows(core);
  for (const s of sats) {
    const story = stories.satellites[s.id], use = stories.useful[s.id]; if (!story && !use) continue;
    s.title = use?.name || story.name; s.text = story?.story || use.text; s.year = story?.year; s.do = use?.do; s.link = use?.link; s.links = use?.links; s.gives = use?.gives;
    s.source = (story || use).source; s.checked = (story || use).checked;
  }
  sats.sort((a, b) => stories.highlights.indexOf(a.id) - stories.highlights.indexOf(b.id));
  places.forEach(p => { p.u = unit(p.lat, p.lon); });
  for (const [n, b] of Object.entries(bodies)) if (b.group === 'probe' && !probes.probes[n] || b.group === 'moon' && n !== 'Moon' && !solar.moons[n] || (b.group === 'dwarf' || b.group === 'small') && !solar.worlds[n]) delete bodies[n];   // nothing is shown without a real position
  return { sats, info: bodies, probes: probes.probes, probeDay: probeDays(probes), probesFrom: probes.epoch, solar, places, updated, fell, map, feeds, sky: stars, galaxies, constellations, terrain, pictures, skies, spots: spots.filter(x => bodies[x.world]).map(x => ({ ...x, spot: true })) };
}
/** Addresses of pictures of planets, moons and galaxies, loaded when someone asks to see some. */
export const loadGallery = () => get('gallery.json');
export const loadCrowd = async () => rows(await get('crowd.csv', 'text'));
/** The asteroid belts, loaded when someone first opens the solar system. Each row is a path for deep.js, and the belt it is in. */
export const loadBelt = async () => (await get('belt.csv', 'text')).trim().split(/\r?\n/).slice(1).map(l => { const x = l.split(','); return { belt: x.pop(), row: x.map(Number) }; });
/** The way each probe has come, loaded with the belts. */
export const loadJourneys = async () => (await get('journeys.json')).probes;
export const loadSample = () => get('balloons-sample.json');
