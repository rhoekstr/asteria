/* Cartoons of spacecraft, each after the real one. One set of shapes serves the picture and the cards.
   Each shape is [path, fill, line]. The middle is 0,0 and nothing goes past 60 across or 40 up. No gold: that means you, or the thing you chose. */
const PALE = '#efeaff', GRAY = '#b9b1d6', DIM = '#7d74ac', DARK = '#453c74', FOIL = '#c08f74', CELL = '#5f74d8', CELL2 = '#8fa2f2', RED = '#d9546a';
const box = (x, y, w, h) => `M${x} ${y}h${w}v${h}h${-w}Z`, disc = (x, y, r, q = r) => `M${x - r} ${y}a${r} ${q} 0 1 0 ${2 * r} 0a${r} ${q} 0 1 0 ${-2 * r} 0Z`, rod = (...p) => 'M' + p.join('L');
const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
/** A solar wing: a blue panel with its cells marked. */
const wing = (x, y, w, h, across = Math.max(2, Math.round(w / 9))) => [[box(x, y, w, h), CELL, PALE], [many(across - 1, i => `M${x + w * (i + 1) / across} ${y}v${h}`) + `M${x} ${y + h / 2}h${w}`, null, CELL2]];
/** A round wing made of slices, like a paper fan. */
const fan = (x, y, r) => [[disc(x, y, r), CELL, PALE], [many(10, i => { const a = i * Math.PI / 5; return `M${x} ${y}L${(x + r * Math.cos(a)).toFixed(1)} ${(y + r * Math.sin(a)).toFixed(1)}`; }), null, CELL2]];
/** A dish seen from a little to one side. */
const dish = (x, y, r, q = r * .42) => [[disc(x, y, r, q), PALE, GRAY], [disc(x, y + q * .12, r * .62, q * .55), GRAY], [rod(`${x - r * .45} ${y}`, `${x} ${y - q - 7}`, `${x + r * .45} ${y}`), null, PALE], [disc(x, y - q - 7, 2.2), PALE]];

