/* The panel shows one thing at a time: a list, or a topic, or a card. */
import { look, nextPass, position, sunHeight, toDays, toGround, turn, milesBetween, heading, RE, toDate } from './orbit.js';
import * as deep from './deep.js';
import { state, nextWave } from './balloons.js';
import { esc, num, dir, clock, when, cap, day, lightTime, miles, ago, plain } from './words.js';

export const TOPICS = {
  g: { title: 'What finds your phone', text: 'Each GPS satellite broadcasts the exact time. Your phone hears several at once and works out where it is from the tiny differences.', zoom: .21 },
  p: { title: 'What answers with no signal', text: 'Globalstar carries emergency texts and messages for recent iPhones when there is no cell tower. That is why the phone asks you to point it at the sky.', zoom: .62 },
  w: { title: 'What watches the weather', text: 'Some hang over one spot and watch storms grow. Others circle the poles and see everywhere twice a day.', zoom: .14 },
  f: { title: 'What is losing height', text: 'These are already very low and sinking. Air drag will bring them down, and most will burn up completely. The list comes from their orbits and is not a forecast of when.', zoom: .84 },
  h: { title: 'What has a story', text: 'Firsts, survivors and a few ghosts, oldest first.', zoom: .5 },
  a: { title: 'Everything at once', text: '', zoom: .66 },
};
const list = items => `<ul>${items.map(([key, name, note]) => `<li><button data-go="${esc(key)}">${esc(name)}<span>${esc(note ?? '')}</span></button></li>`).join('')}</ul>`;
const facts = f => `<dl>${f.filter(Boolean).map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`;
const head = t => `<h2 tabindex="-1">${esc(t)}</h2>`;
const back = t => `<button class="back" data-go="back">Back to ${t}</button>`;
const where = (S, s, d) => look(S.place, toGround(position(s, d), turn(d)));
const whereWords = l => l.el > 0 ? `${Math.round(l.el)}° up, ${dir(l.az)}` : 'not up now';
const EYES = [25544, 48274, 67232, 20580];

/** The next things a person could see without a telescope. Worked out once per place and hour. */
export function nextSights(S, d) {
  const key = S.place.name + Math.floor(d * 24); if (S.sights?.key === key) return S.sights.list;
  const out = S.sats.filter(s => EYES.includes(s.id)).map(s => ({ s, e: nextPass(s, S.place, d, 6, true).eyes })).filter(x => x.e).sort((a, b) => a.e.see - b.e.see);
  S.sights = { key, list: out }; return out;
}
function firstSight(S, d) { const n = nextSights(S, d)[0]; return n ? `${head(`Look up ${when(n.e.see)}`)}<p>${n.s.id === 25544 ? 'The Space Station' : esc(n.s.title)} will appear in the ${dir(n.e.seeAz)} and climb ${Math.round(n.e.seeTop)}° high. You need only your eyes.</p>` : `${head(`Above ${S.place.name}`)}<p>No bright pass here in the next few days.</p>`; }

