// The page without its live model (the first Disk Lab's still pictures, its round 10a): where the browser cannot draw it (no WebGL 2,
// WebGL drawn in software, no float targets), where the start failed, or with ?still=1: the places as stills (stills/, drawn by
// the engine as the page shows them at first, with their names and keys in each language, 2400 x 1200 and 1200 x 1500: SOURCE.txt),
// each with its caption, one after another (the buttons, the arrow keys), the language at the top, and why, small. The whole still is
// shown, in the room above the caption (the old page's stage took the still's proportions, so that its scale bar and keys, near its
// edges, stay).

import { PLACES } from './places.js';
import { versionText, openNews } from './changelog.js';
import { feedback } from './feedback.js';
import { glass } from './glass.js';

// (the old quality.js: a renderer's name that says the drawing is done in software)
const SOFTWARE = /swiftshader|llvmpipe|softpipe|lavapipe|software|basic render|mesa offscreen|gdi generic/i;
const lose = (gl) => { try { const x = gl && gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } catch { /* nothing to free */ } };
const rendererOf = (gl) => {
  try { const dbg = gl.getExtension('WEBGL_debug_renderer_info'); return String(dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)); } catch { return ''; }
};

// Why this browser cannot draw the live model ('nogl', 'software'), or '' (the old quality.js probe: a context on a canvas of its
// own, which a major performance caveat refuses where the drawing is done in software; the engine draws its tables into float targets)
export function glWhy() {
  let gl = null;
  try {
    gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true });
    if (!gl) {
      const any = document.createElement('canvas').getContext('webgl2');
      if (!any || any.isContextLost()) { lose(any); return 'nogl'; }
      lose(any);
      return 'software';
    }
    if (gl.isContextLost()) return 'nogl';
    if (SOFTWARE.test(rendererOf(gl))) return 'software';
    if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) return 'nogl';
    return '';
  } catch { return 'nogl'; } finally { lose(gl); }
}

// The stills, from the link's place (else the whole disk); why: a key of the words' still, detail: the error, small
export function showStills(app, why, detail = '') {
  const $ = (s) => document.querySelector(s), root = $('#app'), cap = $('#caption'), nav = $('.tourNav', cap), img = $('#still');
  const text = $('p', cap), reason = $('#stillWhy'), label = document.createElement('small');
  root.dataset.state = 'stills';
  let i = Math.max(0, PLACES.findIndex((p) => p.id === app.state.place));
  // (the address is the visitor's link until they step or change the language here: a start that failed for a while, reloaded,
  // finds its view, planets or scenes still there)
  const show = (write = false) => {
    const w = app.words, p = PLACES[i], place = w.places[p.id], lang = app.state.lang;
    img.alt = place.title;
    document.documentElement.lang = lang;
    $('#placeTitle').textContent = place.title;
    label.textContent = w.still.label;
    $('h2', cap).replaceChildren(place.title, label);
    // (of the model as the page starts it, whose numbers the words quote; a link's own planets or values do not reach the stills.
    // The reason is in the same scroll area)
    reason.textContent = w.still[why] + (detail ? ` (${detail})` : '');
    const words = place.still ?? place.text;
    text.replaceChildren(typeof words === 'function' ? words(app.numbers()) : words, reason);
    if (write) text.scrollTop = 0;
    $('.count', nav).textContent = w.tour.of(i + 1, PLACES.length);
    $('.prev', nav).textContent = w.tour.prev;
    $('.prev', nav).disabled = i === 0;
    $('.next', nav).textContent = w.tour.next;
    $('.next', nav).disabled = i === PLACES.length - 1;
    $('#langBtn').textContent = lang === 'ja' ? 'English' : '日本語';
    $('#aboutBtn').setAttribute('aria-label', w.about.title);
    $('#about h2').textContent = w.about.title;
    $('#about p').textContent = w.about.text;
    versionText(w, lang); say();
    // CSS puts the picture beside the text on short landscape screens.
    // Otherwise leave room for the caption before choosing the source image.
    const room = $('#stillRoom');
    room.style.setProperty('--caption-space', `${Math.max(0, innerHeight - cap.getBoundingClientRect().top) + 12}px`);
    text.tabIndex = text.scrollHeight > text.clientHeight ? 0 : -1;
    const r = room.getBoundingClientRect(), frame = r.width / Math.max(1, r.height) >= 1.2 ? 'wide' : 'tall';
    img.src = `stills/${p.id}-${lang}-${frame}.webp`;
    app.state.place = p.id;
    if (write) history.replaceState(null, '', `#place=${p.id}&lang=${lang}`);
  };
  const say = feedback({ words: () => app.words.feedback, lang: () => app.state.lang, link: () => location.href });
  const step = (k) => { const j = Math.min(PLACES.length - 1, Math.max(0, i + k)); if (j !== i) { i = j; show(true); } };
  $('.prev', nav).addEventListener('click', () => step(-1));
  $('.next', nav).addEventListener('click', () => step(1));
  $('#langBtn').addEventListener('click', () => {
    app.state.lang = app.state.lang === 'ja' ? 'en' : 'ja';
    try { localStorage.setItem('dl-dev-lang', app.state.lang); } catch { /* this visit only */ }
    show(true);
  });
  $('#aboutBtn').addEventListener('click', () => $('#about').showModal());
  $('#newsBtn').addEventListener('click', openNews);
  window.addEventListener('keydown', (ev) => {
    if (ev.metaKey || ev.ctrlKey || ev.altKey || $('#about').open || $('#news').open || $('#feedback').open) return;
    if (ev.target === text && (ev.key === 'PageDown' || ev.key === 'PageUp')) return;
    if (ev.key === 'ArrowRight' || ev.key === 'PageDown') { step(1); ev.preventDefault(); }
    else if (ev.key === 'ArrowLeft' || ev.key === 'PageUp') { step(-1); ev.preventDefault(); }
  });
  let rt = 0;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => show(), 150); });
  nav.hidden = false;
  cap.hidden = false;
  show();
  glass({ lens: false });   // (the glass's light and press, no lens: the stills are for browsers that draw in software, glass.js)
}