const SHAPES = {
  voyager: [[rod('8 6', '58 -20'), null, GRAY], [many(5, i => `M${18 + i * 9} ${-1.5 - i * 4.7}l4 5`), null, DIM], [rod('-8 8', '-38 22'), null, GRAY], [box(-50, 17, 16, 9), DARK, GRAY], [many(3, i => `M${-46 + i * 4} 17v9`), null, DIM], [rod('-4 12', '-20 38'), null, GRAY], [rod('0 12', '8 39'), null, GRAY],
    [rod('9 9', '30 20'), null, GRAY], [box(28, 15, 11, 11), GRAY, PALE], [disc(33.5, 26, 3), DARK, PALE], ['M-13 2H13L10 13H-10Z', DARK, GRAY], [disc(0, 8, 3.4), FOIL, PALE], ...dish(0, -8, 27, 13)],
  pioneer: [[rod('-6 8', '-46 26'), null, GRAY], [box(-56, 21, 11, 11), DARK, GRAY], [rod('6 8', '46 26'), null, GRAY], [box(45, 21, 11, 11), DARK, GRAY], [rod('0 10', '0 39'), null, GRAY], [disc(0, 38, 1.8), PALE], ['M-12 1H12L15 9L8 15H-8L-15 9Z', FOIL, PALE], ...dish(0, -8, 30, 13)],
  horizons: [['M-34 14L22 2L34 20L-18 34Z', FOIL, PALE], ['M-34 14L-18 34L-18 27L-31 11Z', DARK, GRAY], [rod('28 11', '39 9'), null, GRAY], ['M38 3L57 -1L59 10L40 15Z', DARK, GRAY], [many(4, i => `M${42 + i * 4} ${2.2 - i * .9}l2 11.5`), null, DIM], [disc(-12, 24, 4), DARK, PALE], ...dish(-4, -4, 25, 12)],
  lucy: [...fan(-37, 0, 21), ...fan(37, 0, 21), [rod('-16 0', '16 0'), null, GRAY], [box(-9, -12, 18, 24), FOIL, PALE], [disc(0, 19, 5), DARK, PALE], [rod('0 12', '0 15'), null, GRAY], ...dish(0, -14, 13, 6)],
  psyche: [[rod('-22 0', '22 0'), null, GRAY], ...[-1, 1].flatMap(s => [...wing(s * 39 - 19, -6, 38, 12, 4), ...wing(s * 38 - 6, -22, 12, 15, 2), ...wing(s * 38 - 6, 7, 12, 15, 2)]), [box(-11, -13, 22, 27), GRAY, PALE], [box(-11, -13, 22, 6), DARK], [disc(0, 7, 5.5), PALE, DIM], ['M-4 14L0 31L4 14Z', 'rgba(143,205,255,.55)']],
  clipper: [...wing(-60, -7, 46, 14, 6), ...wing(14, -7, 46, 14, 6), [rod('-14 0', '14 0'), null, GRAY], [box(-8, -10, 16, 32), FOIL, PALE], [box(-8, 3, 16, 5), DARK], [rod('8 18', '24 30'), null, GRAY], [disc(24, 30, 1.8), PALE], ...dish(0, -15, 15, 7)],
  juice: [[rod('-20 0', '20 0'), null, GRAY], ...[-1, 1].flatMap(s => [...wing(s * 38 - 20, -6, 40, 12, 5), ...wing(s * 36 - 6, -22, 12, 15, 2), ...wing(s * 36 - 6, 7, 12, 15, 2)]), [rod('5 14', '20 38'), null, GRAY], [box(-10, -10, 20, 25), DARK, GRAY], [box(-10, 4, 20, 4), FOIL], ...dish(0, -12, 14, 6.5)],
  parker: [[rod('-7 0', '-33 -4'), null, GRAY], [rod('7 0', '33 -4'), null, GRAY], [rod('-7 8', '-26 26'), null, GRAY], [rod('7 8', '26 26'), null, GRAY], ['M-9 -16H9L12 6H-12Z', DARK, GRAY], [rod('-9 -16', '12 6'), null, DIM], [rod('9 -16', '-12 6'), null, DIM], ['M-12 6H12L10 24H-10Z', FOIL, PALE], ['M-12 9L-27 13L-26 19L-11 16Z', CELL, PALE], ['M12 9L27 13L26 19L11 16Z', CELL, PALE], [rod('0 24', '0 39'), null, GRAY], [box(-28, -24, 56, 8), PALE, GRAY], [box(-28, -18, 56, 3), DARK]],
  car: [['M-52 14C-52 4 -44 1 -30 -1L-16 -3C-8 -14 4 -16 15 -14L26 -3C40 -2 51 2 52 13C52 19 48 20 44 20H-46C-50 20 -52 18 -52 14Z', RED, '#ffb3bd'], ['M-14 -3C-7 -12 2 -14 8 -13.500L9 -3Z', '#a9d8ff', PALE], ['M12 -3L13 -13L23 -3Z', DARK], [disc(4, -9, 5.5), PALE, GRAY], [disc(2.5, -9, 2.8, 3.2), DARK], ['M-1 -3C0 -5 9 -5 11 -3Z', PALE], [disc(-32, 19, 9.5), DARK, GRAY], [disc(-32, 19, 4), GRAY], [disc(33, 19, 9.5), DARK, GRAY], [disc(33, 19, 4), GRAY], [disc(-49, 9, 2.2), PALE], [rod('16 5', '27 5'), null, '#ffb3bd']],
};
const LIKE = { 'Voyager 1': 'voyager', 'Voyager 2': 'voyager', 'Pioneer 10': 'pioneer', 'Pioneer 11': 'pioneer', 'New Horizons': 'horizons', Lucy: 'lucy', Psyche: 'psyche', 'Europa Clipper': 'clipper', JUICE: 'juice', 'Parker Solar Probe': 'parker', "Starman's Tesla": 'car' };
export const craftOf = x => SHAPES[LIKE[x.name]] || null;

/** On the picture. `size` is half its width. */
const paths = new Map(), path = d => { if (!paths.has(d)) paths.set(d, new Path2D(d)); return paths.get(d); };
export function sketch(g, shapes, x, y, size, back) {
  g.save(); g.translate(x, y); g.scale(size / 60, size / 60); g.lineJoin = g.lineCap = 'round';
  if (back) { g.strokeStyle = back; g.lineWidth = 360 / size; for (const [d, fill] of shapes) if (fill) g.stroke(path(d)); }   // a dark edge, to stand clear of what is behind
  for (const [d, fill, line] of shapes) { if (fill) { g.fillStyle = fill; g.fill(path(d)); } if (line) { g.strokeStyle = line; g.lineWidth = Math.max(1.2, 45 / size); g.stroke(path(d)); } }
  g.restore();
}
/** On a card. */
export const picture = shapes => `<svg class="craft" viewBox="-64 -44 128 88" aria-hidden="true" stroke-width="1.2" stroke-linejoin="round" stroke-linecap="round">${shapes.map(([d, fill, line]) => `<path d="${d}" fill="${fill || 'none'}"${line ? ` stroke="${line}"` : ''}/>`).join('')}</svg>`;
