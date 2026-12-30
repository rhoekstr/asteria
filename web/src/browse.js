/* Choosing which satellites to look at: a kind, then "in my sky", height, and who runs them. The picture and the list both show exactly what is chosen here. */
import { look, position, toGround, turn, RE } from './orbit.js';
import { esc, num } from './words.js';
import { owner } from './onward.js';

/** `short` goes on the button, `color` on the button and the dots. The first one, with no letter, is what the page opens with. */
export const TOPICS = {
  d: { short: 'Pictures & data', color: '#f6f2ff', title: 'What shares what it sees', text: 'The pictures or measurements from each of these are free for anyone to look through. Open one to find them.', zoom: .5 },
  w: { short: 'Weather', color: '#7fd6e8', title: 'What watches the weather', text: 'Some hang over one spot and watch storms grow. Others circle the poles and see everywhere twice a day.', zoom: .14, source: 'https://www.nesdis.noaa.gov/our-satellites/currently-flying/joint-polar-satellite-system' },
  g: { short: 'GPS', color: '#9be7a0', title: 'What finds your phone', text: 'Each GPS satellite broadcasts the exact time. Your phone hears several at once and works out where it is from the tiny differences.', zoom: .21, source: ['https://spaceplace.nasa.gov/gps/en/', 'https://www.gps.gov/gps-and-telling-time'] },
  p: { short: 'Phone SOS', color: '#ff9fc0', title: 'What answers with no signal', text: 'Globalstar carries emergency texts and messages for recent iPhones when there is no cell tower. That is why the phone asks you to point it at the sky.', zoom: .62, source: ['https://en.wikipedia.org/wiki/Globalstar', 'https://support.apple.com/en-us/101573'] },
  h: { short: 'Stories', color: '#f6f2ff', title: 'What has a story', text: 'Firsts, survivors and a few ghosts, oldest first.', zoom: .5 },
  f: { short: 'Sinking', color: '#ff9478', title: 'What is losing height', text: 'These are already very low and sinking. Air drag will bring them down, and most will burn up completely. The list comes from their orbits and is not a forecast of when.', zoom: .84 },
  a: { short: 'Everything', color: '#8fa9ff', title: 'Everything at once', text: '', zoom: .66 },
};
const PLAIN = '#f6f2ff';
export const colorOf = s => { const k = [...(s.topics || '')].find(k => 'fwgp'.includes(k)); return k ? TOPICS[k].color : s.kind === 's' ? TOPICS.a.color : PLAIN; };
const HEIGHTS = { low: ['Low, under 1,200 miles', 0, 1931], mid: ['In between', 1931, 32187], high: ['Very high, over 20,000 miles', 32187, Infinity] };
const family = s => s.title.split(/[-\s(]/)[0];
export const noFilter = () => ({ up: false, high: '', who: '' });
export const narrowed = f => f.up || !!f.high || !!f.who;
const elevation = (S, s, d, G = turn(d)) => look(S.place, toGround(position(s, d), G)).el;

/** Everything of the chosen kind, before narrowing. */
export function kind(S) {
  if (S.topic === 'a') return S.crowd || [];
  return S.sats.filter(s => S.topic ? s.topics.includes(S.topic) : /[ldhwgp]/.test(s.topics));
}
/** The best known first, with those in your sky at the top, then ones with a story, then the rest by kind. */
const rank = s => 'ldhwgp'.indexOf([...'ldhwgp'].find(k => s.topics.includes(k)));
const ORDER = { d: (a, b) => b.topics.includes('l') - a.topics.includes('l'), h: (a, b) => a.year - b.year, f: (a, b) => a.low - b.low };
/** In Sky, only what is up counts. */
const upOnly = S => S.filter.up || S.view === 'sky';
/** What is chosen, in the order the list shows it. Kept for up to a minute of sky time, because the full list is long. */
export function chosen(S, d) {
  const f = S.filter, only = upOnly(S), key = [S.topic, only, f.high, f.who, S.place.lat, S.place.lon, S.crowd?.length].join('|'), had = S.picked;
  if (had?.key === key && Math.abs(d - had.at) < 1 / 1440) return had.list;
  const G = turn(d), [, from, to] = HEIGHTS[f.high] || [], el = new Map(), high = s => { if (!el.has(s)) el.set(s, elevation(S, s, d, G)); return el.get(s); };
  const list = kind(S).filter(s => (!f.high || s.a - RE >= from && s.a - RE < to) && (!f.who || (S.topic === 'a' ? family(s) : s.owner) === f.who) && (!only || high(s) > 0));
  if (S.topic !== 'a' || only) list.sort(ORDER[S.topic] || (S.topic ? (a, b) => high(b) - high(a) : (a, b) => rank(a) - rank(b) || (high(b) > 0) - (high(a) > 0)));
  S.picked = { key, at: d, list }; return list;
}

/** Who runs them, or for the full list, the name they share. Only choices that would leave a real group. */
function groups(S) {
  if (S.groups?.topic === S.topic && S.groups.from === S.crowd) return S.groups.list;
  const every = S.topic === 'a', n = new Map(); for (const s of kind(S)) { const k = every ? family(s) : s.owner; if (every ? /^[A-Za-z]{3,}/.test(k) : owner(k)) n.set(k, (n.get(k) || 0) + 1); }
  const list = [...n].sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k]) => [k, every ? k : owner(k)]);
  S.groups = { topic: S.topic, from: S.crowd, list }; return list;
}
const menu = (id, label, any, options, now) => `<select id="${id}" data-filter="${id}" aria-label="${label}"${now ? ' class="on"' : ''}><option value="">${any}</option>${options.map(([k, t]) => `<option value="${esc(k)}"${k === now ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>`;

/** The row of kinds. It doubles as the key to the colors in the picture. */
export const kinds = S => `<div class="chips kinds" role="group" aria-label="Kinds of satellite">${[['', { short: 'A mix' }], ...Object.entries(TOPICS)].map(([k, t]) => `<button data-go="topic ${k}" aria-pressed="${(S.topic || '') === k}">${t.color && !'dh'.includes(k) ? `<i style="--dot:${t.color}"></i>` : ''}${t.short}</button>`).join('')}</div>`;
export function sift(S, d) {
  const f = S.filter, who = groups(S), n = chosen(S, d).length, of = kind(S).length;
  return `<div class="sift" role="group" aria-label="Narrow it down">${S.view === 'sky' ? '' : `<button data-go="up" aria-pressed="${f.up}">In my sky now</button>`}${menu('high', 'Height', 'Any height', Object.entries(HEIGHTS).map(([k, h]) => [k, h[0]]), f.high)}${who.length > 1 ? menu('who', S.topic === 'a' ? 'Name' : 'Who runs it', S.topic === 'a' ? 'Any name' : 'Run by anyone', who, f.who) : ''}</div>`
    + `<p class="soft"><span id="count">${n ? S.view === 'sky' ? `${num(n)} up now.` : `Showing ${narrowed(f) ? `${num(n)} of ${num(of)}` : `all ${num(of)}`}.` : 'Nothing matches right now.'}</span>${narrowed(f) ? ' <button class="link" data-go="clear">Clear</button>' : ''}</p>`;
}
