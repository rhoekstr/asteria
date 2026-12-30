/* The panel shows one thing at a time: a list, a topic, a card, or the choice of place. */
import { RAD, look, nextPass, position, sunHeight, toGround, turn, milesBetween, heading, RE } from './orbit.js';
import * as deep from './deep.js';
import { craftOf, picture } from './craft.js';
import { portrait } from './portrait.js'; import { phaseOf } from './phase.js';
import { journey, launched, stops } from './journey.js';
import { eyes, night, over } from './far.js'; import { timeless } from './motion.js';
import { esc, num, dir, clock, when, cap, dated, day, lightTime, miles, ago, plain, whereabouts } from './words.js';
import { nearest, search } from './place.js';
import { owner } from './onward.js';
import { TOPICS, chosen, kinds, narrowed, sift } from './browse.js';
import { inSky, keyOf, nameOf, typeOf } from './things.js';
import { far as apart, groupOf, moonsOf, round } from './system.js';
import * as ride from './ride.js'; import { soon } from './ahead.js';
import { farCard, galaxyList, starList } from './far-panel.js';
import { figureCard, layers, types } from './sky-panel.js'; import { bodyAt } from './paths.js'; import { showing, sunFor } from './shown.js';
import { shots } from './pictures.js'; import { places, spotCard } from './spot-panel.js'; import { FIRST, fromHere, lookUp, spotName, standing } from './stand-panel.js';

export const list = items => `<ul>${items.map(([key, name, note]) => `<li><button data-go="${esc(key)}">${esc(name)}<span>${esc(note ?? '')}</span></button></li>`).join('')}</ul>`;
const facts = f => { const on = f.filter(Boolean); return on.length ? `<dl>${on.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>` : ''; };
export const head = t => `<h2 tabindex="-1">${esc(t)}</h2>`;
const back = t => `<div class="bar"><button class="back" data-go="back">${t}</button></div>`;      // t is ready for the page
const ARROW = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
/** The top of a card: the way back to the list, and the ones before and after it in that list. A card from outside the list keeps the arrows, which lead back into it. */
const bar = (S, to) => { const n = S.row.length, i = S.row.indexOf(keyOf(S.sel)), out = i < 0 && S.at >= 0; return `<div class="bar"><button class="back" data-go="back" aria-label="Back to ${to}">${to}</button>${n > 1 && (i >= 0 || out) ? `<span>${out ? 'Your list' : `${num(i + 1)} of ${num(n)}`}</span><button data-go="step -1" aria-label="Previous">${ARROW('m14.500 6-6 6 6 6')}</button><button data-go="step 1" aria-label="Next">${ARROW('m9.500 6 6 6-6 6')}</button>` : ''}</div>`; };
/** The list a card goes back to, in words. */
const listOf = S => S.sel?.spot ? S.sel.world : ({ sky: 'Your sky', balloons: 'All balloons', solar: 'The solar system', stars: 'The stars', galaxies: 'The galaxies', ride: 'Around you', stand: S.stood && `The sky from ${esc(spotName(S.stood))}`, globe: S.topic ? TOPICS[S.topic].short : narrowed(S.filter) ? 'Your list' : 'The globe' })[S.view];
/** Every card, whatever it is about: its name, a few words, a picture if there is one, the facts, something to do, where to go next, and the source. */
export function card(S, d, { title, text, badge = '', picture = '', rows, act = '', also = [], after = '' }) {
  const on = [...(S.from ? [[keyOf(S.from), nameOf(S.from), 'where you just were']] : []), ...S.next.filter(o => o.item !== S.from).map(o => [keyOf(o.item), nameOf(o.item), o.why(d)]), ...also];
  return bar(S, listOf(S)) + head(title) + badge + (text ? `<p>${esc(text)}</p>` : '') + picture + facts(rows) + act + (on.length ? `<h3>Where next</h3>` + list(on) : '') + after;
}
export const SURPRISE = '<button class="link" data-go="surprise">Surprise me</button>';
const where = (S, s, d) => look(S.place, toGround(position(s, d), turn(d)));
/** A long list shows its first few, with a button for the rest, so that everything in the picture can be reached from here. */
const MOST = 100;
export const some = (S, items, few, which = 'all') => list(S[which] ? items : items.slice(0, few)) + (items.length > few && !S[which] ? `<p class="more"><button class="link" data-go="all ${which}">Show all ${items.length}</button></p>` : '');
/** Something that is in two lists on the page counts once, or the arrows on its card would never get past it. */
const line = (S, keys) => { S.row = [...new Set([...S.row, ...keys])]; };
/** Remember the order of a list, so that a card can step through it. Give back the list. */
export const keep = (S, items) => { line(S, items.map(x => x[0])); return items; };
/** The same for satellites, which can run to thousands. Only the ones on show are worked out. */
function satList(S, sats, few, note, more = '') {
  line(S, sats.map(keyOf)); const show = sats.slice(0, S.all ? MOST : few), left = sats.length - show.length;
  return list(show.map(s => [keyOf(s), s.title, note(s)])) + (left && S.all ? `<p class="soft">These are the first ${MOST}. Narrow it down, or search by name, to reach the others.</p>` : '')
    + (left && !S.all || more ? `<p class="more">${left && !S.all ? `<button class="link" data-go="all">${left + few > MOST ? `Show ${MOST}` : `Show all ${sats.length}`}</button>` : ''}${more}</p>` : '');
}
export const FIND = `<input type="search" id="find" aria-label="Find anything by name" placeholder="Find anything by name"><div id="found"></div>`;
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
  const could = S.bodies.filter(b => inSky(b) && !['Sun', 'Neptune', 'Uranus'].includes(b.name));
  if (dark) return could.filter(b => b.el > 3).sort((a, b) => b.el - a.el).map(b => ['body ' + b.name, b.name, whereabouts(b)]);
  return could.map(b => ({ b, e: evening(S, b, d).found })).filter(x => x.e).sort((a, b) => a.e.t - b.e.t).map(({ b, e }) => ['body ' + b.name, b.name, `${when(e.t)}, ${dir(e.az)}`]);
}

