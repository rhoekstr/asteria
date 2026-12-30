/* Holds what the person is looking at, and connects the picture, the panel and the controls. */
import { RAD, toDays, toDate, look, position, toGround, turn, sunHeight } from './orbit.js';
import * as deep from './deep.js';
import * as draw from './draw.js';
import * as place from './place.js';
import * as motion from './motion.js';
import { faraway, timeless } from './motion.js';
import * as ride from './ride.js';
import * as compass from './compass.js';
import * as route from './route.js';
import { declination } from './north.js';
import { ride as drawRide } from './draw-ride.js';
import { start as sunStart } from './camera.js';
import * as solar from './draw-solar.js'; import { drag, onBall, visit } from './draw-visit.js';
import * as sky from './draw-stand.js'; import * as land from './stand.js'; import { clear, spotName } from './stand-panel.js'; import { looking } from './scale.js';
import * as starry from './draw-stars.js';
import * as galaxy from './draw-galaxies.js';
import { LAYERS, figures, overlay } from './layers.js'; import { paths } from './paths.js'; import { TYPES, everything, flip, makeRoom, sunFor } from './shown.js';
import { dots, galaxies, rise, stars } from './far.js';
import { people, move as moveBodies, groupOf, moonsOf, round } from './system.js';
import * as scale from './scale.js';
import * as split from './split.js';
import { WIDE } from './scale.js';
import { TOPICS, chosen, narrowed, noFilter } from './browse.js';
import { find, fits, homeOf, inSky, keyOf, nameOf, next, pick, search, sort, surprise, typeOf } from './things.js';
import { loadBelt, loadCore, loadCrowd, loadGallery, loadJourneys, loadSample } from './data.js';
import { evening, render, towns } from './panel.js';
import * as pictures from './pictures.js';
import { ago, esc, num, dir, clock, inZone, setZone } from './words.js';

const $ = id => document.getElementById(id), canvas = $('c'), panel = $('panel');
const store = {
  get: k => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, x) => { try { x === null ? localStorage.removeItem(k) : localStorage.setItem(k, x); } catch { /* it just will not be remembered */ } },
};
const less = matchMedia('(prefers-reduced-motion: reduce)'), calm = less.matches;
const S = {
  view: 'globe', topic: null, sel: null, from: null, row: [], filter: noFilter(), next: [], seen: new Set(), all: false,
  ride: null, stood: null, around: { near: [], beside: [] }, show: 'all', eye: { yaw: 0, pitch: -10, zoom: 1 }, hold: calm, stopped: null, near: [], handled: -1e9, at: -1, canPoint: compass.able(), aim: null, pointing: '', choosing: false, locating: null,
  offset: 0, playing: false, still: calm || store.get('asteria still') === 'yes', calm, touched: -1e9, gripped: false, zoomedAt: -1e9, held: false, speed: 0,
  face: 180, sun: sunStart(), group: 'planet', belt: null, over: null, fly: null, cam: { lat: 20, lon: 0, zoom: WIDE }, zoomTo: WIDE, balloons: null, crowd: null, crowdFailed: false, bodies: [], layer: null, dome: everything(), figures: [], shots: null, lost: new Set(),
};
const v = { g: canvas.getContext('2d'), W: 0, H: 0, dpr: 1, foot: 0, head: 0, marks: [], labels: [] };
/** The moment on show. Riding moves fast enough to notice, so there the pause button holds it still, and lets it go again. */
const time = () => { const live = toDays(Date.now()) + S.offset / 1440; if (S.view !== 'ride' || !S.hold) { S.stopped = null; return live; } return S.stopped ??= live; };
const say = text => { $('say').textContent = text; };

// ── Panel ──
let shown = ''; const TITLE = document.title;
/** Draw the panel again. `focus` is for a new page: it goes to the top and moves the reader there. */
function show(focus = false) {
  const d = time(); moveBodies(S, d); rise(S, d); tick();
  let html = render(S, d); if (S.view === 'globe' && !S.topic && !S.sel && !S.choosing) html += `<small>${note()}</small>`;
  if (html === shown && !focus) return; shown = html;
  const was = panel.contains(document.activeElement) ? document.activeElement : null, go = was?.dataset.go && line(was), href = was?.getAttribute('href'), top = panel.scrollTop;
  const typed = ['find', 'town'].filter(id => !focus && $(id)?.value).map(id => [id, $(id).value, $(id === 'find' ? 'found' : 'towns').innerHTML]), theirs = typed.map(x => x[0] === 'find' ? 'found' : 'towns');   // never wipe what someone is searching for
  const next = document.createElement('template'); next.innerHTML = html; const old = [...panel.children], fresh = [...next.content.children];
  const using = !focus && S.view === 'stand' && !S.sel && touching(); if (using && old.length !== fresh.length) { shown = ''; return; }
  if (!focus && old.length === fresh.length) old.forEach((x, i) => { if (theirs.includes(x.id) || x.isEqualNode(fresh[i]) || relabel(x, fresh[i])) return; if (using && x.tagName === 'UL') shown = ''; else x.replaceWith(fresh[i]); });
  else { panel.innerHTML = html; typed.forEach(([id, value, hits], i) => { if ($(id)) { $(id).value = value; $(theirs[i]).innerHTML = hits; } }); }
  const h2 = panel.querySelector('h2'), home = S.view === 'globe' && !S.topic && !S.sel && !S.choosing; document.title = home || !h2 ? TITLE : `${h2.textContent} | Asteria`;
  if (!focus) { panel.scrollTop = top; if (was && !was.isConnected) ([...panel.querySelectorAll('[data-go],a')].find(b => go ? b.dataset.go && line(b) === go : href && b.getAttribute('href') === href) || $(was.id) || h2)?.focus({ preventScroll: true }); return; }
  panel.scrollTop = 0; h2?.focus({ preventScroll: true });
  const y = h2?.getBoundingClientRect().top; if (y < 60 || y > innerHeight - 60 || S.sel?.spot) { scrollTo(0, 0); h2.scrollIntoView({ block: 'nearest' }); }   // on a phone, show the picture and the name together, always for a place, because its picture is the point
}
/** What makes a line of a list the same one as before. The time that a "Skip ahead" line leads to changes, and the line stays. */
const line = b => b.dataset.go.startsWith('wait ') ? `wait ${b.firstChild?.textContent}` : b.dataset.go;
/** A list that still has the same lines only gets new notes beside them, so nothing moves and the reader keeps their place. */
function relabel(ul, to) {
  if (ul.tagName !== 'UL' || to.tagName !== 'UL') return false; const a = [...ul.querySelectorAll('button')], b = [...to.querySelectorAll('button')]; if (a.length !== b.length || a.some((x, i) => line(x) !== line(b[i]))) return false;
  a.forEach((x, i) => { x.dataset.go = b[i].dataset.go; if (x.innerHTML !== b[i].innerHTML) x.innerHTML = b[i].innerHTML; }); return true;
}
function note() {
  const since = Date.now() - Date.parse(S.updated.orbits), days = Math.floor(since / 864e5), age = !(days >= 0) ? 'of unknown age' : days < 2 ? `updated ${ago(since)}` : `${days} days old`;
  const probes = Date.parse(S.probesFrom) ? ` from ${new Date(S.probesFrom).toLocaleDateString([], { month: 'long', day: 'numeric', timeZone: 'UTC' })}` : '';
  return `Orbits from CelesTrak, ${age}${days > 6 ? '. Low satellites will be out of place' : ''}. Probe positions from NASA/JPL Horizons${probes}. Map from Natural Earth.`;
}
/** Clear whatever is open on top of a view or a list. */
function closeAll() { stopFollowing(); S.sel = S.from = null; S.all = S.allStars = S.allFigures = S.allSpots = false; S.choosing = false; S.locating = S.finding = null; S.held = false; }
function goTo(p) { S.touched = -1e9; S.cam.lon = p.lon; S.cam.lat = Math.max(-60, Math.min(60, p.lat)); }

