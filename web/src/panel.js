/* The panel shows one thing at a time: a list, a topic, a card, or the choice of place. */
import { RAD, look, nextPass, position, sunHeight, toDays, toGround, turn, milesBetween, heading, RE } from './orbit.js';
import * as deep from './deep.js';
import { stateIn, nextWave } from './balloons.js';
import { esc, num, dir, clock, when, cap, day, lightTime, miles, ago, plain, whereabouts, inZone } from './words.js';
import { nearest, search } from './place.js';
import { onward, owner } from './onward.js';
import { TOPICS, chosen, keyOf, kinds, narrowed, sift } from './browse.js';
import * as ride from './ride.js';

const list = items => `<ul>${items.map(([key, name, note]) => `<li><button data-go="${esc(key)}">${esc(name)}<span>${esc(note ?? '')}</span></button></li>`).join('')}</ul>`;
const facts = f => `<dl>${f.filter(Boolean).map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`;
const head = t => `<h2 tabindex="-1">${esc(t)}</h2>`;
const back = t => `<div class="bar"><button class="back" data-go="back">${t}</button></div>`;      // t is ready for the page
const ARROW = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
/** The top of a card: the way back to the list, and the ones before and after it in that list. A card from outside the list keeps the arrows, which lead back into it. */
const bar = (S, to) => { const n = S.row.length, i = S.row.indexOf(keyOf(S.sel)), out = i < 0 && S.at >= 0; return `<div class="bar"><button class="back" data-go="back" aria-label="Back to ${to}">${to}</button>${n > 1 && (i >= 0 || out) ? `<span>${out ? 'Your list' : `${num(i + 1)} of ${num(n)}`}</span><button data-go="step -1" aria-label="Previous">${ARROW('m14.500 6-6 6 6 6')}</button><button data-go="step 1" aria-label="Next">${ARROW('m9.500 6 6 6-6 6')}</button>` : ''}</div>`; };
const where = (S, s, d) => look(S.place, toGround(position(s, d), turn(d)));
/** A long list shows its first few, with a button for the rest, so that everything in the picture can be reached from here. */
const MOST = 100;
const some = (S, items, few) => list(S.all ? items : items.slice(0, few)) + (items.length > few && !S.all ? `<button class="link" data-go="all">Show all ${items.length}</button>` : '');
/** Remember the order of a list, so that a card can step through it. Give back the list. */
const keep = (S, items) => { S.row = S.row.concat(items.map(x => x[0])); return items; };
/** The same for satellites, which can run to thousands. Only the ones on show are worked out. */
function satList(S, sats, few, note) {
  S.row = S.row.concat(sats.map(keyOf)); const show = sats.slice(0, S.all ? MOST : few), left = sats.length - show.length;
  return list(show.map(s => [keyOf(s), s.title, note(s)])) + (!left ? '' : S.all ? `<p class="soft">These are the first ${MOST}. Narrow it down, or search by name, to reach the others.</p>` : `<button class="link" data-go="all">${left + few > MOST ? `Show ${MOST}` : `Show all ${sats.length}`}</button>`);
}
const FIND = `<input type="search" id="find" aria-label="Find any satellite by name" placeholder="Find any satellite by name"><div id="found"></div>`;
const EYES = [25544, 48274, 67232, 20580], FAINT = [67232, 20580], STARLINK = { source: 'https://www.space.com/spacex-starlink-satellites.html' };

