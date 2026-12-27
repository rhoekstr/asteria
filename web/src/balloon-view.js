/* Everything the Balloons view shows: its list, its card and its picture. Loaded only while that view is switched on in data/feeds.json. */
import { head, some, keep, card as frame } from './panel.js';
import { stateIn, nextWave } from './balloons.js';
import { toDays, milesBetween, heading, unit, TAU } from './orbit.js';
import { esc, num, dir, clock, day, ago, inZone } from './words.js';
import { INK, SOFT, GOLD, say, put } from './draw.js';
export { load, follow } from './balloons.js';

/** Why there are no live balloons, and when Asteria will ask again. */
const cutoff = B => ({ offline: 'You seem to be offline.', refused: 'SondeHub is not taking Asteria’s requests at the moment.' }[B.why] || 'The live feed is not answering.') + (B.until ? ` Asteria will leave it alone until ${clock(toDays(B.until))}${day(toDays(B.until)) === 'today' ? '' : ' ' + day(toDays(B.until))}.` : '');
const ELSEWHERE = `<a class="act quiet" href="https://sondehub.org/">See live balloons on SondeHub</a>`;
const FOUND = `<h3>If you find one</h3><p>In the U.S., the instrument box is harmless. Cut the string, throw away the balloon, and <a href="https://sondehub.org/found">report your find</a>. If the balloon still has gas in it, stay well back and call the fire department. Ask before you cross someone’s land, and never go near power lines, roads or railways for one.</p><p><a href="https://www.weather.gov/upperair/radiosonde">Advice from the National Weather Service</a></p>`;
const THANKS = `<h3>Thank the volunteers</h3><p>People with radio receivers listen for these balloons and share what they hear on <a href="https://sondehub.org/">SondeHub</a>, on their own time and money. If you like this view, please support them.</p><a class="act quiet" href="https://sondehub.org/go/donate">Give to SondeHub</a><p><a href="https://github.com/projecthorus/radiosonde_auto_rx/wiki">Or build a receiver</a></p>`;
const CREDIT = `<small>Balloon data from <a href="https://sondehub.org/">SondeHub</a>, <a href="https://creativecommons.org/licenses/by-sa/2.0/">CC BY-SA 2.0</a>. Volunteers collect it, and pay for it. <a href="https://sondehub.org/go/donate">Support them</a>.</small>`;
export function page(S) {
  const B = S.balloons, wave = toDays(+nextWave()), next = `Weather stations worldwide launch together twice a day. The next wave leaves around ${clock(wave)} ${day(wave)}.`;
  if (!B) return head('Listening for balloons') + '<p class="soft">Asking SondeHub what is in the air.</p>';
  if (B.failed) return head('No live balloons right now') + `<p>${cutoff(B)}</p>${ELSEWHERE}<p>${next}</p>` + THANKS + FOUND + CREDIT;
  const near = B.balloons.map(b => ({ b, far: milesBetween(S.place, b), st: stateIn(B, b) })).sort((a, b) => a.far - b.far), flying = x => x.st !== 'down' && x.st !== 'quiet', air = near.filter(flying), n = air.length;
  const title = B.sample ? 'No live balloons right now' : B.stale ? 'The last balloons we heard' : n ? `${n} balloon${n > 1 ? 's' : ''} in the air` : 'No balloons heard right now';
  const why = B.sample ? `${cutoff(B)}</p><p>So here is a real evening instead: the balloons of December 25, 2026, each where it was last heard.` : B.stale ? `These are from ${clock(toDays(B.at))}. ${cutoff(B)}` : n ? 'Heard in this part of the world in the last three hours.' : near.length ? 'The last ones have landed or gone quiet.' : 'Nobody has reported one near here in the last three hours. There may be some with no volunteer close enough to hear them.';
  return head(title) + `<p>${why}</p>${B.sample ? ELSEWHERE : ''}<p>${next}</p>`
    + (near.length ? some(S, keep(S, [...air, ...near.filter(x => !flying(x))].map(({ b, far, st }) => ['balloon ' + b.id, b.title, { up: 'climbing', falling: 'falling', down: 'landed or nearly', quiet: 'not heard lately', level: 'level', unknown: 'in the air' }[st]])), 6) : '')
    + `<p class="soft">Round balloons are climbing or holding steady. Half-round ones have popped and are coming down on a parachute. Hollow dots are down, or have gone quiet. The line shows how high.</p>` + THANKS + FOUND + CREDIT;
}
export function card(S, d, b) {
  const st = stateIn(S.balloons, b), mi = b.alt / 1609.344, fast = b.up !== null ? Math.abs(b.up) * 2.23694 : null, heard = toDays(Date.parse(b.time));
  const text = { up: 'Still climbing. It swells as the air thins, and in the end it pops.', falling: 'It has popped, and the instrument is coming down on a small parachute.', down: 'Down, or about to be. This is the last place anyone heard it, so it lies a little farther along.', quiet: 'Nobody has heard it for a while, so it has probably popped and come down out of earshot.', level: 'Holding about the same height for now.', unknown: 'Its radio does not say whether it is climbing or falling.' }[st];
  return frame(S, d, { title: `${b.title} of ${S.place.name}`, text, rows: [
    ['Height', mi > 1 ? `${mi.toFixed(1)} miles${mi > 8 ? ', above the jets' : ''}` : `${num(b.alt * 3.28084)} feet`],
    fast !== null && (st === 'up' || st === 'falling') && [st === 'up' ? 'Climbing' : 'Falling', `${num(fast)} miles an hour`],
    b.speed !== null && b.heading !== null && ['Drifting', `${dir(b.heading)} at ${num(b.speed * 2.23694)} miles an hour`],
    b.temp !== null && ['Air around it', `${num(b.temp * 1.8 + 32)}°F`.replace('-', '−')],
    ['Last heard', `${clock(heard)}, ${S.balloons.sample ? inZone(heard, { month: 'long', day: 'numeric' }) : ago(Date.now() - Date.parse(b.time))}`],
    S.landing && ['May land', `${num(milesBetween(S.place, S.landing))} miles ${dir(heading(S.place, S.landing))} of ${esc(S.place.name)}${S.landing.time ? `, around ${clock(toDays(S.landing.time))}` : ''}`],
  ], act: (S.balloons.sample || S.balloons.stale ? '' : `<button class="act${S.following ? ' quiet' : ''}" data-go="follow">${S.following ? 'Stop following' : 'Follow it live'}</button>${S.following ? `<p class="soft">${S.feed === 'live' ? 'Listening. New readings appear as volunteers hear them.' : 'Connecting.'}</p>` : S.feed ? '<p class="soft">The live feed stopped, so this is the last reading we have. You can try again in a while.</p>' : ''}`) + `<p><a href="https://sondehub.org/${encodeURIComponent(b.id)}">Open it on SondeHub</a></p><p>Going to look? If it still has gas in it, stay well back and call the fire department. Ask before you cross someone’s land, and never go near power lines, roads or railways for it.</p>`, after: CREDIT });
}
/** Balloons only come with a serial number, so each is called by where it is from here. */
export function name(S) { for (const b of S.balloons?.balloons || []) b.title = `${num(milesBetween(S.place, b))} miles ${dir(heading(S.place, b))}`; }