const TOPICAL = ['globe', 'sky'];                                              // the kind and the filters carry over between these
const MOVE = 'Drag or use the arrow keys to move it.', SPIN = 'Drag or use the arrow keys to turn and tilt it.', ZOOM = 'Plus and minus zoom.', ON = 'Zooming past the end opens the next view.', LAST = 'Zooming all the way in opens the stars.', LISTED = 'Everything in it can also be reached from the panel.';
const LABELS = { globe: `The globe, with satellites around it. ${MOVE} ${ZOOM} ${LISTED}`, sky: `The sky above you. ${MOVE} ${ZOOM} ${LISTED}`, ride: `The view from a satellite. Drag or use the arrow keys to look around. ${ZOOM} ${LISTED}`, balloons: `A map of weather balloons. ${MOVE} ${ZOOM} ${LISTED}`, stand: `Drag or use the arrow keys to look around. ${ZOOM} ${LISTED}`, solar: `The solar system. ${SPIN} ${ZOOM} ${LISTED}`, stars: `The Sun among the stars. ${SPIN} ${ZOOM} ${LISTED}`, galaxies: `Our galaxy and its neighbors. ${SPIN} ${ZOOM} ${LISTED}` };
/** Open a view. `zoomed` means someone got here by zooming, so nothing on the page may jump: the reader stays where they are. */
function setView(name, focus = true, zoomed = false) {
  if (name === 'balloons' && !S.feeds.balloons) name = 'globe'; if (name === 'stand' && !S.stood) S.stood = spotOf('Io') || spotOf('Moon');
  if (S.auto) { S.auto = false; S.playing = S.resume = false; S.offset = 0; }     // time that the sky of another world started by itself ends with it
  const far = name === 'solar', map = name === 'balloons', still = timeless(name), r = $('slide'), from = S.opened ? S.view : null, way = scale.way(from, name), mapped = way && !faraway(from) && from !== 'sky' && !faraway(name) && !S.calm;
  if (way) keepPicture(way); closeAll(); stopPointing(); if (!TOPICAL.includes(name) && !map) { S.topic = null; S.filter.who = ''; }   // the kind survives a look at the balloons on the way
  S.view = name; if (route.GROUPS[name]) S.group = route.groupIn(name, S.group); S.turned = S.level = false; S.hold = S.calm; S.still ||= S.calm; S.over = null; canvas.setAttribute('aria-label', label()); S.stopped = null;
  const span = far ? 525600 : name === 'stand' ? Math.round(Math.min(525600, Math.max(1440, land.cycle(S, S.stood.world) * 2160))) : 720, timed = !map && !still && name !== 'ride', going = S.playing || S.resume;   // time that is playing carries on in the next view, and waits through the ones that have no time to play
  if (!timed || !zoomed && !going || Math.abs(S.offset) > span) S.offset = 0; S.playing = timed && going; S.resume = !timed && going;
  if (name === 'stand' && !going) { S.auto = true; S.playing = !S.still && !S.calm && !S.resting; }            // a sky like this is worth watching, and nothing in it moves fast enough to see
  for (const b of document.querySelectorAll('nav button')) b.setAttribute('aria-pressed', b.dataset.view === (name === 'stand' ? 'ride' : name));
  r.min = -span; r.max = span; r.step = far ? 1440 : Math.max(1, Math.round(span / 720)); r.value = S.offset; r.setAttribute('aria-label', far ? 'Move time, one year either way' : name === 'stand' ? 'Move time' : 'Move time, 12 hours either way');
  $('time').hidden = map; $('place').hidden = name === 'stand'; $('time').classList.toggle('timeless', still); $('clock').hidden = $('slide').hidden = still; $('point').hidden = name !== 'sky' || !S.canPoint; measure(); scale.arrive(S, from, FAR[name]?.near() ?? rest(), zoomed);
  const home = { lon: S.place.lon, lat: Math.max(-60, Math.min(60, S.place.lat)) - (name === 'globe' ? 12 * Math.sign(S.place.lat) : 0) }; S.fly = mapped ? home : null; if (!mapped) Object.assign(S.cam, home); S.touched = -1e9;
  if (map) getBalloons(focus ? 0 : 1200); if (far) { needBelt(); needJourneys(); }
  if (name === 'stand') { S.eye = sky.facing(land.skyFrom(S, S.stood, time())); S.seen.add(S.stood.world.name); }
  if (name === 'ride') board(S.ride || S.sats.find(s => s.id === 25544) || S.sats[0]);
  tick(); show(focus); mark(zoomed && S.zoomed); S.zoomed = zoomed; if (zoomed) { panel.scrollTop = 0; say(scale.announce(name, panel.querySelector('h2')?.textContent || '')); }
}
/** Keep the last picture for a moment, so that it can grow or shrink away as the next view comes in. */
function keepPicture(way) {
  if (S.calm || !canvas.width) return; const c = S.last?.c || document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height; c.getContext('2d').drawImage(canvas, 0, 0); S.last = { c, way, at: performance.now() };
}
const FADE = 550;
function fadeOut(now) {
  const f = S.last; if (!f?.at) return; const t = Math.max(0, (now - f.at) / FADE); if (t >= 1) { f.at = 0; return; }
  const { g } = v, k = f.way > 0 ? 1 + t * .9 : 1 - t * .45, w = v.W * k, h = v.H * k; g.globalAlpha = (1 - t) ** 1.5; g.drawImage(f.c, (v.W - w) / 2, (v.H - h) / 2, w, h); g.globalAlpha = 1;
}
/** The address follows what is open. `swap` replaces the last step instead of adding one, for stepping through a list. */
function mark(swap = false) {
  if (S.returning) return; S.zoomed = false; const to = route.write(S), balloon = S.view === 'balloons' && S.sel?.id || null;
  const placing = !!history.state?.choosing;                                  // whatever opens from the place panel takes over its step
  if (placing || to !== location.hash || balloon !== (history.state?.balloon ?? null)) history[swap || placing ? 'replaceState' : 'pushState']({ balloon }, '', to || location.pathname + location.search);
}
/** Open what the address says: on arrival, and when someone uses the browser's Back or Forward.
    A satellite from the full list may take a while to load. The view opens first, and anything the person does in the meantime wins. */
