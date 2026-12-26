/* How the picture moves by itself. The globe turns and the solar system drifts, both slowly, until someone takes hold of the picture.
   Then it waits. Zooming does not stop it. Pause stops it for good, in this browser. People who ask their device for less motion never get it. */
const REST = 12e3, TURN = 2, SWAY = 26, DRIFT = .015;                       // ms after a drag, degrees a second, degrees, radians a second
const PACE = { globe: 2, sky: 1, solar: 6 * 1440 };                        // minutes that pass each second once someone presses Play

/** Does this view move by itself right now, or would it if nobody had just dragged it? */
export const drifts = S => !S.still && !S.choosing && !S.sel && (S.view === 'globe' || S.view === 'solar');

/** `pace` replaces the usual speed when there is something close by to watch. */
export function step(S, now, dt, aim, pace = 0) {
  if (S.playing) S.offset += (pace || PACE[S.view]) * dt;
  if (S.sel?.mm && S.view === 'globe' && !S.held) { follow(S.cam, aim, S.calm ? 1 : 1 - Math.exp(-3 * dt)); return; }
  if (!drifts(S) || S.gripped || now - S.touched < REST) { S.speed = 0; return; }
  S.speed += (1 - (S.speed || 0)) * Math.min(1, dt);                       // ease in
  if (S.view === 'solar') { S.sun.yaw += DRIFT * S.speed * dt; return; }
  if ('gp'.includes(S.topic || '-')) {                                      // these have lines to the person, so stay near them
    S.sway = (S.sway || 0) + dt; follow(S.cam, { lat: S.cam.lat, lon: S.place.lon + SWAY * Math.sin(S.sway * .12) }, Math.min(1, dt * .8)); return;
  }
  S.cam.lon -= TURN * S.speed * dt;                                         // the way Earth turns, seen from outside
}
/** Move part of the way to a point, the short way round. Gives back how far off it still is, in degrees. */
export function follow(cam, to, k) {
  if (!to) return 0; const east = ((to.lon - cam.lon) % 360 + 540) % 360 - 180, north = to.lat - cam.lat; cam.lon += east * k; cam.lat += north * k; return (Math.abs(east) + Math.abs(north)) * (1 - k);
}
