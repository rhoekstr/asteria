/* Saturn's rings, from 1.24 to 2.27 times as wide as the planet. The far half is drawn before the planet and the near half after it. */
/** `u` and `w` are two directions in the plane of the rings, as they lie on the screen, and `size` turns a width into points. */
export function rings(g, [u, w], p, near, size) {
  const from = Math.atan2(-u[2], w[2]) + (near ? 0 : Math.PI);
  for (const [inner, outer, color] of [[1.24, 1.52, 'rgba(234,217,164,.35)'], [1.53, 1.95, 'rgba(244,230,190,.75)'], [2.03, 2.27, 'rgba(234,217,164,.55)']]) {
    g.fillStyle = color; g.beginPath();
    for (const [k, way] of [[size(outer), 1], [size(inner), -1]]) for (let i = 0; i <= 48; i++) { const a = from + (way > 0 ? i : 48 - i) / 48 * Math.PI, c = Math.cos(a), s = Math.sin(a); g.lineTo(p[0] + (u[0] * c + w[0] * s) * k, p[1] - (u[1] * c + w[1] * s) * k); }
    g.fill();
  }
}
