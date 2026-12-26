/* The panel shows one thing at a time: a list, a topic, a card, or the choice of place. */
import { look, nextPass, position, sunHeight, toDays, toGround, turn, milesBetween, heading, RE } from './orbit.js';
import * as deep from './deep.js';
import { stateIn, nextWave } from './balloons.js';
import { esc, num, dir, clock, when, cap, day, lightTime, miles, ago, plain, whereabouts, inZone } from './words.js';
import { nearest, search } from './place.js';
import { onward, owner } from './onward.js';

export const TOPICS = {
  g: { title: 'What finds your phone', text: 'Each GPS satellite broadcasts the exact time. Your phone hears several at once and works out where it is from the tiny differences.', zoom: .21, source: ['https://spaceplace.nasa.gov/gps/en/', 'https://www.gps.gov/gps-and-telling-time'] },
  p: { title: 'What answers with no signal', text: 'Globalstar carries emergency texts and messages for recent iPhones when there is no cell tower. That is why the phone asks you to point it at the sky.', zoom: .62, source: ['https://en.wikipedia.org/wiki/Globalstar', 'https://support.apple.com/en-us/101573'] },
  w: { title: 'What watches the weather', text: 'Some hang over one spot and watch storms grow. Others circle the poles and see everywhere twice a day.', zoom: .14, source: 'https://www.nesdis.noaa.gov/our-satellites/currently-flying/joint-polar-satellite-system' },
  f: { title: 'What is losing height', text: 'These are already very low and sinking. Air drag will bring them down, and most will burn up completely. The list comes from their orbits and is not a forecast of when.', zoom: .84 },
  h: { title: 'What has a story', text: 'Firsts, survivors and a few ghosts, oldest first.', zoom: .5 },
  a: { title: 'Everything at once', text: '', zoom: .66 },
};
const list = items => `<ul>${items.map(([key, name, note]) => `<li><button data-go="${esc(key)}">${esc(name)}<span>${esc(note ?? '')}</span></button></li>`).join('')}</ul>`;
const facts = f => `<dl>${f.filter(Boolean).map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`;
const head = t => `<h2 tabindex="-1">${esc(t)}</h2>`;
const back = t => `<button class="back" data-go="back">Back to ${t}</button>`;                 // t is ready for the page
const where = (S, s, d) => look(S.place, toGround(position(s, d), turn(d)));
/** A long list shows its first few, with a button for the rest, so that everything in the picture can be reached from here. */
const some = (S, items, few) => list(S.all ? items : items.slice(0, few)) + (items.length > few && !S.all ? `<button class="link" data-go="all">Show all ${items.length}</button>` : '');
const FIND = `<input type="search" id="find" aria-label="Find any satellite by name" placeholder="Find any satellite by name"><div id="found"></div>`;
const EYES = [25544, 48274, 67232, 20580], FAINT = [67232, 20580], STARLINK = { source: 'https://www.space.com/spacex-starlink-satellites.html' };