async function returnTo(hash, focus = true) {
  S.zoomed = false; const r = route.read(hash); if (r.view === 'balloons' && !S.feeds.balloons) { r.view = 'globe'; history.replaceState(null, '', location.pathname + location.search); }
  const balloon = r.view === 'balloons' && history.state?.balloon, own = S.returning = {}, known = id => id === null || !!find(S, `sat ${id}`), one = r.kind === 'sat' ? r.id : null;
  const open = view => { if (view !== S.view || !S.opened) setView(view, false); else closeAll(); S.opened = true; };
  try {
    if (known(r.ride)) { if (r.ride !== null && S.ride?.id !== r.ride) { S.ride = find(S, `sat ${r.ride}`); S.opened = false; } if (r.view === 'stand') { const at = spotOf(r.stand); if (!at) r.view = 'solar'; else { if (S.stood?.world !== at.world || S.stood.name !== at.name) S.opened = false; S.stood = at; } } open(r.view); } else if (!S.opened) open('globe');
    if (TOPICAL.includes(r.view) && r.topic !== S.topic) setTopic(r.topic); if (route.GROUPS[r.view]) S.group = r.group;
    S.row = []; S.at = -1; S.wanted = balloon; moveBodies(S, time());
    if (!known(one) || !known(r.ride)) {
      show(focus); await needCrowd(); if (S.returning !== own) return;
      if (r.ride !== null && known(r.ride)) { S.ride = find(S, `sat ${r.ride}`); setView('ride', false); }
    }
    const item = balloon ? find(S, `balloon ${balloon}`) : r.kind && find(S, `${r.kind} ${r.id}`);
    if (item) { S.wanted = null; select(item); } else { settle(); show(focus); }
  } finally { if (S.returning === own) S.returning = null; }
}
addEventListener('popstate', () => {
  if (S.leaving) { const done = S.leaving; S.leaving = null; done(); } else if (S.choosing && !history.state?.choosing) stopChoosing(); else if (S.opened) returnTo(location.hash);
});
/** Choosing a place has its own step, so that the browser's Back closes it and nothing else. */
function stopChoosing() { S.choosing = false; S.locating = S.finding = null; S.all = false; show(true); }
/** Take that step back again before the new place opens. */
const leaveChoosing = () => new Promise(done => { if (!history.state?.choosing) { done(); return; } S.leaving = done; history.back(); });
for (const act of ['pointerdown', 'keydown', 'click', 'wheel']) document.addEventListener(act, () => { S.returning = S.wanted = null; }, { capture: true, passive: true });
/** Do something without adding a step to the browser's history. */
function quietly(f) { const was = S.returning; S.returning = {}; f(); S.returning = was; }

/** How far out the globe sits when nothing is chosen. Once the list is narrowed, it moves to fit what is left. */
function rest() {
  const usual = S.topic ? TOPICS[S.topic].zoom : WIDE; if (S.view !== 'globe' || !narrowed(S.filter)) return usual;
  const far = chosen(S, time()).reduce((a, s) => Math.max(a, s.a), 0); return far ? Math.min(.8, Math.max(.12, .8 * 6378 / far)) : usual;
}
const fit = s => Math.min(.8, Math.max(.12, .8 * 6378 / s.a));                // a zoom that shows the whole orbit
/** Send the camera to what is chosen, or back to where it rests. Balloons stay where the map is. */
function settle() {
  S.held = false; if (S.sel && S.view !== 'balloons') S.fly = null; if (S.view === 'globe') S.zoomTo = S.sel ? fit(S.sel) : rest(); if (faraway(S.view)) S.sun.to = FAR[S.view].near(S.sel); if (S.sel?.spot || S.visiting) S.turned = false;
}
/** Choose a thing. The same for everything there is: open a view that can show it, find its place in the list, show its card, and turn the camera to it. */
function select(item, stepping = false, lined = false) {
  if (!item) return; split.need('panel'); if (!fits(S.view, item) || S.view === 'stand' && !land.company(S, S.stood.world).includes(item)) quietly(() => setView(homeOf(item), false));
  const from = S.sel, key = keyOf(item), world = item.spot && find(S, `body ${item.world}`); stopFollowing(); S.choosing = false; S.over = null; if (!stepping && !(from && S.lined && lined)) S.lined = lined && !from;
  if (world) { S.group = groupOf(world); S.row = S.spots.filter(x => x.world === item.world).map(keyOf); }    // the arrows go through the places on the same world
  else if (!S.row.includes(key) && (!from || from.spot)) { S.sel = null; if (S.view === 'solar') S.group = groupOf(item); if (S.view === 'stars' && item.in && !item.in.includes(S.group)) S.group = item.in[0]; render(S, time()); }     // opened from the picture or a link, so work out the list it sits in
  if (S.row.includes(key)) S.at = S.row.indexOf(key); else if (!from) S.at = -1;
  if (!stepping) S.from = from && from !== item && typeOf(from) === typeOf(item) ? from : null;
  S.seen.add(item.id ?? item.name); S.sel = item; S.next = next(S, item, time(), typeOf(item) === 'sat' && TOPICAL.includes(S.view) && (S.topic || narrowed(S.filter)) ? chosen(S, time()) : []); settle();
  if (!stepping) { show(true); mark(); return; }
  show(); panel.scrollTop = 0; const h2 = panel.querySelector('h2'), y = h2?.getBoundingClientRect().top; if (y < 52) scrollBy(0, y - 60); say(h2?.textContent || ''); mark(true);   // on a phone the bar with the arrows stays put, and the new name must not hide behind it
}
/** To the one before or after in the list. The button keeps its place, so it can be pressed again and again. */
function step(by) {
  const n = S.row.length, on = S.row.indexOf(keyOf(S.sel)), i = on < 0 ? S.at - (by < 0 ? -1 : 0) : on; if (i < 0 || !n) return;
  select(find(S, S.row[(i + by + n) % n]), true);
}
/** Out of a card and back to its list, at the line it came from. One opened from the picture has no line to go back to, so the page stays where it is. */
function goBack() {
  if (S.choosing) { if (history.state?.choosing) history.back(); else stopChoosing(); return; }
  const was = keyOf(S.sel), line = () => [...panel.querySelectorAll('[data-go]')].find(b => b.dataset.go === was); stopFollowing();
  if (S.sel?.spot) { const world = find(S, `body ${S.sel.world}`); S.sel = null; S.allSpots = true; select(world); line()?.focus({ preventScroll: true }); line()?.scrollIntoView({ block: 'nearest' }); return; }      // a place goes back to its world
  S.sel = S.from = null; settle();
  show(true); mark(); if (!line() && S.lined && S.row.includes(was)) { S.all = S.allStars = S.allFigures = true; show(true); } line()?.focus({ preventScroll: true }); if (S.lined) line()?.scrollIntoView({ block: 'nearest' });
}
async function setTopic(k) {
  bringBack();
  const own = S.sel ? null : document.activeElement?.closest?.('.kinds button'), y = own?.getBoundingClientRect().top;
  closeAll(); S.topic = k || null; S.filter.who = ''; S.zoomTo = rest(); if (k) { S.fly = null; goTo(S.place); } if (k && 'gpw'.includes(k)) S.cam.lat = Math.max(-35, Math.min(35, S.place.lat));
  if (k === 'a') S.crowdFailed = false;
  if (own) {                                                                 // a button in the row of kinds stays under the finger, so the next one is as easy
    show(); mark(); const same = panel.querySelector('.kinds [aria-pressed=true]'); same.focus({ preventScroll: true });
    const by = same.getBoundingClientRect().top - y; panel.scrollTop += by; if (getComputedStyle(panel).overflowY === 'visible') scrollBy(0, by);
    say(`${k ? TOPICS[k].title : 'A mix'}. ${$('count')?.textContent || ''}`);
  } else { show(true); mark(); }
  if (k === 'a') { await needCrowd(); if (S.topic === 'a') { show(); say(S.crowdFailed ? 'The full list did not load.' : 'Every satellite is showing.'); } }
}
/** Someone who chooses among satellites wants to see them, so bring them back if they are switched off in Sky. */
function bringBack() { if (S.view === 'sky' && S.dome.hidden.has('s')) flip(S.dome, 's'); }
function sifted() { bringBack(); S.all = false; S.picked = null; if (!S.sel) S.zoomTo = rest(); if (!S.sel) { show(); say($('count')?.textContent || ''); } }

