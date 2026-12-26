/* The page's address says what is open, so the browser's own Back button works and a link opens the same thing.
   It never says where the person is. A balloon's name would give their region away, so that stays out of the address. */
import { keyOf } from './things.js';
const VIEWS = ['globe', 'sky', 'ride', 'balloons', 'solar'], GROUPS = ['planet', 'moon', 'dwarf', 'small', 'probe'];
export function write(S) {
  const parts = [S.view, S.view === 'ride' ? S.ride?.id : S.view === 'solar' ? S.group === 'planet' ? '' : S.group : S.view !== 'balloons' && S.topic || '', !S.sel ? '' : S.view === 'balloons' ? 'balloon' : keyOf(S.sel).replace(' ', ':')].map(x => encodeURIComponent(x ?? '').replace('%3A', ':'));
  while (parts.length > 1 && !parts.at(-1)) parts.pop();
  return parts.join('/') === 'globe' ? '' : '#' + parts.join('/');
}
export function read(hash) {
  let p; try { p = hash.replace(/^#/, '').split('/').map(decodeURIComponent); } catch { p = []; }
  if (p[0] === 'probes') p[0] = 'solar';                                     // its name until December 26, 2026
  const view = VIEWS.includes(p[0]) ? p[0] : 'globe', [, kind, id] = /^(sat|body):(.+)$/.exec(p[2] || '') || [];
  return { view, group: view === 'solar' && GROUPS.includes(p[1]) ? p[1] : 'planet', topic: (view === 'globe' || view === 'sky') && /^[wgphfa]$/.test(p[1] || '') ? p[1] : null, ride: view === 'ride' && /^\d+$/.test(p[1] || '') ? +p[1] : null, kind, id };
}