/** The next things a person could see without a telescope. Worked out again when one has passed, when time moves back, or after an hour. */
function nextSights(S, d) {
  const key = `${S.place.lat} ${S.place.lon}`, had = S.sights;
  if (had?.key === key && d >= had.from && d < had.from + 1 / 24 && !(had.list[0]?.e.see < d - 3 / 1440)) return had.list;
  const out = S.sats.filter(s => EYES.includes(s.id)).map(s => ({ s, e: nextPass(s, S.place, d, 6, true).eyes })).filter(x => x.e).sort((a, b) => a.e.see - b.e.see);
  S.sights = { key, from: d, list: out }; return out;
}
const climbs = el => el > 75 ? 'pass almost overhead' : el > 55 ? 'climb high' : el > 35 ? 'climb about halfway up the sky' : 'stay fairly low';
function firstSight(S, d) {
  const n = nextSights(S, d)[0]; if (!n) return `${head(`Above ${S.place.name}`)}<p>No bright pass here in the next few days.</p>`;
  return `${head(`Look up ${when(n.e.see)}`)}<p>${n.s.id === 25544 ? 'The Space Station' : esc(n.s.title)} will appear in the ${dir(n.e.seeAz)} and ${climbs(n.e.seeTop)}. ${FAINT.includes(n.s.id) ? 'You need a dark place, but no telescope.' : 'You need only your eyes.'}</p><button class="act" data-go="sat ${n.s.id}">See where it is now</button>`;
}
/** Planets and the Moon worth looking for: up now if it is dark, or up later tonight. */
function easy(S, d, dark) {
  const could = S.bodies.filter(b => !b.probe && !['Earth', 'Sun', 'Neptune', 'Uranus'].includes(b.name));
  if (dark) return could.filter(b => b.el > 3).sort((a, b) => b.el - a.el).map(b => ['body ' + b.name, b.name, whereabouts(b)]);
  return could.map(b => ({ b, e: evening(S, b.name, d).found })).filter(x => x.e).sort((a, b) => a.e.t - b.e.t).map(({ b, e }) => ['body ' + b.name, b.name, `${when(e.t)}, ${dir(e.az)}`]);
}

