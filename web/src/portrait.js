/* Small portraits of moons and dwarf planets for their cards, north up, made of the same kind of shapes as the spacecraft in craft.js.
   Only worlds that a spacecraft has seen close up are here, and Haumea, whose shape and ring were measured as it passed in front of a star. The rest get none, because nobody knows what they look like. */
import { disc, many, rod } from './parts.js';

const EDGE = 'rgba(246,242,255,.35)', NIGHT = 'rgba(27,22,54,.3)', R = 36;
const ball = color => [disc(0, 0, R), color, EDGE], night = ['M18 -31.2A36 36 0 1 1 -31.2 18A35.3 35.3 0 0 0 18 -31.2Z', NIGHT];
const spots = (color, ...list) => [list.map(([x, y, r, q]) => disc(x, y, r, q)).join(''), color];
const pits = (dark, light, ...list) => [spots(light, ...list.map(([x, y, r]) => [x - r * .2, y - r * .2, r * 1.2])), spots(dark, ...list)];
/** Everything above a height, or below it, out to the edge. */
const cap = (y, color, dip = 6, top = true) => { const x = Math.sqrt(R * R - y * y).toFixed(1); return [`M${-x} ${y}A36 36 0 0 ${top ? 1 : 0} ${x} ${y}Q0 ${y + dip} ${-x} ${y}Z`, color]; };
const rays = (x, y, r, n, color) => [many(n, i => { const a = i / n * 2 * Math.PI + .3; return rod(`${x} ${y}`, `${(x + r * Math.cos(a)).toFixed(1)} ${(y + r * Math.sin(a)).toFixed(1)}`); }), null, color];