// ── Standing on another world ──
/** A place to stand, by the name of a world or of a place on one. Nothing if there is no sky to see there. */
function spotOf(name) {
  const x = find(S, `spot ${name}`) || find(S, `body ${name}`); if (!x || !clear(S, x)) return null;
  return x.spot ? { world: find(S, `body ${x.world}`), name: x.name, lat: x.lat, lon: x.lon } : { world: x, ...land.usual(S, x) };
}

// ── Riding along ──
function board(s) {
  S.ride = s; S.seen.add(s.id); S.sel = S.from = null; S.all = false; S.held = false; S.eye = { ...ride.opening(ride.seat(s, time())), zoom: 1 }; S.looked = 0; lookAround(); S.near = S.around.near;
  needCrowd().then(() => { if (S.view === 'ride' && S.ride === s) { lookAround(); S.near = S.around.near; show(); } });
}
/** Who is near. Looks through the whole list, so it is done about once a second and not for every frame. */
function lookAround() { S.around = ride.around(ride.company(S, S.show), S.ride, time()); }
/** The list of neighbors keeps its order while someone is using it, so that nothing moves under a finger. */
const touching = () => performance.now() - S.handled < 8000, handling = () => touching() || !!document.activeElement?.closest?.('#panel li');
for (const [on, what] of [[panel, 'pointermove'], [panel, 'pointerdown'], [panel, 'scroll'], [window, 'scroll']]) on.addEventListener(what, () => { S.handled = performance.now(); }, { passive: true });
const needCrowd = () => S.crowdJob ||= loadCrowd().then(c => { S.crowd = [...S.sats, ...c]; S.crowdFailed = false; }).catch(() => { S.crowdJob = null; S.crowdFailed = true; });

const needJourneys = () => S.journeyJob ||= loadJourneys().then(j => { S.journeys = j; show(); }).catch(() => { S.journeyJob = null; });
/** What the picture is, for people who cannot see it. */
function label() {
  if (S.view === 'stand') return `The sky from ${spotName(S.stood)}. ${LABELS.stand}`;
  if (S.sel?.spot) return `${S.sel.world === 'Moon' ? 'The Moon' : S.sel.world} close up, turned to ${S.sel.name}. Drag or use the arrow keys to turn it. ${ZOOM} ${LISTED} Zooming out past the end leads back to the solar system.`;
  return S.view === 'ride' ? LABELS.ride : `${LABELS[S.view]} ${S.view === 'galaxies' ? LAST : ON}`;
}
/** The list of pictures of planets, moons and galaxies. Only the addresses: the pictures wait for a yes. */
const needGallery = () => { S.galleryFailed = false; return S.galleryJob ||= loadGallery().then(g => { S.gallery = g; }).catch(() => { S.galleryJob = null; S.galleryFailed = true; }); };
const needBelt = () => S.beltJob ||= loadBelt().then(b => { S.belt = b; }).catch(() => { S.beltJob = null; });

// ── Balloons ──
async function getBalloons(wait = 0) {
  const pl = S.place, own = S.ask = {}; S.balloons = null; let got;
  for (let left = wait; left > 0 && S.ask === own; left = S.view === 'balloons' ? S.zoomedAt + wait - performance.now() : 0) await new Promise(r => setTimeout(r, left));   // someone may still be moving through the list of cities, or zooming past on the way to another view
  if (S.ask !== own || S.view !== 'balloons') return;
  try { got = await S.air.load(pl); }
  catch ({ why = 'silent', until }) {                                        // no live balloons, so show the saved ones and say why
    try { const x = await loadSample(); got = { ...x, sample: true }; } catch { got = { failed: true, balloons: [] }; }
    Object.assign(got, { why, until });
  }
  if (S.ask !== own) return; S.balloons = got;
  if (S.view !== 'balloons') return;
  const wanted = S.wanted && find(S, `balloon ${S.wanted}`); S.wanted = null; if (wanted && !S.sel) { quietly(() => select(wanted)); return; }   // the browser's Back led to this one
  if (got.sample && !got.balloons.some(b => Math.abs(b.lon - pl.lon) < 25 && Math.abs(b.lat - pl.lat) < 15)) { S.fly = null; S.cam.lat = 38; S.cam.lon = -85; }
  show(); if (document.activeElement !== panel.querySelector('h2')) say(panel.querySelector('h2')?.textContent || '');
}
function stopFollowing() { S.stop?.(); S.stop = null; S.following = false; S.landing = null; S.feed = null; }
function followToggle() {
  if (S.following) { stopFollowing(); show(); return; }
  S.following = true; S.feed = null;
  S.stop = S.air.follow(S.sel.id, b => { const i = S.balloons.balloons.findIndex(x => x.id === b.id); if (i >= 0) S.balloons.balloons[i] = b; if (S.sel?.id === b.id) S.sel = b; },
    l => { S.landing = l; }, s => { S.feed = s; if (s !== 'live') { S.stop?.(); S.stop = null; S.following = false; } show(); say({ live: 'Listening.', closed: 'The live feed stopped.', refused: 'The live feed stopped.' }[s] || ''); });
  show();
}
document.addEventListener('visibilitychange', () => { if (document.hidden && S.following) stopFollowing(); });

// ── Place ──
function setPlace(pl, remember = true) {
  if (S.shots) S.shots = { ...S.shots, area: false };                          // a yes to showing one area is not a yes to showing another
  S.place = pl; setZone(pl.zone); if (remember) place.save(store, pl);
  $('place').innerHTML = `${pl.mine ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 4 3.500 11l7 2.500L13 20.500Z"/></svg>' : ''}Above <b>${esc(pl.name)}</b>`;
  $('place').setAttribute('aria-label', pl.mine ? 'Above you, using your location. Change place' : `Above ${pl.name}. Change place`);
}
async function locate() {
  if ($('town')) $('town').value = '';
  const own = S.finding = {}; S.locating = 'asking'; show(); say('Asking your device.');
  try { const pl = await place.ask(S.places); if (S.finding !== own) return; await leaveChoosing(); setPlace(pl); setView(S.view); }
  catch (e) { if (S.finding !== own) return; S.locating = e.code === 1 ? 'refused' : 'failed'; show(); say(S.locating === 'refused' ? 'Your browser said no.' : 'Your device could not tell.'); }
}
$('place').addEventListener('click', () => { split.need('panel'); if (S.choosing) { goBack(); return; } stopFollowing(); S.choosing = true; S.all = false; if (!history.state?.choosing) history.pushState({ ...history.state, choosing: true }, '', location.href); show(true); });

