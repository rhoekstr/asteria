/* Drives the real page the way a person would. Opens on a satellite from the full list, held back at first, as on a slow connection. */
import test from 'node:test'; import assert from 'node:assert/strict';
import * as b from './browser.js';
let release; b.gate.crowd = new Promise(r => { release = r; }); await b.open('#globe//sat:900');
const near = (x, y, by) => assert.ok(Math.abs(x - y) < by, `${x} is not close to ${y}`);

test('a link to a satellite in the full list shows the page at once, and does not drag back someone who moved on', async () => {
  assert.match(b.title(), /Look up|Above/); assert.ok(b.frames() > 50); await b.view('sky'); assert.equal(location.hash, '#sky'); const sky = b.title();
  release(); await b.wait(400); assert.equal(b.title(), sky); assert.equal(location.hash, '#sky');
});
for (const [name, kind] of [['globe', 'sat'], ['sky', 'sat'], ['ride', 'sat'], ['solar', 'body'], ['stars', 'star'], ['galaxies', 'galaxy']]) test(`${name}: open a card, step along, and go back to the list`, async () => {
  const real = Date.now, items = () => [...new Set(b.buttons(kind))]; await b.view(name); await b.wait(30);
  for (let h = 1; items().length < 2 && h < 24; h++) { Date.now = () => real() + h * 36e5; await b.view('globe'); await b.view(name); }   // now and then only one satellite is up, so look at a later hour
  try {
  const list = b.title(); await b.press(items()[1]); assert.notEqual(b.title(), list); assert.match(b.place(), /^\d+ of \d+$/);
  const was = b.title(), depth = b.depth(); await b.press('step 1'); assert.notEqual(b.title(), was); assert.equal(b.depth(), depth, 'stepping adds nothing to the browser history'); await b.press('step -1'); assert.equal(b.title(), was);
  await b.press('back'); assert.equal(b.title(), list); assert.ok(!location.hash.includes(':')); await b.browser(-1); assert.equal(b.title(), was); b.frames(2);
  } finally { Date.now = real; }
});
test('the small window on a card leads to riding it, and Back leads to the card', async () => {
  await b.view('globe'); await b.press('sat 20580'); assert.match(b.html(), /id="peek"/); await b.press('ride 20580'); assert.equal(b.title(), 'Riding Hubble'); assert.equal(location.hash, '#ride/20580'); await b.browser(-1); assert.equal(b.title(), 'Hubble');
});
test('a name chosen in the full list does not empty the next one', async () => {
  await b.view('globe'); const all = b.count(); await b.press('topic a'); await b.wait(50); await b.choose('who', 'Starlink'); assert.match(b.count(), /of \d\d,\d+/); await b.view('ride'); await b.view('globe'); assert.equal(b.count(), all);
  await b.press('topic a'); await b.choose('who', 'Starlink'); await b.browser(-1); assert.equal(b.count(), all);
});
test('the kind carries over to the sky', async () => { await b.view('globe'); await b.press('topic g'); await b.view('sky'); assert.equal(location.hash, '#sky/g'); assert.match(b.count(), /up now/); await b.press('topic '); });
test('balloons: Back keeps the map, reopens the card, and asks SondeHub only once', async () => {
  await b.view('balloons'); await b.wait(50); const map = b.frames(60), id = b.buttons('balloon ')[0]; await b.press(id); const card = b.title(); assert.ok(!location.hash.includes(id.split(' ')[1]), 'a balloon would give their region away');
  await b.browser(-1); near(b.frames(60), map, 2); await b.press(id); await b.view('globe'); await b.browser(-1); await b.wait(1400); assert.equal(b.title(), card); assert.equal(b.asked.filter(u => u.includes('sondehub')).length, 1);
});
test('riding beside something docked never breaks the picture', async () => {
  await b.view('globe'); await b.press('sat 48274'); await b.press('ride 48274'); await b.wait(20); const docked = /tell apart.<\/p><div class="chips"><button data-go="([^"]+)/.exec(b.html())?.[1];
  if (docked) await b.press(docked); b.frames(5); b.fire('c', 'keydown', { key: 'ArrowUp' }); b.frames(5); assert.deepEqual(b.bad.slice(0, 3), []);
});
test('arrows follow the list the card was opened from, also after Back', async () => {
  await b.view('globe'); await b.press('sat 25544'); const was = b.place(); await b.press('topic h'); await b.browser(-1); assert.equal(b.place(), was);
});
test('one tap is one step back', async () => { await b.view('sky'); await b.press('sat 25544').catch(() => b.press(b.buttons('sat')[0])); let n = b.depth(); await b.press('surprise'); assert.equal(b.depth(), n + 1); await b.view('solar'); });
test('zooming out leads from your sky to the galaxies, and zooming in leads back, one step of history in all', async () => {
  await b.view('sky'); const depth = b.depth(), seen = [location.hash], go = async (key, end) => { for (let i = 0; i < 60 && !location.hash.startsWith(end); i++) { await b.zoom(key); b.frames(3); if (seen.at(-1) !== location.hash) { seen.push(location.hash); await b.wait(620); } } };
  await go('-', '#galaxies'); await go('+', '#sky'); assert.deepEqual(seen, ['#sky', '#balloons', '', '#solar', '#stars', '#galaxies', '#stars', '#solar', '', '#balloons', '#sky']); assert.equal(b.depth(), depth + 1);
  assert.equal(b.asked.filter(u => u.includes('sondehub')).length, 1, 'passing through does not ask SondeHub again');
});
test('zooming past Balloons at an easy pace asks SondeHub nothing, and stopping there asks once', async () => {
  const asks = () => b.asked.filter(u => u.includes('sondehub')).length, was = asks(); await b.view('sky'); localStorage.clear(); await b.wait(620);
  let there = 0; for (let i = 0; i < 12 && location.hash !== ''; i++) { await b.zoom('-'); b.frames(2); await b.wait(700); there += location.hash === '#balloons' ? 1 : 0; }
  assert.equal(location.hash, ''); assert.ok(there > 2, 'spent well over a second in Balloons'); await b.wait(1400); assert.equal(asks(), was);
  await b.zoom('+', 6); for (let i = 0; i < 20 && location.hash !== '#balloons'; i++) await b.zoom('+'); await b.wait(1500); assert.equal(location.hash, '#balloons'); assert.equal(asks(), was + 1);
});
test('a small nudge of the wheel at the end does not change the view, and a firm one does', async () => {
  await b.view('globe'); await b.view('sky'); await b.wait(620); await b.wheel(100); assert.equal(location.hash, '#sky'); for (let i = 0; i < 4; i++) await b.wheel(100); assert.equal(location.hash, '#balloons');
});
test('zooming away after Back does not swallow the card that Back led to', async () => {
  await b.view('globe'); await b.press('sat 20580'); const out = async (key, end) => { for (let i = 0; i < 60 && location.hash !== end; i++) { await b.zoom(key); b.frames(2); if (location.hash === end) await b.wait(620); } };
  await b.wait(620); await out('-', '#solar'); await out('+', ''); await b.browser(-1); assert.equal(b.title(), 'Hubble'); await out('-', '#solar'); await b.browser(-1); assert.equal(b.title(), 'Hubble');
});
test('zooming does not stop the picture from moving, and time that is playing plays on into the next view', async () => {
  const turned = async () => { const at = b.drawn(); b.frames(40); return at !== b.drawn(); };
  await b.view('solar'); await b.press('group planet'); b.frames(60); await b.wheel(-200); b.frames(200); assert.ok(await turned(), 'still turning after a zoom');
  await b.view('globe'); await b.wait(620); b.fire('play', 'click'); b.fire('play', 'click'); b.frames(5); const label = () => b.words('play'); const was = label();
  await b.zoom('-', 1); for (let i = 0; i < 30 && location.hash !== '#solar'; i++) await b.zoom('-'); assert.equal(location.hash, '#solar'); assert.equal(label(), was);
});
test('time that is playing carries on in the next view, and waits through the ones that have none', async () => {
  const playing = () => b.words('play') === 'Pause time', at = () => +document.getElementById('slide').value; await b.view('sky'); if (playing()) b.fire('play', 'click'); b.fire('play', 'click'); assert.ok(playing()); b.frames(100); const was = at(); assert.ok(was > 1);
  await b.view('globe'); assert.ok(playing()); b.frames(20); assert.ok(at() > was, 'it did not jump back to now'); await b.view('stars'); assert.ok(!playing()); await b.view('ride'); await b.view('solar'); assert.ok(playing());
  await b.view('sky'); b.fire('play', 'click'); assert.ok(!playing()); await b.view('globe'); assert.equal(b.words('play'), 'Stop the picture turning', 'pausing the sky leaves the globe turning'); assert.equal(at(), 0);
});
test('setting the picture straight, a right click and a drag do not stop the drift', async () => {
  const turned = () => { const at = b.drawn(); b.frames(10); return at !== b.drawn(); }, press = (name, e) => b.fire('c', name, { pointerId: 1, pointerType: 'mouse', button: 0, ...e });
  await b.view('solar'); b.frames(40); assert.ok(turned()); press('pointerdown', { clientX: 300, clientY: 300 }); press('pointermove', { clientX: 360, clientY: 300 }); b.frames(100); assert.ok(!turned(), 'held still by the hand'); press('pointerup', { clientX: 360, clientY: 300 });
  b.frames(80); assert.ok(turned(), 'moving again'); b.fire('straight', 'click'); b.frames(200); assert.ok(turned(), 'still moving once it is straight');
  press('pointerdown', { button: 2, clientX: 300, clientY: 300 }); b.frames(5); assert.ok(turned()); press('pointerdown', { clientX: 300, clientY: 300 }); b.fire('c', 'contextmenu'); b.frames(5); assert.ok(turned());
});
test('the panel can be hidden or fill the page, and comes back when there is something to show', async () => {
  const at = () => document.body.dataset.split, named = id => document.getElementById(id); await b.view('globe'); assert.equal(at(), 'both'); assert.equal(b.words('less'), 'Hide the details');
  b.fire('less', 'click'); assert.equal(at(), 'picture'); assert.ok(named('less').hidden); assert.equal(b.words('more'), 'Show the details'); await b.view('sky'); assert.equal(at(), 'picture', 'another view leaves it hidden'); b.fire('place', 'click'); assert.equal(at(), 'both'); await b.press('back');
  await b.view('globe'); b.fire('more', 'click'); assert.equal(at(), 'panel'); assert.ok(named('more').hidden); await b.press('sat 20580'); assert.equal(at(), 'panel', 'reading on'); await b.press('ride 20580'); assert.equal(at(), 'both', 'riding needs the picture');
  const key = k => b.fire('line', 'keydown', { key: k }); key('End'); assert.ok(localStorage.getItem('asteria panel')); key('Enter'); assert.equal(localStorage.getItem('asteria panel'), null); assert.equal(at(), 'both');
});
test('Command and minus belong to the browser', async () => { await b.view('sky'); await b.wait(620); b.fire('c', 'keydown', { key: '-', metaKey: true }); assert.equal(location.hash, '#sky'); });
test('a key held down stops at the end of a view', async () => { await b.view('globe'); await b.wait(620); await b.zoom('-', 60, true); assert.equal(location.hash, ''); await b.zoom('-', 1); assert.equal(location.hash, '#solar'); });
test('tapping the picture opens what is there, in every view, and tapping empty space goes back', async () => {
  for (const view of ['globe', 'solar', 'stars', 'galaxies', 'sky', 'ride', 'balloons']) {
    await b.view(view); await b.wait(60); b.frames(120); const list = b.title(); let hit = null;
    for (let y = 50; y < 560 && !hit; y += 12) for (let x = 10; x < 730; x += 12) { b.tap(x, y); if (b.title() !== list) { hit = b.title(); break; } }
    assert.ok(hit, `nothing to tap in ${view}`); b.frames(60);
    const back = [[2, 2], [727, 2], [2, 480], [400, 2], [2, 250]].some(([x, y]) => { b.tap(x, y); return b.title() === list; });   // a satellite may well be in one corner, but not in all of them
    assert.ok(back, `${view}, after ${hit}`);
  }
});
test('a thing opened from outside its list still has its neighbors, and its list is in the address', async () => {
  await b.view('globe'); await b.view('solar'); await b.press('group planet'); await b.press('body Voyager 1'); assert.match(b.place(), /of 11/); assert.equal(location.hash, '#solar/probe/body:Voyager%201');
  await b.press('back'); assert.ok(b.has('body Voyager 2')); await b.press('group moon'); await b.browser(-1); assert.equal(location.hash, '#solar/probe'); assert.ok(b.has('body Voyager 2'));
});
test('the buttons say where the zoom leads', async () => { await b.view('sky'); b.frames(1); assert.equal(b.words('out'), 'Zoom out to balloons'); assert.equal(b.words('in'), 'Zoom in'); });
test('Back closes the choice of place and nothing else, and a new place leaves no step behind', async () => {
  await b.view('globe'); await b.press('topic w'); const list = b.title(), depth = b.depth(); b.fire('place', 'click'); assert.equal(b.title(), 'Where are you?'); await b.browser(-1); assert.equal(b.title(), list); assert.equal(location.hash, '#globe/w');
  b.fire('place', 'click'); await b.press('back'); await b.wait(20); assert.equal(b.title(), list); assert.equal(b.depth(), depth);
  b.fire('place', 'click'); await b.press('place Chicago'); await b.wait(20); assert.equal(b.depth(), depth); assert.equal(b.title(), list); b.fire('place', 'click'); await b.press('place New York'); await b.wait(20); assert.ok(!history.state?.choosing);
});
test('the play button always says what it will do', async () => {
  await b.view('globe'); await b.press('topic '); await b.wait(620); b.frames(2); const was = b.words('play'); await b.press('sat 25544'); assert.equal(b.words('play'), 'Play time forward'); await b.press('back'); assert.equal(b.words('play'), was);
});
test('the page title follows what is open', async () => { await b.press('sat 25544'); assert.match(document.title, /^Space Station \| Asteria$/); await b.press('back'); assert.ok(!/\|/.test(document.title)); });
test('dragging a view offers a way to set it straight, and it works', async () => {
  for (const name of ['solar', 'stars', 'galaxies', 'sky', 'ride', 'globe']) {
    await b.view(name); await b.wait(620); b.frames(2); const button = document.getElementById('straight'), at = { pointerId: 7, pointerType: 'mouse', clientY: 200 }; assert.ok(button.hidden, `${name} starts straight`);
    b.fire('c', 'pointerdown', { ...at, clientX: 100 }); b.fire('c', 'pointermove', { ...at, clientX: 180, clientY: 230 }); b.fire('c', 'pointerup', { ...at, clientX: 180, clientY: 230 }); b.frames(2); assert.ok(!button.hidden, `${name} offers it after a drag`);
    b.fire('straight', 'click'); b.frames(60); assert.ok(button.hidden, name);
  }
});
test('every planet, moon, dwarf planet, asteroid, belt and probe opens from the panel, and its picture and card are whole', async () => {
  let n = 0; await b.view('solar'); await b.wait(20);
  for (const g of ['planet', 'moon', 'dwarf', 'small', 'probe']) {
    await b.press(`group ${g}`); if (b.has('all')) await b.press('all'); const items = b.buttons('body').filter((x, i, all) => all.indexOf(x) === i && x !== 'body Voyager 1' || g === 'probe');
    for (const go of new Set(items)) { await b.press(go); n++; b.frames(8); assert.equal(b.title().replace('&#39;', "'"), go.slice(5).replace('&#39;', "'")); assert.ok(!/undefined|NaN|Infinity/.test(b.html()), go); await b.press('back'); }
  }
  assert.ok(n >= 59, `${n} opened`); assert.deepEqual(b.bad.slice(0, 3), []);
});
test('every star and galaxy opens from the panel, and its picture and card are whole', async () => {
  const seen = new Set(); for (const [view, kind, lists] of [['stars', 'star', ['b', 'n', 'p', 'l']], ['galaxies', 'galaxy', [null]]]) { await b.view(view); for (const g of lists) {
    if (g) await b.press(`group ${g}`); for (const go of new Set(b.buttons(kind))) { await b.press(go); seen.add(go); b.frames(5); assert.equal(b.title(), go.slice(kind.length + 1)); assert.ok(!/undefined|NaN|Infinity|: 0 light/.test(b.html()), go); await b.press('back'); }
  } } assert.equal(seen.size, 49); assert.deepEqual(b.bad.slice(0, 3), []);
});
test('a star leads to the sky and Back leads to its card, by night and by day, and the Sun leads home', async () => {
  const real = Date.now;                                                           // New York at midnight, when stars are up, and at noon, when the card offers the evening
  try { for (const [at, act] of [['2026-12-27T05:00Z', 'face'], ['2026-12-27T17:00Z', 'later']]) {
    Date.now = () => Date.parse(at); await b.view('globe'); await b.view('stars'); let went = 0;
    for (const n of ['Polaris', 'Capella', 'Vega', 'Sirius', 'Canopus', 'Arcturus', 'Achernar']) {
      if (!b.has(`star ${n}`)) continue; await b.press(`star ${n}`);
      if (b.has(`${act} star ${n}`)) { await b.press(`${act} star ${n}`); assert.match(location.hash, /^#sky\/\/star:/); assert.equal(b.title(), n); assert.equal(+document.getElementById('slide').value > 0, act === 'later'); b.frames(2); await b.browser(-1); assert.match(location.hash, /^#stars/); assert.equal(b.title(), n); went++; } await b.press('back');
    }
    assert.ok(went, `${act} at ${at}`); if (!document.getElementById('now').hidden) b.fire('now', 'click');
  } } finally { Date.now = real; }
  await b.view('stars'); b.fire('c', 'keydown', { key: 'ArrowUp' }); b.frames(30); b.tap(400, 300 - 12); assert.equal(b.title(), 'Sun'); assert.match(location.hash, /^#stars\/.*\/body:Sun$/); await b.press('view solar'); assert.equal(location.hash, '#solar');
});
test('Play while choosing a place among the stars never breaks the clock', async () => {
  for (const view of ['stars', 'galaxies']) { await b.view(view); b.fire('place', 'click'); b.fire('play', 'click'); b.frames(20); await b.press('back'); b.frames(5); assert.ok(Number.isFinite(+document.getElementById('slide').value)); assert.match(b.words('play'), /picture turn/); await b.view('solar'); assert.ok(!/NaN|Invalid/.test(b.html())); } assert.deepEqual(b.bad.slice(0, 3), []);
});
test('nothing plays or slides where nothing moves in a lifetime, but the turning can be stopped', async () => {
  await b.view('stars'); b.frames(2); assert.ok(document.getElementById('slide').hidden); const was = b.words('play'); assert.match(was, /picture turn/); b.fire('play', 'click'); assert.notEqual(b.words('play'), was); assert.match(b.words('play'), /picture turn/); b.fire('play', 'click'); assert.equal(b.words('play'), was); await b.view('globe'); assert.ok(!document.getElementById('slide').hidden);
});
test('something from the solar system opens there, wherever it was found', async () => {
  await b.view('globe'); await b.press('sat 25544'); await b.press('back'); await b.view('solar'); await b.press('group planet'); await b.press('body Saturn'); await b.press('body Titan'); assert.equal(b.title(), 'Titan'); assert.match(b.html(), /where you just were/);
  await b.press('body Saturn'); await b.browser(-1); assert.equal(b.title(), 'Titan'); assert.equal(location.hash, '#solar//body:Titan');
});
test('nothing drawn along the way had a bad number', () => assert.deepEqual(b.bad.slice(0, 3), []));
test('a place on another world opens from its card, steps, goes back to the world, and leaves by zooming out', async () => {
  await b.view('solar'); await b.press('group planet'); for (let i = 0; i < 3 && !/Pause/.test(b.words('play')); i++) b.fire('play', 'click');   // the first press may only stop the turning
  assert.match(b.words('play'), /Pause/); await b.press('body Mars'); b.frames(80); await b.press('spot Olympus Mons'); b.frames(80); assert.equal(b.title(), 'Olympus Mons'); assert.equal(location.hash, '#solar//spot:Olympus%20Mons'); assert.ok(document.getElementById('time').hidden);
  await b.press('step 1'); b.frames(20); assert.equal(b.title(), 'Jezero Crater'); b.tap(400, 300); b.frames(5); assert.equal(b.title(), 'Jezero Crater', 'a tap on the ball closes nothing');
  await b.press('back'); b.frames(20); assert.equal(b.title(), 'Mars'); assert.ok(!document.getElementById('time').hidden); assert.match(b.words('play'), /Pause/, 'time that was playing carries on'); b.fire('play', 'click'); await b.press('spot Jezero Crater'); b.frames(40); for (let i = 0; i < 4 && b.title() === 'Jezero Crater'; i++) { b.fire('out', 'click'); b.frames(80); } assert.equal(b.title(), 'The solar system'); b.frames(5); assert.ok(!document.getElementById('time').hidden);
});
test('a planet or moon leads to its sky, which plays by itself, skips ahead, opens cards and leads back', async () => {
  await b.view('solar'); await b.press('group moon'); await b.press('body Io'); b.frames(5); assert.match(b.html(), /id="peek"/); await b.press('stand Io'); b.frames(5); assert.equal(b.title(), 'The sky from Io'); assert.equal(location.hash, '#stand/Io'); assert.equal(document.getElementById('place').hidden, true, 'a city on Earth has no part in this sky'); assert.match(b.words('play'), /Pause/); assert.ok(+document.getElementById('slide').value > 0);
  await b.press('body Jupiter'); b.frames(10); assert.equal(location.hash, '#stand/Io/body:Jupiter'); assert.match(b.html(), /In this sky/); await b.press('back'); assert.equal(b.title(), 'The sky from Io');
  for (let i = 0; i < 7; i++) { await b.press(b.buttons('wait ')[0]); b.frames(2); } assert.match(b.words('play'), /Play/); const slide = document.getElementById('slide'), late = +slide.value; assert.ok(late > 3e3 && +slide.max > late, 'the slider moves along'); b.fire('play', 'click'); b.frames(5); assert.ok(+slide.value > late, 'Play carries on from there'); b.fire('play', 'click'); await b.press('stand Saturn'); b.frames(3); assert.match(b.words('play'), /Play/, 'a pause lasts on the next world'); b.fire('play', 'click'); b.frames(2); assert.equal(b.title(), 'The sky from Saturn'); await b.browser(-1); b.frames(3); assert.equal(b.title(), 'The sky from Io');
  await b.press('leave'); b.frames(3); assert.equal(b.title(), 'Io'); assert.equal(location.hash, '#solar/moon/body:Io'); assert.equal(+document.getElementById('slide').value, 0, 'the time that played by itself ends with the visit'); assert.match(b.words('play'), /Play/);
});
test('every world and every place with an open sky can be stood on, and its picture is whole', async () => {
  for (let i = 0; i < 40; i++) { if (!b.has('stand any')) { await b.view('ride'); await b.press('stand Moon'); } await b.press('stand any'); b.frames(2); assert.match(b.title(), /^The sky from /); assert.ok(!/NaN|undefined|Infinity/.test(b.html()), b.title()); }
  await b.view('solar'); assert.equal(document.getElementById('place').hidden, false); await b.press('group moon'); await b.press('body Moon'); await b.press('all allSpots'); await b.press('spot Tycho'); await b.press('stand Tycho'); b.frames(3); assert.equal(b.title(), 'The sky from Tycho'); assert.equal(location.hash, '#stand/Tycho'); await b.press('leave'); assert.equal(b.title(), 'Tycho'); assert.deepEqual(b.bad.slice(0, 3), []); await b.view('globe');
});
