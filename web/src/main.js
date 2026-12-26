/* Holds what the person is looking at, and connects the picture, the panel and the controls. */
import { RAD, toDays, toDate, look, position, toGround, turn, sunHeight } from './orbit.js';
import * as deep from './deep.js';
import * as draw from './draw.js';
import * as sky from './balloons.js';
import * as place from './place.js';
import * as motion from './motion.js';
import { surprise, onward } from './onward.js';
import { loadCore, loadCrowd, loadSample } from './data.js';
import { render, towns, TOPICS } from './panel.js';
import { esc, num, dir, clock, inZone, setZone } from './words.js';

const $ = id => document.getElementById(id), canvas = $('c'), panel = $('panel');
const WIDE = .72;                                                            // how much of the space the whole globe fills
const store = {
  get: k => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, x) => { try { x === null ? localStorage.removeItem(k) : localStorage.setItem(k, x); } catch { /* it just will not be remembered */ } },
};
const less = matchMedia('(prefers-reduced-motion: reduce)'), calm = less.matches;
const S = {
  view: 'globe', topic: null, sel: null, trail: [], next: [], seen: new Set(), all: false, choosing: false, locating: null,
  offset: 0, playing: false, still: calm || store.get('asteria still') === 'yes', calm, touched: -1e9, held: false, speed: 0,
  face: 180, turnBy: 0, solarZoom: 1, cam: { lat: 20, lon: 0, zoom: WIDE }, zoomTo: WIDE, balloons: null, crowd: null, crowdFailed: false, bodies: [],
};
const v = { g: canvas.getContext('2d'), W: 0, H: 0, dpr: 1, foot: 0, head: 0, marks: [], labels: [] };
const time = () => toDays(Date.now()) + S.offset / 1440;
const say = text => { $('say').textContent = text; };

function updateBodies(d) {
  const E = deep.planet('Earth', d), G = turn(d);
  S.bodies = Object.entries(S.info).map(([name, b]) => {
    const near = name === 'Moon' ? deep.moon(d) : null;
    const p = name === 'Sun' ? [0, 0, 0] : near ? E.map((x, i) => x + near[i]) : b.probe ? deep.drift(S.probes[name], d - S.probeDay[name]).slice(0, 3) : deep.planet(name, d);
    const e = near || p.map((x, i) => x - E[i]), l = name === 'Earth' ? { el: -90, az: 0 } : look(S.place, toGround(deep.sky(e), G));
    return { ...b, name, v: p, au: Math.hypot(...e), ...l };
  });
  if (S.sel && !S.sel.mm && !('alt' in S.sel)) S.sel = S.bodies.find(b => b.name === S.sel.name) || null;
}

