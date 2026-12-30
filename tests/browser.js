/* A pretend browser, just big enough to run the real main.js: pages, clicks, history and a canvas that notices bad numbers. Nothing goes over the network. */
import { text, json } from './helpers.js';
const found = {}, on = {}, listed = new Map(); let waiting = [], ahead = 0;
const since = performance.now.bind(performance); performance.now = () => since() + ahead;   // one clock for the page and its frames, however slow the computer is
export const asked = [], bad = [], gate = { crowd: null }, flags = { balloons: true };   // flags stand in for data/feeds.json
let round = 0, marks = '';
const canvas = new Proxy({}, { get: (t, k) => k in t ? t[k] : (...a) => {
  if (a.some(x => typeof x === 'number' && !Number.isFinite(x))) bad.push(`${k}(${a})`); if (k === 'arc') { round = Math.max(round, a[2]); marks += a.slice(0, 2).map(x => x.toFixed(2)) + ' '; }
  return k === 'measureText' ? { width: a[0].length * 7 } : /^create(Radial|Linear)Gradient$/.test(k) ? { addColorStop() {} } : /^(get|create)ImageData$/.test(k) ? { data: new Uint8ClampedArray(4 * a.at(-1) * a.at(-2)) } : undefined;
}, set: (t, k, v) => { t[k] = v; return true; } });
class Thing {
  constructor() { Object.assign(this, { dataset: {}, children: [], style: { setProperty() {}, removeProperty() {} }, attributes: {}, value: '', textContent: '', innerHTML: '', hidden: false, max: '720', offsetWidth: 100, offsetHeight: 40, scrollTop: 0, heard: {}, classList: { toggle() {} } }); }
  setAttribute(k, x) { this.attributes[k] = x; } getAttribute(k) { return this.attributes[k] ?? null; } addEventListener(n, f) { (this.heard[n] ||= []).push(f); }
  getBoundingClientRect() { return { left: 0, top: 10, width: 800, height: 600 }; } getContext() { return canvas; } querySelector(q) { return q === 'h2' && title() ? Object.assign(new Thing(), { textContent: title() }) : null; } querySelectorAll() { return []; }
  focus() {} contains() { return false; } setPointerCapture() {} get parentElement() { return this; } scrollIntoView() {} showModal() {} close() {}
}
const define = (k, value) => Object.defineProperty(globalThis, k, { value, writable: true, configurable: true });
const listen = (n, f) => (on[n] ||= []).push(f), real = new Set(text('web/index.html').match(/id="\w+"/g).map(x => x.slice(4, -1)));
const at = id => real.has(id) ? found[id] ||= new Thing() : null;
define('Path2D', class {}); define('window', globalThis); define('innerHeight', 800); define('devicePixelRatio', 1);
define('document', { getElementById: at, querySelector: () => new Thing(), querySelectorAll: () => [], createElement: tag => tag === 'canvas' ? { getContext: () => canvas } : { innerHTML: '', content: { children: [1] } }, addEventListener: (n, f) => { (listed.get(n) || listed.set(n, []).get(n)).push(f); }, activeElement: null, hidden: false, body: new Thing() });
define('matchMedia', () => ({ matches: false, addEventListener() {} })); define('ResizeObserver', class { observe() {} }); define('getComputedStyle', () => ({})); define('scrollBy', () => {}); define('scrollTo', () => {});
define('addEventListener', listen); define('removeEventListener', () => {}); define('requestAnimationFrame', f => waiting.push(f)); define('setInterval', () => 0);
define('navigator', { onLine: true, permissions: { query: async () => ({ state: 'denied' }) } });
const kept = new Map(); define('localStorage', { getItem: k => kept.get(k) ?? null, setItem: (k, x) => kept.set(k, String(x)), removeItem: k => kept.delete(k), clear: () => kept.clear() });
const steps = [{ hash: '', state: null }]; let step = 0; const hashOf = u => u.startsWith('#') ? u : '';
define('location', { get hash() { return steps[step].hash; }, get href() { return steps[step].hash || '/'; }, pathname: '/', search: '' });
define('history', { get state() { return steps[step].state; }, pushState: (state, _, u) => { steps.length = ++step; steps.push({ hash: hashOf(u), state }); }, replaceState: (state, _, u) => { steps[step] = { hash: hashOf(u), state }; }, back: () => setTimeout(() => { step--; on.popstate.forEach(f => f()); }) });
define('fetch', async url => {
  asked.push(url); if (url.includes('crowd') && gate.crowd) await gate.crowd;
  if (url.endsWith('feeds.json')) return { ok: true, json: async () => flags, text: async () => JSON.stringify(flags) };
  if (url.startsWith('data/')) return { ok: true, text: async () => text('web/' + url), json: async () => json('web/' + url) };
  const now = new Date().toISOString(), list = json('web/data/balloons-sample.json').balloons.map(b => ({ serial: b.id, lat: b.lat, lon: b.lon, alt: b.alt, vel_v: b.up, vel_h: b.speed, heading: b.heading, datetime: now, temp: b.temp })); return { ok: true, json: async () => list, text: async () => JSON.stringify(list) };
});

