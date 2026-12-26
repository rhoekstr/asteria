/* Turning numbers into plain words. */
import { toDate } from './orbit.js';
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
export const num = n => Math.round(n).toLocaleString();
const DIRS = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'];
export const dir = a => DIRS[Math.round(a / 45) % 8];
export const cap = s => s[0].toUpperCase() + s.slice(1);
export const plain = s => s.replace(/\b([A-Z])([A-Z]{3,})\b/g, (m, a, b) => a + b.toLowerCase()).replace(/ R\/B.*$/, ' rocket');
export const clock = d => toDate(d).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
export function day(d) { const a = toDate(d), b = new Date(), n = Math.round((new Date(a.toDateString()) - new Date(b.toDateString())) / 864e5); return n === 0 ? 'today' : n === 1 ? 'tomorrow' : Math.abs(n) < 7 ? a.toLocaleDateString([], { weekday: 'long' }) : a.toLocaleDateString([], { month: 'long', day: 'numeric' }); }
export const when = d => `${day(d)} at ${clock(d)}`;
export function lightTime(au) { const m = au * 8.3167464; return m < 1 ? `${(m * 60).toFixed(1)} seconds` : m < 1.5 ? '1 minute' : m < 90 ? `${Math.round(m)} minutes` : `${(m / 60).toFixed(1)} hours`; }
export function miles(au) { const m = au * 92.955807; return m < 1 ? `${num(m * 1000) }`.concat(',000 miles') : m < 1000 ? `${Math.round(m)} million miles` : `${(m / 1000).toFixed(1)} billion miles`; }
export const ago = ms => { const m = Math.round(ms / 6e4); return m < 2 ? 'just now' : m < 90 ? `${m} minutes ago` : m < 2880 ? `${Math.round(m / 60)} hours ago` : `${Math.round(m / 1440)} days ago`; };