// ── Panel ──
let shown = '';
/** Draw the panel again. `focus` is for a new page: it goes to the top and moves the reader there. */
function show(focus = false) {
  const d = time(); updateBodies(d);
  let html = render(S, d); if (S.view === 'globe' && !S.topic && !S.sel && !S.choosing) html += `<small>${note()}</small>`;
  if (html === shown && !focus) return; shown = html;
  const was = panel.contains(document.activeElement) ? document.activeElement : null, go = was?.dataset.go, href = was?.getAttribute('href'), top = panel.scrollTop;
  const typed = ['find', 'town'].filter(id => !focus && $(id)?.value).map(id => [id, $(id).value, $(id === 'find' ? 'found' : 'towns').innerHTML]), theirs = typed.map(x => x[0] === 'find' ? 'found' : 'towns');   // never wipe what someone is searching for
  const next = document.createElement('template'); next.innerHTML = html; const old = [...panel.children], fresh = [...next.content.children];
  if (!focus && old.length === fresh.length) old.forEach((x, i) => { if (!theirs.includes(x.id) && !x.isEqualNode(fresh[i])) x.replaceWith(fresh[i]); });
  else { panel.innerHTML = html; typed.forEach(([id, value, hits], i) => { if ($(id)) { $(id).value = value; $(theirs[i]).innerHTML = hits; } }); }
  const h2 = panel.querySelector('h2');
  if (!focus) { panel.scrollTop = top; if (was && !was.isConnected) ([...panel.querySelectorAll('[data-go],a')].find(b => go ? b.dataset.go === go : href && b.getAttribute('href') === href) || $(was.id) || h2)?.focus({ preventScroll: true }); return; }
  panel.scrollTop = 0; h2?.focus({ preventScroll: true });
  const y = h2?.getBoundingClientRect().top; if (y < 0 || y > innerHeight - 60) h2.scrollIntoView({ block: 'start' });
}
function note() {
  const days = Math.floor((Date.now() - Date.parse(S.updated.orbits)) / 864e5), age = !(days >= 0) ? 'of unknown age' : days < 1 ? 'updated today' : days === 1 ? 'updated yesterday' : `${days} days old`;
  const probes = Date.parse(S.probesFrom) ? ` from ${new Date(S.probesFrom).toLocaleDateString([], { month: 'long', day: 'numeric', timeZone: 'UTC' })}` : '';
  return `Orbits from CelesTrak, ${age}${days > 6 ? '. Low satellites will be out of place' : ''}. Probe positions from NASA/JPL Horizons${probes}. Map from Natural Earth.`;
}
/** Clear whatever is open on top of a view or a list. */
function closeAll() { stopFollowing(); S.sel = null; S.trail = []; S.all = false; S.choosing = false; S.locating = S.finding = null; S.held = false; }
function goTo(p) { S.cam.lon = p.lon; S.cam.lat = Math.max(-60, Math.min(60, p.lat)); }

function setView(name, focus = true) {
  const far = name === 'probes', map = name === 'balloons', r = $('slide');
  closeAll(); S.view = name; S.topic = null; S.offset = 0; S.playing = false;
  for (const b of document.querySelectorAll('nav button')) b.setAttribute('aria-pressed', b.dataset.view === name);
  r.min = far ? -525600 : -720; r.max = far ? 525600 : 720; r.step = far ? 1440 : 1; r.value = 0; r.setAttribute('aria-label', far ? 'Move time, one year either way' : 'Move time, 12 hours either way');
  $('time').hidden = map; measure(); goTo(S.place);
  if (map) { S.cam.lat = S.place.lat; S.cam.zoom = S.zoomTo = 5; getBalloons(focus ? 0 : 1200); }
  else { S.zoomTo = WIDE; if (S.cam.zoom > 2) S.cam.zoom = WIDE; if (name === 'globe') S.cam.lat -= 12 * Math.sign(S.place.lat); }
  tick(); show(focus);
}
function select(item) {
  const from = S.sel; stopFollowing(); S.choosing = false; S.held = false; S.all = false;
  if (item?.mm) {
    if (from?.mm && from !== item) S.trail.push(from);
    S.seen.add(item.id); S.next = onward(S.sats, item, time(), S.seen);
    if (S.view === 'globe') S.zoomTo = Math.min(.8, Math.max(.12, .8 * 6378 / item.a));
  } else S.trail = [];
  S.sel = item; show(true);
}
function goBack() {
  if (S.choosing) { S.choosing = false; S.locating = S.finding = null; S.all = false; show(true); return; }
  if (S.sel) {
    const last = S.trail.pop(); stopFollowing(); S.held = false; S.all = false; S.sel = last || null;
    if (last) S.next = onward(S.sats, last, time(), S.seen);
    if (S.view === 'globe') S.zoomTo = last ? Math.min(.8, Math.max(.12, .8 * 6378 / last.a)) : S.topic ? TOPICS[S.topic].zoom : WIDE;
  } else { S.topic = null; S.all = false; S.zoomTo = WIDE; }
  show(true);
}
async function setTopic(k) {
  closeAll(); S.topic = k; S.zoomTo = TOPICS[k].zoom; goTo(S.place); if ('gpw'.includes(k)) S.cam.lat = Math.max(-35, Math.min(35, S.place.lat));
  if (k === 'a') S.crowdFailed = false;
  show(true);
  if (k === 'a') { await needCrowd(); if (S.topic === 'a') { show(); say(S.crowdFailed ? 'The full list did not load.' : 'Every satellite is showing.'); } }
}
const needCrowd = () => S.crowdJob ||= loadCrowd().then(c => { S.crowd = [...S.sats, ...c]; S.crowdFailed = false; }).catch(() => { S.crowdJob = null; S.crowdFailed = true; });

