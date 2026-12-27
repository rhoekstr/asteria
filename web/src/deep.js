/* Sun, planets, moons, small worlds and deep-space probes. No libraries.
   Days (d) count from 2026-12-26 00:00 UTC. Vectors are heliocentric ecliptic J2000 in AU unless named otherwise. */
const R = Math.PI / 180;
export const AU = 149597870.7;
const OB = 23.4393 * R,
  J0 = 9855.5; // J0: days from J2000 to our day zero
// JPL "approximate positions of the planets", 1800 to 2050: a,e,i,L,long.peri,node then change per century
const EL = {
  Mercury: [
    0.38709927, 0.20563593, 7.00497902, 252.2503235, 77.45779628, 48.33076593, 3.7e-7, 1.906e-5, -0.00594749, 149472.67411175, 0.16047689,
    -0.12534081,
  ],
  Venus: [
    0.72333566, 0.00677672, 3.39467605, 181.9790995, 131.60246718, 76.67984255, 3.9e-6, -4.107e-5, -0.0007889, 58517.81538729, 0.00268329,
    -0.27769418,
  ],
  Earth: [1.00000261, 0.01671123, -1.531e-5, 100.46457166, 102.93768193, 0, 5.62e-6, -4.392e-5, -0.01294668, 35999.37244981, 0.32327364, 0],
  Mars: [
    1.52371034, 0.0933941, 1.84969142, -4.55343205, -23.94362959, 49.55953891, 1.847e-5, 7.882e-5, -0.00813131, 19140.30268499, 0.44441088,
    -0.29257343,
  ],
  Jupiter: [
    5.202887, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909, -1.1607e-4, -1.3253e-4, -0.00183714, 3034.74612775, 0.21252668,
    0.20469106,
  ],
  Saturn: [
    9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448, -0.0012506, -5.0991e-4, 0.00193609, 1222.49362201, -0.41897216,
    -0.28867794,
  ],
  Uranus: [
    19.18916464, 0.04725744, 0.77263783, 313.23810451, 170.9542763, 74.01692503, -0.00196176, -4.397e-5, -0.00242939, 428.48202785, 0.40805281,
    0.04240589,
  ],
  Neptune: [
    30.06992276, 0.00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574, 2.6291e-4, 5.105e-5, 3.5372e-4, 218.45945325, -0.32241464,
    -0.00508664,
  ],
};
/** A point on a stretched, tilted path around the Sun. Size in AU, then stretch, tilt, node, nearest point and how far along, all in radians.
    `straight` takes the last one as the angle from the middle of the path, which spreads points evenly when drawing it. */
export function along([a, e, I, O, w, M], straight = false) {
  let E = M;
  if (!straight) {
    M = Math.atan2(Math.sin(M), Math.cos(M));
    E = M + 0.85 * e * Math.sign(Math.sin(M));
    for (let k = 0; k < 12; k++) {
      const by = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
      E -= by;
      if (Math.abs(by) < 1e-10) break;
    }
  }
  const x = a * (Math.cos(E) - e),
    y = a * Math.sqrt(1 - e * e) * Math.sin(E),
    cw = Math.cos(w),
    sw = Math.sin(w),
    cO = Math.cos(O),
    sO = Math.sin(O),
    cI = Math.cos(I),
    sI = Math.sin(I);
  return [
    (cw * cO - sw * sO * cI) * x + (-sw * cO - cw * sO * cI) * y,
    (cw * sO + sw * cO * cI) * x + (-sw * sO + cw * cO * cI) * y,
    sw * sI * x + cw * sI * y,
  ];
}
/** A planet's path on one day, ready for `along`. */
export function path(n, d) {
  const T = (d + J0) / 36525,
    v = (i) => EL[n][i] + EL[n][i + 6] * T;
  return [v(0), v(1), v(2) * R, v(5) * R, (v(4) - v(5)) * R, ((v(3) - v(4)) % 360) * R];
}
export const planet = (n, d) => along(path(n, d));
/** The same for a small world, from its row in solar.json: size, stretch, then degrees as they were on day zero. */
export const worldPath = ([a, e, i, node, peri, m], d) => [a, e, i * R, node * R, peri * R, (m + (0.9856076686 / a ** 1.5) * d) * R];
/** A moon as seen from its planet, in AU. Its path is treated as a steady circle, which is within 5 degrees for years. */
export function moonAt(m, d, turn = m.at + m.rate * d) {
  const c = (Math.cos(turn * R) * m.a) / AU,
    s = (Math.sin(turn * R) * m.a) / AU;
  return m.u.map((x, i) => x * c + m.w[i] * s);
}
const GM = 2.9591220828e-4,
  acc = (s) => {
    const r = Math.hypot(s[0], s[1], s[2]),
      k = -GM / r ** 3;
    return [s[3], s[4], s[5], k * s[0], k * s[1], k * s[2]];
  };
