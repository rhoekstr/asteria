/* The page's address says what is open, so the browser's own Back button works and a link opens the same thing.
   It never says where the person is. A balloon's name would give their region away, so that stays out of the address. */
import { keyOf } from './things.js';
import { LISTS } from './far.js';
const VIEWS = ['globe', 'sky', 'ride', 'stand', 'balloons', 'solar', 'stars', 'galaxies'];
/** The lists in a view that has several. The first one is what it opens with. */
export const GROUPS = { solar: ['planet', 'moon', 'dwarf', 'small', 'probe'], stars: Object.keys(LISTS) };
export const groupIn = (view, k) => { const all = GROUPS[view] || GROUPS.solar; return all.includes(k) ? k : all[0]; };
export function write(S) {
  const parts = [S.view, S.view === 'ride' ? S.ride?.id : S.view === 'stand' ? S.stood.name || S.stood.world.name : GROUPS[S.view] ? S.group === GROUPS[S.view][0] ? '' : S.group : S.view !== 'balloons' && S.topic || '', !S.sel ? '' : S.view === 'balloons' ? 'balloon' : keyOf(S.sel).replace(' ', ':')].map(x => encodeURIComponent(x ?? '').replace('%3A', ':'));
  while (parts.length > 1 && !parts.at(-1)) parts.pop();
  return parts.join('/') === 'globe' ? '' : '#' + parts.join('/');
}
export function read(hash) {
  let p; try { p = hash.replace(/^#/, '').split('/').map(decodeURIComponent); } catch { p = []; }
  if (p[0] === 'probes') p[0] = 'solar';                                     // its name until December 26, 2026
  const view = VIEWS.includes(p[0]) ? p[0] : 'globe', [, kind, id] = /^(sat|body|star|galaxy|figure|spot):(.+)$/.exec(p[2] || '') || [];
  return { view, group: groupIn(view, p[1]), topic: (view === 'globe' || view === 'sky') && /^[dwgphfa]$/.test(p[1] || '') ? p[1] : null, stand: view === 'stand' ? p[1] : null, ride: view === 'ride' && /^\d+$/.test(p[1] || '') ? +p[1] : null, kind, id };
}