// ── Balloons ──
async function getBalloons(wait = 0) {
  const pl = S.place, own = S.ask = {}; S.balloons = null; let got;
  if (wait) await new Promise(r => setTimeout(r, wait));                     // someone may still be moving through the list of cities
  if (S.ask !== own || S.view !== 'balloons') return;
  try { if (!S.feeds.balloons) throw { why: 'off' }; got = await sky.load(pl); }
  catch ({ why = 'silent', until }) {                                        // no live balloons, so show the saved ones and say why
    try { const x = await loadSample(); got = { ...x, sample: true, now: Math.max(...x.balloons.map(b => Date.parse(b.time))) }; } catch { got = { failed: true, balloons: [] }; }
    Object.assign(got, { why, until });
  }
  if (S.ask !== own) return; S.balloons = got;
  if (S.view !== 'balloons') return;
  if (got.sample && !got.balloons.some(b => Math.abs(b.lon - pl.lon) < 25 && Math.abs(b.lat - pl.lat) < 15)) { S.cam.lat = 38; S.cam.lon = -85; }
  show(); if (document.activeElement !== panel.querySelector('h2')) say(panel.querySelector('h2')?.textContent || '');
}
function stopFollowing() { S.stop?.(); S.stop = null; S.following = false; S.landing = null; S.feed = null; }
function followToggle() {
  if (S.following) { stopFollowing(); show(); return; }
  S.following = true; S.feed = null;
  S.stop = sky.follow(S.sel.id, b => { const i = S.balloons.balloons.findIndex(x => x.id === b.id); if (i >= 0) S.balloons.balloons[i] = b; if (S.sel?.id === b.id) S.sel = b; },
    l => { S.landing = l; }, s => { S.feed = s; if (s !== 'live') { S.stop?.(); S.stop = null; S.following = false; } show(); say({ live: 'Listening.', closed: 'The live feed stopped.', refused: 'The live feed stopped.' }[s] || ''); });
  show();
}
document.addEventListener('visibilitychange', () => { if (document.hidden && S.following) stopFollowing(); });

// ── Place ──
function setPlace(pl, remember = true) {
  S.place = pl; setZone(pl.zone); if (remember) place.save(store, pl);
  $('place').innerHTML = `${pl.mine ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 4 3.500 11l7 2.500L13 20.500Z"/></svg>' : ''}Above <b>${esc(pl.name)}</b>`;
  $('place').setAttribute('aria-label', pl.mine ? 'Above you, using your location. Change place' : `Above ${pl.name}. Change place`);
}
async function locate() {
  if ($('town')) $('town').value = '';
  const own = S.finding = {}; S.locating = 'asking'; show(); say('Asking your device.');
  try { const pl = await place.ask(S.places); if (S.finding !== own) return; setPlace(pl); setView(S.view); }
  catch (e) { if (S.finding !== own) return; S.locating = e.code === 1 ? 'refused' : 'failed'; show(); say(S.locating === 'refused' ? 'Your browser said no.' : 'Your device could not tell.'); }
}
$('place').addEventListener('click', () => { if (S.choosing) { goBack(); return; } stopFollowing(); S.choosing = true; S.all = false; show(true); });

/** The device says they have moved since last time. Bring the view along without interrupting. */
function moveTo(pl) { setPlace(pl); if (!S.sel && !S.choosing) { goTo(pl); if (S.view === 'balloons') getBalloons(); } show(); }

