import test from 'node:test'; import assert from 'node:assert/strict';
import { json } from './helpers.js'; import * as place from '../web/src/place.js'; import { askUrl } from '../web/src/balloons.js';
const cities = json('web/data/places.json'), box = (start = {}) => ({ all: { ...start }, get(k) { return this.all[k] ?? null; }, set(k, x) { this.all[k] = x; } });

test('every city has a time zone that works', () => { for (const p of cities) assert.ok(new Date().toLocaleString('en', { timeZone: p.zone }) && p.zone, p.name); });
test('a person’s own position is rounded, and SondeHub hears only the nearest city', () => {
  const me = place.fromDevice(35.37341, -83.22599, cities), city = cities.find(p => p.name === 'Asheville');
  assert.deepEqual([me.lat, me.lon], [35.4, -83.2]); assert.deepEqual(me.askAs, { lat: city.lat, lon: city.lon }); assert.equal(askUrl(me), askUrl(city));
});
test('far from every city, SondeHub hears a rough area only', () => assert.deepEqual(place.fromDevice(-23.7, 133.88, cities).askAs, { lat: -20, lon: 130 }));
test('a place is remembered, and an old or broken note is ignored', () => {
  const s = box(), me = place.fromDevice(35.37, -83.23, cities); place.save(s, me);
  assert.deepEqual([place.opening(s, cities).lat, place.opening(s, cities).mine], [35.4, true]);
  place.save(s, place.fromCity(cities[3])); assert.equal(place.opening(s, cities).name, cities[3].name);
  assert.equal(place.opening(box({ 'asteria place': 'my location x' }), cities, 'Europe/Paris').name, 'Paris');
  assert.equal(place.opening(box(), cities, 'Europe/Paris').guessed, true);
});
test('search forgives accents and finds second words', () => {
  const names = q => place.search(q, cities).map(p => p.name);
  assert.deepEqual(names('sao'), ['São Paulo']); assert.deepEqual(names('york'), ['New York']); assert.deepEqual(names('zzz'), []);
});