const FACES = {
  Moon: [ball('#efeaff'), spots('#b5adcb', [-9, -16, 10, 8.5], [6, -15, 6.5], [14, -5, 9, 7], [26, -11, 3.6, 4.5], [-23, -3, 8, 14], [-9, 14, 9, 6], [-20, 13, 4.5], [23, 4, 4.5, 7], [16, 8, 4], [0, -28, 14, 1.8]), rays(-4, 25, 9, 7, '#ffffff'), spots('#ffffff', [-4, 25, 2.4], [-13, -3, 2.2])],
  Io: [ball('#f3e08a'), cap(-27, '#d9bd74', 5), cap(27, '#d9bd74', -5, false), spots('#fff3c4', [-14, -9, 9, 6], [12, 16, 11, 6]), spots('#d9735a', [14, -6, 10, 9]), spots('#f0cf78', [14, -6, 6.5, 6]), spots('#4b3a3f', [14, -6, 2.6], [-12, 5, 4, 3], [-24, -10, 2], [2, 24, 2.4], [-3, -21, 2.6, 1.8], [25, 12, 1.8], [-20, 17, 2])],
  Europa: [ball('#efe6d6'), spots('#dccbb2', [-10, 8, 14, 9], [16, -12, 9, 7]), ['M-33 -12Q-4 -2 30 -18M-34 6Q0 -14 33 10M-20 -29Q-8 4 -22 27M-2 -35Q10 -4 6 34M-30 19Q2 10 31 17M22 -27Q8 2 25 24', null, '#b57f62'], spots('#fffaf0', [9, 14, 3], [-13, -15, 2.4])],
  Ganymede: [ball('#c8bba8'), spots('#8d7f74', [-9, -13, 15, 12], [17, 5, 8, 11], [-15, 18, 8, 6]), ['M-32 5Q-4 2 14 -31M-27 10Q0 8 20 -28', null, '#e6dccb'], cap(-30, '#e9e4dc', 4), rays(8, 22, 8, 8, '#f6f0e6'), spots('#fffaf0', [8, 22, 2.6], [-21, -3, 2], [23, -14, 2.2])],
  Callisto: [ball('#8f847f'), [disc(-8, -8, 15, 14) + disc(-8, -8, 10.5, 9.8), null, '#b9aea7'], spots('#e6dcd2', [-8, -8, 5.5, 5], [15, 8, 2.6], [22, -8, 2], [5, 22, 3], [-18, 15, 2.2], [9, -25, 2], [-25, 2, 1.6], [26, 13, 1.6], [-5, 11, 1.7], [11, -5, 1.6], [-11, 27, 1.8], [17, 23, 1.6], [-17, -26, 1.7])],
  Mimas: [ball('#d5d2dc'), ...pits('#aaa5b8', '#ecebf2', [-20, -8, 4], [-14, 17, 5], [-27, 8, 3], [2, 26, 3.6], [-6, -26, 3.4], [-8, 2, 3], [20, 21, 3]), spots('#f1eff6', [13, -4, 13.5]), spots('#a19bb2', [13.6, -3.5, 11.5]), spots('#efedf5', [13, -4, 2.8])],
  Enceladus: [[many(5, i => `M${-8 + i * 4} 34l${-5 + i * 2.5} 9`), null, 'rgba(190,226,255,.8)'], ball('#f4f8ff'), ...pits('#d3dcec', '#ffffff', [-12, -23, 3.6], [6, -27, 2.6], [-22, -10, 3], [15, -17, 2.8]), ['M-30 4Q0 -4 32 2M-10 -8Q4 0 2 12', null, '#c3d3ec'], ['M-14 18Q-12 25 -8 31M-6 18Q-4 26 -2 33M3 18Q4 26 5 33M12 18Q11 25 11 31', null, '#6fb4e8']],
  Tethys: [ball('#dfe2ea'), ['M12 -33Q28 -8 18 30', null, '#a8adbd'], ['M15 -32Q32 -6 21 28', null, '#f7f8fc'], spots('#f6f7fb', [-13, -11, 13, 12.5]), spots('#b4b9c8', [-12.5, -10.5, 11.2, 10.8]), spots('#e9ebf2', [-13, -11, 2.8]), ...pits('#b8bdca', '#f4f5fa', [-10, 18, 4], [3, 8, 3], [5, 26, 3])],
  Dione: [ball('#cfcbc9'), spots('#aaa4a4', [8, 2, 20, 24]), ['M-4 -20Q8 -6 4 12T18 28M10 -26Q14 -8 26 -4M2 0Q14 4 28 8M-4 14Q6 18 10 28', null, '#f8f6f4'], ...pits('#a39d9d', '#e6e3e1', [-20, -12, 4.5], [-22, 9, 3.6], [-9, 24, 3.4])],
  Rhea: [ball('#cfcac6'), ...pits('#aaa39e', '#e6e2de', [-15, -16, 7], [-3, -5, 5], [-21, 7, 4], [-6, 20, 5], [20, 18, 3.6], [6, -26, 3.6], [25, -9, 3]), rays(12, 5, 11, 9, '#f8f6f4'), spots('#fffdfb', [12, 5, 3])],
  Titan: [[disc(0, 0, 39), 'rgba(150,140,230,.35)'], [disc(0, 0, R), '#dba05f', '#f0c792'], spots('#b87842', [-8, 4, 18, 5], [18, 1, 9, 4], [-24, 1, 6, 3.5]), spots('#ecc088', [9, 8, 7, 3.6], [-2, -12, 20, 4]), spots('#7a4f36', [4, -29, 6, 2.6], [-8, -27, 3, 1.6]), cap(29, '#c98d50', -4, false)],
  Iapetus: [ball('#e4dccf'), ['M4 -35.800A36 36 0 0 0 4 35.800C-8 26 10 14 2 0C-4 -12 10 -22 4 -35.800Z', '#57463f'], spots('#57463f', [10, -10, 3, 2], [9, 12, 3.4, 2], [16, 3, 2]), ['M-36 0H2', null, '#8b7567'], ...pits('#c0b4a4', '#f3ede2', [21, -16, 4.5], [24, 13, 3.6]), [disc(-14, -13, 7), null, '#7d685c']],
  Miranda: [ball('#cdd2d4'), ['M-31 -13L-12 -29L-3 -16L-18 -2Z', '#a2abb0'], ['M-28 -10L-10 -25M-24 -6L-6 -20', null, '#e6eaec'], ['M9 -30Q30 -22 32 -2Q20 0 13 -8Q8 -18 9 -30Z', '#a2abb0'], ['M13 -26Q26 -18 28 -4M16 -28Q29 -19 30.5 -5', null, '#e6eaec'], ['M-15 10L13 9L15 31Q-2 38 -15 31Z', '#aeb6ba'], ['M-10 14L4 27L11 13M-11 21L3 32L12 20', null, '#f7f9fa'], spots('#a2abb0', [-24, 9, 2.4], [22, 11, 2.8], [2, -3, 2.4])],
  Ariel: [ball('#dde4e4'), ['M-30 -16Q-6 -10 6 4T32 14M-22 -26Q-2 -14 22 -18M-31 10Q-12 4 6 4M4 4Q0 18 8 33', null, '#98a5a8'], ['M-29 -13Q-6 -7 5 7T31 17', null, '#fbfdfd'], ...pits('#b3bfc1', '#f6f9f9', [-14, 22, 4], [18, -4, 3.4], [-4, -27, 3], [21, 24, 3])],
  Umbriel: [ball('#85888d'), ...pits('#6c6f75', '#9a9da2', [-16, -4, 7], [10, 5, 6], [-6, 20, 5], [21, -10, 4], [18, 22, 4], [-25, 12, 3.6]), [disc(4, -27, 7, 3.6), null, '#f2f3f5'], spots('#a9acb1', [4, -27, 2.4, 1.2])],
  Titania: [ball('#cbbfb6'), ['M20 -29Q10 -10 22 4T18 30M12 -8Q0 2 2 16', null, '#8f827a'], ['M23 -27Q13 -9 25 5', null, '#efe7e1'], ...pits('#a4978e', '#e6dcd5', [-10, -20, 8], [-21, 4, 4], [-8, 14, 5], [6, 27, 3], [-22, 20, 3])],
  Oberon: [ball('#bdaea6'), ...pits('#6d5c56', '#e2d6cf', [3, 3, 7], [-17, -12, 5], [16, -17, 4.5], [-14, 17, 5], [17, 20, 3.4], [-1, -26, 3]), spots('#f4ece7', [3, 3, 1.8])],
  Triton: [ball('#d8cfd0'), [many(4, r => many(7, i => { const x = -30 + i * 10 + r % 2 * 5, y = -25 + r * 7; return Math.hypot(x, y) < 31 ? disc(x, y, 3.4, 2.6) : ''; })), null, 'rgba(150,170,180,.7)'], ['M-35.6 5Q-18 -3 0 5T35.6 5A36 36 0 0 1 -35.6 5Z', '#f2d3c9'], ['M-18 13l9 3M-4 18l10 3M10 12l9 3M-12 25l9 3M7 26l8 2', null, '#6f5a63']],
  Charon: [ball('#b9b0ac'), cap(-22, '#9a6a58', 9), ['M-35 4Q-14 -4 4 3T35 -3', null, '#6f6663'], ['M-34 8Q-14 1 4 7T35 1', null, '#ded7d4'], spots('#a59b97', [8, 20, 16, 9]), ...pits('#8f8582', '#d5cdca', [-18, 17, 4], [15, -13, 4], [18, 21, 3])],
  Phobos: [['M-39 2C-38 -18 -20 -29 2 -27C22 -27 38 -16 39 1C39 18 22 29 0 28C-22 29 -40 20 -39 2Z', '#c9b2a4', EDGE], ['M-14 -20Q8 -12 33 -14M-15 -8Q8 -2 37 -4M-14 6Q8 9 37 7M-16 17Q6 19 29 17', null, '#9f8779'], ...pits('#94796b', '#e6d3c7', [-25, -1, 10], [6, 15, 3.6], [15, -10, 3.4], [22, 9, 2.8])],
  Deimos: [['M-31 6C-32 -12 -16 -25 4 -24C20 -26 34 -12 32 4C31 18 14 25 0 23C-14 27 -30 20 -31 6Z', '#d8c4b4', EDGE], spots('#e8d8ca', [-6, -6, 14, 9], [14, 10, 9, 6]), ...pits('#ae9786', '#efe2d7', [-17, 9, 3.6], [8, -10, 2.8], [20, -3, 2.4])],
  Ceres: [ball('#9d948c'), ...pits('#7c736d', '#b5aca4', [-16, -12, 6], [16, -17, 5], [-8, 18, 7], [20, 13, 5], [-25, 7, 4], [4, -28, 3.4], [6, 2, 7.5]), spots('#ffffff', [6, 2, 2.6], [10, 3, 1.3, 1]), spots('#ded6cf', [-20, 25, 3, 2.2])],
  Pluto: [ball('#e4c9ae'), cap(-25, '#d9b48f', 6), ['M-35.3 7Q-24 0 -14 5T-3 13Q-14 22 -33 14.400Z', '#7a4a3c'], ['M25 9Q31 6 35.3 7A36 36 0 0 1 32 16.500Q26 15 25 9Z', '#8a5747'], ['M8 26C-10 14 -13 -6 0 -8C5 -9 8 -5 9 -2C13 -8 27 -8 27 3C27 13 16 18 8 26Z', '#fff6ea'], ...pits('#bf9a7e', '#f1ddc8', [-17, -13, 3.6], [17, -20, 3], [-4, -21, 2.6])],
  Haumea: [['M-61 11A62 14 -14 0 1 59 -15', null, 'rgba(246,242,255,.45)'], [disc(0, 0, 38, 20), '#e8eaf2', EDGE], spots('#c7a6a4', [13, 3, 9, 6]), ['M22 -16.300A38 20 0 1 1 -33 10A44 24 0 0 0 22 -16.300Z', NIGHT], ['M59 -15A62 14 -14 0 1 -61 11', null, 'rgba(246,242,255,.75)']],
  Vesta: [['M-34 -4C-34 -22 -16 -32 4 -31C24 -30 37 -16 36 2C35 16 26 22 14 25C2 30 -12 28 -22 22C-31 17 -34 8 -34 -4Z', '#d8cdbc', EDGE], ['M-33 -3Q0 7 36 -1M-32 3Q0 13 34 6M-29 9Q0 19 30 13', null, '#a89c8b'], ...pits('#a3968a', '#ece4d8', [-15, -15, 4], [-9, -11, 3.4], [-10, -20, 2.6], [15, -14, 5], [24, 3, 2.8])],
};
const ROUND = { Phobos: 1, Deimos: 1, Haumea: 1, Vesta: 1 };
/** The part of a moon in the dark, as phase.js works it out, turned so that its bright edge faces the Sun. */
function shadow({ lit, bright, dark }) {
  const k = dark ? 0 : lit, a = bright * Math.PI / 180, x = +(R * Math.sin(a)).toFixed(1), y = +(R * Math.cos(a)).toFixed(1);
  return [`M${-x} ${-y}A36 36 0 0 0 ${x} ${y}A${Math.abs(R - 2 * R * k).toFixed(1)} 36 ${(-bright).toFixed(1)} 0 ${k > .5 ? 1 : 0} ${-x} ${-y}Z`, 'rgba(27,22,54,.62)'];
}
export const portrait = (name, phase) => FACES[name] ? phase ? [...FACES[name], shadow(phase)] : ROUND[name] ? FACES[name] : [...FACES[name], night] : null;