const views = {
  globe(S, d) {
    if (S.topic) return topic(S, d);
    return firstSight(S, d) + `<h3>Worth knowing</h3>` + list(S.sats.filter(s => s.topics.includes('l')).map(s => ({ s, l: where(S, s, d) })).sort((a, b) => (b.l.el > 0) - (a.l.el > 0)).map(x => ['sat ' + x.s.id, x.s.title, x.l.el > 0 ? whereWords(x.l) : '']))
      + `<h3>Look into something</h3>` + list(Object.entries(TOPICS).map(([k, t]) => ['topic ' + k, t.title, k === 'a' ? num(S.updated.count) : S.sats.filter(s => s.topics.includes(k)).length]))
      + `<input type="search" id="find" aria-label="Find any satellite by name" placeholder="Find any satellite by name"><div id="found"></div>`;
  },
  sky(S, d) {
    const up = S.bodies.filter(b => !b.probe && !['Earth', 'Sun', 'Neptune', 'Uranus'].includes(b.name) && b.el > 3).sort((a, b) => b.el - a.el), sun = sunHeight(S.place, d), sights = nextSights(S, d);
    return head(sun > 0 ? 'The Sun is up' : sun > -14 ? 'Good light for spotting' : 'Your sky in the dark') + `<p>${sun > 0 ? 'Everything here is overhead, but the sky is too bright to see most of it.' : sun > -14 ? 'It is dim down here while satellites still catch the sun.' : 'Low satellites are mostly in Earth’s shadow. The planets are easy.'} Drag the sky until it matches the way you are facing.</p>`
      + (up.length ? `<h3>Easy to see${sun > -6 ? ' after dark' : ''}</h3>` + list(up.map(b => ['body ' + b.name, b.name, whereWords(b)])) : '')
      + (sights.length ? `<h3>Coming up</h3>` + list(sights.map(x => ['sat ' + x.s.id, x.s.title, when(x.e.see)])) : '');
  },
  balloons(S) {
    const B = S.balloons, wave = nextWave(), t = toDays(+wave);
    if (!B) return head('Listening for balloons') + '<p class="soft">Asking SondeHub what is in the air.</p>';
    const near = B.balloons.map(b => ({ b, far: milesBetween(S.place, b) })).sort((a, b) => a.far - b.far), air = near.filter(x => state(x.b) !== 'down');
    const title = B.sample ? 'Christmas night’s balloons' : air.length ? `${air.length} balloon${air.length > 1 ? 's' : ''} in the air` : 'All quiet right now';
    return head(title) + `<p>${B.sample ? 'Real readings from December 25, 2026, because this copy cannot reach the live feed.' : air.length ? 'Heard within about 900 miles of you in the last three hours.' : 'The last ones are down.'} Weather stations worldwide launch together twice a day. The next wave leaves around ${clock(t)} ${day(t)}.</p>`
      + (near.length ? list([...air, ...near.filter(x => state(x.b) === 'down')].slice(0, 6).map(({ b, far }) => ['balloon ' + b.id, `${num(far)} miles ${dir(heading(S.place, b))}`, { up: 'climbing', falling: 'falling', down: 'landed or nearly', level: 'level', unknown: 'in the air' }[state(b)]])) : '')
      + `<p class="soft">Round balloons are climbing. Half-round ones have popped and are coming down on a parachute. The line shows how high.</p>` + FOUND + CREDIT;
  },
  probes(S) {
    const v = S.bodies.find(b => b.name === 'Voyager 1'), row = b => ['body ' + b.name, b.name, lightTime(b.au)], by = (a, b) => b.au - a.au;
    return head(`A hello to Voyager\u00a01 takes ${lightTime(v.au)}`) + `<p>That is at the speed of light. The Sun is in the middle, and distances are squeezed so that everything fits.</p><h3>Things we sent</h3>` + list(S.bodies.filter(b => b.probe).sort(by).map(row)) + `<h3>Planets and the Moon</h3>` + list(S.bodies.filter(b => !b.probe && !['Earth', 'Sun'].includes(b.name)).sort((a, b) => a.au - b.au).map(row));
  },
};
const FOUND = `<h3>If you find one</h3><p>In the U.S., the instrument box is harmless. Cut the string, throw away the balloon, and <a href="https://sondehub.org/found">report your find</a>. If the balloon still has gas in it, stay well back and call the fire department. Ask before you cross someone’s land, and never go near power lines, roads or railways for one.</p><p><a href="https://www.weather.gov/upperair/radiosonde">Advice from the National Weather Service</a></p>`;
const CREDIT = `<small>Balloon data from <a href="https://sondehub.org/">SondeHub</a>, <a href="https://creativecommons.org/licenses/by-sa/2.0/">CC BY-SA 2.0</a>. Volunteers with radios collect it, and pay for it. <a href="https://sondehub.org/go/donate">Help them</a>.</small>`;