const views = {
  globe(S, d) {
    const T = TOPICS[S.topic], many = S.crowd?.length, note = S.topic === 'h' ? s => s.year : S.topic === 'f' ? s => `${num(s.low * .621371)} miles` : s => whereabouts(where(S, s, d));
    const top = T ? kinds(S) + head(T.title) + about(S, d, T)
      : firstSight(S, d) + GUESSED(S) + `<h3>On the globe</h3>` + kinds(S);
    if (S.topic === 'a' && !many) return top;
    return top + sift(S, d) + satList(S, chosen(S, d), 8, note) + `<button class="link lead" data-go="surprise">Surprise me</button>` + FIND + (S.topic === 'f' ? fell(S) : '') + SOURCE(T);
  },
  ride(S, d) {
    const at = ride.seat(S.ride, d), name = the(S.ride), near = S.near, { beside } = S.around, below = under(at.p), city = nearest(below, S.places)[0], far = milesBetween(below, city);
    const picks = S.sats.filter(s => s.topics.includes('l') && s !== S.ride);
    return head(`Riding ${name}`) + `<p>You are ${num((at.r - RE) * .621371)} miles up, ${far < 200 ? `near ${esc(city.name)}` : `${num(far)} miles ${dir(heading(city, below))} of ${esc(city.name)}`}, moving ${num(Math.round(at.speed / 100) * 100)} miles an hour. Drag the picture, or use the arrow keys, to look around.</p>` + (S.hold ? `<p class="soft">Held still at ${clock(d)}. Press Play to carry on.</p>` : '')
      + `<h3>Around you now</h3><div class="chips" role="group" aria-label="What to show">${Object.entries(ride.SHOWS).map(([k, t]) => `<button data-go="show ${k}" aria-pressed="${S.show === k}">${t}</button>`).join('')}</div>`
      + (S.crowdFailed ? '<p class="soft">The full list did not load, so only the best known are here.</p>' : !S.crowd ? '<p class="soft">Loading the rest.</p>' : '')
      + satList(S, near, 8, s => { const f = ride.from(at, s); return `${num(f.miles)} miles, ${f.blocked ? 'behind Earth' : ride.side(f)}`; })
      + (beside.length ? `<p class="soft">Right beside you, docked or too close to tell apart: ${beside.slice(0, 6).map(s => `<button class="link" data-go="sat ${s.id}">${esc(s.title)}</button>`).join(', ')}${beside.length > 6 ? `, and ${beside.length - 6} more` : ''}.</p>` : '')
      + `<h3>Ride something else</h3><div class="chips">${picks.map(s => `<button data-go="ride ${s.id}">${esc(s.title)}</button>`).join('')}<button class="lead" data-go="ride any">Surprise me</button></div>`
      + `<small>Positions here can be ten miles off or more. Two dots that meet are not a near miss.</small>`;
  },
  sky(S, d) {
    const sun = sunHeight(S.place, d), dark = sun < -6, sights = nextSights(S, d), see = easy(S, d, dark), named = new Set([...see, ...sights.map(x => ['sat ' + x.s.id])].map(x => x[0]));
    const also = [...S.bodies.filter(b => !b.probe && !['Earth', 'Neptune'].includes(b.name) && b.el > 0).map(b => ['body ' + b.name, b.name, whereabouts(b)])].filter(x => x[2] !== 'not up now' && !named.has(x[0]));
    return head(sun > 0 ? 'The Sun is up' : sun > -14 ? 'Good light for spotting' : 'Your sky in the dark') + `<p>${sun > 0 ? 'The picture shows what is above you now, but the sky is too bright to see most of it.' : sun > -14 ? 'It is dim down here while satellites still catch the sun.' : `Low satellites are mostly in Earth’s shadow.${see.length ? ' The planets are easier.' : ''}`} ${S.canPoint ? 'Tap Point my phone and it turns as you do, or drag it' : 'Drag the sky, or use the arrow keys,'} until it matches the way you are facing.</p>` + GUESSED(S)
      + (see.length ? `<h3>${dark ? 'Easy to see' : 'Easy to see after dark'}</h3>` + list(keep(S, see)) : '')
      + (sights.length ? `<h3>Coming up</h3>` + list(keep(S, sights.map(x => ['sat ' + x.s.id, x.s.title, when(x.e.see)]))) : '')
      + (also.length ? `<h3>${see.length || sights.length ? 'Also up' : 'Up'} there now</h3>` + list(keep(S, also)) : '')
      + `<h3>Satellites up there now</h3>` + kinds(S) + (S.topic ? about(S, d, TOPICS[S.topic]) : '') + (S.topic === 'a' && !S.crowd ? '' : sift(S, d) + satList(S, chosen(S, d), 8, s => whereabouts(where(S, s, d)))) + SOURCE(TOPICS[S.topic]);
  },
  balloons(S) {
    const B = S.balloons, wave = toDays(+nextWave()), next = `Weather stations worldwide launch together twice a day. The next wave leaves around ${clock(wave)} ${day(wave)}.`;
    if (!B) return head('Listening for balloons') + '<p class="soft">Asking SondeHub what is in the air.</p>';
    if (B.failed) return head('No live balloons right now') + `<p>${cutoff(B)}</p>${ELSEWHERE}<p>${next}</p>` + THANKS + FOUND + CREDIT;
    const near = B.balloons.map(b => ({ b, far: milesBetween(S.place, b), st: stateIn(B, b) })).sort((a, b) => a.far - b.far), flying = x => x.st !== 'down' && x.st !== 'quiet', air = near.filter(flying), n = air.length;
    const title = B.sample ? 'No live balloons right now' : B.stale ? 'The last balloons we heard' : n ? `${n} balloon${n > 1 ? 's' : ''} in the air` : 'No balloons heard right now';
    const why = B.sample ? `${cutoff(B)}</p><p>So here is a real evening instead: the balloons of December 25, 2026, each where it was last heard.` : B.stale ? `These are from ${clock(toDays(B.at))}. ${cutoff(B)}` : n ? 'Heard in this part of the world in the last three hours.' : near.length ? 'The last ones have landed or gone quiet.' : 'Nobody has reported one near here in the last three hours. There may be some with no volunteer close enough to hear them.';
    return head(title) + `<p>${why}</p>${B.sample ? ELSEWHERE : ''}<p>${next}</p>`
      + (near.length ? some(S, keep(S, [...air, ...near.filter(x => !flying(x))].map(({ b, far, st }) => ['balloon ' + b.id, `${num(far)} miles ${dir(heading(S.place, b))}`, { up: 'climbing', falling: 'falling', down: 'landed or nearly', quiet: 'not heard lately', level: 'level', unknown: 'in the air' }[st]])), 6) : '')
      + `<p class="soft">Round balloons are climbing or holding steady. Half-round ones have popped and are coming down on a parachute. Hollow dots are down, or have gone quiet. The line shows how high.</p>` + THANKS + FOUND + CREDIT;
  },
  probes(S) {
    const v = S.bodies.find(b => b.name === 'Voyager 1'), row = b => ['body ' + b.name, b.name, b.name === 'Earth' ? 'you are here' : lightTime(b.au)];
    return head(v ? `A hello to Voyager\u00a01 takes ${lightTime(v.au)}` : 'The solar system') + `<p>${v ? 'That is at the speed of light. ' : ''}The Sun is in the middle, and distances are squeezed so that everything fits.</p><h3>Things we sent</h3>` + list(keep(S, S.bodies.filter(b => b.probe).sort((a, b) => b.au - a.au).map(row))) + `<h3>The Sun, planets and Moon</h3>` + list(keep(S, S.bodies.filter(b => !b.probe).sort((a, b) => a.au - b.au).map(row)));
  },
};
/** Choosing a place takes over the panel, whatever the view. */
function choosePlace(S) {
  const note = { asking: 'Asking your device.', refused: 'Your browser said no. You can allow location for this site in its settings, or pick a city.', failed: 'Your device could not tell. Try again, or pick a city.' }[S.locating];
  return back('Back') + head('Where are you?') + `<p>${S.place.mine ? 'Asteria is using your location, to the nearest few miles. Pick a city to stop.' : 'Your location is rounded to a few miles and remembered only in this browser. If you allow it, Asteria checks again when you come back.'}</p>`
    + `<button class="act" data-go="locate">${S.place.mine ? 'Update my location' : 'Use my location'}</button>` + (note ? `<p class="soft">${note}</p>` : '')
    + `<input type="search" id="town" aria-label="Search for a city" placeholder="Search for a city" autocomplete="off"><div id="towns">${towns(S, '')}</div>`;
}
export function towns(S, q) {
  const near = nearest(S.place, S.places), found = q.trim() ? search(q, near) : near;
  return found.length ? some({ all: S.all || q.trim() }, found.map(p => ['place ' + p.name, p.name, p.name === S.place.name ? 'chosen' : '']), 8) : '<p class="soft">That one is not on the short list here. Pick the nearest big city, or use your location.</p>';
}
/** Why there are no live balloons, and when Asteria will ask again. */
const cutoff = B => ({ off: 'Asteria is not using SondeHub’s live readings at the moment.', offline: 'You seem to be offline.', refused: 'SondeHub is not taking Asteria’s requests at the moment.' }[B.why] || 'The live feed is not answering.') + (B.until ? ` Asteria will leave it alone until ${clock(toDays(B.until))}${day(toDays(B.until)) === 'today' ? '' : ' ' + day(toDays(B.until))}.` : '');
const ELSEWHERE = `<a class="act quiet" href="https://sondehub.org/">See live balloons on SondeHub</a>`;
const FOUND = `<h3>If you find one</h3><p>In the U.S., the instrument box is harmless. Cut the string, throw away the balloon, and <a href="https://sondehub.org/found">report your find</a>. If the balloon still has gas in it, stay well back and call the fire department. Ask before you cross someone’s land, and never go near power lines, roads or railways for one.</p><p><a href="https://www.weather.gov/upperair/radiosonde">Advice from the National Weather Service</a></p>`;
const THANKS = `<h3>Thank the volunteers</h3><p>People with radio receivers listen for these balloons and share what they hear on <a href="https://sondehub.org/">SondeHub</a>, on their own time and money. If you like this view, please support them.</p><a class="act quiet" href="https://sondehub.org/go/donate">Give to SondeHub</a><p><a href="https://github.com/projecthorus/radiosonde_auto_rx/wiki">Or build a receiver</a></p>`;
const CREDIT = `<small>Balloon data from <a href="https://sondehub.org/">SondeHub</a>, <a href="https://creativecommons.org/licenses/by-sa/2.0/">CC BY-SA 2.0</a>. Volunteers collect it, and pay for it. <a href="https://sondehub.org/go/donate">Support them</a>.</small>`;

