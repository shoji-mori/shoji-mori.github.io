// The opening: a flight from the Earth out through the Solar System and the Sun's neighbours to the Milky Way, and back in to a
// cloud in Taurus and a newborn star in it, where the live model takes over (opening/player.js plays it, opening/render.js draws
// it, opening/path.js is its path). Here only whether it plays and its start, so that a page that does not play it loads none of it.

import { videoBusy } from './video.js';

// It plays on every plain visit (no link to a view, a scene, the stills or an old page's list: none in the address; until 2026-12-10
// the first one only, the owner then: the page as first set starts from the opening), in the page itself (not in a frame, but for
// the development pages' frame when it asks: dev/frame.html opening=1), and not where the visitor asks for less motion (there the
// places panel plays it as stills: replayOpening)
export function openingWanted() {
  if (location.hash.length > 1 || location.search.length > 1) return false;
  if (window.top !== window && !(window.frameElement && window.frameElement.dataset.opening === '1')) return false;
  return !matchMedia('(prefers-reduced-motion: reduce)').matches;
}

// Its start: the page's own parts hidden at once (style.css #app[data-opening]) and the player loaded. Its handle: engineIn (the
// engine has its first view: main.js), stop (the engine failed: the stills come instead), close (the player's, at its end: the
// scale rail laid out again as the page's parts come back, for it was laid out, or the window resized, while it had no height:
// ui.js layoutRail; until 2026-12-10 its ticks and names were left heaped at its top after an opening).
export function startOpening(app, { replay = false } = {}) {
  const root = document.getElementById('app');
  root.dataset.opening = '';
  const op = {
    replay, engine: false, over: false, player: null, stats: null,
    engineIn() { op.engine = true; if (op.player) op.player.engineIn(); },
    stop() { if (op.player) op.player.end('stop'); else op.close(); },
    close() { op.over = true; delete root.dataset.opening; if (app.ui) app.ui.layoutRail(); if (app.opening === op) app.opening = null; if (app.engine?.r) app.applyAround(); }
  };
  app.openingLast = op;   // (for the development pages: its record once over)
  import('./opening/player.js').then(({ Player }) => { if (!op.over) op.player = new Player(app, op); })
    .catch((err) => { console.error(err); op.close(); if (op.engine && !replay) app.ui.maybeIntro(); });
  return op;
}

// The places panel's button: again, from where the page is (never while a video is made or a talk is shown)
export function replayOpening(app) {
  if (app.opening || !app.engine || videoBusy() || app.talk.presenting) return;
  app.opening = startOpening(app, { replay: true }); app.applyAround();
  app.opening.engineIn();
}
