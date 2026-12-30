/* How the picture moves by itself. The globe turns, and everything farther out drifts, slowly, until someone takes hold of the picture.
   It carries on soon after they let go, from the side they turned to. Zooming, choosing something and going to another view do not stop it either.
   Pause stops it for good, in this browser. People who ask their device for less motion never get it. */
const REST = 1500, TURN = 2, SWAY = 26, DRIFT = .015;                       // ms after a drag, degrees a second, degrees, radians a second
/** The side the solar system is first seen from: an angle round, in radians, and a tilt in degrees. */
export const SOLAR = { yaw: .6, tilt: 48 };
export const CLOSEUP = 8;                                                   // zoomed in farther than this, the solar system is about one planet
/** The two views where nothing moves enough to see in a lifetime, and the three that share one camera, in camera.js. */
export const timeless = view => view === 'stars' || view === 'galaxies', faraway = view => view === 'solar' || timeless(view);
const PACE = { globe: 2, sky: 1, solar: 6 * 1440 };                        // minutes that pass each second once someone presses Play

/** Does this view move by itself right now, or would it if nobody had just dragged it? */
/** Not while a satellite is chosen, because then the globe follows that, and not close to a planet, which is seen from its sunny side. */
export const drifts = S => !S.still && !S.choosing && (timeless(S.view) || S.view === 'globe' && !S.sel || S.view === 'solar' && !(S.sun.to > CLOSEUP));

/** `pace` replaces the usual speed when there is something close by to watch. */
export function step(S, now, dt, aim, pace = 0) {
  if (S.playing) S.offset += (pace || PACE[S.view]) * dt;
  if (S.sel?.mm && S.view === 'globe') {                                    // stay with it, and if someone has turned the globe, stay as far to the side as they put it
    if (!S.held) S.lead = null; else if (S.gripped || S.lead?.at !== S.touched) { S.lead = { at: S.touched, lon: S.cam.lon - aim.lon, lat: S.cam.lat - aim.lat }; return; }
    const { lon, lat } = S.lead || { lon: 0, lat: 0 }; follow(S.cam, { lon: aim.lon + lon, lat: Math.max(-80, Math.min(80, aim.lat + lat)) }, S.calm ? 1 : 1 - Math.exp(-3 * dt)); return;
  }
  if (!drifts(S) || S.gripped || S.level || now - S.touched < REST) { S.speed = 0; return; }
  S.speed += (1 - (S.speed || 0)) * Math.min(1, dt);                       // ease in
  if (faraway(S.view)) { S.sun.yaw += DRIFT * S.speed * dt; return; }
  if ('gp'.includes(S.topic || '-')) {                                      // these have lines to the person, so stay near them
    if (S.touched > 0 && S.swayed !== S.touched) { S.swayed = S.touched; S.middle = S.cam.lon; S.sway = 0; }      // or near the side they turned it to
    S.sway = (S.sway || 0) + dt; follow(S.cam, { lat: S.cam.lat, lon: (S.touched > 0 ? S.middle : S.place.lon) + SWAY * Math.sin(S.sway * .12) }, Math.min(1, dt * .8)); return;
  }
  S.cam.lon -= TURN * S.speed * dt;                                         // the way Earth turns, seen from outside
}
/** Turn back to how the view started: `home` for a ride or another world's sky, which starts somewhere different each time. Close to a planet, `aim` in draw-solar.js does it. Says when it is there. */
export function straighten(S, k, home) {
  const near = (o, key, to, lap = 1e9) => { const by = ((to - o[key]) % lap + lap * 1.5) % lap - lap / 2; o[key] += by * k; return Math.abs(by) < (lap < 7 ? .002 : .1); };
  const there = faraway(S.view) ? S.view === 'solar' && S.sun.to > CLOSEUP ? [] : [near(S.sun, 'yaw', SOLAR.yaw, 2 * Math.PI)] : S.view === 'ride' || S.view === 'stand' ? [near(S.eye, 'yaw', home.yaw, 360), near(S.eye, 'pitch', home.pitch)] : S.view === 'sky' ? [near(S, 'face', 180, 360)] : [];
  return there.every(Boolean);
}
/** Move part of the way to a point, the short way round. Gives back how far off it still is, in degrees. */
export function follow(cam, to, k) {
  const east = ((to.lon - cam.lon) % 360 + 540) % 360 - 180, north = to.lat - cam.lat; cam.lon += east * k; cam.lat += north * k; return (Math.abs(east) + Math.abs(north)) * (1 - k);
}