// ── Point my phone ──
const HINTS = { asking: 'Asking your phone.', flat: 'Hold your phone flat for a moment, so the compass can find north.', unsure: 'The compass is unsure. Tilt and turn your phone in a figure eight.', none: 'This device did not give a compass reading.', refused: 'Your phone said no. Closing this page and opening it again may let you choose again.', low: 'Now raise it, with its back to the sky.' };
function stopPointing(why = '') { S.unhear?.(); S.unhear = null; S.listening = null; S.aim = null; S.pointing = why; $('point').textContent = 'Point my phone'; delete $('point').dataset.on; caption(); clearTimeout(S.hush); if (why) S.hush = setTimeout(() => { if (S.pointing === why) { S.pointing = ''; caption(); } }, 12e3); }
async function startPointing() {
  const own = S.listening = {}; toNow(); S.pointing = 'asking'; $('point').textContent = 'Stop pointing'; $('point').dataset.on = ''; say(HINTS.asking);
  try {
    const stop = await compass.listen(declination(S.place.lat, S.place.lon, 2027 + time() / 365.25), r => {
      if (S.listening !== own) return; const was = S.pointing; S.pointing = !r.ready ? 'flat' : !r.sure ? 'unsure' : r.el < (was === 'on' ? -6 : 0) ? 'low' : 'on';
      if (r.ready) { S.aim = r; S.face = r.az; } if (S.pointing !== was && HINTS[S.pointing]) say(HINTS[S.pointing]);
    }, () => { if (S.listening === own) { stopPointing('none'); say(HINTS.none); } });
    if (S.listening !== own) stop(); else S.unhear = stop;
  } catch { if (S.listening === own) { stopPointing('refused'); say(HINTS.refused); } }
}
/** The line in place of the time slider: what to do, or what the phone points at. */
function caption() {
  const near = S.aim?.el > 0 && v.marks.filter(m => 'el' in m).map(m => ({ m, far: compass.apart(m, S.aim) * (m.small ? 2 : 1) })).sort((a, b) => a.far - b.far)[0], hit = near && near.far < 12 ? near.m.item : null;
  const text = HINTS[S.pointing] || (hit ? `That is ${hit.name === 'Moon' || hit.name === 'Sun' ? 'the ' : ''}${nameOf(hit)}` : S.aim ? 'Nothing named just there' : ''), box = $('aim');
  if (box.textContent !== text) box.textContent = text; box.hidden = S.view !== 'sky' || !text; box.disabled = !hit;
  if (S.target !== hit) { S.target = hit; S.since = performance.now(); S.told = false; } if (hit && !S.told && performance.now() - S.since > 1200) { S.told = true; say(text); }
}
$('point').addEventListener('click', () => S.listening ? stopPointing() : startPointing());
$('aim').addEventListener('click', () => { if (S.target) select(S.target); });

/** The device says they have moved since last time. Bring the view along without interrupting. */
function moveTo(pl) { setPlace(pl); if (!S.sel && !S.choosing) { goTo(pl); if (S.view === 'balloons') getBalloons(); } show(); }

const ACTIONS = {
  back: goBack, step: by => step(+by), locate, surprise: () => { if (S.view === 'sky') quietly(() => setView('globe', false)); select(surprise(S)); }, follow: followToggle,
  up: () => { S.filter.up = !S.filter.up; sifted(); }, clear: () => { S.filter = noFilter(); sifted(); panel.querySelector('.sift button')?.focus(); },
  show: k => { S.show = k; S.all = false; lookAround(); S.near = S.around.near; show(); say(`${S.near.length} nearest, ${ride.SHOWS[k].toLowerCase()}`); }, ride: id => { split.need('picture'); S.ride = id === 'any' ? surprise(S) : find(S, `sat ${id}`); if (S.view === 'ride') { board(S.ride); tick(); show(true); mark(); } else setView('ride'); },
  stand: name => {
    const others = S.bodies.filter(b => clear(S, b) && b !== S.stood?.world), fresh = others.filter(b => !S.seen.has(b.name)), from = fresh.length ? fresh : others; if (name === 'any') name = from[Math.floor(Math.random() * from.length)].name;
    const at = spotOf(name); if (!at) return; split.need('picture'); S.stood = at; setView('stand');
  },
  leave: () => { const { world, name } = S.stood; quietly(() => setView('solar', false)); select(find(S, name ? `spot ${name}` : `body ${world.name}`)); },
  wait: what => {
    const [at, ...who] = what.split(' '), t = Math.max(+at, time()); S.playing = false; S.offset = (t - toDays(Date.now())) * 1440; stretch(); S.sel = null; S.held = true; S.eye = sky.facing(land.skyFrom(S, S.stood, t), who.join(' ')); tick(); show(); say($('clock').textContent); if (canvas.getBoundingClientRect().top < 0) canvas.scrollIntoView({ block: 'start' }); },
  all: which => { const rows = () => [...panel.querySelectorAll('li button')], had = rows().map(b => b.dataset.go); S[which || 'all'] = true; if ($('towns')) $('towns').innerHTML = towns(S, $('town').value); else show(); rows().find((b, i) => b.dataset.go !== had[i])?.focus(); },
  where: () => $('place').click(),
  place: async name => { await leaveChoosing(); setPlace(place.fromCity(S.places.find(p => p.name === name))); setView(S.view); },
  type: k => { const on = flip(S.dome, k); show(); mark(); say(`${TYPES[k]} ${on ? 'showing' : 'hidden'}.`); },
  night: () => { S.dome.night = !S.dome.night; if (S.dome.night) S.dome.hidden.delete('t'); show(); mark(); say(S.dome.night ? 'The daylight is off, and the stars are showing.' : 'The daylight is back.'); },
  paths: () => { S.dome.paths = !S.dome.paths; show(); mark(); say(S.dome.paths ? 'Paths showing.' : 'Paths hidden.'); },
  layer: k => {
    S.layer = S.layer === k ? null : k; makeRoom(S.dome, S.layer === 'c'); S.allFigures = false; if (S.layer) split.need('picture'); show(); mark(); say(S.layer ? LAYERS[k].text : 'Nothing extra is drawn.');
    const r = canvas.getBoundingClientRect(); if (S.layer && r.bottom - Math.max(0, r.top) < r.height * .7) canvas.scrollIntoView({ block: 'start', behavior: S.calm ? 'auto' : 'smooth' });      // on a phone, bring back the picture that just changed
  },
  pictures: async go => {
    if (go === 'see') S.lost.clear(); S.shots = pictures.press(store, S.sel, go, S.shots); const x = S.sel, turned = /^(more|day)/.test(go), list = S.shots.at === 'open' && !x.id && !x.picture && !S.gallery && needGallery(); show();
    const to = () => go === 'area' && $('area') || turned && panel.querySelector(`[data-go="pictures ${go}"]`) || $('shots')?.querySelector('[tabindex]') || $('shots')?.querySelector('button'); to()?.focus({ preventScroll: go !== 'off' }); if (go === 'see') $('shots')?.scrollIntoView({ block: 'nearest' }); if (go === 'area') $('area')?.scrollIntoView({ block: 'nearest' });
    if (turned) say(go === 'more' ? 'Other images are showing.' : 'The map has changed.'); if (go === 'area') say('Your area is showing.');
    if (list) { await list; if (S.sel === x) { show(); say(S.galleryFailed ? 'The list of images did not load.' : 'The images are here.'); } }
  },
  topic: setTopic, view: name => setView(name),
  group: k => { S.group = k; S.all = false; show(); mark(); say(panel.querySelector('[data-go^=group][aria-pressed=true]')?.textContent || ''); },
  later: key => { const b = find(S, key), at = evening(S, b, time()).found; if (!at) return; split.need('picture'); quietly(() => setView('sky')); S.playing = false; S.offset = $('slide').value = Math.ceil((at.t - toDays(Date.now())) * 1440) + 1; select(b); S.face = b.az; tick(); },
  pass: t => { S.stopped = null; S.offset = $('slide').value = (t - toDays(Date.now())) * 1440; S.sel = null; S.held = true; Object.assign(S.eye, ride.opening(ride.seat(S.ride, +t))); lookAround(); S.near = S.around.near; S.all = false; split.need('picture'); tick(); show(); say($('clock').textContent); if (canvas.getBoundingClientRect().top < 0) canvas.scrollIntoView({ block: 'start' }); },
  face: key => { split.need('picture'); quietly(() => setView('sky')); select(find(S, key)); S.face = S.sel.az; tick(); },
};
panel.addEventListener('click', e => { const go = e.target.closest('[data-go]')?.dataset.go; if (!go) return; const [kind, ...rest] = go.split(' '); if (ACTIONS[kind]) ACTIONS[kind](rest.join(' ')); else select(find(S, go), false, !!e.target.closest('li')); });   // what is not an action is a thing to open
panel.addEventListener('error', e => { if (!e.target.closest?.('.shots')) return; S.lost.add(e.target.getAttribute('src')); e.target.outerHTML = pictures.LOST; }, true);   // a picture that did not come
panel.addEventListener('keydown', e => { const hits = e.key === 'Enter' && { find: 'found', town: 'towns' }[e.target.id]; if (hits) $(hits).querySelector('li button')?.click(); });   // Enter opens the first one found
panel.addEventListener('change', e => { const k = e.target.dataset.filter; if (k) { S.filter[k] = e.target.value; sifted(); } });
panel.addEventListener('input', async e => {
  if (e.target.id === 'town') { $('towns').innerHTML = towns(S, e.target.value); const n = $('towns').querySelectorAll('li').length; say(n ? `${n} ${n > 1 ? 'cities' : 'city'} listed` : 'No city found'); return; }
  if (e.target.id !== 'find') return;
  const typed = () => $('find')?.value.trim().toLowerCase() ?? '', q = typed(); if (q.length < 2) { $('found').innerHTML = ''; return; }
  const list = done => {
    const all = search(S, q), hit = all.slice(0, 8), more = all.length > 8 ? `Showing 8 of ${num(all.length)}. Type more of the name to narrow it.` : '';
    $('found').innerHTML = (hit.length ? `<ul>${hit.map(x => `<li><button data-go="${esc(keyOf(x))}">${esc(nameOf(x))}<span>${sort(x)}</span></button></li>`).join('')}</ul>${more && `<p class="soft">${more}</p>`}` : `<p class="soft">${!done ? 'Looking through every satellite.' : S.crowdFailed ? 'Not among the best known, and the full list did not load.' : 'Nothing here has that name.'}</p>`);
    if (done) say(more || (hit.length ? `${hit.length} found` : 'None found'));
  };
  if (!S.crowd) list(false); await needCrowd(); if (typed() === q) list(true);
});