/** The next things a person could see without a telescope. Worked out again when one has passed, when time moves back, or after an hour. */
export function nextSights(S, d) {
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
    if (S.topic) return topic(S, d);
    const up = s => where(S, s, d).el > 0, shown = S.sats.filter(s => s.topics.includes('l')).sort((a, b) => up(b) - up(a));
    return firstSight(S, d) + (S.place.guessed ? `<p class="soft">Not near ${esc(S.place.name)}? <button class="link" data-go="where">Set your place</button></p>` : '')
      + `<h3>On the globe now</h3><div class="chips">${shown.map(s => `<button data-go="sat ${s.id}">${esc(s.title)}</button>`).join('')}<button class="lead" data-go="surprise">Surprise me</button></div>`
      + `<h3>Look into something</h3>` + list(Object.entries(TOPICS).map(([k, t]) => ['topic ' + k, t.title])) + FIND;
  },
  sky(S, d) {
    const sun = sunHeight(S.place, d), dark = sun < -6, sights = nextSights(S, d), see = easy(S, d, dark), named = new Set([...see, ...sights.map(x => ['sat ' + x.s.id])].map(x => x[0]));
    const also = [...S.bodies.filter(b => !b.probe && !['Earth', 'Neptune'].includes(b.name) && b.el > 0).map(b => ['body ' + b.name, b.name, whereabouts(b)]),
      ...S.sats.filter(s => s.topics.includes('l')).map(s => ['sat ' + s.id, s.title, whereabouts(where(S, s, d))])].filter(x => x[2] !== 'not up now' && !named.has(x[0]));
    return head(sun > 0 ? 'The Sun is up' : sun > -14 ? 'Good light for spotting' : 'Your sky in the dark') + `<p>${sun > 0 ? 'The picture shows what is above you now, but the sky is too bright to see most of it.' : sun > -14 ? 'It is dim down here while satellites still catch the sun.' : `Low satellites are mostly in Earth’s shadow.${see.length ? ' The planets are easier.' : ''}`} Drag the sky, or use the arrow keys, until it matches the way you are facing.</p>`
      + (see.length ? `<h3>${dark ? 'Easy to see' : 'Easy to see after dark'}</h3>` + list(see) : '')
      + (sights.length ? `<h3>Coming up</h3>` + list(sights.map(x => ['sat ' + x.s.id, x.s.title, when(x.e.see)])) : '')
      + (also.length ? `<h3>Also up there now</h3>` + list(also) : '');
  },
  balloons(S) {
    const B = S.balloons, wave = toDays(+nextWave()), next = `Weather stations worldwide launch together twice a day. The next wave leaves around ${clock(wave)} ${day(wave)}.`;
    if (!B) return head('Listening for balloons') + '<p class="soft">Asking SondeHub what is in the air.</p>';
    if (B.failed) return head('No live balloons right now') + `<p>${cutoff(B)}</p>${ELSEWHERE}<p>${next}</p>` + THANKS + FOUND + CREDIT;
    const near = B.balloons.map(b => ({ b, far: milesBetween(S.place, b), st: stateIn(B, b) })).sort((a, b) => a.far - b.far), flying = x => x.st !== 'down' && x.st !== 'quiet', air = near.filter(flying), n = air.length;
    const title = B.sample ? 'No live balloons right now' : B.stale ? 'The last balloons we heard' : n ? `${n} balloon${n > 1 ? 's' : ''} in the air` : 'No balloons heard right now';
    const why = B.sample ? `${cutoff(B)}</p><p>So here is a real evening instead: the balloons of December 25, 2026, each where it was last heard.` : B.stale ? `These are from ${clock(toDays(B.at))}. ${cutoff(B)}` : n ? 'Heard in this part of the world in the last three hours.' : near.length ? 'The last ones have landed or gone quiet.' : 'Nobody has reported one near here in the last three hours. There may be some with no volunteer close enough to hear them.';
    return head(title) + `<p>${why}</p>${B.sample ? ELSEWHERE : ''}<p>${next}</p>`
      + (near.length ? some(S, [...air, ...near.filter(x => !flying(x))].map(({ b, far, st }) => ['balloon ' + b.id, `${num(far)} miles ${dir(heading(S.place, b))}`, { up: 'climbing', falling: 'falling', down: 'landed or nearly', quiet: 'not heard lately', level: 'level', unknown: 'in the air' }[st]]), 6) : '')
      + `<p class="soft">Round balloons are climbing or holding steady. Half-round ones have popped and are coming down on a parachute. Hollow dots are down, or have gone quiet. The line shows how high.</p>` + THANKS + FOUND + CREDIT;
  },
  probes(S) {
    const v = S.bodies.find(b => b.name === 'Voyager 1'), row = b => ['body ' + b.name, b.name, b.name === 'Earth' ? 'you are here' : lightTime(b.au)];
    return head(v ? `A hello to Voyager\u00a01 takes ${lightTime(v.au)}` : 'The solar system') + `<p>${v ? 'That is at the speed of light. ' : ''}The Sun is in the middle, and distances are squeezed so that everything fits.</p><h3>Things we sent</h3>` + list(S.bodies.filter(b => b.probe).sort((a, b) => b.au - a.au).map(row)) + `<h3>The Sun, planets and Moon</h3>` + list(S.bodies.filter(b => !b.probe).sort((a, b) => a.au - b.au).map(row));
  },
};
/** Choosing a place takes over the panel, whatever the view. */
function choosePlace(S) {
  const note = { asking: 'Asking your device.', refused: 'Your browser said no. You can allow location for this site in its settings, or pick a city.', failed: 'Your device could not tell. Try again, or pick a city.' }[S.locating];
  return back('the view') + head('Where are you?') + `<p>${S.place.mine ? 'Asteria is using your location, to the nearest few miles. Pick a city to stop.' : 'Your location is rounded to a few miles and remembered only in this browser. If you allow it, Asteria checks again when you come back.'}</p>`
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

function topic(S, d) {
  const T = TOPICS[S.topic], many = S.crowd?.length; let h = back('the globe') + head(T.title);
  if (S.topic === 'a') {
    if (S.crowdFailed) return h + `<p>The full list did not load.</p><button class="act" data-go="topic a">Try again</button>`;
    return h + `<p>${many ? `${num(many)} satellites. The blue ones are Starlink: ${Math.round(S.crowd.filter(s => s.kind === 's').length / many * 100)} of every 100.</p><p>Tap any dot to see what it is.` : 'Loading every satellite.'}</p>` + FIND;
  }
  const mine = S.sats.filter(s => s.topics.includes(S.topic)); h += `<p>${T.text}</p>`;
  if (S.topic === 'h') return h + list(mine.sort((a, b) => a.year - b.year).map(s => ['sat ' + s.id, s.title, s.year]));
  if (S.topic === 'f') return h + `<h3>Lowest now</h3>` + some(S, mine.sort((a, b) => a.low - b.low).map(s => ['sat ' + s.id, s.title, `${num(s.low * .621371)} miles`]), 8) + (S.fell.length ? `<h3>Came down recently</h3>${facts(S.fell.slice(0, 6).map(f => [new Date(f.date + 'T12:00').toLocaleDateString([], { month: 'short', day: 'numeric' }), esc(plain(f.name))]))}` : '') + `<p><a href="https://aerospace.org/reentries">See official reentry predictions</a></p>`;
  const all = mine.map(s => ({ s, l: where(S, s, d) })).sort((a, b) => b.l.el - a.l.el), n = all.filter(x => x.l.el > (S.topic === 'w' ? 0 : 10)).length, you = esc(S.place.name);
  if (S.topic === 'g') h += `<p><b>${n} can reach ${you} right now.</b> A phone needs four.</p>`;
  if (S.topic === 'p') h += `<p><b>${n ? `${n} can reach ${you} right now. Face ${dir(all[0].l.az)} for the best one.` : 'None is well placed here this minute.'}</b></p>`;
  return h + `<h3>${n ? 'Above you' : 'All of them'}</h3>` + some(S, all.map(x => ['sat ' + x.s.id, x.s.title, whereabouts(x.l)]), Math.min(7, n) || 7) + SOURCE(T);
}
/** The next pass of one satellite. Slow to work out, so it is kept until that pass begins or time moves back. */
function passes(S, s, d, eyes) {
  const key = `${s.id} ${S.place.lat} ${S.place.lon}`, had = S.pass; if (had?.key === key && d >= had.from && d < had.until) return had.found;
  const found = nextPass(s, S.place, d, eyes ? 6 : 3, eyes); S.pass = { key, from: d, until: Math.min(d + 1 / 24, found.eyes?.see ?? Infinity, found.first?.start ?? Infinity), found }; return found;
}
function satCard(S, d, s) {
  const p = toGround(position(s, d), turn(d)), l = look(S.place, p), up = (Math.hypot(...p) - RE) * .621371, eyes = EYES.includes(s.id), ps = passes(S, s, d, eyes), topics = s.topics || '';
  const text = s.text || (topics.includes('f') ? TOPICS.f.text : topics.includes('g') ? 'One of about 30 working GPS satellites. Banks, power grids and phone networks also set their clocks by them.' : topics.includes('p') ? 'Part of the network that carries iPhone emergency messages.' : topics.includes('w') ? 'A weather satellite.' : s.kind === 's' ? 'One of more than 10,000 Starlinks bringing internet to dishes on the ground. Each lasts about five years, then burns up on the way down.' : '');
  const from = S.trail.at(-1)?.title || (S.topic ? 'the list' : S.view === 'sky' ? 'the sky' : 'the globe'), home = [...topics].find(k => TOPICS[k] && k !== S.topic);
  return back(esc(from)) + head(s.title) + (text ? `<p>${esc(text)}</p>` : '') + facts([
    [S.offset ? 'At this time' : 'Right now', cap(whereabouts(l, true))],
    ps.eyes && ['See it', `${cap(when(ps.eyes.see))}, from the ${dir(ps.eyes.seeAz)}`],
    !ps.eyes && l.el < 0 && ps.first && ['Next pass', cap(when(ps.first.start))],
    ['Height', `${num(Math.round(up / 10) * 10 || up)} miles`],
    s.launched && ['Launched', `${s.launched.slice(0, 4)}${owner(s.owner) ? ', ' + owner(s.owner) : ''}`],
  ]) + (s.link ? `<a class="act" href="${esc(s.link)}">${esc(s.do)}</a>` : s.do ? `<p>${esc(s.do)}</p>` : '')
    + `<h3>Where next</h3>` + list([...S.next.map(o => ['sat ' + o.sat.id, o.sat.title, o.why(d)]), ...(home && S.view === 'globe' ? [['topic ' + home, TOPICS[home].title, 'the whole group']] : [])])
    + `<button class="link" data-go="surprise">Surprise me</button>` + SOURCE(s.text ? s : topics.includes('f') ? null : s.kind === 's' ? STARLINK : TOPICS[[...topics].find(k => TOPICS[k]?.source)]);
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
  return back(S.view === 'sky' ? 'the sky' : 'the solar system') + head(b.name) + `<p>${esc(text)}</p>` + extra + (b.name === 'Earth' ? '' : facts([
    ['Distance', miles(b.au)], b.probe ? ['A hello sent now', `arrives ${when(hello)}`] : ['Its light', `left ${lightTime(b.au)} ago`],
    [S.offset ? 'At this time' : 'Right now', cap(whereabouts(b, true))], eye && ['Look for it', ev ? (ev.t - d < .01 ? 'Now' : cap(when(ev.t)) + `, ${dir(ev.az)}`) : dark ? 'Too near the Sun or the horizon today' : 'The sky does not get dark enough today'],
  ])) + (S.view === 'probes' && !S.offset && b.el > 0 && !b.probe ? `<button class="act" data-go="face ${esc(b.name)}">Show it in my sky</button>` : '') + SOURCE(b);
}
function balloonCard(S, b) {
  const st = stateIn(S.balloons, b), mi = b.alt / 1609.344, far = milesBetween(S.place, b), fast = b.up !== null ? Math.abs(b.up) * 2.23694 : null, heard = toDays(Date.parse(b.time));
  const text = { up: 'Still climbing. It swells as the air thins, and in the end it pops.', falling: 'It has popped, and the instrument is coming down on a small parachute.', down: 'Down, or about to be. This is the last place anyone heard it, so it lies a little farther along.', quiet: 'Nobody has heard it for a while, so it has probably popped and come down out of earshot.', level: 'Holding about the same height for now.', unknown: 'Its radio does not say whether it is climbing or falling.' }[st];
  return back('the balloons') + head(`${num(far)} miles ${dir(heading(S.place, b))} of ${S.place.name}`) + `<p>${text}</p>` + facts([
    ['Height', mi > 1 ? `${mi.toFixed(1)} miles${mi > 8 ? ', above the jets' : ''}` : `${num(b.alt * 3.28084)} feet`],
    fast !== null && (st === 'up' || st === 'falling') && [st === 'up' ? 'Climbing' : 'Falling', `${num(fast)} miles an hour`],
    b.speed !== null && b.heading !== null && ['Drifting', `${dir(b.heading)} at ${num(b.speed * 2.23694)} miles an hour`],
    b.temp !== null && ['Air around it', `${num(b.temp * 1.8 + 32)}°F`.replace('-', '−')],
    ['Last heard', `${clock(heard)}, ${S.balloons.sample ? inZone(heard, { month: 'long', day: 'numeric' }) : ago(Date.now() - Date.parse(b.time))}`],
    S.landing && ['May land', `${num(milesBetween(S.place, S.landing))} miles ${dir(heading(S.place, S.landing))} of ${esc(S.place.name)}${S.landing.time ? `, around ${clock(toDays(S.landing.time))}` : ''}`],
  ]) + (S.balloons.sample || S.balloons.stale ? '' : `<button class="act${S.following ? ' quiet' : ''}" data-go="follow">${S.following ? 'Stop following' : 'Follow it live'}</button>${S.following ? `<p class="soft">${S.feed === 'live' ? 'Listening. New readings appear as volunteers hear them.' : 'Connecting.'}</p>` : S.feed ? '<p class="soft">The live feed stopped, so this is the last reading we have. You can try again in a while.</p>' : ''}`) + `<p><a href="https://sondehub.org/${encodeURIComponent(b.id)}">Open it on SondeHub</a></p><p>Going to look? If it still has gas in it, stay well back and call the fire department. Ask before you cross someone’s land, and never go near power lines, roads or railways for it.</p>` + CREDIT;
}
export function render(S, d) { const x = S.sel; return S.choosing ? choosePlace(S) : !x ? views[S.view](S, d) : x.mm ? satCard(S, d, x) : 'alt' in x ? balloonCard(S, x) : bodyCard(S, d, x); }
