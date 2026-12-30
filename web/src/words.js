/* Turning numbers into plain words. */
import { toDate } from './orbit.js';
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
export const num = n => Math.round(n).toLocaleString();
const DIRS = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'];
export const dir = a => DIRS[Math.round(a / 45) % 8];
export const cap = s => s[0].toUpperCase() + s.slice(1);
export const plain = s => s.replace(/\b([A-Z])([A-Z]{3,})\b/g, (m, a, b) => a + b.toLowerCase()).replace(/ R\/B.*$/, ' rocket');
/** Times are shown as they are at the chosen place. No zone means the zone of this device. */
let zone; export const setZone = z => { zone = z || undefined; };
export const inZone = (d, how) => toDate(d).toLocaleString([], { ...how, timeZone: zone });
export const clock = d => inZone(d, { hour: 'numeric', minute: '2-digit' }).replace(/\s(?=[AP]M$)/i, '\u00a0');   // so that PM never starts a line
const midnight = date => Date.parse(date.toLocaleDateString('en-CA', { timeZone: zone }));
export function day(d) { const n = Math.round((midnight(toDate(d)) - midnight(new Date())) / 864e5); return n === 0 ? 'today' : n === 1 ? 'tomorrow' : n > 1 && n < 7 ? inZone(d, { weekday: 'long' }) : inZone(d, { month: 'long', day: 'numeric' }); }
/** A date written 2026-12-29, in words. */
export const dated = iso => new Date(iso + 'T12:00').toLocaleDateString([], { month: 'long', day: 'numeric', year: 'numeric' });
export const when = d => `${day(d)} at ${clock(d)}`;
export function lightTime(au) { const m = au * 8.3167464; return m < 1 ? `${(m * 60).toFixed(1)} seconds` : m < 1.5 ? '1 minute' : m < 90 ? `${Math.round(m)} minutes` : `${(m / 60).toFixed(1)} hours`; }
export function miles(au) { const m = au * 92.955807; return m < 1 ? `${num(m * 1000)},000 miles` : m < 1000 ? `${Math.round(m)} million miles` : `${(m / 1000).toFixed(1)} billion miles`; }
/** Two figures are as many as most distances to stars and galaxies deserve. */
export const big = n => { const k = 10 ** (Math.floor(Math.log10(n)) - 1), x = Math.round(n / k) * k; return x >= 1e6 ? `${+(x / 1e6).toFixed(1)} million` : num(x); };
export const lightYears = ly => `${ly < 100 ? +ly.toFixed(ly < 20 ? 1 : 0) : ly >= 1e4 ? big(ly) : num(ly)} light-years`;
export const ago = ms => { const m = Math.round(ms / 6e4); return m < 2 ? 'just now' : m < 90 ? `${m} minutes ago` : m < 2880 ? `${Math.round(m / 60)} hours ago` : `${Math.round(m / 1440)} days ago`; };
/** Where to look, in words. `exact` adds the angle. */
export function whereabouts(l, exact = false) {
  if (l.el <= 0) return 'not up now';
  const angle = exact ? ` (${Math.max(1, Math.round(l.el))}°)` : '';
  return l.el > 75 ? `almost overhead${angle}` : `${l.el > 55 ? 'high' : l.el > 35 ? 'halfway up' : l.el > 15 ? 'partway up' : 'low'}${angle} in the ${dir(l.az)}`;
}