function topic(S, d) {
  const T = TOPICS[S.topic]; let h = back('the globe') + head(T.title);
  if (S.topic === 'a') { const n = S.crowd?.filter(s => s.kind === 's').length; return h + `<p>${n ? `${num(S.updated.count)} satellites. The blue ones are Starlink: ${Math.round(n / S.updated.count * 100)} of every 100.` : 'Loading 15,000 satellites.'}</p><p>Tap any dot to see what it is.</p>`; }
  const mine = S.sats.filter(s => s.topics.includes(S.topic)); h += `<p>${T.text}</p>`;
  if (S.topic === 'h') return h + list(mine.sort((a, b) => a.year - b.year).map(s => ['sat ' + s.id, s.title, s.year]));
  if (S.topic === 'f') return h + `<h3>Lowest now</h3>` + list(mine.sort((a, b) => a.low - b.low).slice(0, 8).map(s => ['sat ' + s.id, s.title, `${num(s.low * .621371)} miles`])) + (S.fell.length ? `<h3>Came down recently</h3>${facts(S.fell.slice(0, 6).map(f => [new Date(f.date + 'T12:00').toLocaleDateString([], { month: 'short', day: 'numeric' }), esc(plain(f.name))]))}` : '') + `<p><a href="https://aerospace.org/reentries">See official reentry predictions</a></p>`;
  const up = mine.map(s => ({ s, l: where(S, s, d) })).filter(x => x.l.el > (S.topic === 'w' ? 0 : 10)).sort((a, b) => b.l.el - a.l.el), n = up.length;
  if (S.topic === 'g') h += `<p><b>${n} can reach ${esc(S.place.name)} right now.</b> A phone needs four.</p>`;
  if (S.topic === 'p') h += `<p><b>${n ? `${n} can reach ${esc(S.place.name)} right now. Face ${dir(up[0].l.az)} for the best one.` : 'None is well placed here this minute.'}</b></p>`;
  return h + (n ? `<h3>Above you</h3>` + list(up.slice(0, 7).map(x => ['sat ' + x.s.id, x.s.title, whereWords(x.l)])) : '');
}
const OWN = { US: 'United States', PRC: 'China', UK: 'United Kingdom', CIS: 'Russia', JPN: 'Japan', IT: 'Italy', IND: 'India', FR: 'France', GER: 'Germany', ESA: 'European Space Agency', CA: 'Canada', SKOR: 'South Korea', GLOB: 'Globalstar', SAUD: 'Saudi Arabia', EUME: 'Europe', EUTE: 'Eutelsat' };
function satCard(S, d, s) {
  const p = toGround(position(s, d), turn(d)), l = look(S.place, p), up = (Math.hypot(...p) - RE) * .621371, eyes = EYES.includes(s.id), ps = nextPass(s, S.place, d, eyes ? 6 : 3, eyes);
  const text = s.text || (s.topics?.includes('f') ? TOPICS.f.text : s.topics?.includes('g') ? 'One of about 32 working GPS satellites. Banks, power grids and phone networks also set their clocks by them.' : s.topics?.includes('p') ? 'Part of the network that carries iPhone emergency messages.' : s.topics?.includes('w') ? 'A weather satellite.' : s.name.startsWith('STARLINK') ? 'One of more than 10,000 Starlinks bringing internet to dishes on the ground. Each lasts about five years, then burns up on the way down.' : '');
  return back(S.topic ? 'the list' : S.view === 'sky' ? 'the sky' : 'the globe') + head(s.title) + (text ? `<p>${esc(text)}</p>` : '') + facts([
    ['Right now', cap(whereWords(l))],
    ps.eyes && ['See it', `${cap(when(ps.eyes.see))}, from the ${dir(ps.eyes.seeAz)}`],
    !ps.eyes && l.el < 0 && ps.first && ['Next pass', cap(when(ps.first.start))],
    ['Height', `${num(up / 10) * 1 ? num(Math.round(up / 10) * 10) : num(up)} miles`],
    s.launched && ['Launched', `${new Date(s.launched + 'T12:00').getFullYear()}${OWN[s.owner] ? ', ' + OWN[s.owner] : ''}`],
  ]) + (s.link ? `<a class="act" href="${esc(s.link)}">${esc(s.do)}</a>` : s.do ? `<p>${esc(s.do)}</p>` : '');
}
/** The first dark moment in the next day when a planet or the Moon is well up. */
function evening(S, name, d) {
  for (let t = d; t < d + 1; t += 1 / 144) { if (sunHeight(S.place, t) > (name === 'Moon' ? -1 : -8)) continue; const E = deep.planet('Earth', t), v = name === 'Moon' ? deep.moon(t) : deep.planet(name, t).map((x, i) => x - E[i]), l = look(S.place, toGround(deep.sky(v), turn(t))); if (l.el > 10) return { t, ...l }; }
  return null;
}
function bodyCard(S, d, b) {
  let text = b.text, extra = '';
  if (b.name === 'Moon') { const m = deep.moon(d), E = deep.planet('Earth', d), k = (1 + (m[0] * E[0] + m[1] * E[1] + m[2] * E[2]) / Math.hypot(...m) / Math.hypot(...E)) / 2, wax = E[1] * m[0] - E[0] * m[1] > 0; text = `${Math.round(k * 100)}% lit and ${wax ? 'growing toward full' : 'shrinking toward new'}.`; }
  if (b.name === 'Jupiter') { const X = v => (150 + v * 4.9).toFixed(1); extra = `<svg viewBox="0 0 300 66" role="img" aria-label="Jupiter and its four big moons as binoculars show them"><circle cx="150" cy="22" r="6" fill="${b.color}"/>${deep.jup(d).map((q, i) => `<circle cx="${X(q[1])}" cy="22" r="2.4" fill="#fff"/><text x="${X(q[1])}" y="${i % 2 ? 58 : 43}" fill="#f6f2ff" font-size="13" text-anchor="middle">${q[0]}</text>`).join('')}</svg><p class="soft">Its moons as binoculars show them from north of the equator.</p>`; }
  const eye = !b.probe && !['Sun', 'Neptune', 'Earth'].includes(b.name), ev = eye && evening(S, b.name, d), hello = d + b.au * 8.3167464 / 1440;
  return back(S.view === 'sky' ? 'the sky' : 'the solar system') + head(b.name) + `<p>${esc(text)}</p>` + extra + (b.name === 'Earth' ? '' : facts([
    ['Distance', miles(b.au)], b.probe ? ['A hello sent now', `arrives ${when(hello)}`] : ['Its light', `left ${lightTime(b.au)} ago`],
    ['Right now', cap(whereWords(b))], eye && ['Look for it', ev ? (ev.t - d < .01 ? 'Now' : cap(when(ev.t)) + `, ${dir(ev.az)}`) : 'Too near the Sun or the horizon today'],
  ])) + (S.view === 'probes' && b.el > 0 && !b.probe ? `<button class="act" data-go="face ${esc(b.name)}">Show it in my sky</button>` : '');
}
function balloonCard(S, b) {
  const st = state(b), mi = b.alt / 1609.344, far = milesBetween(S.place, b), fast = b.up !== null ? Math.abs(b.up) * 2.23694 : null;
  const text = { up: 'Still climbing. It swells as the air thins, and in the end it pops.', falling: 'It has popped, and the instrument is coming down on a small parachute.', down: 'Down, or about to be. This is the last place anyone heard it, so it lies a little farther along.', level: 'Holding about the same height for now.', unknown: 'Its radio does not say whether it is climbing or falling.' }[st];
  return back('the balloons') + head(`${num(far)} miles ${dir(heading(S.place, b))} of you`) + `<p>${text}</p>` + facts([
    ['Height', mi > 1 ? `${mi.toFixed(1)} miles${mi > 8 ? ', above the jets' : ''}` : `${num(b.alt * 3.28084)} feet`],
    fast !== null && (st === 'up' || st === 'falling') && [st === 'up' ? 'Climbing' : 'Falling', `${num(fast)} miles an hour`],
    b.speed !== null && b.heading !== null && ['Drifting', `${dir(b.heading)} at ${num(b.speed * 2.23694)} miles an hour`],
    b.temp !== null && ['Air around it', `${num(b.temp * 1.8 + 32)}°F`.replace('-', '−')],
    ['Last heard', `${clock(toDays(Date.parse(b.time)))}, ${ago(S.balloons.sample ? 0 : Date.now() - Date.parse(b.time)).replace('just now', S.balloons.sample ? 'Dec 25' : 'just now')}`],
    S.landing && ['May land', `${num(milesBetween(S.place, S.landing))} miles ${dir(heading(S.place, S.landing))} of you${S.landing.time ? `, around ${clock(toDays(S.landing.time))}` : ''}`],
  ]) + (S.balloons.sample ? '' : `<button class="act${S.following ? ' quiet' : ''}" data-go="follow">${S.following ? 'Stop following' : 'Follow it live'}</button>${S.following ? `<p class="soft">${{ live: 'Listening. New readings appear as volunteers hear them.', closed: 'The live feed closed.', refused: 'The live feed turned us away.' }[S.feed] || 'Connecting.'}</p>` : ''}`) + `<p><a href="https://sondehub.org/${encodeURIComponent(b.id)}">Open it on SondeHub</a></p>` + CREDIT;
}
export function render(S, d) { const x = S.sel; return !x ? views[S.view](S, d) : x.mm ? satCard(S, d, x) : 'alt' in x ? balloonCard(S, x) : bodyCard(S, d, x); }