const ACTIONS = {
  back: goBack, locate, surprise: () => { if (S.view === 'sky') setView('globe', false); select(surprise(S.sats, S.seen)); }, follow: followToggle,
  all: () => { const n = panel.querySelectorAll('li button').length; S.all = true; if ($('towns')) $('towns').innerHTML = towns(S, $('town').value); else show(); panel.querySelectorAll('li button')[n]?.focus(); },
  where: () => $('place').click(),
  place: name => { setPlace(place.fromCity(S.places.find(p => p.name === name))); setView(S.view); },
  topic: setTopic,
  sat: id => select(S.sats.find(s => s.id === +id) || S.crowd?.find(s => s.id === +id)),
  body: name => select(S.bodies.find(b => b.name === name)),
  balloon: id => select(S.balloons.balloons.find(b => b.id === id)),
  face: name => { setView('sky'); select(S.bodies.find(b => b.name === name)); S.face = S.sel.az; tick(); },
};
panel.addEventListener('click', e => { const go = e.target.closest('[data-go]')?.dataset.go; if (!go) return; const [kind, ...rest] = go.split(' '); ACTIONS[kind](rest.join(' ')); });
panel.addEventListener('input', async e => {
  if (e.target.id === 'town') { $('towns').innerHTML = towns(S, e.target.value); const n = $('towns').querySelectorAll('li').length; say(n ? `${n} ${n > 1 ? 'cities' : 'city'} listed` : 'No city found'); return; }
  if (e.target.id !== 'find') return;
  const typed = () => $('find')?.value.trim().toLowerCase() ?? '', q = typed(); if (q.length < 2) { $('found').innerHTML = ''; return; }
  await needCrowd(); if (typed() !== q) return;
  const all = (S.crowd || S.sats).filter(s => s.title.toLowerCase().includes(q) || s.name.toLowerCase().includes(q)), hit = all.slice(0, 8), more = all.length > 8 ? `Showing 8 of ${num(all.length)}. Type more of the name to narrow it.` : '';
  $('found').innerHTML = (hit.length ? `<ul>${hit.map(s => `<li><button data-go="sat ${s.id}">${esc(s.title)}</button></li>`).join('')}</ul>${more && `<p class="soft">${more}</p>`}` : `<p class="soft">${S.crowdFailed ? 'Not among the best known, and the full list did not load.' : 'No working satellite has that name.'}</p>`);
  say(more || (hit.length ? `${hit.length} found` : 'None found'));
});

// ── Time ──
function tick() {
  const d = time(), far = S.view === 'probes', full = { dateStyle: 'short', timeStyle: 'short' }, away = inZone(d, full) !== toDate(d).toLocaleString([], full);
  const text = far ? inZone(d, { month: 'short', day: 'numeric', year: 'numeric' }) : `${inZone(d, { weekday: 'short' })} ${clock(d)}${away ? ` in ${S.place.name}` : ''}${S.view === 'sky' ? `, facing ${dir(S.face)}` : ''}`;
  if ($('clock').textContent !== text) { $('clock').textContent = text; $('slide').setAttribute('aria-valuetext', S.offset ? text : `Now, ${text}`); }
  $('now').hidden = !S.offset; $('time').classList.toggle('moved', !!S.offset);
  const moving = S.playing || motion.drifts(S), does = S.playing ? 'Pause time' : moving ? 'Stop the picture turning' : 'Play time forward';
  if ($('play').title !== does) { $('play').dataset.moving = moving; $('play').title = does; $('play').setAttribute('aria-label', does); }
}
function toNow() { S.offset = 0; S.playing = false; $('slide').value = 0; tick(); show(); }
$('slide').addEventListener('input', e => { S.playing = false; S.offset = +e.target.value; tick(); if (!S.due) S.due = requestAnimationFrame(() => { S.due = 0; show(); }); });
$('now').addEventListener('click', () => { toNow(); $('slide').focus(); });
$('play').addEventListener('click', () => {
  if (S.playing) { S.playing = false; S.still = true; }                      // still for now, but not for next time
  else if (motion.drifts(S)) { S.still = true; store.set('asteria still', 'yes'); }
  else { S.playing = true; S.touched = -1e9; if (!S.calm && motion.drifts({ ...S, still: false })) { S.still = false; store.set('asteria still', null); } }
  tick();
});
less.addEventListener('change', () => { S.calm = less.matches; S.still = S.calm || store.get('asteria still') === 'yes'; tick(); });
document.querySelector('nav').addEventListener('click', e => { if (e.target.dataset.view) setView(e.target.dataset.view); });
$('logo').addEventListener('click', () => $('about').showModal());
$('about').addEventListener('click', e => { if (e.target === $('about') || e.target.closest('[data-close]')) $('about').close(); });

