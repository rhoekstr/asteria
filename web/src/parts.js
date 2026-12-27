/* What the spacecraft drawings are made of. Each part is a shape, or a few: [path, fill, line]. */
export const PALE = '#efeaff', GRAY = '#b9b1d6', DIM = '#7d74ac', DARK = '#453c74', FOIL = '#c08f74', CELL = '#5f74d8', CELL2 = '#8fa2f2', RED = '#d9546a';
export const box = (x, y, w, h) => `M${x} ${y}h${w}v${h}h${-w}Z`, disc = (x, y, r, q = r) => `M${x - r} ${y}a${r} ${q} 0 1 0 ${2 * r} 0a${r} ${q} 0 1 0 ${-2 * r} 0Z`, rod = (...p) => 'M' + p.join('L');
export const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
/** A solar wing: a blue panel with its cells marked. */
export const wing = (x, y, w, h, across = Math.max(2, Math.round(w / 9))) => [[box(x, y, w, h), CELL, PALE], [many(across - 1, i => `M${x + w * (i + 1) / across} ${y}v${h}`) + `M${x} ${y + h / 2}h${w}`, null, CELL2]];
/** A round wing made of slices, like a paper fan. */
export const fan = (x, y, r) => [[disc(x, y, r), CELL, PALE], [many(10, i => { const a = i * Math.PI / 5; return `M${x} ${y}L${(x + r * Math.cos(a)).toFixed(1)} ${(y + r * Math.sin(a)).toFixed(1)}`; }), null, CELL2]];
/** A dish seen from a little to one side. */
export const dish = (x, y, r, q = r * .42) => [[disc(x, y, r, q), PALE, GRAY], [disc(x, y + q * .12, r * .62, q * .55), GRAY], [rod(`${x - r * .45} ${y}`, `${x} ${y - q - 7}`, `${x + r * .45} ${y}`), null, PALE], [disc(x, y - q - 7, 2.2), PALE]];
