import test from 'node:test'; import assert from 'node:assert/strict';
import { json, text } from './helpers.js'; import * as b from '../web/src/balloons.js'; import * as m from '../web/src/mqtt.js';
const raw = { serial: 'Y1', lat: 38, lon: -85, alt: 20000, vel_v: 5, vel_h: 20, heading: 90, datetime: '2026-12-26T00:00:00Z', temp: -250.9, uploader_callsign: 'N0CALL', uploader_position: '38.1,-85.1', uploader_antenna: 'x' };
test('volunteers names and positions never get past the door', () => { const t = JSON.stringify(b.tidy(raw)); assert.ok(!/uploader|N0CALL|38\.1/.test(t)); });
test('broken readings are dropped', () => { assert.equal(b.tidy(raw).temp, null); assert.equal(b.tidy({ ...raw, lat: 0, lon: 0 }), null); assert.equal(b.tidy({ ...raw, lat: 'x' }), null); });
test('rising, falling and landed', () => { assert.deepEqual([[20000, 5], [20000, -9], [20000, null], [400, -5], [400, 5]].map(([alt, up]) => b.state({ alt, up })), ['up', 'falling', 'unknown', 'down', 'up']); });
test('the saved evening shows each balloon as it was last heard', () => { const { balloons } = json('web/data/balloons-sample.json'), flying = balloons.filter(x => !['down', 'quiet'].includes(b.stateIn({ sample: true }, x))); assert.ok(flying.length >= 5, `${flying.length} in the air`); });
test('we ask about whole degrees only', () => assert.ok(b.askUrl({ lat: 38.2527, lon: -85.7585 }).includes('lat=38&lon=-86&')));
test('launch waves are at 11:00 and 23:00 Greenwich time', () => { assert.equal(b.nextWave(Date.UTC(2026, 11, 26, 5)).toISOString(), '2026-12-26T11:00:00.000Z'); assert.equal(b.nextWave(Date.UTC(2026, 11, 26, 11, 30)).toISOString(), '2026-12-26T23:00:00.000Z'); });
/** Runs fn with a pretend SondeHub. `web.status` 0 means no network. */
async function pretend(fn) {
  const kept = new Map(), one = { getItem: k => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v) }, web = { asked: 0, status: 200, store: null }, was = globalThis.fetch; web.store = one; web.body = { Y1: raw };
  globalThis.fetch = async () => { web.asked++; if (!web.status) throw new TypeError('no network'); return { ok: web.status === 200, status: web.status, json: async () => web.body, text: async () => 'busy' }; };
  try { await fn(web); } finally { globalThis.fetch = was; }
}
const home = { lat: 38, lon: -85 }, min = 6e4;
test('one request in ten minutes, even when several start together', () => pretend(async web => {
  await Promise.all([1, 2, 3, 4].map(() => b.load(home, 1e6, web.store))); await b.load(home, 1e6 + 5 * min, web.store); assert.equal(web.asked, 1);
}));
test('the last answer survives any failure, and is marked stale', async () => {
  for (const status of [429, 403, 500, 0]) await pretend(async web => { await b.load(home, 1e6, web.store); web.status = status; const got = await b.load(home, 1e6 + 11 * min, web.store); assert.equal(got.stale, true); assert.equal(got.balloons.length, 1); });
});
test('after a failure we ask nobody for ten minutes, wherever they look', () => pretend(async web => {
  web.status = 500; for (const [lat, after] of [[38, 0], [38, 1], [10, 2], [50, 9]]) await assert.rejects(b.load({ lat, lon: 0 }, 1e6 + after * min, web.store)); assert.equal(web.asked, 1);
  web.status = 200; await b.load(home, 1e6 + 11 * min, web.store); assert.equal(web.asked, 2);
}));
test('blocked storage does not mean more requests', () => pretend(async web => { const pl = { lat: 1, lon: 1 }; for (const broken of [null, { getItem: () => null, setItem() { throw new Error('full'); } }]) { web.asked = 0; const at = broken ? 1e9 : 1e6; await b.load(pl, at, broken); await b.load(pl, at + min, broken); assert.equal(web.asked, 1); web.store.setItem('x', 1); } assert.equal(web.asked, 1); }));
test('a refused live feed never opens a connection', () => pretend(async web => { web.status = 429; const states = []; b.follow('Y1', () => {}, () => {}, s => states.push(s), web.store); await new Promise(r => setTimeout(r, 5)); assert.deepEqual(states, ['closed']); assert.equal(web.asked, 1); }));
test('a balloon name can never widen the live feed', () => { for (const serial of ['#', '+', 'a/b']) assert.equal(b.tidy({ ...raw, serial }), null); });
test('hanging up is final, and a refusal is not overwritten', () => {
  const was = globalThis.WebSocket; let ws; globalThis.WebSocket = class { constructor() { ws = this; this.readyState = 1; } send() {} close() { this.readyState = 3; this.onclose(); } };
  try { const heard = []; m.listen('wss://x', ['t'], () => {}, s => heard.push(s)); ws.onmessage({ data: new Uint8Array([0x20, 2, 0, 5]).buffer }); assert.deepEqual(heard, ['refused']); const quiet = []; m.listen('wss://x', ['t'], () => {}, s => quiet.push(s))(); assert.deepEqual(quiet, []); } finally { globalThis.WebSocket = was; }
});
test('we never poll, and never call the closed predictions service', () => { const code = f => text('web/src/' + f).replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ''); assert.ok(!/setInterval|\/predictions/.test(code('balloons.js'))); for (const [timer] of code('main.js').matchAll(/setInterval\(.*$/gm)) assert.ok(!/alloons|fetch|load/.test(timer)); });
test('the landing spot is read from the live feed', () => assert.deepEqual(b.landing({ last_position: [-83.9, 38.9], data: [{ time: 1, lat: 38, lon: -85 }, { time: 2, lat: 38.9, lon: -83.9 }] }), { lat: 38.9, lon: -83.9, time: 2000, path: [[38, -85], [38.9, -83.9]] }));
test('connect packet has the right bytes', () => assert.deepEqual([...m.connectPacket('A')], [0x10, 13, 0, 4, 77, 81, 84, 84, 4, 2, 0, 60, 0, 1, 65]));
test('packets survive being split and joined', () => {
  const body = 'x'.repeat(300), topic = 'sondes/Y1', one = m.packet(0x30, [0, topic.length, ...new TextEncoder().encode(topic + body)]), both = new Uint8Array([...one, ...one]);
  for (const size of [1, 7, 400, 1000]) { const read = m.reader(), out = []; for (let i = 0; i < both.length; i += size) out.push(...read(both.slice(i, i + size))); assert.equal(out.length, 2); assert.deepEqual(m.message(out[1]), { topic, text: body }); }
});
test('the more it fails, the longer we leave it alone', () => pretend(async web => {
  const wait = async (status, at) => { web.status = status; return b.load(home, at, web.store).then(() => 0, e => [(e.until - at) / min, e.why]); };
  assert.deepEqual(await wait(0, 1e6), [10, 'silent']); assert.deepEqual(await wait(500, 1e6 + 11 * min), [60, 'silent']); const later = 1e6 + 80 * min;
  assert.equal(await wait(200, later), 0); assert.deepEqual(await wait(429, later + 240 * min), [60, 'refused']); assert.deepEqual(await wait(403, later + 400 * min), [24 * 60, 'refused']); assert.equal(web.asked, 5);
}));
test('an answer we cannot read is a failure, not an empty sky', () => pretend(async web => {
  web.body = {}; assert.deepEqual((await b.load(home, 1e6, web.store)).balloons, []);
  for (const [i, body] of [{ message: 'Forbidden' }, { Y1: null }, { Y1: { name: 'new format' } }, null].entries()) await pretend(async w => { w.body = body; await assert.rejects(b.load(home, 1e6 + i, w.store)); });
}));
test('readings from hours ago are not brought back', () => pretend(async web => { await b.load(home, 1e6, web.store); web.status = 500; await assert.rejects(b.load(home, 1e6 + 200 * min, web.store)); }));
test('while we wait, following asks for nothing either', () => pretend(async web => {
  web.status = 403; await assert.rejects(b.load(home, Date.now(), web.store)); const heard = []; b.follow('Y1', () => {}, () => {}, s => heard.push(s), web.store); await new Promise(r => setTimeout(r, 5)); assert.deepEqual(heard, ['closed']); assert.equal(web.asked, 1);
}));
test('nonsense on the live feed closes it once', () => {
  const was = globalThis.WebSocket; let ws; globalThis.WebSocket = class { constructor() { ws = this; this.readyState = 1; } send() {} close() { this.readyState = 3; this.onclose(); } };
  try { const heard = []; m.listen('wss://x', ['t'], () => {}, s => heard.push(s)); ws.onmessage({ data: new Uint8Array([0x30, 255, 255, 255, 255, 255, 1]).buffer }); assert.deepEqual(heard, ['closed']); } finally { globalThis.WebSocket = was; }
});
test('a slow success does not forget that another request was refused', () => pretend(async web => {
  const was = globalThis.fetch; let slow; globalThis.fetch = u => String(u).includes('lat=38') ? (web.asked++, new Promise(r => { slow = r; })) : was(u);
  const one = b.load(home, 1e6, web.store); web.status = 429; await assert.rejects(b.load({ lat: 10, lon: 0 }, 1e6 + 1, web.store)); slow({ ok: true, status: 200, json: async () => ({ Y1: raw }) }); await one;
  await assert.rejects(b.load({ lat: 50, lon: 0 }, 1e6 + min, web.store)); assert.equal(web.asked, 2);
}));
test('a live feed that refuses us is left alone too', () => pretend(async web => {
  const was = globalThis.WebSocket; let ws; globalThis.WebSocket = class { constructor() { ws = this; this.readyState = 1; } send() {} close() { this.readyState = 3; this.onclose(); } };
  try {
    const heard = [], tap = async () => { b.follow('Y1', () => {}, () => {}, s => heard.push(s), web.store); await new Promise(r => setTimeout(r, 5)); };
    await tap(); ws.onmessage({ data: new Uint8Array([0x20, 2, 0, 5]).buffer }); await tap(); await tap(); assert.deepEqual(heard, ['refused', 'closed', 'closed']); assert.equal(web.asked, 1);
  } finally { globalThis.WebSocket = was; }
}));