// ── Time ──
function tick() {
  const d = time(), far = S.view === 'solar', full = { dateStyle: 'short', timeStyle: 'short' }, away = inZone(d, full) !== toDate(d).toLocaleString([], full);
  const text = S.view === 'stand' ? inZone(d, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : far ? inZone(d, { month: 'short', day: 'numeric', year: 'numeric' }) : `${inZone(d, { weekday: 'short' })} ${clock(d)}${away ? ` in ${S.place.name}` : ''}${S.view === 'sky' ? `, facing ${dir(S.face)}` : ''}`;
  if ($('clock').textContent !== text) { $('clock').textContent = text; $('slide').setAttribute('aria-valuetext', S.offset ? text : `Now, ${text}`); }
  $('now').hidden = !S.offset; $('time').classList.toggle('moved', !!S.offset);
  const riding = S.view === 'ride', moving = riding ? !S.hold : S.playing || motion.drifts(S), does = riding ? S.hold ? 'Carry on' : 'Hold still' : S.playing ? 'Pause time' : moving ? 'Stop the picture turning' : timeless(S.view) ? 'Let the picture turn' : 'Play time forward';
  if ($('play').title !== does) { $('play').dataset.moving = moving; $('play').title = does; $('play').setAttribute('aria-label', does); }
}
function toNow() { S.offset = 0; S.stopped = null; S.playing = false; stretch(); tick(); show(); }
/** In the sky of another world time can run on for as long as someone watches, so the slider moves along with it. */
function stretch() { const r = $('slide'), span = (r.max - r.min) / 2; if (S.view === 'stand' && span > 0) { const k = Math.round(S.offset / (span * 2)) * span * 2; r.min = k - span; r.max = k + span; } r.value = S.offset; }
$('slide').addEventListener('input', e => { S.playing = false; S.stopped = null; S.offset = +e.target.value; tick(); if (!S.due) S.due = requestAnimationFrame(() => { S.due = 0; show(); }); });
$('now').addEventListener('click', () => { toNow(); $('slide').focus(); });
$('play').addEventListener('click', () => {
  S.resume = false; if (S.view === 'ride') { S.hold = !S.hold; tick(); show(); return; }
  if (timeless(S.view) && !motion.drifts(S)) { S.still = false; S.touched = -1e9; if (!S.calm) store.set('asteria still', null); }
  else if (S.view === 'stand') { S.playing = !S.playing; S.resting = !S.playing; }
  else if (S.playing) { S.playing = false; if (motion.drifts({ ...S, still: false })) S.still = true; if (S.paused) store.set('asteria still', 'yes'); }   // still for now, but not for next time, and only if this view turns by itself
  else if (motion.drifts(S)) { S.still = true; store.set('asteria still', 'yes'); }
  else { S.paused = store.get('asteria still') === 'yes'; S.playing = true; S.touched = -1e9; if (!S.calm && motion.drifts({ ...S, still: false })) { S.still = false; store.set('asteria still', null); } }
  tick();
});
less.addEventListener('change', () => { S.calm = less.matches; S.still = S.calm || store.get('asteria still') === 'yes'; S.hold = S.calm; tick(); });
document.querySelector('nav').addEventListener('click', e => { const to = e.target.closest('[data-view]')?.dataset.view; if (to) setView(to); });
for (const [id, k] of [['in', 1.7], ['out', 1 / 1.7]]) $(id).addEventListener('click', () => zoom(k, true));
$('logo').addEventListener('click', () => $('about').showModal());
$('about').addEventListener('click', e => { if (e.target === $('about') || e.target.closest('[data-close]')) $('about').close(); });

// ── Touch, mouse and keys ──
const fingers = new Map(); let moved = 0, pinch = 0, pinched = false, tapped = 'mouse';   // pinched: this touch became a zoom, so it is not a drag as well
const touch = () => { S.touched = performance.now(); };
const between = (lo, x, hi) => Math.max(lo, Math.min(hi, x));
function zoom(k, firm = false) { S.zoomedAt = performance.now(); const on = scale.push(S, k, performance.now(), firm); if (on) setView(on, false, true); }
/** The zoom buttons say where they lead, once this view has no more to give. */
function gauge() {
  if ($('straight').hidden === !!S.turned) $('straight').hidden = !S.turned;
  for (const [id, closer] of [['in', true], ['out', false]]) { const { text, off } = scale.button(S, closer), b = $(id); if (b.title !== text) { b.title = text; b.setAttribute('aria-label', text); } if (b.getAttribute('aria-disabled') !== String(off)) b.setAttribute('aria-disabled', off); }
}
/** Undo the turning, in whatever view this is. */
$('straight').addEventListener('click', () => { S.turned = false; S.level = !(looking(S) && S.sel); S.held = false; if (S.view === 'globe' && !S.sel) goTo(S.place); canvas.focus({ preventScroll: true }); });
function pan(x, y) {
  touch(); S.held = S.turned = true; S.fly = S.level = null;
  if (S.view === 'sky') { if (!S.listening) S.face = (S.face - x * .35 + 720) % 360; }
  else if (S.view === 'ride') { const k = 60 / Math.min(v.W, v.H) / S.eye.zoom * 1.6; S.eye.yaw = (S.eye.yaw - x * k + 540) % 360 - 180; S.eye.pitch = between(-89, S.eye.pitch + y * k, ride.highest(ride.seat(S.ride, time()))); }
  else if (S.view === 'stand') { const k = 96 / Math.min(v.W, v.H) / S.eye.zoom; S.eye.yaw = (S.eye.yaw - x * k + 540) % 360 - 180; S.eye.pitch = between(sky.LOW, S.eye.pitch + y * k, sky.HIGH); }
  else if (S.sel?.spot) drag(S, x, y);
  else if (faraway(S.view)) { S.sun.yaw += x * .006; S.sun.tilt = between(-90, S.sun.tilt + y * .3, 90); }
  else { const R = Math.max(.8, Math.min(v.W, v.H - v.foot - v.head) / 2 * S.cam.zoom * RAD); S.cam.lon -= x / R / Math.max(.3, Math.cos(S.cam.lat * RAD)); S.cam.lat = between(-80, S.cam.lat + y / R, 80); }
  tick();
}
canvas.addEventListener('pointerdown', e => { if (e.button > 0) return; S.gripped = true; tapped = e.pointerType; canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size === 1) { moved = 0; pinched = false; } else pinched = true; pinch = 0; });
canvas.addEventListener('pointermove', e => {
  const p = fingers.get(e.pointerId); if (!p) { if (e.pointerType === 'mouse') { const r = canvas.getBoundingClientRect(); S.over = pick(v.marks, e.clientX - r.left, e.clientY - r.top, 10); canvas.style.cursor = S.over ? 'pointer' : ''; } return; } const x = e.clientX - p[0], y = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; moved += Math.abs(x) + Math.abs(y);
  if (fingers.size === 2) { const [a, b] = [...fingers.values()], k = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(k / pinch); pinch = k; } else if (moved > 5 && !pinched) pan(x, y);
});
function letGo(e) { if (!fingers.delete(e.pointerId)) return; pinch = 0; S.gripped = fingers.size > 0; if (moved > 5 && !pinched) touch(); }
for (const end of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(end, letGo);
canvas.addEventListener('contextmenu', () => { fingers.clear(); S.gripped = false; });   // a menu can swallow the moment of letting go
/** Choosing waits for the click. On a phone the page may scroll when a card opens, and a click still on its way would press whatever had moved under the finger. */
canvas.addEventListener('click', e => {
  if (moved > 5 || pinched) return;
  const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, best = pick(v.marks, x, y, tapped === 'mouse' ? 10 : 22);
  if (best) select(best); else if (S.choosing || S.sel && !(S.sel.spot && onBall(S, x, y))) goBack();
});
canvas.addEventListener('pointerleave', () => { S.over = null; });
canvas.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(-e.deltaY * (e.deltaMode ? 20 : e.ctrlKey ? 6 : 1) * .0015)); }, { passive: false });
canvas.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;                            // those belong to the browser
  const k = { ArrowLeft: [30, 0], ArrowRight: [-30, 0], ArrowUp: [0, 30], ArrowDown: [0, -30] }[e.key];
  if (k) { e.preventDefault(); pan(...k); } if ('+='.includes(e.key)) zoom(1.25, e.repeat ? 'held' : true); if (e.key === '-') zoom(.8, e.repeat ? 'held' : true);
});
function measure() {
  const r = canvas.getBoundingClientRect(), map = S.view === 'balloons'; v.dpr = Math.min(2, devicePixelRatio || 1); v.W = r.width; v.H = r.height;
  const w = Math.round(v.W * v.dpr), h = Math.round(v.H * v.dpr); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  v.foot = map ? 0 : $('time').offsetHeight + 14; v.head = map ? 0 : $('point').hidden ? 44 : 56; v.corner = $('place').offsetWidth + 24;
}
new ResizeObserver(() => { const was = `${canvas.width} ${canvas.height}`; measure(); if (S.opened && was !== `${canvas.width} ${canvas.height}`) paint(performance.now()); }).observe(canvas); new ResizeObserver(measure).observe($('place')); new ResizeObserver(measure).observe($('time'));