export const wait = ms => new Promise(r => setTimeout(r, ms));
export const html = () => found.panel?.innerHTML || '', title = () => /<h2[^>]*>(.*?)<\/h2>/.exec(html())?.[1];
export const has = go => html().includes(`data-go="${go}"`);
export const buttons = kind => [...html().matchAll(/data-go="([^"]+)"/g)].map(m => m[1]).filter(x => x.startsWith(kind));
export const place = () => /<span>([^<]*)<\/span><button data-go="step/.exec(html())?.[1];
export const count = () => /id="count">([^<]*)/.exec(html())?.[1];
export const depth = () => step;                                            // how many steps the browser's Back could take
/** Draw some frames, and give back the size of the largest circle drawn, which on a globe is Earth. */
export const frames = (n = 1) => { for (let i = 0; i < n; i++) { round = 0; marks = ''; ahead += 50; const now = waiting; waiting = []; now.forEach(f => f(performance.now())); } return round; };
/** Where the last frame put its circles, to tell whether the picture moved. */
export const drawn = () => marks;
export const fire = (id, name, e = {}) => { listed.get(name)?.forEach(f => f(e)); at(id).heard[name].forEach(f => f({ preventDefault() {}, ...e })); };
/** Press a button in the panel. It has to be there. */
export async function press(go) { if (!has(go)) throw new Error(`No button "${go}" under "${title()}"`); fire('panel', 'click', { target: { closest: () => ({ dataset: { go: go.replaceAll('&#39;', "'") } }) } }); await wait(5); }
export async function choose(filter, value) { fire('panel', 'change', { target: { dataset: { filter }, value } }); await wait(5); }
/** Press + or -, or give the wheel a turn. The page rests for a moment after it changes view. */
export async function zoom(key, times = 1, repeat = false) { for (let i = 0; i < times; i++) { fire('c', 'keydown', { key, repeat }); await wait(5); } }
export async function wheel(deltaY) { fire('c', 'wheel', { deltaY, deltaMode: 0 }); await wait(5); }
/** Tap the picture at a point. */
export function tap(x, y, pointerType = 'touch') { const e = { pointerId: 1, clientX: x, clientY: y + 10, pointerType }; fire('c', 'pointerdown', e); fire('c', 'pointerup', e); fire('c', 'click', e); }
export const words = id => at(id).title;
export async function browser(by) { step += by; on.popstate.forEach(f => f()); await wait(20); }
let nav; const plain = document.querySelector; document.querySelector = q => q === 'nav' ? nav ||= new Thing() : plain(q);
export async function view(name) { listed.get('click')?.forEach(f => f({})); nav.heard.click.forEach(f => f({ target: { closest: () => ({ dataset: { view: name } }) } })); await wait(5); }
export async function open(hash = '') { steps[0].hash = hash; await import('../web/src/main.js'); await wait(60); frames(2); }
