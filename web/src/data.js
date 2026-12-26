/* Loads the files beside the page. The big one, crowd.csv, waits until someone asks for it. */
import { prepare, toDays, unit } from './orbit.js';
const get = async (f, kind = 'json') => { const r = await fetch('data/' + f); if (!r.ok) throw new Error(f); return r[kind](); };
const nice = s => s.replace(/^NAVSTAR (\d+).*$/, 'GPS $1').replace(/\s*\((USA \d+|GPS.*|GOES.*)\)/, '').replace(/\b([A-Z])([A-Z]{3,})\b/g, (m, a, b) => a + b.toLowerCase());
export function rows(text) {
  const [head, ...lines] = text.trim().split(/\r?\n/), keys = head.split(',');
  return lines.map(l => { const s = {}; l.split(',').forEach((v, i) => { s[keys[i]] = i > 1 && i < 10 ? +v : v; }); s.id = +s.id; s.title = nice(s.name); return prepare(s); });
}
export async function loadCore() {
  const [core, stories, bodies, probes, map, places, updated, fell] = await Promise.all([get('core.csv', 'text'), ...['stories', 'bodies', 'probes', 'map', 'places', 'updated', 'fell'].map(f => get(f + '.json'))]);
  const sats = rows(core);
  for (const s of sats) { const st = stories.satellites[s.id], u = stories.useful[s.id]; if (st || u) { s.title = u?.name || st.name; s.text = st?.story || u.text; s.year = st?.year; s.do = u?.do; s.link = u?.link; } }
  sats.sort((a, b) => stories.highlights.indexOf(a.id) - stories.highlights.indexOf(b.id));
  places.forEach(p => { p.u = unit(p.lat, p.lon); });
  return { sats, bodies, probes: probes.probes, probeDay: toDays(Date.parse(probes.epoch)), map, places, updated, fell };
}
export const loadCrowd = async () => rows(await get('crowd.csv', 'text'));
export const loadSample = () => get('balloons-sample.json');
