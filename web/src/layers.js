/* What can be drawn over your sky, one layer at a time: the constellations, the Milky Way, or the path the planets keep to. Nothing is drawn until someone asks. */
import { RAD, TAU, unit } from './orbit.js';
import { over, spread, tilted } from './far.js';
import { GOLD, SOFT, disc, glow, say } from './draw.js';

export const LAYERS = {
  c: { short: 'Constellations', text: 'Tap one, or choose it below, for its story and when to look for it. Everyone draws the lines a little differently, and these are ours. The satellites are put away while it is on.' },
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

/** Draw the layer that is on, and the chosen constellation in gold even if its layer is off. `at` turns a place in the sky into a place in the picture. */
export function overlay(v, { layer, figures: all, sel, place, d, at, X, Y, R, small }) {
  if (!layer && !sel?.figure) return; const { g } = v, spot = dir => { const l = over(place, dir, d); return { ...l, p: at(l.az, l.el) }; };
  g.save(); g.beginPath(); g.arc(X, Y, R, 0, TAU); g.clip(); g.lineCap = g.lineJoin = 'round';
  const trace = (points, color, wide, dash = []) => { g.strokeStyle = color; g.lineWidth = wide; g.setLineDash(dash); g.beginPath(); points.forEach((q, i) => { const was = points[i - 1]; if (was && (was.el > 0 || q.el > 0)) g.lineTo(...q.p); else g.moveTo(...q.p); }); g.stroke(); g.setLineDash([]); };
  if (layer === 'm') { const band = BAND.map(spot); for (let wide = 2; wide < 18; wide++) trace(band, 'rgba(226,222,255,.0155)', R * wide * .022); const mid = band[0]; if (mid.el > -10) glow(g, ...mid.p, 0, R * .3, '#ffe2be', '30'); }
  if (layer === 'e') trace(PATH.map(spot), 'rgba(246,242,255,.55)', 1.5, [2, 7]);
  const drawn = layer === 'c' ? all : sel?.figure ? [sel] : [];
  for (const f of drawn) {
    const on = f === sel, lines = f.lines.map(l => l.map(spot)); if (!lines.flat().some(q => q.el > 0)) continue;
    lines.forEach(l => trace(l, on ? GOLD : 'rgba(190,184,240,.5)', on ? 2 : 1.2));
    for (const q of f.dots) { const s = spot(q.dir); if (s.el > 0) disc(g, ...s.p, Math.max(1.1, 3 - q.mag * .5) * small, '#e6e6ff'); }
    lines.forEach(l => l.forEach((q, i) => { if (!i || q.el < 0 || l[i - 1].el < 0) return; const a = l[i - 1].p, n = Math.max(1, Math.round(Math.hypot(q.p[0] - a[0], q.p[1] - a[1]) / 24)); for (let k = 0; k < n; k++) { const t = (k + .5) / n; v.marks.push({ x: a[0] + (q.p[0] - a[0]) * t, y: a[1] + (q.p[1] - a[1]) * t, r: 1, item: f, quiet: true }); } }));      // so that a tap anywhere along a line counts
    const mid = spot(f.dir); if (mid.el > 4) { v.marks.push({ x: mid.p[0], y: mid.p[1], r: 2, item: f, quiet: true, el: mid.el, az: mid.az, small: true }); say(v, f.name, ...mid.p, 2, on ? GOLD : SOFT, on ? -.8 : 1.5); }
  }
  g.restore();
}
