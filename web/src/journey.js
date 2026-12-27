/* The little map on a probe's card: the way it has come since launch, seen from above, and what it passed. From data/journeys.json, which NASA/JPL's records fill. */
import * as deep from './deep.js';
import { toDate } from './orbit.js';
const W = 320, H = 210, NAMES = ['Mercury', 'Venus', 'Earth', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune'];
const month = day => new Date(day + 'T12:00').toLocaleDateString([], { month: 'short', year: 'numeric' }), dayOf = day => (Date.parse(day + 'T00:00Z') - toDate(0)) / 864e5;
/** Where it was on a day, between the two nearest points kept. */
export function was(path, day) {
  const i = path.findIndex(p => p[0] >= day), b = path.at(i), a = path[Math.max(0, i < 0 ? path.length - 1 : i - 1)], k = b[0] === a[0] ? 0 : Math.max(0, (day - a[0]) / (b[0] - a[0]));
  return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
}
/** Its stops in words, with those at one planet together: "Venus, seven times". */
export function stops(j) { const by = new Map(); for (const [what, when] of j.stops) by.set(what, [...by.get(what) || [], when]); return [...by].map(([what, days]) => ({ what, days, text: days.length < 3 ? days.map(month).join(' and ') : `${days.length} times, ${days[0].slice(0, 4)} to ${days.at(-1).slice(0, 4)}` })); }
export const launched = j => month(j.from);

export function journey(j, b, info) {
  const now = [b.v[0], b.v[1]], ends = [...j.path.map(p => [p[1], p[2]]), now], far = Math.max(1.15, ...ends.map(p => Math.hypot(...p))), near = far < 8, squeeze = r => near ? r : Math.log(1 + r / 1.5);
  const flat = ([x, y]) => { const r = Math.hypot(x, y) || 1e-9, k = squeeze(r) / r; return [x * k, -y * k]; }, path = ends.flatMap((p, i) => i && !near ? [1, 2, 3, 4, 5, 6].map(k => flat(ends[i - 1].map((q, n) => q + (p[n] - q) * k / 6))) : [flat(p)]);
  const all = [...path, [0, 0]], low = [0, 1].map(n => Math.min(...all.map(p => p[n]))), high = [0, 1].map(n => Math.max(...all.map(p => p[n]))), k = Math.min((W - 90) / (high[0] - low[0]), (H - 44) / (high[1] - low[1]));   // as large as fits, with room for names
  const put = p => [W / 2 + (p[0] - (low[0] + high[0]) / 2) * k, H / 2 + (p[1] - (low[1] + high[1]) / 2) * k], at = p => put(flat(p)), f = p => put(p).map(q => q.toFixed(1)).join(' '), sun = put([0, 0]).map(q => q.toFixed(1));
  const met = new Set(j.stops.map(s => s[0])), rings = NAMES.filter(n => met.has(n) || n === 'Earth').map(n => `<circle cx="${sun[0]}" cy="${sun[1]}" r="${(squeeze(deep.path(n, 0)[0]) * k).toFixed(1)}" fill="none" stroke="${n === 'Earth' ? '#6a61a3' : '#4d447f'}"/>`).join('');
  const marks = stops(j).map(s => { const all = s.days.map(d => at(was(j.path, dayOf(d)))); return { ...s, all, x: all[0][0], y: all[0][1], color: info[s.what]?.color || '#c3bae3' }; }), end = at(now), used = [];
  const label = (x, y, text, color) => {                                     // beside its mark, on whichever side has room, clear of the other names and marks
    const w = text.length * 7, spot = [[x + 9, y + 5], [x - 9 - w, y + 5], [x - w / 2, y - 10], [x - w / 2, y + 20], [x + 8, y - 8], [x + 8, y + 19], [x - 8 - w, y - 8], [x - 8 - w, y + 19]].find(([a, c]) => a > 2 && a + w < W - 2 && c > 13 && c < H - 3 && !used.some(u => a < u[0] + u[2] + 3 && a + w > u[0] - 3 && c - 13 < u[1] + 2 && c + 2 > u[1] - 13) && !dots.some(q => q[0] > a - 5 && q[0] < a + w + 5 && q[1] > c - 16 && q[1] < c + 6));
    if (!spot) return ''; used.push([spot[0], spot[1], w]); return `<text x="${spot[0].toFixed(1)}" y="${spot[1].toFixed(1)}" fill="${color}">${text}</text>`;
  }, dots = [sun.map(Number), end, ...marks.flatMap(m => m.all)], names = label(end[0], end[1], 'Now', '#ffd36b') + marks.map(m => label(m.x, m.y, m.what, '#f6f2ff')).join('');
  return `<svg class="journey" viewBox="0 0 ${W} ${H}" role="img" aria-label="The path it has taken since launch, seen from above the solar system">${rings}<circle cx="${sun[0]}" cy="${sun[1]}" r="4.5" fill="#fff4d6"/>`
    + `<path d="M${path.map(f).join('L')}" fill="none" stroke="#ffd36b" stroke-width="1.5" stroke-linejoin="round"${path.length > 300 && near ? ' opacity=".6"' : ''}/>${marks.flatMap(m => m.all.map(p => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="4.5" fill="${m.color}" stroke="#1b1636" stroke-width="1.5"/>`)).join('')}`
    + `<circle cx="${end[0].toFixed(1)}" cy="${end[1].toFixed(1)}" r="4.5" fill="#1b1636" stroke="#ffd36b" stroke-width="2"/>${names}</svg>`;
}
