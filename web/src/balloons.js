/* Weather balloons from SondeHub (data CC BY-SA 2.0), which is run by volunteers who pay for the traffic.
   Their rules, and ours:
   - One request when the balloon view opens. Kept for 10 minutes. Never on a timer. After a failure, a longer wait each time.
   - "balloons" in data/feeds.json switches the whole view off. Then no visitor's page contacts SondeHub, and `forget` clears what was saved.
   - Live updates only for the one balloon someone chose to follow, over their live feed, closed when done.
   - Never call /predictions. It is closed to other apps. Landing estimates arrive on the live feed.
   - Drop the volunteers' names and positions the moment data arrives. */
import { listen } from './mqtt.js';
const API = 'https://api.v2.sondehub.org', KEEP = 10 * 60e3, REACH = 1500e3, HOURS = 3, SILENT = 90 * 60, PATIENCE = 15e3;
const num = v => Number.isFinite(+v) && v !== null && v !== '' ? +v : null;

/** Keep only what the page shows. */
export function tidy(r) {
  const b = { id: String(r.serial ?? ''), lat: num(r.lat), lon: num(r.lon), alt: Math.max(0, num(r.alt) ?? 0), up: num(r.vel_v), speed: num(r.vel_h), heading: num(r.heading), time: r.datetime, temp: num(r.temp) };
  if (b.temp !== null && (b.temp < -100 || b.temp > 60)) b.temp = null;                       // some sensors report nonsense when they fail
  if (/[#+\/]/.test(b.id)) return null;                                                      // these would widen what the live feed sends
  if (!b.id || b.lat === null || b.lon === null || (b.lat === 0 && b.lon === 0) || Math.abs(b.lat) > 90 || b.alt > 50000) return null;
  return b;
}
/** What a balloon is doing. A reading grows old: by now a falling one may have landed, and a silent one is anyone's guess. */
export function state(b, now = Date.now()) {
  const age = Math.max(0, now - Date.parse(b.time)) / 1000 || 0, falling = b.up < -.5;
  if (b.alt < 1500 && !(b.up > .5) || falling && b.alt / -b.up < age) return 'down';
  if (!falling && age > SILENT) return 'quiet';
  return b.up === null ? 'unknown' : b.up > .5 ? 'up' : falling ? 'falling' : 'level';
}
/** In the saved evening each balloon is shown as it was when last heard. Otherwise most would count as landed by the final reading. */
export const stateIn = (B, b) => state(b, B.sample ? Date.parse(b.time) : B.now);
/** Whole degrees of a listed city, or a point rounded to 10 degrees when none is near. Never a person's own position. See place.js. */
export const askUrl = ({ askAs, ...city }) => { const pl = askAs || city; return `${API}/sondes?lat=${Math.round(pl.lat)}&lon=${Math.round(pl.lon)}&distance=${REACH}&last=${HOURS * 3600}`; };

// One store for the whole browser, so a second tab does not ask again. If it cannot be written to, a copy lives in the page.
const memory = new Map(), asking = new Map();
const box = () => { try { return globalThis.localStorage; } catch { return null; } };
const recall = (store, key) => { if (memory.has(key)) return memory.get(key); try { return JSON.parse(store.getItem(key)); } catch { return null; } };
const keep = (store, key, value) => { try { store.setItem(key, JSON.stringify(value)); memory.delete(key); } catch { memory.set(key, value); } };
const ANSWERS = 'balloons heard';
const recent = (store, now) => Object.fromEntries(Object.entries(recall(store, ANSWERS) ?? {}).filter(([, x]) => now - x.at < HOURS * HOUR && x.at <= now));

/* After a failure Asteria leaves SondeHub alone: 10 minutes at first, then an hour. If it said "slow down", an hour.
   If it said no, a day. Browsers hide some refusals, so a plain failure may be one too. The note holds times only, never a place. */
const NOTE = 'balloons wait', HOUR = 60 * 60e3, NO = [401, 403, 404, 410, 451];
const waiting = (store, now) => { const n = recall(store, NOTE); return n?.until > now && n.until < now + 25 * HOUR ? n : null; };
function rest(store, now, status) {
  const times = (recall(store, NOTE)?.times ?? 0) + 1, no = NO.includes(status);
  const n = { until: now + (no ? 24 * HOUR : status === 429 || times > 1 ? HOUR : KEEP), times, why: no || status === 429 ? 'refused' : 'silent' };
  keep(store, NOTE, n); return n;
}
/** Clear everything the balloon view ever saved in this browser. */
export function forget(store = box()) { for (const key of [ANSWERS, NOTE]) { memory.delete(key); try { store.removeItem(key); } catch { /* nothing was saved */ } } }
const sorry = (why, until) => Object.assign(new Error('No balloons: ' + why), { why, until });
const offline = () => globalThis.navigator?.onLine === false;
async function get(path) {
  const r = await fetch(path, { signal: AbortSignal.timeout(PATIENCE) });
  if (!r.ok) throw Object.assign(new Error('SondeHub answered ' + r.status), { status: r.status }); return r;
}

/** Balloons near a place. Asks at most once per area in 10 minutes. If that fails it gives the last answer, marked stale,
    while that is recent enough to mean something. Otherwise it throws, with `why` and the time it will ask again. */
export async function load(pl, now = Date.now(), store = box()) {
  const url = askUrl(pl), old = recent(store, now)[url]; let why = 'offline', until;
  if (old && now - old.at < KEEP) return old;
  if (!offline()) {
    let wait = waiting(store, now);
    if (!wait) {
      if (!asking.has(url)) asking.set(url, first(url, now, store).finally(() => asking.delete(url)));
      try { return await asking.get(url); } catch (e) { wait = e; }
    }
    ({ why, until } = wait);
  }
  if (old) return { ...old, stale: true, why, until };
  throw sorry(why, until);
}
async function first(url, now, store) {
  const before = recall(store, NOTE)?.until; let got;
  try { got = await ask(url, now); } catch (e) { throw rest(store, now, e.status); }
  keep(store, ANSWERS, { ...recent(store, now), [url]: got });
  if (recall(store, NOTE)?.until === before) keep(store, NOTE, null);                          // unless another request was refused meanwhile
  return got;
}
async function ask(url, now) {
  const all = Object.values(await (await get(url)).json()), balloons = all.map(r => tidy(r ?? {})).filter(Boolean);
  if (all.length && !balloons.length) throw new Error('SondeHub changed how it answers');       // an empty sky is fine, a sky we cannot read is not
  return { at: now, balloons };
}
/** Follow one balloon. Calls back with its newest reading and its likely landing spot. Returns a function that stops.
    A feed that refuses us, or never starts, counts as a failure like any other. */
export function follow(id, onReading, onLanding, onState, store = box()) {
  let stop = null, ended = false, live = false;
  const over = (state, status) => { if (state !== 'live' && !live) rest(store, Date.now(), status); if (state === 'live') live = true; if (!ended) onState(state); };
  if (offline() || waiting(store, Date.now())) { queueMicrotask(() => { if (!ended) onState('closed'); }); return () => { ended = true; }; }
  get(API + '/sondes/websocket').then(r => r.text()).then(url => {
    if (ended) return;
    stop = listen(url.trim(), [`sondes/${id}`, `prediction/${id}`], (topic, m) => {
      if (topic.startsWith('prediction/')) { const l = landing(m ?? {}); if (l) onLanding(l); return; }
      for (const x of Array.isArray(m) ? m : [m]) { const b = tidy(x ?? {}); if (b?.id === id) onReading(b); }
    }, s => over(s, s === 'refused' ? 429 : 0));
  }).catch(e => over('closed', e.status));
  return () => { ended = true; stop?.(); };
}
export function landing(m) {
  const p = m.last_position; if (!Array.isArray(p) || !Number.isFinite(p[0]) || !Number.isFinite(p[1])) return null;
  const end = Array.isArray(m.data) ? m.data.at(-1) : null;
  return { lat: p[1], lon: p[0], time: end?.time ? end.time * 1000 : null, path: Array.isArray(m.data) ? m.data.map(q => [q.lat, q.lon]) : [] };
}
/** The next worldwide launch: balloons leave about an hour before midnight and noon Greenwich time. */
export function nextWave(now = Date.now()) { const h = 36e5, t = Math.floor(now / (12 * h)) * 12 * h + 11 * h; return new Date(t > now ? t : t + 12 * h); }