// ── Balloons: a stem shows how high each one is ──
const height = b => { const m = Math.round(b.alt / 1609.344); return m === 1 ? '1 mile up' : `${m} miles up`; };
const TALL = 78, TOP = 35000;
export function draw(v, P, list, { sel, path, place, cities, B }) {
  const { g } = v;
  for (const c of cities) { const p = P.at(c.u); if (p[2] < .3 || c.name === place.name) continue; g.fillStyle = SOFT; g.fillRect(p[0] - 1.5, p[1] - 1.5, 3, 3); say(v, c.name, p[0], p[1], 2, SOFT, 3); }
  if (path?.length) { g.strokeStyle = GOLD; g.setLineDash([5, 5]); g.lineWidth = 1.5; g.beginPath(); path.forEach((q, i) => { const p = P.at(unit(q[0], q[1])); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }); g.stroke(); g.setLineDash([]); const e = P.at(unit(...path.at(-1))); g.lineWidth = 3; g.beginPath(); g.moveTo(e[0] - 6, e[1] - 6); g.lineTo(e[0] + 6, e[1] + 6); g.moveTo(e[0] + 6, e[1] - 6); g.lineTo(e[0] - 6, e[1] + 6); g.stroke(); }
  const named = new Set(), spots = [];                                       // where balloons crowd together, only the one nearest home says its height
  for (const b of [...list].sort((a, c) => milesBetween(place, a) - milesBetween(place, c))) { const p = P.at(unit(b.lat, b.lon)), y = p[1] - b.alt / TOP * TALL; if (spots.every(q => Math.hypot(q[0] - p[0], (q[1] - y) * 2) > 90)) { spots.push([p[0], y]); named.add(b.id); } }
  for (const b of [...list].sort((a, c) => c.lat - a.lat)) {
    const p = P.at(unit(b.lat, b.lon)); if (p[2] < .3) continue; const on = b.id === sel?.id, st = stateIn(B, b), h = st === 'quiet' ? 0 : b.alt / TOP * TALL, x = p[0], y = p[1] - h, color = on ? GOLD : st === 'down' || st === 'quiet' ? SOFT : INK;
    if (st === 'down' || st === 'quiet') { g.strokeStyle = color; g.lineWidth = 1.6; g.beginPath(); g.arc(x, y, 3.5, 0, TAU); g.stroke(); put(v, b, x, y, 5, { on, name: on ? 'Last heard here' : '' }); continue; }
    g.strokeStyle = color; g.globalAlpha = .55; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, p[1]); g.lineTo(x, y); g.stroke(); g.globalAlpha = 1; g.fillStyle = color; g.beginPath(); g.ellipse(x, p[1], 4, 1.6, 0, 0, TAU); g.fill();
    g.beginPath(); if (st !== 'falling') { g.ellipse(x, y - 7, 6.5, 8, 0, 0, TAU); g.fill(); } else { g.arc(x, y - 5, 8, Math.PI, 0); g.closePath(); g.fill(); g.strokeStyle = color; g.lineWidth = 1; g.beginPath(); g.moveTo(x - 8, y - 5); g.lineTo(x, y + 4); g.lineTo(x + 8, y - 5); g.stroke(); }
    put(v, b, x, y - 6, 9, { on, name: on || named.has(b.id) ? height(b) : '', color: INK, rank: 1 });
  }
}
