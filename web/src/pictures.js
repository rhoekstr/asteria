/* Recent pictures on a satellite's card. They come straight from NASA and NOAA, so nothing is asked for until someone has read a warning and said yes. */
import { dated, esc } from './words.js';

/** Every place a picture may come from. The warning names them, index.html lets in only these, and adding one asks everyone again.
    `open` ones answer without cookies when asked to. */
export const SOURCES = { 'assets.science.nasa.gov': { who: 'NASA', open: true }, 'sdo.gsfc.nasa.gov': { who: 'NASA' }, 'cdn.star.nesdis.noaa.gov': { who: 'NOAA', open: true } };
export const WHO = [...new Set(Object.values(SOURCES).map(s => s.who))].join(' and ');
const KEY = 'asteria pictures', AGREED = Object.keys(SOURCES).sort().join(' ');
export const allowed = store => store.get(KEY) === AGREED;
export const allow = (store, yes) => store.set(KEY, yes ? AGREED : null);

const goes = (n, title, alt) => [{ title, alt, live: 'Minutes old', credit: 'CSU/CIRA & NOAA', src: `https://cdn.star.nesdis.noaa.gov/GOES${n}/ABI/FD/GEOCOLOR/678x678.jpg`, page: `https://www.star.nesdis.noaa.gov/goes/fulldisk.php?sat=G${n}` }];
const sun = (file, title, alt) => ({ title, alt, live: 'Minutes old', credit: 'Courtesy of NASA/SDO and the AIA, EVE, and HMI science teams', src: `https://sdo.gsfc.nasa.gov/assets/img/latest/latest_512_${file}.jpg`, page: 'https://sdo.gsfc.nasa.gov/data/' });
/** Pictures that keep one address and change behind it. The others are listed in pictures.json, which scripts/update_pictures.py writes every day. */
export const LIVE = {
  60133: goes(19, 'The Americas and the Atlantic', 'One whole side of Earth, with North and South America and the clouds over them.'),
  51850: goes(18, 'The Pacific and western North America', 'One whole side of Earth, mostly the Pacific Ocean and the clouds over it.'),
  36395: [sun('0171', 'Gas looping above the Sun', 'The Sun in ultraviolet light, colored gold, with bright loops of hot gas.'), sun('HMIIC', 'The face of the Sun', 'The Sun in ordinary light, a smooth orange disk with any dark sunspots.')],
};
const of = (S, s) => (LIVE[s.id] || S.pictures?.of?.[s.id] || []).filter(p => SOURCES[new URL(p.src).host]);

const button = (go, text, how = '') => `<button class="${how}" data-go="pictures ${go}">${text}</button>`;
export const LOST = '<p class="soft">This picture did not load.</p>';
const figure = (S, p) => `<figure>${S.lost.has(p.src) ? LOST
  : `<img src="${esc(p.src)}" alt="${esc(p.alt)}" loading="lazy" decoding="async" referrerpolicy="no-referrer"${SOURCES[new URL(p.src).host].open ? ' crossorigin="anonymous"' : ''}>`}<figcaption><a href="${esc(p.page)}">${esc(p.title)}</a>. ${p.live || `Published ${dated(p.date)}`}. <span>Credit: ${esc(p.credit)}</span></figcaption></figure>`;
/** The part of a card about pictures: a button, then the warning the first time, then the pictures. Nothing at all for a satellite without any. */
export function shots(S, s) {
  const all = of(S, s); if (!all.length) return ''; const at = S.shots?.id === s.id ? S.shots.at : '';
  const body = at === 'open' ? `<h3 tabindex="-1">Recent images</h3>${all.map(p => figure(S, p)).join('')}<p class="more">${button('off', 'Turn off images', 'link')}</p>`
    : at === 'asking' ? `<p tabindex="-1">These images come straight from ${WHO}. Asteria doesn\u2019t track you, but those sites will see your internet address and may collect data of their own.</p><p class="more">${button('yes', 'Show images', 'act')}${button('no', 'Not now', 'act quiet')}</p>`
    : button('see', 'See recent images', 'act quiet');
  return `<div class="shots" id="shots">${body}</div>`;
}
/** What the buttons do. Give back what the card shows next. */
export function press(store, go) {
  if (go === 'off') { allow(store, false); return ''; }
  if (go === 'yes') { allow(store, true); return 'open'; }                  // also in a browser that keeps nothing, and then it asks again next time
  return go === 'no' ? '' : allowed(store) ? 'open' : 'asking';
}
