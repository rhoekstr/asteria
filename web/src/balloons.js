/* Weather balloons from SondeHub (data CC BY-SA 2.0), which is run by volunteers who pay for the traffic.
   Their rules, and ours:
   - One request when the balloon view opens. Kept for 10 minutes. Never on a timer. After a failure, no request for 10 minutes.
   - Live updates only for the one balloon someone chose to follow, over their live feed, closed when done.
   - Never call /predictions. It is closed to other apps. Landing estimates arrive on the live feed.
   - Drop the volunteers' names and positions the moment data arrives. */
import { listen } from './mqtt.js';
const API = 'https://api.v2.sondehub.org', KEEP = 10 * 60e3, REACH = 1500e3, HOURS = 3;
const num = v => Number.isFinite(+v) && v !== null && v !== '' ? +v : null;

/** Keep only what the page shows. */
export function tidy(r) {
  const b = { id: String(r.serial ?? ''), lat: num(r.lat), lon: num(r.lon), alt: Math.max(0, num(r.alt) ?? 0), up: num(r.vel_v), speed: num(r.vel_h), heading: num(r.heading), time: r.datetime, temp: num(r.temp) };
  if (b.temp !== null && (b.temp < -100 || b.temp > 60)) b.temp = null;                       // some sensors report nonsense when they fail
  if (/[#+\/]/.test(b.id)) return null;                                                      // these would widen what the live feed sends
  if (!b.id || b.lat === null || b.lon === null || (b.lat === 0 && b.lon === 0) || Math.abs(b.lat) > 90 || b.alt > 50000) return null;
  return b;
}
export const state = b => b.alt < 1500 && !(b.up > .5) ? 'down' : b.up === null ? 'unknown' : b.up > .5 ? 'up' : b.up < -.5 ? 'falling' : 'level';
/** Whole degrees only, so SondeHub never learns where someone is. */
export const askUrl = pl => `${API}/sondes?lat=${Math.round(pl.lat)}&lon=${Math.round(pl.lon)}&distance=${REACH}&last=${HOURS * 3600}`;

// Storage can be blocked, so there is a copy in the page as well.
const memory = new Map(), asking = new Map();
const box = () => { try { return globalThis.sessionStorage; } catch { return null; } };
const recall = (store, key) => { try { return JSON.parse(store.getItem(key)); } catch { return memory.get(key) ?? null; } };
const keep = (store, key, value) => { try { store.setItem(key, JSON.stringify(value)); } catch { memory.set(key, value); } };

/** Balloons near a place. Asks at most once per area in 10 minutes. After any failure it asks nobody for 10 minutes,
    and gives the last answer marked stale. With no last answer it throws. */
export async function load(pl, now = Date.now(), store = box()) {
  const url = askUrl(pl), key = 'balloons ' + url, old = recall(store, key);
  if (old && now - old.at < KEEP) return old;
  if (now >= (recall(store, 'balloons wait') ?? 0)) {
    if (!asking.has(url)) asking.set(url, ask(url, now).finally(() => asking.delete(url)));
    try { const got = await asking.get(url); keep(store, key, got); return got; } catch { keep(store, 'balloons wait', now + KEEP); }
  }
  if (old) return { ...old, stale: true };
  throw new Error('SondeHub did not answer');
}
async function ask(url, now) {
  const r = await fetch(url); if (!r.ok) throw new Error('SondeHub answered ' + r.status);
  return { at: now, balloons: Object.values(await r.json()).map(tidy).filter(Boolean) };
}
/** Follow one balloon. Calls back with its newest reading and its likely landing spot. Returns a function that stops. */
export function follow(id, onReading, onLanding, onState) {
  let stop = null, ended = false;
  fetch(API + '/sondes/websocket').then(r => { if (!r.ok) throw new Error('SondeHub answered ' + r.status); return r.text(); }).then(url => {
    if (ended) return;
    stop = listen(url.trim(), [`sondes/${id}`, `prediction/${id}`], (topic, m) => {
      if (topic.startsWith('prediction/')) { const l = landing(m); if (l) onLanding(l); return; }
      for (const x of Array.isArray(m) ? m : [m]) { const b = tidy(x); if (b?.id === id) onReading(b); }
    }, onState);
  }).catch(() => { if (!ended) onState('closed'); });
  return () => { ended = true; stop?.(); };
}
export function landing(m) {
  const p = m.last_position; if (!Array.isArray(p) || !Number.isFinite(p[0]) || !Number.isFinite(p[1])) return null;
  const end = Array.isArray(m.data) ? m.data.at(-1) : null;
  return { lat: p[1], lon: p[0], time: end?.time ? end.time * 1000 : null, path: Array.isArray(m.data) ? m.data.map(q => [q.lat, q.lon]) : [] };
}
/** The next worldwide launch: balloons leave about an hour before midnight and noon Greenwich time. */
export function nextWave(now = Date.now()) { const h = 36e5, t = Math.floor(now / (12 * h)) * 12 * h + 11 * h; return new Date(t > now ? t : t + 12 * h); }