// ── Every frame ──
const PICTURES = {
  globe(d) {
    const P = draw.projector(v, S.cam), every = S.topic === 'a', all = chosen(S, d), many = every && all.length > 60, list = many ? [] : all, lead = s => s.topics?.includes('l') || S.topic === 'h';
    draw.earth(v, P, d, { borders: S.cam.zoom > 2 }); if (many) draw.crowd(v, P, d, all); draw.here(v, P, S.place);
    draw.satellites(v, P, d, S.sel?.mm && !list.includes(S.sel) ? [...list, S.sel] : list, { sel: S.sel, lead, trails: !S.topic || S.topic === 'h', names: list.length <= 30 || S.cam.zoom > 1.2, lines: 'gp'.includes(S.topic || '-'), place: S.place });
  },
  ride(d) {
    const at = ride.seat(S.ride, d), far = S.sel?.mm && ride.from(at, S.sel).miles >= ride.BESIDE, near = far && !S.around.near.includes(S.sel) ? [...S.around.near, S.sel] : S.around.near;   // one that is docked has no direction to draw it in
    drawRide(v, { d, at, eye: S.eye, near, sel: S.sel, place: S.place, cities: S.places, bodies: lights(at, d) });
  },
  sky(d) {
    moveBodies(S, d); rise(S, d); const { hidden } = S.dome, up = hidden.has('s') ? [] : chosen(S, d), sats = S.sel?.mm && !up.includes(S.sel) ? [...up, S.sel] : up;
    draw.skyDome(v, { d, face: S.face, place: S.place, sats, hidden, bodies: S.bodies, stars: S.stars, galaxies: S.galaxies, dots: S.dots.bright, sel: S.sel, sunEl: sunFor(S.dome, sunHeight(S.place, d)), aim: S.aim, quiet: S.layer === 'c', overlay: how => { overlay(v, { ...how, layer: S.layer, figures: S.figures, sel: S.sel, place: S.place, d }); if (S.dome.paths) paths(v, { ...how, place: S.place, d, sats: up.filter(s => s !== S.sel), bodies: S.bodies.filter(b => inSky(b) && b.name !== 'Neptune' && b.el > 0 && !hidden.has(b.name === 'Sun' || b.name === 'Moon' ? 'm' : 'p')) }); } }); caption();
  },
  stand(d) { sky.stand(v, S, land.skyFrom(S, S.stood, d), S.eye); },
  balloons(d) {
    const P = draw.projector(v, S.cam), B = S.balloons; draw.earth(v, P, d, { borders: true, night: false }); draw.here(v, P, S.place);
    S.air.draw(v, P, B?.balloons || [], { sel: S.sel, path: S.landing?.path, place: S.place, cities: S.places, B });
  },
  solar(d) { if (S.sel?.spot) { visit(v, S); return; } moveBodies(S, d); solar.solar(v, S, d); }, stars() { starry.starField(v, S); }, galaxies() { galaxy.galaxyField(v, S); },
};
/** For the three views from far away: how close to come to a thing, and what to keep in the middle. */
const FAR = { solar: { near: b => solar.closeness(S, b), aim: solar.aim }, stars: { near: starry.reach, aim: starry.aim }, galaxies: { near: galaxy.reach, aim: galaxy.aim } };
/** While riding, turn toward the chosen satellite until someone drags the picture. */
function turnHead(d, dt) {
  if (S.view === 'stand') { const t = S.sel && !S.held && land.skyFrom(S, S.stood, d).all.find(t => t.b === S.sel); if (!t) return; const k = S.calm ? 1 : 1 - Math.exp(-3 * dt); S.eye.yaw = (S.eye.yaw + ((t.az - S.eye.yaw + 540) % 360 - 180) * k + 540) % 360 - 180; S.eye.pitch += (between(sky.LOW, t.el - 8 / S.eye.zoom, sky.HIGH) - S.eye.pitch) * k; return; }
  if (!S.sel?.mm || S.held || S.sel === S.ride) return; const at = ride.seat(S.ride, d), f = ride.from(at, S.sel); if (f.miles < ride.BESIDE) return; const k = S.calm ? 1 : 1 - Math.exp(-3 * dt);
  S.eye.yaw = (S.eye.yaw + ((f.yaw - S.eye.yaw + 540) % 360 - 180) * k + 540) % 360 - 180; S.eye.pitch += (between(-89, f.pitch, ride.highest(at)) - S.eye.pitch) * k;
}
/** The Sun and Moon as seen from a satellite. They are so far off that Earth's own view of them will do. */
function lights(at, d) {
  const E = deep.planet('Earth', d), way = x => { const n = Math.hypot(...x); return toGround(deep.sky(x).map(q => q / n), at.G); };
  return [['Sun', E.map(x => -x)], ['Moon', deep.moon(d)]].map(([name, x]) => ({ name, color: S.info[name]?.color || draw.INK, dir: way(x) }));
}
/** The little window on a satellite's card. It shows only satellites that are already loaded, so that opening a card stays light. Paused, it holds still. */
const w = { W: 320, H: 160, dpr: 2 };
function peek(now) {
  const box = $('peek'), s = S.sel; if (!box || !s) return; if (!s.mm) { lookUp(box, s, now); return; }
  if (w.s !== s || w.offset !== S.offset || !S.still) { w.d = time(); w.offset = S.offset; }
  if (w.s !== s || now - w.looked > 2000) { w.looked = now; w.near = ride.around(S.crowd || S.sats, s, w.d, 40).near; }
  w.s = s; w.map = S.map; w.terrain = S.terrain; w.g = box.getContext('2d'); const at = ride.seat(s, w.d);
  draw.begin(w); drawRide(w, { d: w.d, at, eye: ride.glance(at), near: w.near, bodies: lights(at, w.d), small: true });
}
/** The same window on the card of a world, with its sky. Drawn a few times a second, which is plenty for it. */
function lookUp(box, b, now) {
  if (w.s === b && now - w.looked < 200) return; const at = spotOf(b.name); if (!at) return; if (w.s !== b || !S.playing) w.d = time(); w.s = b;      // while time plays it holds still, or days would flash by in it
  w.looked = now; w.map = S.map; w.g = box.getContext('2d');
  const above = land.skyFrom(S, at, w.d), eye = sky.facing(above); draw.begin(w); sky.stand(w, { ...S, sel: null }, above, { yaw: eye.yaw, pitch: between(8, eye.pitch, 30), zoom: eye.zoom * .8 }); draw.finish(w);
}
/** The point on the ground below the chosen satellite, for the camera to follow. */
function below(d) { if (!S.sel?.mm) return null; const p = toGround(position(S.sel, d), turn(d)); return { lon: Math.atan2(p[1], p[0]) / RAD, lat: between(-65, Math.asin(p[2] / Math.hypot(...p)) / RAD, 65) }; }
/** Close to a planet, time plays slowly enough to watch its nearest moon go round in five seconds. In minutes for each second. */
function pace() { if (S.view === 'stand') return land.pace(S, S.stood.world); const m = S.view === 'solar' && S.sel && moonsOf(S, S.sel.of || S.sel.name)[0]; return m ? round(S, m) * 1440 / 5 : 0; }
let before = 0, played = 0;
function frame(now) {
  requestAnimationFrame(frame);                                              // ask first, so one bad frame never stops the picture
  const dt = Math.min(.1, (now - before) / 1000); before = now;
  if (tiny()) { peek(now); return; }                                         // not laid out yet, or too small to draw in
  const ease = S.calm ? 1 : 1 - Math.exp(-5 * dt); if (S.fly) { if (motion.follow(S.cam, S.fly, ease) < .1) S.fly = null; } else motion.step(S, now, dt, below(time()), pace());
  if (S.level) S.level = !motion.straighten(S, ease, S.view === 'ride' ? ride.opening(ride.seat(S.ride, time())) : S.view === 'stand' && sky.facing(land.skyFrom(S, S.stood, time()))); S.cam.zoom *= (S.zoomTo / S.cam.zoom) ** ease; FAR[S.view]?.aim(S, ease);
  if (S.playing) { if (S.view === 'stand' ? S.offset > 36525 * 1440 : S.offset >= +$('slide').max) toNow(); else { if (S.offset >= +$('slide').max) stretch(); $('slide').value = S.offset; tick(); if (now - played > 1000) { played = now; if (S.sel || S.view === 'stand' || !handling()) show(); } } }
  if (S.view === 'ride') { if (now - S.looked > 1000) { S.looked = now; lookAround(); } } if (looking(S)) turnHead(time(), dt);
  arriving(); paint(now); gauge(); peek(now);
}
/** Going to another world, and coming back from one, look like going from view to view. Nothing there changes with time, so the clock steps aside. */
function arriving() {
  const at = S.sel?.spot ? S.sel.world : '', was = S.visiting || '', gone = !!at || S.view === 'balloons', text = label();
  if (at !== was) { S.visiting = at; if (S.view === 'solar' && S.painted === 'solar') keepPicture(at ? 1 : -1); if (!at && S.resume && S.view === 'solar') { S.playing = true; S.resume = false; tick(); } }
  if (at && S.playing) { S.playing = false; S.resume = true; }                 // time that was playing carries on afterwards
  if ($('time').hidden !== gone) { $('time').hidden = gone; measure(); } if (canvas.getAttribute('aria-label') !== text) canvas.setAttribute('aria-label', text);
}
const tiny = () => v.W < 80 || v.H - v.foot - v.head < 80;
function paint(now) {
  if (tiny()) return; draw.begin(v); v.taken.push([0, 0, v.corner, 52]); if (!$('point').hidden) v.taken.push([v.W - 170, 0, 170, 52]); const tall = S.turned ? 156 : 104; v.taken.push([v.W - 64, v.H - v.foot - tall, 64, tall]); v.over = S.over; PICTURES[S.view](time()); S.painted = S.view; draw.finish(v); fadeOut(now);
}
async function start() {
  let D; try { D = await loadCore(); } catch (e) { console.error(e); panel.innerHTML = '<h2>The data did not load</h2><p>Reload the page to try again.</p>'; return; }
  Object.assign(S, D, { bodies: people(D.info), stars: stars(D.sky?.stars), galaxies: galaxies(D.galaxies), dots: dots(D.sky) }); S.figures = figures(D.constellations); S.far = [...S.stars, ...S.galaxies]; v.map = D.map; S.terrain = v.terrain = D.terrain;
  split.start(store); setPlace(place.opening(store, D.places, Intl.DateTimeFormat().resolvedOptions().timeZone), false);
  if (S.feeds.balloons) S.air = await import('./balloon-view.js').catch(() => { S.feeds.balloons = false; });   // a page without that view never downloads it
  if (!S.feeds.balloons) for (const k of ['balloons heard', 'balloons wait']) store.set(k, null);   // what balloons.js saved before it was switched off
  for (const x of document.querySelectorAll('[data-balloons]')) x.hidden = !S.feeds.balloons;
  for (const x of document.querySelectorAll('[inert]')) x.inert = false;
  returnTo(location.hash, false); requestAnimationFrame(frame); setInterval(() => { tick(); if (S.view === 'ride' && !S.sel && !handling()) S.near = S.around.near; if (!S.playing && (S.sel || !handling())) show(); else tick(); }, 5000);
  // Follow someone who moves, but only if they chose their own location before and the browser still allows it.
  if (S.place.mine && await place.allowed()) place.ask(D.places).then(pl => { if (S.place.mine && (pl.lat !== S.place.lat || pl.lon !== S.place.lon)) moveTo(pl); }).catch(() => { /* the last known place still stands */ });
}
start();
