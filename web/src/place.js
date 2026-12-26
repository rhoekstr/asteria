/* Where the person is: guessed from the time zone, picked from the list, or asked from the device when they tap.
   Their own position is rounded to a tenth of a degree (about 7 miles), and kept in this browser.
   Outside services hear only the nearest listed city, or a point rounded to 10 degrees when no city is within 500 miles. */
import { makePlace, milesBetween } from './orbit.js';
const KEY = 'asteria place', OWN = 'my location';
const tenth = x => Math.round(x * 10) / 10;

export const fromCity = p => ({ ...makePlace(p.lat, p.lon, p.name), zone: p.zone });
/** `askAs` is what an outside service is told: the nearest city we list, or a point rounded to 10 degrees when none is near. */
export function fromDevice(lat, lon, cities) {
  const me = { lat: tenth(lat), lon: tenth(lon) }, city = nearest(me, cities)[0], far = !city || milesBetween(me, city) > 500, tens = x => Math.round(x / 10) * 10;
  return { ...makePlace(me.lat, me.lon, 'you'), mine: true, askAs: far ? { lat: tens(me.lat), lon: tens(me.lon) } : { lat: city.lat, lon: city.lon } };
}
export const nearest = (pl, cities) => [...cities].sort((a, b) => milesBetween(pl, a) - milesBetween(pl, b));
const bare = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/** Cities whose name has a word starting with what was typed. */
export const search = (q, cities) => { const want = bare(q.trim()); return cities.filter(p => bare(p.name).startsWith(want) || bare(p.name).includes(' ' + want)); };

export function save(store, pl) { store.set(KEY, pl.mine ? `${OWN} ${pl.lat} ${pl.lon}` : pl.name); }
/** The place to open with. `guessed` means nobody chose it. */
export function opening(store, cities, zone) {
  const saved = store.get(KEY) || '';
  if (saved.startsWith(OWN)) { const [lat, lon] = saved.slice(OWN.length).trim().split(' ').map(Number); if (Number.isFinite(lat) && Number.isFinite(lon)) return fromDevice(lat, lon, cities); }
  const city = cities.find(p => p.name === saved); if (city) return fromCity(city);
  return { ...fromCity(cities.find(p => p.zones.includes(zone)) || cities[0]), guessed: true };
}
/** Ask the device. Only call this after a tap, or when the person already said yes. */
export const ask = cities => new Promise((yes, no) => {
  if (!navigator.geolocation) { no(new Error('This browser cannot tell')); return; }
  navigator.geolocation.getCurrentPosition(p => yes(fromDevice(p.coords.latitude, p.coords.longitude, cities)), no, { maximumAge: 36e5, timeout: 15e3 });
});
export const allowed = async () => { try { return (await navigator.permissions.query({ name: 'geolocation' })).state === 'granted'; } catch { return false; } };