// ── Touch, mouse and keys ──
const fingers = new Map(); let moved = 0, pinch = 0;
const touch = () => { S.touched = performance.now(); };
const between = (lo, x, hi) => Math.max(lo, Math.min(hi, x));
function zoom(k) {
  touch(); if (S.view === 'probes') S.solarZoom = between(1, S.solarZoom * k, 5);
  else if (S.view === 'balloons') S.zoomTo = between(2.5, S.zoomTo * k, 14);
  else if (S.view === 'globe') S.zoomTo = between(.1, S.zoomTo * k, 3);
}
function pan(x, y) {
  touch(); S.held = true;
  if (S.view === 'sky') S.face = (S.face - x * .35 + 720) % 360;
  else if (S.view === 'probes') S.turnBy -= x * .006;
  else { const R = Math.max(.8, Math.min(v.W, v.H - v.foot - v.head) / 2 * S.cam.zoom * RAD); S.cam.lon -= x / R / Math.max(.3, Math.cos(S.cam.lat * RAD)); S.cam.lat = between(-80, S.cam.lat + y / R, 80); }
  tick();
}
canvas.addEventListener('pointerdown', e => { touch(); canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size === 1) moved = 0; pinch = 0; });
canvas.addEventListener('pointermove', e => {
  const p = fingers.get(e.pointerId); if (!p) return; const x = e.clientX - p[0], y = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; moved += Math.abs(x) + Math.abs(y);
  if (fingers.size === 2) { const [a, b] = [...fingers.values()], k = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(k / pinch); pinch = k; } else if (moved > 5) pan(x, y);
});
canvas.addEventListener('pointerup', e => {
  fingers.delete(e.pointerId); if (moved > 5 || S.choosing) return;
  const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let best = null, near = 26 ** 2;
  for (const m of v.marks) { const q = (m.x - x) ** 2 + (m.y - y) ** 2; if (q < near) { near = q; best = m.item; } }
  if (best) select(best); else if (S.sel) { S.trail = []; goBack(); }
});
canvas.addEventListener('pointercancel', e => fingers.delete(e.pointerId));
canvas.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(-e.deltaY * .0015)); }, { passive: false });
canvas.addEventListener('keydown', e => {
  const k = { ArrowLeft: [30, 0], ArrowRight: [-30, 0], ArrowUp: [0, 30], ArrowDown: [0, -30] }[e.key];
  if (k) { e.preventDefault(); pan(...k); } if ('+='.includes(e.key)) zoom(1.25); if (e.key === '-') zoom(.8);
});
function measure() {
  const r = canvas.getBoundingClientRect(), map = S.view === 'balloons'; v.dpr = Math.min(2, devicePixelRatio || 1); v.W = r.width; v.H = r.height;
  const w = Math.round(v.W * v.dpr), h = Math.round(v.H * v.dpr); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  v.foot = map ? 0 : $('time').offsetHeight + 14; v.head = map ? 0 : 44; v.corner = $('place').offsetWidth + 24;
}
new ResizeObserver(measure).observe(canvas); new ResizeObserver(measure).observe($('place')); new ResizeObserver(measure).observe($('time'));

