/* Compasses point at magnetic north. This says how far that is from true north, in degrees east, at a place on the ground.
   Numbers: IGRF-14 for 2025, with yearly change, first six degrees. https://www.ngdc.noaa.gov/IAGA/vmod/coeffs/igrf14coeffs.txt
   That is good to about two degrees in most places, which is better than a phone's compass. Not for the polar regions, where no compass is much use. */
const R = Math.PI / 180;
// For each n from 1, each m from 0: g, h, change in g, change in h
const FIELD = [
  [[-29350, 0, 12.6, 0], [-1410.3, 4545.5, 10, -21.5]],
  [[-2556.2, 0, -11.2, 0], [2950.9, -3133.6, -5.3, -27.3], [1648.7, -814.2, -8.3, -11.1]],
  [[1360.9, 0, -1.5, 0], [-2404.2, -56.9, -4.4, 3.8], [1243.8, 237.6, .4, -.2], [453.4, -549.6, -15.6, -3.9]],
  [[894.7, 0, -1.7, 0], [799.6, 278.6, -2.3, -1.3], [55.8, -134, -5.8, 4.1], [-281.1, 212, 5.4, 1.6], [12, -375.4, -6.8, -4.1]],
  [[-232.9, 0, .6, 0], [369, 45.3, 1.3, -.5], [187.2, 220, 0, 2.1], [-138.7, -122.9, .7, .5], [-141.9, 42.9, 2.3, 1.7], [20.9, 106.2, 1, 1.9]],
  [[64.3, 0, -.2, 0], [63.8, -18.4, -.3, .3], [76.7, 16.8, .8, -1.6], [-115.7, 48.9, 1.2, -.4], [-40.9, -59.8, -.8, .8], [14.9, 10.9, .4, .7], [-60.8, 72.8, .9, .9]],
];
export function declination(lat, lon, year) {
  const from = Math.max(-89.9, Math.min(89.9, lat)) * R, gc = Math.atan(.99330562 * Math.tan(from)), c = Math.sin(gc), s = Math.cos(gc), t = Math.max(0, Math.min(5, year - 2025));
  const P = [[1]], D = [[0]]; let north = 0, east = 0, grow = 1;             // P: Schmidt functions of the angle from the pole, D: their slopes
  for (let n = 1; n <= 6; n++) {
    P[n] = []; D[n] = []; const big = n === 1 ? 1 : Math.sqrt((2 * n - 1) / (2 * n));
    for (let m = 0; m <= n; m++) {
      if (m === n) { P[n][n] = big * s * P[n - 1][n - 1]; D[n][n] = big * (s * D[n - 1][n - 1] + c * P[n - 1][n - 1]); }
      else {
        const k = Math.sqrt(n * n - m * m), j = m < n - 1 ? Math.sqrt((n - 1) ** 2 - m * m) : 0;
        P[n][m] = ((2 * n - 1) * c * P[n - 1][m] - j * (P[n - 2]?.[m] || 0)) / k; D[n][m] = ((2 * n - 1) * (c * D[n - 1][m] - s * P[n - 1][m]) - j * (D[n - 2]?.[m] || 0)) / k;
      }
      const [g0, h0, dg, dh] = FIELD[n - 1][m], g = g0 + dg * t, h = h0 + dh * t, cm = Math.cos(m * lon * R), sm = Math.sin(m * lon * R);
      north += grow * (g * cm + h * sm) * D[n][m]; east += grow * m * (g * sm - h * cm) * P[n][m] / s;
    }
  }
  return Math.atan2(east, north) / R;
}
