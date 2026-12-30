/* What can be drawn over your sky, one layer at a time: the constellations, the Milky Way, or the path the planets keep to. Nothing is drawn until someone asks. */
import { RAD, TAU, unit } from './orbit.js';
import { over, spread, tilted } from './far.js';
import { GOLD, SOFT, disc, glow, say } from './draw.js';

export const LAYERS = {
  c: { short: 'Constellations', text: 'Tap one, or choose it below, for its story and when to look for it. Everyone draws the lines a little differently, and these are ours. The satellites are put away to make room. Press Satellites to bring them back.' },
  m: { short: 'Milky Way', text: 'The soft band is our own galaxy, seen from inside. You need a dark place, far from city lights. It is widest toward its middle, in Sagittarius.' },
  e: { short: 'Path of the planets', text: 'The Sun, the Moon and all the planets stay close to this line, because they circle in nearly the same flat plane. A bright light on it that does not twinkle is most likely a planet.' },
};

/** One object for each constellation. `dir` points to its middle. Lines are drawn by us, because no set of lines is official. */
export const figures = info => Object.entries(info || {}).map(([name, f]) => {
  const lines = f.lines.map(l => l.map(([ra, dec]) => unit(dec, ra))), all = lines.flat(), sum = [0, 1, 2].map(i => all.reduce((n, p) => n + p[i], 0)), n = Math.hypot(...sum), dir = sum.map(x => x / n);
  return { ...f, name, figure: true, lines, dots: f.dots.map(([ra, dec, mag]) => ({ dir: unit(dec, ra), mag })), dir, dec: Math.asin(dir[2]) / RAD, mag: 2.5, el: -90, az: 0 };
});

/** Every 5 degrees around the sky, for the two lines that go all the way around. */
const ROUND = Array.from({ length: 73 }, (_, i) => i * 5 * RAD), BAND = ROUND.map(a => spread(a)), PATH = ROUND.map(a => tilted(a));

/** The ones to name first when there is not room for all. */
const KNOWN = ['Orion', 'Ursa Major', 'Crux', 'Cassiopeia', 'Scorpius', 'Leo', 'Cygnus', 'Taurus', 'Sagittarius', 'Gemini', 'Pegasus', 'Canis Major', 'Centaurus', 'Ursa Minor', 'Lyra', 'Aquila', 'Boötes', 'Virgo', 'Perseus', 'Andromeda'], fame = f => (KNOWN.indexOf(f.name) + 99) % 99;
/** Draw the layer that is on, and the chosen constellation in gold even if its layer is off. `at` turns a place in the sky into a place in the picture. */
export function overlay(v, { layer, figures: all, sel, place, d, sunEl, at, X, Y, R, small }) {
  if (!layer && !sel?.figure) return; const { g } = v, day = sunEl > -8, spot = dir => { const l = over(place, dir, d); return { ...l, p: at(l.az, l.el) }; };
  g.save(); g.beginPath(); g.arc(X, Y, R, 0, TAU); g.clip(); g.lineCap = g.lineJoin = 'round';
  const line = (points, color, wide, dash = []) => { g.strokeStyle = color; g.lineWidth = wide; g.setLineDash(dash); g.beginPath(); points.forEach((q, i) => { const was = points[i - 1]; if (was && (was.el > 0 || q.el > 0)) g.lineTo(...q.p); else g.moveTo(...q.p); }); g.stroke(); g.setLineDash([]); };
  const trace = (points, color, wide, dash) => { if (day) line(points, 'rgba(27,22,54,.5)', wide + 3); line(points, color, wide, dash); };      // by day a pale line needs a dark one under it
  if (layer === 'm') { const band = BAND.map(spot), mid = band[0]; for (let wide = 2; wide < 18; wide++) line(band, `rgba(226,222,255,${day ? .006 : .0155})`, R * wide * .022); if (mid.el > -10 && !day) glow(g, ...mid.p, 0, R * .3, '#ffe2be', '30'); }
  if (layer === 'e') trace(PATH.map(spot), day ? '#f6f2ff' : 'rgba(246,242,255,.55)', 1.5, [2, 7]);
  const shown = (layer === 'c' ? all : [sel]).filter(f => f?.figure).map(f => ({ f, on: f === sel, mid: spot(f.dir), lines: f.lines.map(l => l.map(spot)) })).filter(x => x.lines.flat().some(q => q.el > 0));
  const named = new Set(shown.filter(x => x.mid.el > 12).sort((a, b) => fame(a.f) - fame(b.f)).slice(0, R < 260 ? 6 : 12).map(x => x.f));
  for (const { f, on, mid, lines } of shown) {
    lines.forEach(l => trace(l, on ? GOLD : day ? '#e4dfff' : 'rgba(190,184,240,.5)', on ? 2 : 1.2));
    for (const q of f.dots) { const s = spot(q.dir); if (s.el > 0) disc(g, ...s.p, Math.max(1.1, 3 - q.mag * .5) * small, '#e6e6ff'); }
    const tip = lines.flat().filter(q => q.el > 0).reduce((a, b) => b.p[0] > a.p[0] ? b : a);      // the name goes beside the figure, not on it
    v.marks.push({ x: tip.p[0], y: tip.p[1], r: 2, item: f, quiet: true }); if (on || named.has(f)) say(v, f.name, ...tip.p, 2, on ? GOLD : SOFT, on ? -.8 : 1.5);
    if (mid.el > 0) v.marks.push({ x: mid.p[0], y: mid.p[1], r: 1, item: f, quiet: true, el: mid.el, az: mid.az, small: true });
    lines.forEach(l => l.forEach((q, i) => { if (!i || q.el < 0 || l[i - 1].el < 0) return; const a = l[i - 1].p, n = Math.max(1, Math.round(Math.hypot(q.p[0] - a[0], q.p[1] - a[1]) / 24)); for (let k = 0; k < n; k++) { const t = (k + .5) / n; v.marks.push({ x: a[0] + (q.p[0] - a[0]) * t, y: a[1] + (q.p[1] - a[1]) * t, r: 1, item: f, quiet: true }); } }));      // so that a tap anywhere along a line counts
  }
  g.restore();
}
