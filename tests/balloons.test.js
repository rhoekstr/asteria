import test from 'node:test'; import assert from 'node:assert/strict';
import { text } from './helpers.js'; import * as b from '../web/src/balloons.js'; import * as m from '../web/src/mqtt.js';
const raw = { serial: 'Y1', lat: 38, lon: -85, alt: 20000, vel_v: 5, vel_h: 20, heading: 90, datetime: '2026-12-26T00:00:00Z', temp: -250.9, uploader_callsign: 'N0CALL', uploader_position: '38.1,-85.1', uploader_antenna: 'x' };
test('volunteers names and positions never get past the door', () => { const t = JSON.stringify(b.tidy(raw)); assert.ok(!/uploader|N0CALL|38\.1/.test(t)); });
test('broken readings are dropped', () => { assert.equal(b.tidy(raw).temp, null); assert.equal(b.tidy({ ...raw, lat: 0, lon: 0 }), null); assert.equal(b.tidy({ ...raw, lat: 'x' }), null); });
test('rising, falling and landed', () => { assert.deepEqual([[20000, 5], [20000, -9], [20000, null], [400, -5], [400, 5]].map(([alt, up]) => b.state({ alt, up })), ['up', 'falling', 'unknown', 'down', 'up']); });
test('we ask about whole degrees only', () => assert.ok(b.askUrl({ lat: 38.2527, lon: -85.7585 }).includes('lat=38&lon=-86&')));
test('launch waves are at 11:00 and 23:00 Greenwich time', () => { assert.equal(b.nextWave(Date.UTC(2026, 11, 26, 5)).toISOString(), '2026-12-26T11:00:00.000Z'); assert.equal(b.nextWave(Date.UTC(2026, 11, 26, 11, 30)).toISOString(), '2026-12-26T23:00:00.000Z'); });
test('one request in ten minutes, and the last answer survives a refusal', async () => {
  let asked = 0, status = 200; const box = new Map(), store = { getItem: k => box.get(k) ?? null, setItem: (k, v) => box.set(k, v) }, was = globalThis.fetch, pl = { lat: 38, lon: -85 };
  globalThis.fetch = async () => { asked++; return { ok: status === 200, status, json: async () => ({ Y1: raw }) }; };
  try { await b.load(pl, 1e6, store); await b.load(pl, 1e6 + 5 * 6e4, store); assert.equal(asked, 1); status = 429; const got = await b.load(pl, 1e6 + 11 * 6e4, store); assert.equal(got.stale, true); assert.equal(got.balloons.length, 1); } finally { globalThis.fetch = was; }
});
test('we never poll, and never call the closed predictions service', () => { const s = text('web/src/balloons.js').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ''); assert.ok(!/setInterval|\/predictions/.test(s)); });
test('the landing spot is read from the live feed', () => assert.deepEqual(b.landing({ last_position: [-83.9, 38.9], data: [{ time: 1, lat: 38, lon: -85 }, { time: 2, lat: 38.9, lon: -83.9 }] }), { lat: 38.9, lon: -83.9, time: 2000, path: [[38, -85], [38.9, -83.9]] }));
test('connect packet has the right bytes', () => assert.deepEqual([...m.connectPacket('A')], [0x10, 13, 0, 4, 77, 81, 84, 84, 4, 2, 0, 60, 0, 1, 65]));
test('packets survive being split and joined', () => {
  const body = 'x'.repeat(300), topic = 'sondes/Y1', one = m.packet(0x30, [0, topic.length, ...new TextEncoder().encode(topic + body)]), both = new Uint8Array([...one, ...one]);
  for (const size of [1, 7, 400, 1000]) { const read = m.reader(), out = []; for (let i = 0; i < both.length; i += size) out.push(...read(both.slice(i, i + size))); assert.equal(out.length, 2); assert.deepEqual(m.message(out[1]), { topic, text: body }); }
});
