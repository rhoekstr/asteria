/* Which types of things your sky shows. Someone can switch each one on and off, and whatever is chosen always stays in the picture. */
export const TYPES = { s: 'Satellites', p: 'Planets', m: 'Sun & Moon', t: 'Stars & galaxies' };
const typeIn = key => key.startsWith('sat ') ? 's' : /^(star|galaxy) /.test(key) ? 't' : /^body (Sun|Moon)$/.test(key) ? 'm' : key.startsWith('body ') ? 'p' : '';
/** Everything shows at first. `away` means the constellations put the satellites away, not the person, so they come back afterward. */
export const everything = () => ({ hidden: new Set(), away: false, paths: false, night: false });
/** How high the Sun is, for the picture and its list of stars. With the night switch on it counts as far down, whatever the hour. */
export const sunFor = (sky, sun) => sky.night ? Math.min(sun, -30) : sun;
/** Keep the lines of a list, each starting with a key, that belong to a type that is showing. */
export const showing = (sky, lines) => lines.filter(([key]) => !sky.hidden.has(typeIn(key)));
export function flip(sky, k) { if (k === 's') sky.away = false; sky.hidden.delete(k) || sky.hidden.add(k); return !sky.hidden.has(k); }
/** Turning the constellations on puts the satellites away to keep the picture calm. */
export function makeRoom(sky, on) {
  if (on && !sky.hidden.has('s')) { sky.hidden.add('s'); sky.away = true; } else if (!on && sky.away) { sky.hidden.delete('s'); sky.away = false; }
}
