/* The line between the picture and the panel. Drag it, or use the arrow keys on it, to give one of them more room.
   Its two arrows go through three steps: only the picture, both, or only the panel. The size is remembered in this browser. The step is not, so that every visit starts with both. */
const $ = id => document.getElementById(id), STEPS = ['picture', 'both', 'panel'];
const LEAST = 280, MOST = 70, TALL = [20, 78], PAST = 7, BY = 3;                // the narrowest panel in pixels, then percent: its largest share, its limits on a phone, how far past an end counts as closing, and one press of a key
const stacked = matchMedia('(max-width:860px) and (min-height:461px),(max-width:560px)');   // the same as in style.css: a phone or a tablet held upright has one above the other
let step = 'both', kept = null; const share = { wide: null, tall: null };        // the panel's share in percent, once someone has chosen one
const which = () => stacked.matches ? 'tall' : 'wide', number = x => x > 0 && x < 100 ? +x : null;

const box = () => $('panel').parentElement.getBoundingClientRect();
const limits = () => stacked.matches ? TALL : [Math.min(LEAST / box().width * 100, 50), MOST];
/** The share it has right now, whether or not someone chose it. */
function current() { if (step !== 'both') return step === 'panel' ? 100 : 0; return stacked.matches ? 100 - $('c').getBoundingClientRect().height / innerHeight * 100 : $('panel').getBoundingClientRect().width / box().width * 100; }

const NAMES = { more: { picture: 'Show the details', both: 'Fill the page with the details' }, less: { both: 'Hide the details', panel: 'Show the picture again' } };
function dress() {
  document.body.dataset.split = step; const { style } = document.body;
  share.wide ? style.setProperty('--panel', `${share.wide}%`) : style.removeProperty('--panel'); share.tall ? style.setProperty('--picture', `${100 - share.tall}svh`) : style.removeProperty('--picture');
  for (const id in NAMES) { const text = NAMES[id][step]; $(id).hidden = !text; if (text) { $(id).title = text; $(id).setAttribute('aria-label', text); } }
  const line = $('line'), now = Math.round(current()); line.setAttribute('aria-orientation', stacked.matches ? 'horizontal' : 'vertical'); line.setAttribute('aria-valuenow', now); line.setAttribute('aria-valuetext', now === 0 ? 'Only the picture' : now === 100 ? 'Only the details' : `The details take up ${now} percent`);
}
function go(to) { step = to; dress(); }
/** Something is about to appear in the picture or the panel, so make sure that it can be seen. */
export function need(part) { if (step !== 'both' && step !== part) go('both'); }
function resize(to) {
  const [lo, hi] = limits(); step = to < lo - PAST ? 'picture' : to > hi + PAST ? 'panel' : 'both';
  if (step === 'both') share[which()] = Math.round(Math.max(lo, Math.min(hi, to)) * 10) / 10; dress();
}
const save = () => kept.set('asteria panel', share.wide || share.tall ? `${share.wide || ''} ${share.tall || ''}` : null);
function reset() { share[which()] = null; go('both'); save(); }

export function start(store) {
  kept = store; const [wide, tall] = (store.get('asteria panel') || '').split(' '); share.wide = number(wide); share.tall = number(tall); dress();
  const line = $('line'); let held = null;
  line.addEventListener('pointerdown', e => { if (e.button > 0) return; e.preventDefault(); line.setPointerCapture(e.pointerId); held = { at: stacked.matches ? e.clientY : e.clientX, from: current(), moved: false }; });
  line.addEventListener('pointermove', e => {
    if (!held) return; const by = held.at - (stacked.matches ? e.clientY : e.clientX); if (Math.abs(by) > 3) held.moved = true; if (held.moved) resize(held.from + by / (stacked.matches ? innerHeight : box().width) * 100);
  });
  for (const end of ['pointerup', 'pointercancel', 'lostpointercapture']) line.addEventListener(end, () => { if (held?.moved) save(); held = null; });
  line.addEventListener('dblclick', reset);
  line.addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return; const [lo, hi] = limits(), at = current(), by = { ArrowLeft: BY, ArrowUp: BY, ArrowRight: -BY, ArrowDown: -BY }[e.key];
    if (e.key === 'Enter') reset(); else if (e.key === 'Home') resize(lo); else if (e.key === 'End') resize(hi);
    else if (by) { if (at === 0 || at === 100) { if (by > 0 === (at === 0)) go('both'); } else resize(at + by < lo ? at > lo + .5 ? lo : 0 : at + by > hi ? at < hi - .5 ? hi : 100 : at + by); }
    else return; e.preventDefault(); save();
  });
  for (const [id, by] of [['more', 1], ['less', -1]]) $(id).addEventListener('click', () => { go(STEPS[STEPS.indexOf(step) + by]); if ($(id).hidden) $(id === 'more' ? 'less' : 'more').focus(); });
  stacked.addEventListener('change', dress);
}