// ── Every frame ──
const PICTURES = {
  globe(d) {
    const P = draw.projector(v, S.cam), every = S.topic === 'a', list = every ? [] : S.sats.filter(s => s.topics.includes(S.topic || 'l'));
    draw.earth(v, P, d); if (every && S.crowd) draw.crowd(v, P, d, S.crowd); draw.here(v, P, S.place);
    draw.satellites(v, P, d, S.sel?.mm && !list.includes(S.sel) ? [...list, S.sel] : list, { sel: S.sel, trails: !S.topic || 'hf'.includes(S.topic), names: !S.topic || S.topic === 'h', lines: 'gp'.includes(S.topic || '-'), place: S.place });
  },
  sky(d) {
    updateBodies(d); const list = S.sats.filter(x => x.topics.includes('l'));
    draw.skyDome(v, { d, face: S.face, place: S.place, sats: S.sel?.mm && !list.includes(S.sel) ? [...list, S.sel] : list, bodies: S.bodies, sel: S.sel, sunEl: sunHeight(S.place, d) });
  },
  balloons(d) {
    const P = draw.projector(v, S.cam), B = S.balloons; draw.earth(v, P, d, { borders: true, night: false }); draw.here(v, P, S.place);
    draw.balloons(v, P, B?.balloons || [], { sel: S.sel, path: S.landing?.path, place: S.place, cities: S.places, stateOf: b => sky.state(b, B.now) });
  },
  probes(d) {
    updateBodies(d); let path = null;
    if (S.sel?.probe) { path = [S.sel.v]; deep.drift(deep.drift(S.probes[S.sel.name], d - S.probeDay[S.sel.name]), 500, path); }
    draw.solar(v, { d, bodies: S.bodies, sel: S.sel, turnBy: S.turnBy, zoom: S.solarZoom, path });
  },
};
/** The point on the ground below the chosen satellite, for the camera to follow. */
function aim(d) { if (!S.sel?.mm) return null; const p = toGround(position(S.sel, d), turn(d)); return { lon: Math.atan2(p[1], p[0]) / RAD, lat: between(-65, Math.asin(p[2] / Math.hypot(...p)) / RAD, 65) }; }
let before = 0, played = 0;
function frame(now) {
  requestAnimationFrame(frame);                                              // ask first, so one bad frame never stops the picture
  const dt = Math.min(.1, (now - before) / 1000); before = now;
  if (v.W < 80 || v.H - v.foot - v.head < 80) return;                        // not laid out yet, or too small to draw in
  motion.step(S, now, dt, aim(time())); S.cam.zoom += (S.zoomTo - S.cam.zoom) * (S.calm ? 1 : 1 - Math.exp(-6 * dt));
  if (S.playing) { if (S.offset >= +$('slide').max) toNow(); else { $('slide').value = S.offset; tick(); if (now - played > 1000) { played = now; show(); } } }
  draw.begin(v); v.taken.push([0, 0, v.corner, 52]); PICTURES[S.view](time()); draw.finish(v);
}
async function start() {
  let D; try { D = await loadCore(); } catch (e) { console.error(e); panel.innerHTML = '<h2>The data did not load</h2><p>Reload the page to try again.</p>'; return; }
  Object.assign(S, D); v.map = D.map;
  setPlace(place.opening(store, D.places, Intl.DateTimeFormat().resolvedOptions().timeZone), false);
  for (const x of document.querySelectorAll('[inert]')) x.inert = false;
  setView('globe', false); requestAnimationFrame(frame); setInterval(() => { tick(); if (!S.playing) show(); }, 5000);
  // Follow someone who moves, but only if they chose their own location before and the browser still allows it.
  if (S.place.mine && await place.allowed()) place.ask(D.places).then(pl => { if (S.place.mine && (pl.lat !== S.place.lat || pl.lon !== S.place.lon)) moveTo(pl); }).catch(() => { /* the last known place still stands */ });
}
start();
