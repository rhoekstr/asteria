/* How the picture moves by itself. The globe turns, and everything farther out drifts, slowly, until someone takes hold of the picture.
   Then it waits. Zooming does not stop it. Pause stops it for good, in this browser. People who ask their device for less motion never get it. */
const REST = 12e3, TURN = 2, SWAY = 26, DRIFT = .015;                       // ms after a drag, degrees a second, degrees, radians a second
/** The side the solar system is first seen from: an angle round, in radians, and a tilt in degrees. */
export const SOLAR = { yaw: .6, tilt: 48 };
/** The two views where nothing moves enough to see in a lifetime, and the three that share one camera, in camera.js. */
export const timeless = view => view === 'stars' || view === 'galaxies', faraway = view => view === 'solar' || timeless(view);
const PACE = { globe: 2, sky: 1, solar: 6 * 1440 };                        // minutes that pass each second once someone presses Play

/** Does this view move by itself right now, or would it if nobody had just dragged it? */
export const drifts = S => !S.still && !S.choosing && (timeless(S.view) || !S.sel && (S.view === 'globe' || S.view === 'solar'));

/** `pace` replaces the usual speed when there is something close by to watch. */
export function step(S, now, dt, aim, pace = 0) {
  if (S.playing) S.offset += (pace || PACE[S.view]) * dt;
  if (S.sel?.mm && S.view === 'globe' && !S.held) { follow(S.cam, aim, S.calm ? 1 : 1 - Math.exp(-3 * dt)); return; }
  if (!drifts(S) || S.gripped || now - S.touched < REST) { S.speed = 0; return; }
  S.speed += (1 - (S.speed || 0)) * Math.min(1, dt);                       // ease in
  if (faraway(S.view)) { S.sun.yaw += DRIFT * S.speed * dt; return; }
  if ('gp'.includes(S.topic || '-')) {                                      // these have lines to the person, so stay near them
    S.sway = (S.sway || 0) + dt; follow(S.cam, { lat: S.cam.lat, lon: S.place.lon + SWAY * Math.sin(S.sway * .12) }, Math.min(1, dt * .8)); return;
  }
  S.cam.lon -= TURN * S.speed * dt;                                         // the way Earth turns, seen from outside
}
/** Turn back to how the view started: `home` for a ride, which starts somewhere different each time. Close to a planet, `aim` in draw-solar.js does it. Says when it is there. */
export function straighten(S, k, home) {
  const near = (o, key, to, lap = 1e9) => { const by = ((to - o[key]) % lap + lap * 1.5) % lap - lap / 2; o[key] += by * k; return Math.abs(by) < (lap < 7 ? .002 : .1); };
  const there = faraway(S.view) ? S.view === 'solar' && S.sun.to > 8 ? [] : [near(S.sun, 'yaw', SOLAR.yaw, 2 * Math.PI)] : S.view === 'ride' ? [near(S.eye, 'yaw', home.yaw, 360), near(S.eye, 'pitch', home.pitch)] : S.view === 'sky' ? [near(S, 'face', 180, 360)] : [];
  return there.every(Boolean);
}
/** Move part of the way to a point, the short way round. Gives back how far off it still is, in degrees. */
export function follow(cam, to, k) {
  const east = ((to.lon - cam.lon) % 360 + 540) % 360 - 180, north = to.lat - cam.lat; cam.lon += east * k; cam.lat += north * k; return (Math.abs(east) + Math.abs(north)) * (1 - k);
}
