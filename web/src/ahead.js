/* What a satellite flies over next. Most of Earth is sea, so a ride can jump to the next mountains or desert that has daylight on it. */
import { dot, sun, toGround, unit } from './orbit.js';
import { seat } from './ride.js';
/** The ones worth going to see, by their names in terrain.json, as a sentence would say them. */
const SIGHTS = { Himalaya: 'the Himalaya', Andes: 'the Andes', Alps: 'the Alps', 'Rocky Mountains': 'the Rocky Mountains', Sahara: 'the Sahara', 'Arabian Desert': 'the Arabian Desert', 'Hindu Kush and Karakoram': 'the Karakoram', 'Tian Shan': 'the Tian Shan', 'Ethiopian Highlands': 'the Ethiopian Highlands', Drakensberg: 'the Drakensberg', 'Australian deserts': 'the Australian deserts', 'New Guinea': 'New Guinea', 'New Zealand': 'New Zealand', Caucasus: 'the Caucasus', 'Great Dividing Range': 'the Great Dividing Range', Patagonia: 'Patagonia', Gobi: 'the Gobi', 'Coast Mountains': 'the Coast Mountains', 'Alaska Range': 'the Alaska Range', Greenland: 'Greenland', Japan: 'Japan' };
const LONG = 360, LOW = 45, NEAR = Math.cos(13 * Math.PI / 180), OVER = Math.cos(6 * Math.PI / 180);      // minutes to look ahead, the least angle from straight down to the edge of Earth, and how far in front a sight should be
const places = info => ['mountains', 'desert', 'ice'].flatMap(k => info[k] || []).filter(x => SIGHTS[x.name]).map(x => ({ name: SIGHTS[x.name], points: x.line.flatMap((lon, i) => i % 2 ? [] : [unit(x.line[i + 1], lon)]) }));
/** The next few sights that come up in front in daylight: name and time in days, soonest first. None from high up, where all of Earth is in view anyway. */
export function ahead(info, s, d, most = 3, long = LONG) {
  if (!info || seat(s, d).edge < LOW) return []; const all = places(info), out = [];
  const inFront = m => { const at = seat(s, d + m / 1440), light = toGround(sun(at.d), at.G); return all.filter(x => x.points.some(p => { const c = dot(p, at.up); return c > NEAR && c < OVER && dot(p, at.ahead) > .9 * Math.sqrt(1 - c * c) && dot(p, light) > .17; })); };
  const here = [...inFront(0), ...inFront(2)];                              // already in the picture, so not something to skip to until the next time round
  for (let m = 2; m < long && out.length < most; m += .5) for (const x of inFront(m)) if (out.length < most && !out.some(o => o.name === x.name) && !(m < 15 && here.includes(x))) out.push({ name: x.name, t: d + m / 1440 });
  return out;
}
let kept = {};
/** The same, worked out again only for another satellite or once the first one has gone by. */
export function soon(info, s, d, long) { if (kept.s !== s || kept.info !== info || d < kept.d || d > kept.until) { const list = ahead(info, s, d, 3, long); kept = { s, info, d, list, until: list.length ? list[0].t - 1 / 1440 : d + 1 / 144 }; } return kept.list; }
