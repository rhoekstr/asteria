import test from 'node:test'; import assert from 'node:assert/strict';
import { behind, apart, reader } from '../web/src/compass.js'; import { declination } from '../web/src/north.js';
const close = (a, b, by = .01) => assert.ok(Math.abs(((a - b) % 360 + 540) % 360 - 180) < by, `${a} is not ${b}`);

test('the back of the phone points where the standard says', () => {
  let b = behind(0, 90, 0); close(b.az, 0); close(b.el, 0);                  // upright, facing north
  b = behind(0, 130, 0); close(b.az, 0); close(b.el, 40);                    // tipped back, so the back looks up
  b = behind(270, 120, 0); close(b.az, 90); close(b.el, 30);                 // the same, facing east
  close(behind(12, 0, 0).el, -90);                                           // flat on a table
  b = behind(180, 0, 90); close(b.az, 90); close(b.el, 0);                   // on its side: the standard says alpha is 270 minus the heading
});
test('an iPhone finds north while held low, then keeps it when raised, whatever its compass says then', () => {
  const read = reader(-6), at = (alpha, beta, heading, off = 10) => ({ alpha, beta, gamma: 0, webkitCompassHeading: heading, webkitCompassAccuracy: off }); let r;
  assert.equal(read(at(50, 120, 10)).ready, false);
  r = read(at(50, 30, 100)); assert.ok(r.ready && r.sure); close(r.az, 94);
  for (let i = 0; i < 60; i++) r = read(at(50, 130, 280)); close(r.az, 94, .1); close(r.el, 40, .1);
  for (let i = 0; i < 60; i++) r = read(at(20, 130, 0)); close(r.az, 124, .1);
  assert.equal(read(at(20, 130, 0, 40)).sure, false); assert.equal(read(at(20, 130, 0, -1)).sure, false);
});
test('other phones must say their reading is about north', () => {
  const e = { alpha: 270, beta: 120, gamma: 0 }; assert.equal(reader(0)({ ...e, absolute: false }), null); assert.equal(reader(0)({ alpha: null, beta: null, gamma: null }), null); close(reader(5)({ ...e, absolute: true }).az, 95);
});
test('steadying goes the short way round north', () => { const read = reader(0), at = alpha => ({ alpha, beta: 120, gamma: 0, absolute: true }); read(at(5)); const r = read(at(355)); assert.ok(r.az > 354 || r.az < 6, String(r.az)); });
test('angles between directions', () => { close(apart({ az: 350, el: 0 }, { az: 10, el: 0 }), 20); close(apart({ az: 0, el: 90 }, { az: 200, el: 60 }), 30); });
test('magnetic north matches published values', () => {
  // NOAA's test values for WMM2025: https://www.ncei.noaa.gov/sites/default/files/2025-02/WMM2025_TEST_VALUES.txt
  for (const [lat, lon, published, by] of [[0, 120, -.16, .5], [80, 0, 1.28, 2.5], [-80, 240, 68.78, 2.5]]) close(declination(lat, lon, 2025), published, by);
});