/** The lists in the solar system. The one chosen also gets its names on the picture. */
const GROUPS = {
  planet: { short: 'Planets', text: 'With how long their light takes to reach you.' },
  moon: { short: 'Moons', text: 'The big ones, and the two small moons of Mars. There are hundreds more.' },
  dwarf: { short: 'Dwarf planets', text: 'Small round worlds, many on stretched and tilted paths.' },
  small: { short: 'Asteroids', text: 'Asteroids, a comet, and the belts they come from.' },
  probe: { short: 'Probes', text: 'Things we sent, farthest first.' },
};
const DARK = -14;                                                               // how far down the Sun is when the last of its light is gone
const FEW = 4, bright = S => S.stars.filter(s => s.mag < 1.5).sort((a, b) => a.mag - b.mag);
/** Every star and galaxy the picture shows now. The brightest that are well up come first, with a place among them for a galaxy that is high. */
function shining(S, sun) {
  const up = S.far.filter(b => b.el > 0 && eyes(b) && sun < night(b)), good = bright(S).filter(b => b.el > 12 && up.includes(b)), high = up.filter(b => b.galaxy && b.el > 35).slice(0, 1), first = [...good.slice(0, FEW - high.length), ...high];
  return [...first, ...up.filter(b => !first.includes(b))].map(b => [keyOf(b), b.name, whereabouts(b)]);
}
/** By day: the brightest ones of the night to come, and when to look. */
function later(S, d) {
  const all = bright(S).map(b => ({ b, e: evening(S, b, d).found })).filter(x => x.e), dusk = Math.min(...all.map(x => x.e.t));
  return all.filter(x => x.e.t < dusk + 1 / 8).slice(0, FEW).map(({ b, e }) => [keyOf(b), b.name, `${when(e.t)}, ${dir(e.az)}`]);      // not ones that only come up in the small hours
}
const views = {
  globe(S, d) {
    const T = TOPICS[S.topic], many = S.crowd?.length, note = S.topic === 'd' ? s => s.gives : S.topic === 'h' ? s => s.year : S.topic === 'f' ? s => `${num(s.low * .621371)} miles` : s => whereabouts(where(S, s, d));
    const top = T ? kinds(S) + head(T.title) + about(S, d, T)
      : firstSight(S, d) + GUESSED(S) + `<h3>On the globe</h3>` + kinds(S);
    if (S.topic === 'a' && !many) return top;
    return top + sift(S, d) + satList(S, chosen(S, d), T || narrowed(S.filter) ? 8 : 10, note, SURPRISE) + FIND + (S.topic === 'f' ? fell(S) : '') + SOURCE(T);
  },
  ride(S, d) {
    const at = ride.seat(S.ride, d), name = the(S.ride), near = S.near, { beside } = S.around, below = under(at.p), city = nearest(below, S.places)[0], far = milesBetween(below, city);
    const picks = S.sats.filter(s => s.topics.includes('l') && s !== S.ride);
    const sights = soon(S.terrain, S.ride, d, 700 - S.offset), wait = t => { const m = Math.max(1, Math.round((t - d) * 1440)), h = Math.floor(m / 60); return `in ${h ? `${h} hr ` : ''}${m % 60} min`; };
    return head(`Riding ${name}`) + `<p>You are ${num((at.r - RE) * .621371)} miles up, ${far < 200 ? `near ${esc(city.name)}` : `${num(far)} miles ${dir(heading(city, below))} of ${esc(city.name)}`}, moving ${num(Math.round(at.speed / 100) * 100)} miles an hour. Drag the picture, or use the arrow keys, to look around.</p>` + (S.hold ? `<p class="soft">Held still at ${clock(d)}. Press Play to carry on.</p>` : '')
      + (sights.length ? `<h3>Skip ahead to</h3>` + list(sights.map(x => [`pass ${x.t}`, cap(x.name), wait(x.t)])) : '')
      + `<h3>Around you now</h3><div class="chips" role="group" aria-label="What to show">${Object.entries(ride.SHOWS).map(([k, t]) => `<button data-go="show ${k}" aria-pressed="${S.show === k}">${t}</button>`).join('')}</div>`
      + (S.crowdFailed ? '<p class="soft">The full list did not load, so only the best known are here.</p>' : !S.crowd ? '<p class="soft">Loading the rest.</p>' : '')
      + satList(S, near, 8, s => { const f = ride.from(at, s); return `${num(f.miles)} miles, ${f.blocked ? 'behind Earth' : ride.side(f)}`; })
      + (beside.length ? `<h3>Right beside you</h3><p class="soft">Docked, or too close to tell apart.</p><div class="chips">${beside.slice(0, 6).map(s => `<button data-go="sat ${s.id}">${esc(s.title)}</button>`).join('')}</div>${beside.length > 6 ? `<p class="soft">And ${beside.length - 6} more.</p>` : ''}` : '')
      + `<h3>Ride something else</h3><div class="chips">${picks.map(s => `<button data-go="ride ${s.id}">${esc(s.title)}</button>`).join('')}<button class="lead" data-go="ride any">Surprise me</button></div><h3>Or stand on another world</h3><div class="chips">${FIRST.filter(n => S.bodies.some(b => b.name === n)).map(n => `<button data-go="stand ${n}">${n}</button>`).join('')}</div>`
      + `<small>Positions here can be ten miles off or more. Two dots that meet are not a near miss.</small>`;
  },
  sky(S, d) {
    const sun = sunHeight(S.place, d), dark = sun < -6, off = S.dome.night && sun > DARK, mine = list => showing(S.dome, list), sats = !S.dome.hidden.has('s'), sights = sats ? nextSights(S, d) : [], see = mine(easy(S, d, dark)), named = see.map(x => x[0]), far = mine(dark || off ? shining(S, sunFor(S.dome, sun)) : later(S, d));
    const also = mine(S.bodies.filter(b => inSky(b) && b.name !== 'Neptune' && b.el > 0 && !named.includes(keyOf(b))).map(b => [keyOf(b), b.name, whereabouts(b)]));
    return head(off ? 'Your sky without the daylight' : sun > 0 ? 'The Sun is up' : sun > DARK ? 'Good light for spotting' : 'Your sky in the dark') + `<p>${off ? 'These are the stars that are up there right now, behind the light. Outside, you will have to wait for the dark to see them.' : sun > 0 ? 'The picture shows what is above you now, but the sky is too bright to see most of it.' : sun > DARK ? 'It is dim down here while satellites still catch the sun.' : `Low satellites are mostly in Earth’s shadow.${see.length ? ' The planets and bright stars are easier.' : ''}`}</p>` + (sun > DARK ? `<button class="act quiet" data-go="night">${off ? 'Bring back the daylight' : 'Show the stars anyway'}</button>` : '') + GUESSED(S) + types(S) + layers(S, d)
      + `<p class="soft">${S.canPoint ? 'Tap Point my phone and the picture turns as you do, or drag it' : 'Drag the sky, or use the arrow keys,'} until it matches the way you are facing.</p>`
      + (see.length ? `<h3>${dark ? 'Easy to see' : 'Easy to see after dark'}</h3>` + list(keep(S, see)) : '')
      + (far.length ? `<h3>${!dark && !off ? 'Bright stars after dark' : far.some(x => x[0].startsWith('galaxy')) ? 'Stars and galaxies up now' : 'Bright stars up now'}</h3>` + some(S, keep(S, far), FEW, 'allStars') : '')
      + (sights.length ? `<h3>Coming up</h3>` + list(keep(S, sights.map(x => ['sat ' + x.s.id, x.s.title, when(x.e.see)]))) : '')
      + (also.length ? `<h3>${see.length || sights.length ? 'Also up' : 'Up'} there now</h3>` + list(keep(S, also)) : '')
      + (sats ? `<h3>Satellites up there now</h3>` + kinds(S) + (S.topic ? about(S, d, TOPICS[S.topic]) : '') + (S.topic === 'a' && !S.crowd ? '' : sift(S, d) + satList(S, chosen(S, d), 8, s => whereabouts(where(S, s, d))) + FIND) : FIND) + SOURCE(TOPICS[S.topic]);
  },
  balloons: S => S.air.page(S), stand: standing, stars: starList, galaxies: galaxyList,
  solar(S) {
    const v = S.bodies.find(b => b.name === 'Voyager 1'), from = b => b.name === 'Earth' ? 'you are here' : lightTime(b.au), notes = { moon: b => b.of, belt: () => '', edge: () => 'the edge of its wind' };
    const inGroup = S.bodies.filter(b => groupOf(b) === S.group), sun = b => Math.hypot(...b.v), order = { moon: () => 0, probe: (a, b) => b.au - a.au }[S.group] || ((a, b) => !!a.at - !!b.at || sun(a) - sun(b));
    return head('The solar system') + `<p>The Sun is in the middle, and distances are squeezed so that everything fits. Drag the picture, or use the arrow keys, to turn and tilt it. Choose a planet to see its moons.</p>`
      + (v ? `<p>A hello to Voyager\u00a01 takes ${lightTime(v.au)} at the speed of light. <button class="link" data-go="body Voyager 1">See where it is</button></p>` : '')
      + `<div class="chips groups" role="group" aria-label="What to list">${Object.entries(GROUPS).map(([k, g]) => `<button data-go="group ${k}" aria-pressed="${S.group === k}">${g.short}</button>`).join('')}</div><p class="soft">${GROUPS[S.group].text}</p>`
      + list(keep(S, inGroup.sort(order).map(b => [keyOf(b), b.name, (notes[b.group] || from)(b)]))) + `<p class="more">${SURPRISE}</p>` + FIND;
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
  const text = s.text || (topics.includes('f') ? 'Very low and sinking. Air drag will bring it down, and it will most likely burn up completely. This comes from its orbit and is not a forecast of when.' : topics.includes('g') ? 'One of about 30 working GPS satellites. Banks, power grids and phone networks also set their clocks by them.' : topics.includes('p') ? 'Part of the network that carries iPhone emergency messages.' : topics.includes('w') ? 'A weather satellite.' : s.kind === 's' ? 'One of more than 10,000 Starlinks bringing internet to dishes on the ground. Each lasts about five years, then burns up on the way down.' : '');
  const riding = S.view === 'ride', home = [...topics].find(k => TOPICS[k] && k !== S.topic), f = riding && ride.from(ride.seat(S.ride, d), s);
  const craft = craftOf(s); return card(S, d, { title: s.title, text, badge: craft ? picture(craft, true) : '', picture: WINDOW(s, riding), rows: [
    f && [`From ${the(S.ride)}`, f.miles < ride.BESIDE ? 'Right beside you' : f.blocked ? 'Behind Earth' : `${num(f.miles)} miles, ${ride.side(f)}`],
    [S.offset ? 'At this time' : 'Right now', cap(whereabouts(l, true))],
    ps.eyes && ['See it', `${cap(when(ps.eyes.see))}, from the ${dir(ps.eyes.seeAz)}`],
    !ps.eyes && l.el < 0 && ps.first && ['Next pass', cap(when(ps.first.start))],
    ['Height', `${num(Math.round(up / 10) * 10 || up)} miles`],
    s.launched && ['Launched', `${s.launched.slice(0, 4)}${owner(s.owner) ? ', ' + owner(s.owner) : ''}`],
  ], act: (s.link ? `<a class="act" href="${esc(s.link)}">${esc(s.do)}</a>` : s.do ? `<p>${esc(s.do)}</p>` : '') + (s.links ? `<p class="more">${s.links.map(l => `<a class="link" href="${esc(l.url)}">${esc(l.text)}</a>`).join('')}</p>` : '') + shots(S, s),
  also: home && S.view === 'globe' ? [['topic ' + home, TOPICS[home].title, 'the whole group']] : [],
  after: (riding ? '' : `<p class="more">${SURPRISE}</p>`) + SOURCE(s.text ? s : topics.includes('f') ? null : s.kind === 's' ? STARLINK : TOPICS[[...topics].find(k => TOPICS[k]?.source)]) });
}
/** The first dark moment in the next day when a planet, the Moon or a star is well up. `dark` says whether it gets dark enough at all. */
export function evening(S, b, d) {
  const { name, dir } = b, limit = dir ? night(b) : { Moon: -1, Venus: -4, Jupiter: -4 }[name] ?? -8; let dark = false;
  for (let t = d; t < d + 1; t += 1 / 144) {
    if (sunHeight(S.place, t) > limit) continue; dark = true;
    const l = dir ? over(S.place, dir, t) : bodyAt(S.place, name, t);
    if (l.el > 10) return { dark, found: { t, ...l } };
  }
  return { dark, found: null };
}
/** The way from a card to the sky: to where it is now, or to the moment when it can be seen, if the time slider reaches that far. */
export function toSky(S, d, b, ev) {
  if (!ev || (S.view === 'solar' || S.view === 'stand') && S.offset) return ''; const now = ev.t - d < .01; if (now ? S.view === 'sky' : S.offset + (ev.t - d) * 1440 > 715) return '';
  return `<button class="act" data-go="${now ? 'face' : 'later'} ${esc(keyOf(b))}">${now ? 'Show it in my sky' : 'Show me where to look'}</button>`;
}
/** Where the words came from: one address or a list, and the day they were checked if they can go out of date. */
export const SOURCE = x => x?.source ? `<small>${x.checked ? `Checked ${dated(x.checked)}. ` : ''}Source: ${[x.source].flat().map(a => `<a href="${esc(a)}">${esc(new URL(a).host.replace(/^(www|en)\./, ''))}</a>`).join(', ')}</small>` : '';
function bodyCard(S, d, b) {
  let text = b.text, extra = '';
  const phase = b.of ? phaseOf(S, b, d) : null, shown = phase && (phase.dark ? `In ${b.of}’s shadow` : `${Math.round(phase.lit * 100)}% lit and ${phase.growing ? 'growing' : 'shrinking'}`); if (b.name === 'Moon') text = phase.dark ? 'In Earth’s shadow: this is a lunar eclipse.' : `${shown} toward ${phase.growing ? 'full' : 'new'}.`;
  if (b.name === 'Jupiter') { const X = v => (150 + v * 4.9).toFixed(1); extra = `<svg viewBox="0 0 300 66" role="img" aria-label="Jupiter and its four big moons as binoculars show them"><circle cx="150" cy="22" r="6" fill="${b.color}"/>${deep.jup(d).map((q, i) => `<circle cx="${X(q[1])}" cy="22" r="2.4" fill="#fff"/><text x="${X(q[1])}" y="${i % 2 ? 58 : 43}" fill="#f6f2ff" font-size="15" text-anchor="middle">${q[0]}</text>`).join('')}</svg><p class="soft">Its moons as binoculars show them from north of the equator.</p>`; }
  const eye = inSky(b) && !['Sun', 'Neptune'].includes(b.name), { found: ev, dark } = eye ? evening(S, b, d) : {}, hello = d + b.au * 8.3167464 / 1440, world = S.solar.worlds[b.name], way = S.journeys?.[b.name], craft = craftOf(b), moons = b.group === 'planet' && moonsOf(S, b.name);
  if (craft) extra = picture(craft); const face = portrait(b.name, phase);
  return card(S, d, { title: b.name, text, badge: face ? picture(face, true) : '', picture: extra + lookUp(S, b), rows: [ ...fromHere(S, d, b),
    b.group === 'edge' && ['Its edge', `about ${miles(b.at)} from the Sun`], way && ['Launched', launched(way)],
    b.of && ['From ' + b.of, `${num(Math.round(apart(S, b) * .621371 / 100) * 100)} miles`], b.of && ['Goes round in', span(round(S, b))], phase && b.name !== 'Moon' && [`Seen from ${b.of}`, shown],
    ...(b.name === 'Earth' || b.at ? [] : [[b.of || eye || b.group === 'probe' ? 'From you' : 'Distance', miles(b.au)], b.group === 'probe' ? ['A hello sent now', `arrives ${when(hello)}`] : ['Its light', `left ${lightTime(b.au)} ago`]]),
    (eye || b.name === 'Sun' || b.group === 'probe') && [S.offset ? 'At this time' : 'Right now', cap(whereabouts(b, true))], eye && ['Look for it', ev ? (ev.t - d < .01 ? 'Now' : cap(when(ev.t)) + `, ${dir(ev.az)}`) : dark ? 'Too near the Sun or the horizon today' : 'The sky does not get dark enough today'],
    b.width && ['Width', wide(b.width)], b.day && ['A day there', span(b.day / 24)],
    (b.group === 'planet' || world) && ['A year there', span(world ? 365.25 * world[0] ** 1.5 : 365.25 * deep.path(b.name, d)[0] ** 1.5)], b.moons && ['Known moons', num(b.moons)],
  ], act: toSky(S, d, b, ev) + places(S, b) + (S.view === 'solar' && moons?.length && b.name !== 'Earth' && !S.playing ? '<p class="soft">Press Play to watch its moons go round.</p>' : '') + (b.name === 'Earth' && S.view === 'solar' ? '<button class="act" data-go="view globe">Zoom in to the globe</button>' : '') + (b.name === 'Sun' && timeless(S.view) ? '<button class="act" data-go="view solar">Zoom in to the solar system</button>' : '') + (way ? story(b, way, S.info) : '') + shots(S, b),
  after: `<p class="more">${SURPRISE}</p>` + SOURCE(b) });
}
/** How a probe got where it is. */
const story = (b, way, info) => `<h3>The way it came</h3>${journey(way, b, info)}` + (way.stops.length ? facts(stops(way).map(s => [`Passed ${s.what}`, s.text])) : '');
export const wide = km => { const mi = km * .621371; return mi < 1 ? `${num(Math.round(mi * 528) * 10)} feet` : `${num(mi < 100 ? mi : mi < 1000 ? Math.round(mi / 10) * 10 : Math.round(mi / 100) * 100)} miles${km > 25512 ? `, ${num(km / 12756)} Earths\u00a0across` : ''}`; };
/** A length of time in days, in words. */
const span = days => days < 2 ? `${(days * 24).toFixed(days * 24 < 10 ? 1 : 0)} hours` : days < 700 ? `${days < 10 ? days.toFixed(1) : num(days)} days` : days < 3650 ? `${(days / 365.25).toFixed(1)} years` : `${num(days / 365.25)} years`;
const CARDS = { sat: satCard, body: bodyCard, star: farCard, galaxy: farCard, figure: figureCard, spot: spotCard, balloon: (S, d, b) => S.air.card(S, d, b) };
export function render(S, d) { const x = S.sel; if (S.view === 'balloons') S.air.name(S); if (!x && !S.choosing) S.row = []; return S.choosing ? choosePlace(S) : x ? CARDS[typeOf(x)](S, d, x) : views[S.view](S, d); }
