/* Which way the phone points. The readings stay in the page: nothing is stored or sent.
   The compass sets which way is north while the phone is held low. After that the motion sensors carry it, because browsers do not say how a compass reads once the phone is upright. */
const R = Math.PI / 180, wrap = a => ((a % 360) + 360) % 360, short = a => wrap(a + 180) - 180;
export const able = () => 'DeviceOrientationEvent' in window && matchMedia('(pointer: coarse)').matches;

/** Where the back of the phone points, from the three angles in the W3C orientation standard. */
export function behind(alpha, beta, gamma) {
  const [ca, sa, cb, sb, cg, sg] = [alpha, beta, gamma].flatMap(x => [Math.cos(x * R), Math.sin(x * R)]);
  return { az: wrap(Math.atan2(-(ca * sg + sa * sb * cg), -(sa * sg - ca * sb * cg)) / R), el: Math.asin(Math.max(-1, Math.min(1, -cb * cg))) / R };
}
/** How far apart two directions in the sky are, in degrees. */
export const apart = (a, b) => Math.acos(Math.max(-1, Math.min(1, Math.sin(a.el * R) * Math.sin(b.el * R) + Math.cos(a.el * R) * Math.cos(b.el * R) * Math.cos((a.az - b.az) * R)))) / R;

/** Turns raw readings into a steady direction. `declination` is how far magnetic north is from true north here. Gives null for a reading that says nothing about north. */
export function reader(declination) {
  let north = null, now = null, sure = true;                                 // north: what to add to the motion sensors' own zero
  return (e, screen = 0) => {
    if (e.alpha === null || e.beta === null || e.gamma === null || e.alpha === undefined) return null;
    if (typeof e.webkitCompassHeading === 'number') {                        // iPhone
      const off = e.webkitCompassAccuracy; sure = !(off < 0 || off > 25);
      if (!(e.webkitCompassHeading >= 0)) return { ready: false, sure: false };
      if (Math.abs(e.beta) < 60 && Math.abs(e.gamma) < 60) { const seen = e.webkitCompassHeading + e.alpha; north = north === null ? wrap(seen) : wrap(north + short(seen - north) * .1); }
      if (north === null) return { ready: false, sure };
    } else if (e.absolute) north = 0; else return null;
    const b = behind(e.alpha, e.beta, e.gamma), az = wrap((b.el < -60 ? -e.alpha + screen : b.az) + north + declination);
    now = now ? { az: wrap(now.az + short(az - now.az) * .3), el: now.el + (b.el - now.el) * .3 } : { az, el: b.el };
    return { ready: true, sure, ...now };
  };
}
/** Start listening. Call this straight from a tap, or an iPhone will not ask. Gives back a way to stop. */
export async function listen(declination, onRead, onNothing) {
  const ask = window.DeviceOrientationEvent.requestPermission;
  if (ask) { let said; try { said = await ask.call(window.DeviceOrientationEvent, true); } catch { said = 'denied'; } if (said !== 'granted') throw new Error('refused'); }
  const read = reader(declination), names = ['deviceorientationabsolute', 'deviceorientation']; let heard = false, best = false;
  const on = e => { if (best && e.type !== names[0]) return; const r = read(e, screen.orientation?.angle ?? 0); if (!r) return; best = e.type === names[0]; heard = true; onRead(r); };
  names.forEach(n => addEventListener(n, on)); const wait = setTimeout(() => { if (!heard) onNothing(); }, 2500);
  return () => { clearTimeout(wait); names.forEach(n => removeEventListener(n, on)); };
}