export function drift(s, days, path) {
  s = s.slice();
  let left = Math.abs(days);
  const g = Math.sign(days);
  while (left > 1e-9) {
    const r = Math.hypot(s[0], s[1], s[2]),
      h = Math.min(left, 30, 0.9 * r ** 1.5) * g,
      f = (a, k) => s.map((v, i) => v + a[i] * k),
      a = acc(s),
      b = acc(f(a, h / 2)),
      c = acc(f(b, h / 2)),
      e = acc(f(c, h));
    s = s.map((v, i) => v + (h / 6) * (a[i] + 2 * b[i] + 2 * c[i] + e[i]));
    left -= Math.abs(h);
    path?.push(s);
  }
  return s;
}
// Vector from Earth in AU (ecliptic) to the sky's own axes, in km
export const sky = (v) => [v[0] * AU, (v[1] * Math.cos(OB) - v[2] * Math.sin(OB)) * AU, (v[1] * Math.sin(OB) + v[2] * Math.cos(OB)) * AU];
export function moon(d) {
  const T = (d + J0) / 36525,
    s = (x) => Math.sin(x * R),
    c = (x) => Math.cos(x * R);
  const l =
    218.32 +
    481267.881 * T +
    6.29 * s(135 + 477198.87 * T) -
    1.27 * s(259.3 - 413335.36 * T) +
    0.66 * s(235.7 + 890534.22 * T) +
    0.21 * s(269.9 + 954397.74 * T) -
    0.19 * s(357.5 + 35999.05 * T) -
    0.11 * s(186.5 + 966404.03 * T);
  const b = 5.13 * s(93.3 + 483202.02 * T) + 0.28 * s(228.2 + 960400.89 * T) - 0.28 * s(318.3 + 6003.15 * T) - 0.17 * s(217.6 - 407332.21 * T);
  const p =
      0.9508 +
      0.0518 * c(135 + 477198.87 * T) +
      0.0095 * c(259.3 - 413335.36 * T) +
      0.0078 * c(235.7 + 890534.22 * T) +
      0.0028 * c(269.9 + 954397.74 * T),
    r = 6378.137 / s(p) / AU;
  return [r * c(b) * c(l), r * c(b) * s(l), r * s(b)];
}
// Jupiter's four big moons, west positive, in Jupiter radii (Meeus, low-accuracy method)
export function jup(d) {
  const n = d + J0,
    s = (x) => Math.sin(x * R),
    c = (x) => Math.cos(x * R),
    V = 172.74 + 0.00111588 * n,
    M = 357.529 + 0.9856003 * n,
    N = 20.02 + 0.0830853 * n + 0.329 * s(V),
    J = 66.115 + 0.9025179 * n - 0.329 * s(V),
    A = 1.915 * s(M) + 0.02 * s(2 * M),
    B = 5.555 * s(N) + 0.168 * s(2 * N),
    K = J + A - B,
    Re = 1.00014 - 0.01671 * c(M) - 0.00014 * c(2 * M),
    r = 5.20872 - 0.25208 * c(N) - 0.00611 * c(2 * N),
    D = Math.sqrt(r * r + Re * Re - 2 * r * Re * c(K)),
    ps = Math.asin((Re / D) * s(K)) / R,
    t = n - D / 173,
    f = ps - B;
  let a = 163.8069 + 203.4058646 * t + f,
    b = 358.414 + 101.2916335 * t + f,
    g = 5.7176 + 50.234518 * t + f,
    h = 224.8092 + 21.48798 * t + f;
  const G = 331.18 + 50.310482 * t,
    H = 87.45 + 21.569231 * t,
    x = 2 * (a - b),
    y = 2 * (b - g);
  return [
    ['Io', (5.9057 - 0.0244 * c(x)) * s(a + 0.473 * s(x))],
    ['Europa', (9.3966 - 0.0882 * c(y)) * s(b + 1.065 * s(y))],
    ['Ganymede', (14.9883 - 0.0216 * c(G)) * s(g + 0.165 * s(G))],
    ['Callisto', (26.3627 - 0.1939 * c(H)) * s(h + 0.843 * s(H))],
  ];
}