/** What a kind of satellite is, and what it means for the person right now. */
function about(S, d, T) {
  if (S.topic === 'a') {
    if (S.crowdFailed) return `<p>The full list did not load.</p><button class="act" data-go="topic a">Try again</button>`;
    const n = S.crowd?.length; return `<p>${n ? `${num(n)} satellites. The blue ones are Starlink: ${Math.round(S.crowd.filter(s => s.kind === 's').length / n * 100)} of every 100. Tap any dot to see what it is.` : 'Loading every satellite.'}</p>`;
  }
  let h = `<p>${T.text}</p>`; if (!'gp'.includes(S.topic)) return h;
  const up = S.sats.filter(s => s.topics.includes(S.topic)).map(s => where(S, s, d)).filter(l => l.el > 10).sort((a, b) => b.el - a.el), n = up.length, you = esc(S.place.name);
  return h + (S.topic === 'g' ? `<p><b>${n} can reach ${you} right now.</b> A phone needs four.</p>` : `<p><b>${n ? `${n} can reach ${you} right now. Face ${dir(up[0].az)} for the best one.` : 'None is well placed here this minute.'}</b></p>`);
}
const fell = S => (S.fell.length ? `<h3>Came down recently</h3>${facts(S.fell.slice(0, 6).map(f => [new Date(f.date + 'T12:00').toLocaleDateString([], { month: 'short', day: 'numeric' }), esc(plain(f.name))]))}` : '') + `<p><a href="https://aerospace.org/reentries">See official reentry predictions</a></p>`;
const GUESSED = S => S.place.guessed ? `<p class="soft">Not near ${esc(S.place.name)}? <button class="link" data-go="where">Set your place</button></p>` : '';
const the = s => s.id === 25544 ? 'the Space Station' : esc(s.title);
const under = p => ({ lon: Math.atan2(p[1], p[0]) / RAD, lat: Math.asin(p[2] / Math.hypot(...p)) / RAD });
/** The next pass of one satellite. Slow to work out, so it is kept until that pass begins or time moves back. */
function passes(S, s, d, eyes) {
  const key = `${s.id} ${S.place.lat} ${S.place.lon}`, had = S.pass; if (had?.key === key && d >= had.from && d < had.until) return had.found;
  const found = nextPass(s, S.place, d, eyes ? 6 : 3, eyes); S.pass = { key, from: d, until: Math.min(d + 1 / 24, found.eyes?.see ?? Infinity, found.first?.start ?? Infinity), found }; return found;
}
/** A small live window: what you would see from this satellite now. main.js draws in it. Its size is fixed here, so that a refresh never replaces it. */
const WINDOW = (s, riding) => { const does = riding ? 'Ride this one instead' : 'Ride along'; return `<button class="peek" data-go="ride ${s.id}" aria-label="${does}: see the view from ${esc(s.title)}"><canvas id="peek" width="640" height="320"></canvas><span>${does}</span></button>`; };
function satCard(S, d, s) {
  const p = toGround(position(s, d), turn(d)), l = look(S.place, p), up = (Math.hypot(...p) - RE) * .621371, eyes = EYES.includes(s.id), ps = passes(S, s, d, eyes), topics = s.topics || '';
  const text = s.text || (topics.includes('f') ? TOPICS.f.text : topics.includes('g') ? 'One of about 30 working GPS satellites. Banks, power grids and phone networks also set their clocks by them.' : topics.includes('p') ? 'Part of the network that carries iPhone emergency messages.' : topics.includes('w') ? 'A weather satellite.' : s.kind === 's' ? 'One of more than 10,000 Starlinks bringing internet to dishes on the ground. Each lasts about five years, then burns up on the way down.' : '');
  const riding = S.view === 'ride', to = riding ? `Around ${the(S.ride)}` : S.view === 'sky' ? 'Your sky' : S.topic ? TOPICS[S.topic].short : narrowed(S.filter) ? 'Your list' : 'The globe', home = [...topics].find(k => TOPICS[k] && k !== S.topic), f = riding && ride.from(ride.seat(S.ride, d), s);
  return bar(S, to) + head(s.title) + (text ? `<p>${esc(text)}</p>` : '') + WINDOW(s, riding) + facts([
    f && [`From ${the(S.ride)}`, f.miles < ride.BESIDE ? 'Right beside you' : f.blocked ? 'Behind Earth' : `${num(f.miles)} miles, ${ride.side(f)}`],
    [S.offset ? 'At this time' : 'Right now', cap(whereabouts(l, true))],
    ps.eyes && ['See it', `${cap(when(ps.eyes.see))}, from the ${dir(ps.eyes.seeAz)}`],
    !ps.eyes && l.el < 0 && ps.first && ['Next pass', cap(when(ps.first.start))],
    ['Height', `${num(Math.round(up / 10) * 10 || up)} miles`],
    s.launched && ['Launched', `${s.launched.slice(0, 4)}${owner(s.owner) ? ', ' + owner(s.owner) : ''}`],
  ]) + (s.link ? `<a class="act" href="${esc(s.link)}">${esc(s.do)}</a>` : s.do ? `<p>${esc(s.do)}</p>` : '')
    + `<h3>Where next</h3>` + list([...(S.from && S.from !== s ? [['sat ' + S.from.id, S.from.title, 'where you just were']] : []), ...S.next.filter(o => o.sat !== S.from).map(o => ['sat ' + o.sat.id, o.sat.title, o.why(d)]), ...(home && S.view === 'globe' ? [['topic ' + home, TOPICS[home].title, 'the whole group']] : [])])
    + (riding ? '' : `<button class="link" data-go="surprise">Surprise me</button>`) + SOURCE(s.text ? s : topics.includes('f') ? null : s.kind === 's' ? STARLINK : TOPICS[[...topics].find(k => TOPICS[k]?.source)]);
}
/** The first dark moment in the next day when a planet or the Moon is well up. `dark` says whether it gets dark enough at all. */
function evening(S, name, d) {
  const limit = { Moon: -1, Venus: -4, Jupiter: -4 }[name] ?? -8; let dark = false;
  for (let t = d; t < d + 1; t += 1 / 144) {
    if (sunHeight(S.place, t) > limit) continue; dark = true;
    const E = deep.planet('Earth', t), v = name === 'Moon' ? deep.moon(t) : deep.planet(name, t).map((x, i) => x - E[i]), l = look(S.place, toGround(deep.sky(v), turn(t)));
    if (l.el > 10) return { dark, found: { t, ...l } };
  }
  return { dark, found: null };
}
/** Where the words came from: one address or a list, and the day they were checked if they can go out of date. */
const SOURCE = x => x?.source ? `<small>${x.checked ? `Checked ${new Date(x.checked + 'T12:00').toLocaleDateString([], { month: 'long', day: 'numeric', year: 'numeric' })}. ` : ''}Source: ${[x.source].flat().map(a => `<a href="${esc(a)}">${esc(new URL(a).host.replace(/^(www|en)\./, ''))}</a>`).join(', ')}</small>` : '';
function bodyCard(S, d, b) {
  let text = b.text, extra = '';
  if (b.name === 'Moon') { const m = deep.moon(d), E = deep.planet('Earth', d), k = (1 + (m[0] * E[0] + m[1] * E[1] + m[2] * E[2]) / Math.hypot(...m) / Math.hypot(...E)) / 2, wax = E[1] * m[0] - E[0] * m[1] > 0; text = `${Math.round(k * 100)}% lit and ${wax ? 'growing toward full' : 'shrinking toward new'}.`; }
  if (b.name === 'Jupiter') { const X = v => (150 + v * 4.9).toFixed(1); extra = `<svg viewBox="0 0 300 66" role="img" aria-label="Jupiter and its four big moons as binoculars show them"><circle cx="150" cy="22" r="6" fill="${b.color}"/>${deep.jup(d).map((q, i) => `<circle cx="${X(q[1])}" cy="22" r="2.4" fill="#fff"/><text x="${X(q[1])}" y="${i % 2 ? 58 : 43}" fill="#f6f2ff" font-size="13" text-anchor="middle">${q[0]}</text>`).join('')}</svg><p class="soft">Its moons as binoculars show them from north of the equator.</p>`; }
  const eye = !b.probe && !['Sun', 'Neptune', 'Earth'].includes(b.name), { found: ev, dark } = eye ? evening(S, b.name, d) : {}, hello = d + b.au * 8.3167464 / 1440;
  return bar(S, S.view === 'sky' ? 'Your sky' : 'The solar system') + head(b.name) + `<p>${esc(text)}</p>` + extra + (b.name === 'Earth' ? '' : facts([
    ['Distance', miles(b.au)], b.probe ? ['A hello sent now', `arrives ${when(hello)}`] : ['Its light', `left ${lightTime(b.au)} ago`],
    [S.offset ? 'At this time' : 'Right now', cap(whereabouts(b, true))], eye && ['Look for it', ev ? (ev.t - d < .01 ? 'Now' : cap(when(ev.t)) + `, ${dir(ev.az)}`) : dark ? 'Too near the Sun or the horizon today' : 'The sky does not get dark enough today'],
  ])) + (S.view === 'probes' && !S.offset && b.el > 0 && !b.probe ? `<button class="act" data-go="face ${esc(b.name)}">Show it in my sky</button>` : '') + SOURCE(b);
}
function balloonCard(S, b) {
  const st = stateIn(S.balloons, b), mi = b.alt / 1609.344, far = milesBetween(S.place, b), fast = b.up !== null ? Math.abs(b.up) * 2.23694 : null, heard = toDays(Date.parse(b.time));
  const text = { up: 'Still climbing. It swells as the air thins, and in the end it pops.', falling: 'It has popped, and the instrument is coming down on a small parachute.', down: 'Down, or about to be. This is the last place anyone heard it, so it lies a little farther along.', quiet: 'Nobody has heard it for a while, so it has probably popped and come down out of earshot.', level: 'Holding about the same height for now.', unknown: 'Its radio does not say whether it is climbing or falling.' }[st];
  return bar(S, 'All balloons') + head(`${num(far)} miles ${dir(heading(S.place, b))} of ${S.place.name}`) + `<p>${text}</p>` + facts([
    ['Height', mi > 1 ? `${mi.toFixed(1)} miles${mi > 8 ? ', above the jets' : ''}` : `${num(b.alt * 3.28084)} feet`],
    fast !== null && (st === 'up' || st === 'falling') && [st === 'up' ? 'Climbing' : 'Falling', `${num(fast)} miles an hour`],
    b.speed !== null && b.heading !== null && ['Drifting', `${dir(b.heading)} at ${num(b.speed * 2.23694)} miles an hour`],
    b.temp !== null && ['Air around it', `${num(b.temp * 1.8 + 32)}°F`.replace('-', '−')],
    ['Last heard', `${clock(heard)}, ${S.balloons.sample ? inZone(heard, { month: 'long', day: 'numeric' }) : ago(Date.now() - Date.parse(b.time))}`],
    S.landing && ['May land', `${num(milesBetween(S.place, S.landing))} miles ${dir(heading(S.place, S.landing))} of ${esc(S.place.name)}${S.landing.time ? `, around ${clock(toDays(S.landing.time))}` : ''}`],
  ]) + (S.balloons.sample || S.balloons.stale ? '' : `<button class="act${S.following ? ' quiet' : ''}" data-go="follow">${S.following ? 'Stop following' : 'Follow it live'}</button>${S.following ? `<p class="soft">${S.feed === 'live' ? 'Listening. New readings appear as volunteers hear them.' : 'Connecting.'}</p>` : S.feed ? '<p class="soft">The live feed stopped, so this is the last reading we have. You can try again in a while.</p>' : ''}`) + `<p><a href="https://sondehub.org/${encodeURIComponent(b.id)}">Open it on SondeHub</a></p><p>Going to look? If it still has gas in it, stay well back and call the fire department. Ask before you cross someone’s land, and never go near power lines, roads or railways for it.</p>` + CREDIT;
}
export function render(S, d) { const x = S.sel; if (!x && !S.choosing) S.row = []; return S.choosing ? choosePlace(S) : !x ? views[S.view](S, d) : x.mm ? satCard(S, d, x) : 'alt' in x ? balloonCard(S, x) : bodyCard(S, d, x); }
