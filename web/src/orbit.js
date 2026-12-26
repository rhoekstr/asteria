/* Where satellites are. Kepler orbits plus the two effects that matter here: Earth's bulge and air drag.
   Typical error against the standard model is about 10 km, which is under two seconds of motion.
   Fine for watching. Never use it for collision warnings or reentry timing.
   Time everywhere is d: days since 2026-12-26 00:00 UTC. */
export const RAD = Math.PI / 180, TAU = 2 * Math.PI, RE = 6378.137, DAY = 864e5;
export const ZERO = Date.UTC(2026, 11, 26);
const MU = 398600.4418, J2 = .00108262998;
export const toDate = d => new Date(ZERO + d * DAY), toDays = ms => (ms - ZERO) / DAY;
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Turn one row of orbital elements into the constants that position() needs. */
export function prepare(s) {
  const c = Math.cos(s.inc * RAD), e = s.ecc, n0 = s.mm * TAU / 86400, k2 = .5 * J2 * RE * RE;
  const q = 1.5 * k2 * (3 * c * c - 1) / (1 - e * e) ** 1.5, a1 = (MU / n0 / n0) ** (1 / 3), d1 = q / a1 / a1;
  const a0 = a1 * (1 - d1 / 3 - d1 * d1 - 134 / 81 * d1 ** 3), d0 = q / a0 / a0;
  const n = n0 / (1 + d0), a = a0 / (1 - d0), f = J2 * (RE / (a * (1 - e * e))) ** 2 * n;
  s.a = a; s.b = Math.sqrt(1 - e * e); s.ci = c; s.si = Math.sin(s.inc * RAD);
  s.Od = -1.5 * f * c * 86400; s.wd = .75 * f * (5 * c * c - 1) * 86400; s.Md = (n + .75 * f * s.b * (3 * c * c - 1)) * 86400;
  s.O = s.raan * RAD; s.w = s.argp * RAD; s.M = s.ma * RAD; s.low = a * (1 - e) - RE;
  return s;
}
/** Position in km, in axes fixed to the stars. Pass an array to reuse it. */
export function position(s, d, o = [0, 0, 0]) {
  const t = d - s.epoch, M = (s.M + s.Md * t + TAU * s.ndot * t * t) % TAU, e = s.ecc;
  let E = M + e * Math.sin(M);
  for (let k = e > .05 ? 6 : 2; k--;) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  const x = s.a * (Math.cos(E) - e), y = s.a * s.b * Math.sin(E), w = s.w + s.wd * t, O = s.O + s.Od * t;
  const cw = Math.cos(w), sw = Math.sin(w), u = x * cw - y * sw, v = x * sw + y * cw, cO = Math.cos(O), sO = Math.sin(O);
  o[0] = u * cO - v * s.ci * sO; o[1] = u * sO + v * s.ci * cO; o[2] = v * s.si;
  return o;
}
/** How far Earth has turned, in radians. */
export const turn = d => ((280.46061837 + 360.98564736629 * (d + 9855.5)) % 360) * RAD;
/** From axes fixed to the stars to axes fixed to the ground. Changes p. */
export function toGround(p, g) { const c = Math.cos(g), s = Math.sin(g), x = p[0] * c + p[1] * s; p[1] = -p[0] * s + p[1] * c; p[0] = x; return p; }
/** Direction of the Sun, fixed to the stars. */
export function sun(d) {
  const n = d + 9855.5, L = (280.46 + .9856474 * n) * RAD, g = (357.528 + .9856003 * n) * RAD, l = L + (1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * RAD, ob = 23.439 * RAD;
  return [Math.cos(l), Math.cos(ob) * Math.sin(l), Math.sin(ob) * Math.sin(l)];
}
export const unit = (lat, lon) => { const a = lat * RAD, o = lon * RAD; return [Math.cos(a) * Math.cos(o), Math.cos(a) * Math.sin(o), Math.sin(a)]; };
/** A place on the ground, with its own up, east and north. */
export function makePlace(lat, lon, name) {
  const u = unit(lat, lon), a = lat * RAD, o = lon * RAD;
  return { lat, lon, name, u, r: u.map(v => v * RE), e: [-Math.sin(o), Math.cos(o), 0], n: [-Math.sin(a) * Math.cos(o), -Math.sin(a) * Math.sin(o), Math.cos(a)] };
}
/** Height above the horizon and compass direction, in degrees, of a point fixed to the ground. */
export function look(pl, p) {
  const x = [p[0] - pl.r[0], p[1] - pl.r[1], p[2] - pl.r[2]], r = Math.hypot(...x);
  return { el: Math.asin(dot(x, pl.u) / r) / RAD, az: (Math.atan2(dot(x, pl.e), dot(x, pl.n)) / RAD + 360) % 360 };
}
export const sunHeight = (pl, d) => Math.asin(dot(toGround(sun(d), turn(d)), pl.u)) / RAD;
export const inSunlight = (p, s) => { const k = dot(p, s); return k > 0 || Math.hypot(p[0] - k * s[0], p[1] - k * s[1], p[2] - k * s[2]) > RE; };

/** The next time it clears 10 degrees, and the next time eyes alone could see it (dark here, sunlit there). */
export function nextPass(s, pl, d, days = 5, wantEyes = false) {
  if (s.mm < 2.5) return {};
  const step = 30 / 86400; let b = null, first = null;
  for (let t = d; t < d + days; t += step) {
    const p = position(s, t), sn = sun(t), bright = wantEyes && inSunlight(p, sn), g = turn(t), l = look(pl, toGround(p, g));
    if (l.el > 10) {
      b ||= { start: t, az: l.az, top: 0, see: 0 };
      if (bright && l.el > 15 && Math.asin(dot(toGround(sn, g), pl.u)) / RAD < -6) { if (!b.see) { b.see = t; b.seeAz = l.az; b.seeTop = 0; } b.seeTop = Math.max(b.seeTop, l.el); }
      b.top = Math.max(b.top, l.el);
    } else if (b) {
      if (!first && b.start > d) first = b;
      if (wantEyes ? b.see : first) return { first: first || b, eyes: b.see ? b : null };
      b = null;
    }
  }
  return { first };
}
/** Miles between two places along the ground. */
export const milesBetween = (a, b) => Math.acos(Math.min(1, dot(unit(a.lat, a.lon), unit(b.lat, b.lon)))) * 3958.8;
/** Compass direction from a to b. */
export function heading(a, b) { const l = look(makePlace(a.lat, a.lon), unit(b.lat, b.lon).map(v => v * RE)); return l.az; }
