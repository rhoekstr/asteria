/* Holds what the person is looking at, and connects the picture, the panel and the controls. */
import { RAD, RE, makePlace, toDays, toDate, look, position, toGround, turn, sunHeight } from './orbit.js';
import * as deep from './deep.js';
import * as draw from './draw.js';
import * as sky from './balloons.js';
import { loadCore, loadCrowd, loadSample } from './data.js';
import { render, TOPICS } from './panel.js';
import { esc, dir, clock } from './words.js';

const $ = id => document.getElementById(id), canvas = $('c'), panel = $('panel');
const S = { view: 'globe', topic: null, sel: null, offset: 0, face: 180, turnBy: 0, solarZoom: 1, cam: { lat: 20, lon: 0, zoom: .72 }, zoomTo: .72, balloons: null, crowd: null, bodies: [] };
const v = { g: canvas.getContext('2d'), W: 0, H: 0, dpr: 1, foot: 62, marks: [], labels: [] };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const time = () => toDays(Date.now()) + S.offset / 1440;
const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, x) => { try { localStorage.setItem(k, x); } catch { /* fine */ } } };

function updateBodies(d) {
  const E = deep.planet('Earth', d), G = turn(d);
  S.bodies = Object.entries(S.info).map(([name, b]) => {
    const near = name === 'Moon' ? deep.moon(d) : null, p = name === 'Sun' ? [0, 0, 0] : near ? E.map((x, i) => x + near[i]) : b.probe ? deep.drift(S.probes[name], d - S.probeDay).slice(0, 3) : deep.planet(name, d);
    const e = near || p.map((x, i) => x - E[i]), l = name === 'Earth' ? { el: -90, az: 0 } : look(S.place, toGround(deep.sky(e), G));
    return { ...b, name, v: p, au: Math.hypot(...e), ...l };
  });
  if (S.sel && !S.sel.mm && !('alt' in S.sel)) S.sel = S.bodies.find(b => b.name === S.sel.name);
}
// ── Panel ──
function show(focus = false) {
  const d = time(); updateBodies(d); const keep = panel.scrollTop, hold = panel.contains(document.activeElement) && !focus;
  if (hold && document.activeElement.id === 'find') return;
  const at = hold ? document.activeElement.dataset?.go : null;
  panel.innerHTML = render(S, d); if (S.view === 'globe' && !S.topic && !S.sel) panel.insertAdjacentHTML('beforeend', `<small>${note()}</small>`);
  if (focus) { panel.scrollTop = 0; panel.querySelector('h2')?.focus({ preventScroll: true }); } else { panel.scrollTop = keep; if (at) [...panel.querySelectorAll('[data-go]')].find(b => b.dataset.go === at)?.focus({ preventScroll: true }); }
}
function note() { const days = Math.floor((Date.now() - Date.parse(S.updated.orbits)) / 864e5); return `Orbits from CelesTrak, ${days < 1 ? 'updated today' : days === 1 ? 'updated yesterday' : `${days} days old`}${days > 6 ? '. Low satellites will be out of place' : ''}. Probe positions from NASA/JPL Horizons. Map from Natural Earth.`; }
function goTo(p) { S.cam.lon = p.lon; S.cam.lat = Math.max(-60, Math.min(60, p.lat)); }
function setView(name) {
  stopFollowing(); S.view = name; S.topic = null; S.sel = null; S.offset = 0;
  for (const b of document.querySelectorAll('nav button')) b.setAttribute('aria-pressed', b.dataset.view === name);
  const far = name === 'probes', r = $('slide'); r.min = far ? -525600 : -720; r.max = far ? 525600 : 720; r.step = far ? 1440 : 1; r.value = 0; r.setAttribute('aria-label', far ? 'Move time, one year either way' : 'Move time, 12 hours either way');
  $('time').hidden = name === 'balloons'; v.foot = name === 'balloons' ? 0 : 62; goTo(S.place);
  if (name === 'balloons') { S.cam.lat = S.place.lat; S.cam.zoom = S.zoomTo = 5; getBalloons(); } else { S.zoomTo = .72; if (S.cam.zoom > 2) S.cam.zoom = .72; if (name === 'globe') S.cam.lat -= 12 * Math.sign(S.place.lat); }
  tick(); show(true);
}
function select(item, move = true) {
  stopFollowing(); S.sel = item;
  if (item?.mm && S.view === 'globe' && move) { const p = toGround(position(item, time()), turn(time())), r = Math.hypot(...p); S.cam.lon = Math.atan2(p[1], p[0]) / RAD; S.cam.lat = Math.max(-65, Math.min(65, Math.asin(p[2] / r) / RAD)); S.zoomTo = Math.min(.8, Math.max(.12, .8 * RE / r)); }
  show(true);
}
async function setTopic(k) {
  S.topic = k; S.sel = null; S.zoomTo = TOPICS[k].zoom; goTo(S.place); if ('gpw'.includes(k)) S.cam.lat = Math.max(-35, Math.min(35, S.place.lat)); show(true);
  if (k === 'a') { await needCrowd(); if (S.topic === 'a') show(); }
}
const needCrowd = () => S.crowdJob ||= loadCrowd().then(c => { S.crowd = c; }).catch(() => { S.crowdJob = null; });
async function getBalloons() {
  const pl = S.place, own = S.ask = {}; S.balloons = null; let got;
  try { got = await sky.load(pl); } catch { const x = await loadSample(); got = { ...x, sample: true }; }
  if (S.ask !== own) return; S.balloons = got;
  if (got.sample && !got.balloons.some(b => Math.abs(b.lon - pl.lon) < 25 && Math.abs(b.lat - pl.lat) < 15)) { S.cam.lat = 38; S.cam.lon = -85; }
  if (S.view === 'balloons') show();
}
function stopFollowing() { S.stop?.(); S.stop = null; S.following = false; S.landing = null; S.feed = null; }
function followToggle() {
  if (S.following) { stopFollowing(); show(); return; }
  S.following = true; S.stop = sky.follow(S.sel.id, b => { const i = S.balloons.balloons.findIndex(x => x.id === b.id); if (i >= 0) S.balloons.balloons[i] = b; if (S.sel?.id === b.id) S.sel = b; }, l => { S.landing = l; }, s => { S.feed = s; show(); }); show();
}
document.addEventListener('visibilitychange', () => { if (document.hidden && S.following) stopFollowing(); });
panel.addEventListener('click', e => {
  const go = e.target.closest('[data-go]')?.dataset.go; if (!go) return; const [kind, ...rest] = go.split(' '), key = rest.join(' ');
  if (kind === 'back') { if (S.sel) { stopFollowing(); S.sel = null; if (S.view === 'globe') S.zoomTo = S.topic ? TOPICS[S.topic].zoom : .72; } else { S.topic = null; S.zoomTo = .72; } show(true); }
  if (kind === 'topic') setTopic(key);
  if (kind === 'sat') select(S.sats.find(s => s.id === +key) || S.crowd?.find(s => s.id === +key));
  if (kind === 'body') select(S.bodies.find(b => b.name === key));
  if (kind === 'balloon') select(S.balloons.balloons.find(b => b.id === key));
  if (kind === 'follow') followToggle();
  if (kind === 'face') { const b = S.bodies.find(x => x.name === key); setView('sky'); S.face = b.az; select(S.bodies.find(x => x.name === key)); S.face = S.sel.az; tick(); }
});
panel.addEventListener('input', async e => {
  if (e.target.id !== 'find') return; const q = e.target.value.trim().toLowerCase(); if (q.length < 2) { $('found').innerHTML = ''; return; }
  await needCrowd(); if (!$('find') || $('find').value.trim().toLowerCase() !== q) return;
  const hit = [...S.sats, ...(S.crowd || [])].filter(s => s.title.toLowerCase().includes(q) || s.name.toLowerCase().includes(q)).slice(0, 8);
  $('found').innerHTML = hit.length ? `<ul>${hit.map(s => `<li><button data-go="sat ${s.id}">${esc(s.title)}<span></span></button></li>`).join('')}</ul>` : '<p class="soft">No working satellite has that name.</p>';
});
// ── Time and place ──
function tick() { const d = time(); $('clock').textContent = S.view === 'probes' ? toDate(d).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' }) : S.view === 'sky' ? `${clock(d)}, facing ${dir(S.face)}` : `${toDate(d).toLocaleDateString([], { weekday: 'short' })} ${clock(d)}`; $('now').hidden = !S.offset; $('time').classList.toggle('moved', !!S.offset); }
$('slide').addEventListener('input', e => { S.offset = +e.target.value; tick(); show(); });
$('now').addEventListener('click', () => { S.offset = 0; $('slide').value = 0; tick(); show(); $('slide').focus(); });
document.querySelector('nav').addEventListener('click', e => { if (e.target.dataset.view) setView(e.target.dataset.view); });
$('place').addEventListener('change', e => { const p = S.places[e.target.value]; S.place = makePlace(p.lat, p.lon, p.name); store.set('asteria place', p.name); setView(S.view); });
// ── Touch, mouse and keys ──
const fingers = new Map(); let moved = 0, pinch = 0;
const zoom = k => { if (S.view === 'probes') S.solarZoom = Math.max(1, Math.min(5, S.solarZoom * k)); else if (S.view === 'balloons') S.zoomTo = Math.max(2.5, Math.min(14, S.zoomTo * k)); else if (S.view === 'globe') S.zoomTo = Math.max(.1, Math.min(3, S.zoomTo * k)); };
function pan(x, y) { if (S.view === 'sky') S.face = (S.face - x * .35 + 720) % 360; else if (S.view === 'probes') S.turnBy -= x * .006; else { const R = Math.min(v.W, v.H - v.foot) / 2 * S.cam.zoom * RAD; S.cam.lon -= x / Math.max(R, .8) / Math.max(.3, Math.cos(S.cam.lat * RAD)); S.cam.lat = Math.max(-80, Math.min(80, S.cam.lat + y / Math.max(R, .8))); } tick(); }
canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size === 1) moved = 0; pinch = 0; });
canvas.addEventListener('pointermove', e => { const p = fingers.get(e.pointerId); if (!p) return; const x = e.clientX - p[0], y = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; moved += Math.abs(x) + Math.abs(y); if (fingers.size === 2) { const [a, b] = [...fingers.values()], k = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(k / pinch); pinch = k; } else if (moved > 5) pan(x, y); });
canvas.addEventListener('pointerup', e => { fingers.delete(e.pointerId); if (moved > 5) return; const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let best = null, near = 26 ** 2; for (const m of v.marks) { const q = (m.x - x) ** 2 + (m.y - y) ** 2; if (q < near) { near = q; best = m.item; } } if (best || S.sel) select(best, false); });
canvas.addEventListener('pointercancel', e => fingers.delete(e.pointerId));
canvas.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(-e.deltaY * .0015)); }, { passive: false });
canvas.addEventListener('keydown', e => { const k = { ArrowLeft: [30, 0], ArrowRight: [-30, 0], ArrowUp: [0, 30], ArrowDown: [0, -30] }[e.key]; if (k) { e.preventDefault(); pan(...k); } if ('+='.includes(e.key)) zoom(1.25); if (e.key === '-') zoom(.8); });
new ResizeObserver(() => { const r = canvas.getBoundingClientRect(); v.dpr = Math.min(2, devicePixelRatio || 1); v.W = r.width; v.H = r.height; canvas.width = v.W * v.dpr; canvas.height = v.H * v.dpr; }).observe(canvas);
// ── Every frame ──
function frame() {
  requestAnimationFrame(frame);                          // ask first, so one bad frame never stops the picture
  if (v.W < 80 || v.H - v.foot < 80) return;             // not laid out yet, or too small to draw in
  const d = time(); S.cam.zoom += (S.zoomTo - S.cam.zoom) * (calm ? 1 : .1); draw.begin(v);
  if (S.view === 'globe') {
    const P = draw.projector(v, S.cam); draw.earth(v, P, d); const shown = S.topic === 'a' ? [] : S.sats.filter(s => s.topics.includes(S.topic || 'l')); const all = S.sel?.mm && !shown.includes(S.sel) ? [...shown, S.sel] : shown;
    if (S.topic === 'a' && S.crowd) draw.crowd(v, P, d, S.crowd); draw.here(v, P, S.place);
    draw.satellites(v, P, d, all, { sel: S.sel, trails: !S.topic || 'hf'.includes(S.topic), names: !S.topic || S.topic === 'h', lines: 'gp'.includes(S.topic || '-'), place: S.place });
  } else if (S.view === 'sky') { updateBodies(d); const s = S.sats.filter(x => x.topics.includes('l')); draw.skyDome(v, { d, face: S.face, place: S.place, sats: S.sel?.mm && !s.includes(S.sel) ? [...s, S.sel] : s, bodies: S.bodies, sel: S.sel, sunEl: sunHeight(S.place, d) }); }
  else if (S.view === 'balloons') { const P = draw.projector(v, S.cam); draw.earth(v, P, d, { borders: true, night: false }); draw.here(v, P, S.place); draw.balloons(v, P, S.balloons?.balloons || [], { sel: S.sel, path: S.landing?.path, place: S.place, cities: S.places, stateOf: sky.state }); }
  else { updateBodies(d); let path = null; if (S.sel?.probe) { path = [S.sel.v]; deep.drift(deep.drift(S.probes[S.sel.name], d - S.probeDay), 500, path); } draw.solar(v, { d, bodies: S.bodies, sel: S.sel, turnBy: S.turnBy, zoom: S.solarZoom, path }); }
  draw.finish(v);
}
async function start() {
  let D; try { D = await loadCore(); } catch { panel.innerHTML = '<h2>The data did not load</h2><p>Reload the page to try again.</p>'; return; }
  Object.assign(S, { sats: D.sats, info: D.bodies, probes: D.probes, probeDay: D.probeDay, places: D.places, updated: D.updated, fell: D.fell }); v.map = D.map;
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone, saved = store.get('asteria place'); let i = D.places.findIndex(p => p.name === saved); if (i < 0) i = D.places.findIndex(p => p.zones.includes(zone)); if (i < 0) i = 0;
  $('place').innerHTML = D.places.map((p, n) => `<option value="${n}">${esc(p.name)}</option>`).join(''); $('place').value = i; const p = D.places[i]; S.place = makePlace(p.lat, p.lon, p.name);
  setView('globe'); document.activeElement?.blur(); requestAnimationFrame(frame); setInterval(() => { tick(); show(); }, 5000);
}
start();
