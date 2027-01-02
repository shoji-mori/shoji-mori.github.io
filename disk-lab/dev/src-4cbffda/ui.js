// The page around the picture: the header, the dock and its panels, the caption and the tour, the scale rail, the names in the
// picture, the first visit's invitation, sharing. It reads and writes the state through the app (main.js) and the eye through the
// view control; it never draws into the picture.

import { PLACES, LANDMARKS, placeById, placeView, looksAside, scaleOf, landmarkD, landmarkIn, nearestLandmark, sideD } from './places.js';
import { D_MIN } from './view.js';
import { PC, DIST_SPEC, LOSS_SPEC, frontOf, lengthText } from './engine/surroundings.js';
import { diskMass, edgeInflow, toomreLeast } from './model/form.js';
import { SHOW_KEYS, SPEEDS, QUALITIES, storeGet, storeSet } from './state.js';
import { LAYERS, MHD, hexRGB, FACE_OPACITY } from './engine/face.js';
import { LOOKS } from './engine/engine.js';
import { SOURCES, ION_COLORS } from './model/ionize.js';
import { turned, beside } from './engine/camera.js';
import { CO_LOOK, INFERNO, CO_DIV } from './engine/looks/co.js';
import { BEAMS, DIST_PC, auText, beamAu, beamAuText, beamOf } from './engine/beam.js';
import { aOf, sliderOfA, orbitMax, fmtA, mOf, sliderOfM, fmtM, PL_MAX } from './planets.js';
import { PAR_GROUPS, parDef, parOf, parPos, parText, parValue, sci } from './params.js';
import { MOVES, PACES } from './talk.js';
import { storyNumbers, yearsAt } from './story.js';
import { wholeOf } from './film.js';
import { plotOf } from './plot.js';
import { EX_SIZE, EX_FPS, EX_HOLD, videoOpt, setVideoOpt, planVideo, videoConfig, videoAsked, makeVideo, cancelVideo, videoOffered } from './video.js';
import { citeLine, citeParts, markShown, setMarkShown, qrFor } from './share.js';
import { OP_KEYS, OP_LOOKS, COL_OF, colValue, opPos, opOf, wbPos, wbOf, stPos, stOf, factorText } from './palette.js';
import { replayOpening } from './opening.js';
import { versionText, openNews } from './changelog.js';
import { feedback } from './feedback.js';
import { glass } from './glass.js';
import { putAway } from './sheet.js';
import { labelPosition, roomAt, tickSide } from './layout.js';
import { names, nameShown } from './names.js';
import { tied } from './words.js';

const $ = (s, el = document) => el.querySelector(s);
const h = (tag, attrs = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'on') for (const [ev, fn] of Object.entries(v)) el.addEventListener(ev, fn);
    else if (k === 'html') el.innerHTML = v;
    else if (v !== undefined && v !== null && v !== false) el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) if (c !== null && c !== undefined) el.append(c.nodeType ? c : document.createTextNode(c));
  return el;
};

const ICONS = {
  places: '<path d="M12 21s-6.5-5.6-6.5-11A6.5 6.5 0 0 1 18.5 10c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
  learn: '<path d="M12 6.8C10.1 5.3 7.2 4.6 3.5 4.6v12.9c3.7 0 6.6.7 8.5 2.2 1.9-1.5 4.8-2.2 8.5-2.2V4.6c-3.7 0-6.6.7-8.5 2.2z"/><path d="M12 6.8v12.9"/>',
  look: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  show: '<path d="M12 3.5 21 8l-9 4.5L3 8z"/><path d="m3 12 9 4.5 9-4.5"/><path d="m3 16 9 4.5 9-4.5"/>',
  model: '<circle cx="12" cy="12" r="4"/><path d="M4.6 15.6C2.4 17.4 1.7 19 2.4 19.7c1.2 1.2 6.6-1.4 11.6-6.4s7.6-10.4 6.4-11.6c-.7-.7-2.3 0-4.1 2.2"/>',
  cut: '<path d="M12 3a9 9 0 1 0 9 9h-9z"/><path d="M15 3.6A9 9 0 0 1 20.4 9H15z"/>',
  talk: '<rect x="3" y="4" width="18" height="12.5" rx="2"/><path d="M12 16.5V20M8.5 20h7"/><path d="m10.3 8 4 2.25-4 2.25z"/>',
  time: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  share: '<circle cx="6" cy="12" r="2.3"/><circle cx="17.5" cy="6" r="2.3"/><circle cx="17.5" cy="18" r="2.3"/><path d="m8.1 10.9 7.3-3.8M8.1 13.1l7.3 3.8"/>'
};
// Schematics, not previews of a particular set of parameters. Each shows the
// distinguishing feature of a stop, even after changing the disk or its colours.
const PLACE_ART = {
  whole: '<ellipse cx="25" cy="14" rx="21" ry="7"/><ellipse cx="25" cy="14" rx="15" ry="4.5" opacity=".6"/><ellipse cx="25" cy="14" rx="9" ry="2.8"/><circle cx="25" cy="14" r="2.5" fill="#ffd8a1" stroke="none"/>',
  wind: '<path d="M5 14h40M22 14Q23 6 14 3m14 11Q27 6 36 3M22 14q1 8-8 11m14-11q-1 8 8 11"/><path d="M16 14Q18 8 6 5m28 9Q32 8 44 5M16 14q2 6-10 9m28-9q-2 6 10 9" opacity=".5"/>',
  snow: '<ellipse cx="25" cy="14" rx="20" ry="9" stroke-dasharray="3 3"/><ellipse cx="25" cy="14" rx="12" ry="5" stroke="#e5b18a"/><circle cx="25" cy="14" r="2" fill="#ffe3bb" stroke="none"/>',
  planet: '<circle cx="25" cy="14" r="8" fill="currentColor" fill-opacity=".25"/><path d="M24 6a8 8 0 0 1 0 16q8-8 0-16" fill="currentColor" stroke="none"/><path d="M4 19q1-3 10-6m21-3q17-1 10 2C34 18 2 23 4 19" opacity=".7"/>',
  mm: '<g transform="rotate(-13 25 14)"><ellipse cx="25" cy="14" rx="19" ry="8" stroke-width="3.2" opacity=".7"/><ellipse cx="25" cy="14" rx="11" ry="4.5" stroke-width="1.8"/><ellipse cx="25" cy="14" rx="4" ry="1.6" fill="currentColor"/></g>',
  heat: '<path d="M4 8Q25 19 46 8M4 20Q25 9 46 20" stroke="#ffbb7b"/><path d="m4 12 11 2-11 2m42-4-11 2 11 2" stroke="#87bcf6"/><path d="M25 5v5m-2-2 2 2 2-2" opacity=".8"/>',
  deadzone: '<path d="m24 14 15 7C25 26 6 22 6 15S27 3 40 10l-16 4Z" fill="currentColor" fill-opacity=".16"/><path d="M6 15v4q2 8 33 5v-3M24 14v4l15 6m-15-6 16-5v-3" stroke="#e8ae72"/>',
  star: '<circle cx="25" cy="14" r="5" fill="#ffdfb0" stroke="none"/><path d="M4 14h10c0-11 10-13 11-6m-11 6c0 11 10 13 11 6m21-6H36c0-11-10-13-11-6m11 6c0 11-10 13-11 6"/>',
  core: '<path d="M25 2c9 0 15 6 15 12s-6 12-15 12S10 20 10 14 16 2 25 2Z" fill="currentColor" fill-opacity=".14" stroke-dasharray="2.5 2.5"/><path d="M19 4q6 9 0 20M31 4q-6 9 0 20" opacity=".7"/><path d="M4 22q12 1 20-7" stroke="#8fdbe4"/><path d="M21 14h8" stroke="#ffdbac"/>',
  cloud: '<path d="M2 22q9-9 16-7t13-6 17-6" stroke-width="3.4" opacity=".55"/><path d="M12 26q3-6 8-11m3-1q1-7-4-11m13 6q7 5 13 5" opacity=".7"/><g fill="#ffdbac" stroke="none"><circle cx="18" cy="15" r="1.8"/><circle cx="31" cy="9" r="1.5"/><circle cx="9" cy="18.5" r="1.3"/></g>',
  proplyd: '<path d="M33 5.5C24 3 17 8 17 14s7 11 16 8.500Q41 19 47 14 41 9 33 5.500Z" fill="currentColor" fill-opacity=".12" stroke="none"/><path d="M34 5Q17 3 17 14t17 9" stroke-width="2"/><path d="M34 5q7 3 13 7M34 23q7-3 13-7" opacity=".5"/><path d="M24 10l7 8" stroke="#ffdbac" stroke-width="2.4"/><circle cx="5" cy="14" r="2.600" fill="#cfe2ff" stroke="none"/>',
  afar: '<path d="M14 3C4 6 4 22 14 25q20-11 0-22Zm22 0c10 3 10 19 0 22q-20-11 0-22Z" fill="currentColor" fill-opacity=".14"/><path d="M25 3v22M19 14h12" stroke="#ffdbac"/>',
  near: '<path d="M4 9q6-5 11-1M33 5q7-2 12 3M6 22q8 3 12-1M33 23q6 1 11-4" stroke-width="3.200" opacity=".55"/><circle cx="25" cy="14" r="8" stroke-dasharray="2.200 2.600" opacity=".7"/><circle cx="25" cy="14" r="2" fill="#ffe3bb" stroke="none"/>',
  galaxy: '<g transform="rotate(-10 25 14)"><path d="M29 14.500c3 5-10 7-15 2M21 13.500c-3-5 10-7 15-2"/><path d="M14 16.500C4 12 14 2 29 4M36 11.500c10 4.500 0 14.500-15 12.500" opacity=".65"/><ellipse cx="25" cy="14" rx="4.500" ry="2" fill="#ffe3bb" stroke="none"/></g>',
  solar: '<ellipse cx="25" cy="14" rx="21" ry="9.500" opacity=".55"/><ellipse cx="25" cy="14" rx="13" ry="5.800" opacity=".75"/><ellipse cx="25" cy="14" rx="6" ry="2.600"/><g stroke="none"><circle cx="25" cy="14" r="2.300" fill="#ffd8a1"/><circle cx="43" cy="9.200" r="1.700" fill="#8fbcf6"/><circle cx="14.500" cy="17.300" r="1.900" fill="#e8c49a"/></g>'
};
// The model's pole limit and its usual oblique view, then the disk's midplane (angleTo).
const ANGLES = [89.5, PLACES[0].view.el, 0];

// the mark of a see-through on a part's swatch, where its palette holds nothing else: a ring half filled (the old opMark, app.js L805-811)
const OP_MARK = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="5.5"/><path d="M8 2.5a5.5 5.5 0 0 0 0 11Z"/></svg>';

// A value's name as the page sets it: a letter below the line where the words write it with an underscore (L_*, R_out), what belongs
// together held on one line where the line turns (an equation, a number and its unit: \u00a0 is the space at which a line does not
// turn), and the accretion rate's M with its dot from style.css, .mdot.
const subs = (s) => String(s).replace(/ = /g, '\u00a0=\u00a0')
  .replace(/([\d\u2070\u00b9\u00b2\u00b3\u2074-\u2079]) (?=(?:au|K|days)\b|%|km\/s|[MR]_|M\u2295|\u65e5)/g, '$1\u00a0')
  .replace(/(\u03bb|H\/[rR]) (?=\d)/g, '$1\u00a0')
  .split(/_([A-Za-z]+|\*)|(\u1e40)/).map((t, i) => (i % 3 === 0 ? t : t && (i % 3 === 1 ? h('sub', {}, t) : h('span', { class: 'mdot' }, 'M')))).filter(Boolean);
// (the same in a spoken label, without the mark of a subscript)
const spokenOf = (s) => s.replace(/_/g, ' ');
// the gas line's colours along its key's bar (u from 0 to 1), as the display pass draws them (shaders.js, coPicture)
const mixC = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
const infernoAt = (u) => { const t = Math.min(Math.max(u, 0), 1) * 10, i = Math.min(Math.floor(t), 9); return mixC(INFERNO[i], INFERNO[i + 1], t - i); };
const divAt = (u) => (u < 0.5 ? mixC(CO_DIV.mid, CO_DIV.near, 1 - 2 * u) : mixC(CO_DIV.mid, CO_DIV.far, 2 * u - 1));
const css = (c) => `rgb(${c.map((x) => Math.round(255 * Math.min(1, Math.max(0, x)))).join(',')})`;
// the bar's ticks for a top (the bar is the square root of the value): round values near the given shares of it, two figures (the
// old coTicks)
const coTicks = (top, shares) => shares.map((q) => {
  const v = top * q, p = Math.pow(10, Math.floor(Math.log10(v)) - 1), r = Number((Math.round(v / p) * p).toPrecision(2)), n = r >= 100 ? Math.round(r / 10) * 10 : r;
  return [Math.min(1, Math.sqrt(n / top)), String(n)];
});
// a number under a key's colour bar, at u of its length (layout.js tickSide)
const tickOf = (u, t) => {
  const el = h('span', { class: ['start', '', 'end'][tickSide(u) + 1] }, t);
  if (!tickSide(u)) el.style.left = `${(100 * u).toFixed(1)}%`;
  return el;
};
const kms = (v) => `${v >= 0 ? '+' : '\u2212'}${Math.abs(v).toFixed(2)} km/s`;
// the largest telescope beam drawn at its true size, as a share of the picture's shorter side (beamShown)
const BEAM_MAX = 0.2;
// the scale's width at the right of the stage, its readout's half beside its line included (CSS px: style.css #rail .now)
const RAIL_W = 64;

export class UI {
  constructor(app) {
    this.app = app;
    this.e = app.engine;
    this.c = app.control;
    this.open = null;              // the panel shown
    this.tour = null;              // { i } while touring
    this.over = null;              // the name under the mouse, where it leads somewhere (overName)
    this.labels = [];
    this.build();
  }

  get w() { return this.app.words; }
  // sentences in a row: no space between them in Japanese
  join(...s) { return s.join(this.app.state.lang === 'ja' ? '' : ' '); }

  build() {
    // the dock
    const dock = $('#dock');
    for (const id of ['places', 'learn', 'look', 'show', 'model', 'cut', 'time', 'talk', 'share']) {
      const b = h('button', { type: 'button', 'data-id': id, 'aria-expanded': 'false', 'aria-controls': 'panel', on: { click: ev => {
        // (Learn: not a panel but a screen of its own, round the disk: course.js)
        if (id === 'learn') { this.app.course.toggle(); if (!ev.detail) $('#course .primary').focus({ preventScroll: true }); return; }
        this.toggle(id);
        if (ev.detail === 0 && this.open === id) $('#panel .body :is(button,input,select):enabled')?.focus();
      } } });
      b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[id]}</svg><span></span>`;
      dock.append(b);
    }
    $('#langBtn').addEventListener('click', () => this.app.setLang(this.app.state.lang === 'ja' ? 'en' : 'ja'));
    $('#aboutBtn').addEventListener('click', () => {
      $('#about').showModal();
      $('#about .info').scrollTop = 0;
    });
    $('#newsBtn').addEventListener('click', openNews);
    this.feedback = feedback({ words: () => this.w.feedback, lang: () => this.app.state.lang, link: () => { this.app.writeHash(true); return location.href; } });
    $('#pickHint button').addEventListener('click', () => this.stopPicking());
    $('#home').addEventListener('click', () => (this.under ? this.riseOut() : this.aimHome()));   // (home: no planet followed then)
    $('#caption .close').addEventListener('click', () => this.hideCaption());
    $('#caption p').addEventListener('scroll', () => this.moreWords(), { passive: true });
    $('#qr').addEventListener('click', (ev) => { if (ev.target === $('#qr') || ev.target.closest('.close')) this.qrClose(); });
    $('#caption .prev').addEventListener('click', () => this.tourStep(-1));
    $('#caption .next').addEventListener('click', () => this.tourStep(1));
    $('#caption .count').addEventListener('click', () => this.app.course.open());
    $('#caption .again').addEventListener('click', () => this.app.story.again());
    $('#caption .play').addEventListener('click', () => this.app.film.play());
    $('#caption .tell').addEventListener('click', (ev) => {
      this.saysAll = !this.saysAll; this.foldWords();
      const cap = $('#caption'); if (this.saysAll && cap.dataset.tight === '3') cap.scrollTop = ev.currentTarget.offsetTop - 8;   // (a card that scrolls: on to its words)
    });
    $('#caption .end').addEventListener('click', () => this.endTour());
    $('#hint .tale').addEventListener('click', (ev) => { this.app.course.open(); if (!ev.detail) $('#course .primary').focus({ preventScroll: true }); });
    const tour = $('#hint .tour');
    tour.addEventListener('blur', () => { if (!$('#hint').classList.contains('gone')) this.fadeHint(2000); });
    tour.addEventListener('click', ev => {
      this.dismissIntro();
      this.startTour();
      if (!ev.detail) $('#caption .next').focus({ preventScroll: true });
    });
    $('#panel > .close').addEventListener('click', () => this.toggle(null));
    // (on a phone, with the finger too: the panel by its heading, a place's words by their card; the tour's has its own way out)
    const still = () => this.app.reduce;
    putAway($('#panel'), $('#panel > h3'), { shown: () => (this.sidePanel() ? null : this.open), away: () => this.toggle(null), still });
    putAway($('#caption'), $('#caption'), { shown: () => (this.sidePanel() || this.tour ? null : this.captionFor), away: () => this.hideCaption(), still });
    $('#key .t').addEventListener('click', () => { this.keyHeld = true; });
    // A narrow sheet closes when touching the picture. The view control
    // distinguishes taps from drags and pinches for both tools.
    const stage = $('#stage');
    // (putAway: that touch only put the sheet away, and leads nowhere by the name under it: tapAt)
    stage.addEventListener('pointerdown', () => { this.putAway = !!this.open && !this.sidePanel(); if (this.putAway) this.toggle(null); this.fadeHint(); });
    stage.addEventListener('pointermove', (ev) => {
      const { left, top } = stage.getBoundingClientRect();
      this.overName(ev.pointerType === 'mouse' && !ev.buttons ? this.nameAt(ev.clientX - left, ev.clientY - top) : null);
    });
    stage.addEventListener('pointerleave', () => this.overName(null));
    stage.addEventListener('wheel', () => this.fadeHint(), { passive: true });
    this.buildRail();
    this.buildLabels();
    this.text();
    // Panels and web fonts can change the available space while
    // the renderer is idle. Only the HTML needs another layout in that case.
    const resize = new ResizeObserver(entries => {
      // Widths change with the font, language or presentation size. Don't
      // force layout for each label while the camera is moving.
      for (const entry of entries) {
        const L = this.labels.find(label => label.el === entry.target);
        if (L) L.w = entry.contentRect.width;
      }
      if (entries.some(entry => entry.target.matches('#caption, #key'))) { this.makeRoom(); this.moreWords(); }
      if ($('#app').dataset.state !== 'ready' || !this.e.model) return;
      this.updateLabels(true);
    });
    for (const el of document.querySelectorAll('#panel, #key, #caption, #pickHint, #hint, .lbl')) resize.observe(el);
    glass();   // (the glass's lenses, its light, the press, the dock's pill: glass.js)
  }

  // all words on the page, in the language chosen
  text() {
    const w = this.w;
    document.documentElement.lang = this.app.state.lang;
    for (const b of $('#dock').querySelectorAll('button')) $('span', b).textContent = w.dock[b.dataset.id];
    $('#langBtn').textContent = w.lang;
    $('#aboutBtn').setAttribute('aria-label', w.about.help);
    $('#aboutBtn').title = w.about.help;
    $('#aboutBtn').setAttribute('aria-keyshortcuts', '?');
    $('#about dl').replaceChildren(...w.about.how.flatMap(([action, detail]) =>
      [h('dt', {}, action), h('dd', {}, detail)]));
    $('#about h2').textContent = w.about.title;
    $('#about p').textContent = w.about.text;
    versionText(w, this.app.state.lang); this.feedback();
    this.wayShown();
    $('#dock').setAttribute('aria-label', w.controls);
    $('#stage').setAttribute('aria-label', w.tagline);
    $('#caption .close').setAttribute('aria-label', w.close);
    $('#hint .t').textContent = w.hint;
    $('#hint .touch').textContent = w.touchHint;
    this.pickHint();
    $('#hint .tour').textContent = w.tour.start; $('#hint .tale').textContent = w.story.start;
    $('#panel > .close').setAttribute('aria-label', w.close);
    $('#caption .prev').textContent = w.tour.prev;
    $('#caption .next').textContent = w.tour.next;
    $('#caption .end').textContent = w.tour.end;
    this.placeTitle();
    if (this.captionFor || this.tour?.story) this.recaption();
    if (this.app.course?.on) { this.app.course.text(); this.app.course.lay(); }
    this.updateKey(this.app.faceMaps);
    $('#rail').setAttribute('aria-label', w.scale.title);
    const scale = $('#rail .now');
    scale.title = w.scale.span;
    scale.setAttribute('aria-label', w.scale.span);
    for (const b of $('#rail .marks').children) {
      const name = w.scale[b.dataset.id];
      $('span', b).textContent = name;
      b.setAttribute('aria-label', name);   // on a phone only the dots are drawn
    }
    for (const L of this.labels) { L.el.textContent = w.labels[L.id]; L.w = 0; }
    this.planetNames();
    if (this.open) this.fill(this.open);
  }

  placeTitle() {
    const p = this.app.state.place, told = this.app.story?.stage;
    $('#placeTitle').textContent = this.app.story?.closed ? this.app.story.w.close.title : told ? this.w.story.stages[told.id].title : this.app.course?.on ? this.app.course.w.start : p ? this.w.places[p].title : '';
    if (this.open === 'places') for (const b of document.querySelectorAll('#panel .places button')) b.setAttribute('aria-current', String(b.dataset.place === p));
    this.placeActions();   // (the way back when the view has left its place)
  }

  // ---- panels ----
  get captionCovered() { return !!(this.open || this.placing); }
  coverCaption() {
    // Hide the text only temporarily. The tour resumes at the same stop.
    const covered = this.captionCovered;
    $('#caption').classList.toggle('under', covered);
    $('#caption').inert = covered;
  }
  toggle(id) {
    this.pal = null;   // (the show panel opens with its palettes closed: fillShow)
    const previous = this.open, next = id === previous ? null : id;
    if (next && this.placing) this.setPlacing(false);
    if (next) this.dismissIntro();
    this.open = next;
    for (const b of $('#dock').querySelectorAll('[aria-expanded]')) b.setAttribute('aria-expanded', String(b.dataset.id === next));
    const panel = $('#panel');
    this.coverCaption();
    $('#app').classList.toggle('paneled', !!next);   // (the toast then speaks from above the picture, not over the panel)
    // A side panel stays open while the picture turns. On narrow stages a touch dismisses the sheet.
    if (!next) {
      if (previous && panel.contains(document.activeElement)) $(`#dock [data-id="${previous}"]`).focus({ preventScroll: true });
      panel.hidden = true;
      this.makeRoom();
      return;
    }
    panel.hidden = false;
    panel.dataset.panel = next;
    this.fill(next);
    $('.body', panel).scrollTop = 0;
    this.makeRoom();
  }
  // On a phone the words or a panel take up to half of the stage: the picture makes room for them, the point looked at in the middle
  // of what they leave free (layout.js roomAt), below the header and, where it is over the middle, the cut's key; and it takes its
  // place back as they go. (Not for the share panel nor while a picture is saved: the picture is shown as it will be saved. Nor for
  // each change of what a panel holds: the picture stays still under a panel's controls. Nor beside the words of a place with a cut:
  // its face, read from the star outward to the right, stands clear of them, and would leave the stage; but all stages of the story, that
  // with a cut too, have the star at one place on the screen.)
  makeRoom(instant = false) {
    const box = (s) => { const el = $(s); return el.offsetWidth ? { left: el.offsetLeft, right: el.offsetLeft + el.offsetWidth, top: el.offsetTop, bottom: el.offsetTop + el.offsetHeight } : null; };
    const stage = { w: $('#app').clientWidth, h: $('#app').clientHeight };
    const sheet = this.open === 'share' || this.app.pictureClock ? null : this.open ? box('#panel') : this.captionCovered ? null : box(this.app.story?.closed ? '#finale' : this.app.course?.on ? '#course' : '#caption');
    const key = $('#key').parentNode === $('#caption') ? null : box('#key'), rail = this.app.story?.stage ? null : box('#rail'), told = !this.open && this.app.story?.stage, foot = told && this.sidePanel() ? box('#dock') : null, over = key && key.right > stage.w / 2 && key.left < stage.w / 2;
    // (played through, only its words are over it, at its foot: film.js; on a phone the magnifier is over it as well)
    if (this.app.film?.on) { this.e.standAt([0, stage.w > 760 ? 120 / stage.h : 0], instant || this.app.reduce); return; }
    // (round the disk: in the middle of the line that the stages stand on)
    if (this.app.course?.on && this.app.course.ring && !this.open) { this.e.standAt([0, 1 - 2 * this.app.course.ring.cy / stage.h], instant || this.app.reduce); return; }
    // (beside its list: in the middle of what the list, the header and the dock leave)
    if (this.app.course?.beside && !this.open) { this.e.standAt([sheet.left / stage.w - 1, 1 - (box('#top').bottom + box('#dock').top) / stage.h], instant || this.app.reduce); return; }
    this.e.standAt(roomAt(stage, sheet, {
      top: Math.max(box('#top')?.bottom || 0, over ? key.bottom : 0),
      right: rail ? rail.right - RAIL_W : stage.w,
      told: foot ? stage.h - foot.top : 0,
      beside: !(this.app.story?.stage || placeById(this.captionFor))?.cut && matchMedia('(min-width:521px) and (max-width:999px) and (max-height:600px)').matches
    }), instant || this.app.reduce || !this.e.stats.first);
  }
  // whether the panel stands at the side of the picture (a wide stage: style.css, the same width) rather than as a sheet over it
  sidePanel() { return (this.wideMq ||= matchMedia('(min-width:1000px), (min-width:641px) and (max-height:600px)')).matches; }

  fill(id) {
    const body = $('#panel .body'), w = this.w, st = this.app.state;
    $('#panel').setAttribute('aria-label', w.dock[id]);
    $('#panel > h3').textContent = w[id]?.title || w.dock[id];
    $('#panel > .routes')?.remove();
    // Changing a wavelength, map or cut rebuilds its controls. Keep keyboard
    // focus on that same choice so the next Tab continues where it left off.
    const focused = body.contains(document.activeElement) && document.activeElement.dataset.choice;
    body.replaceChildren();
    if (id === 'places') {
      const grid = h('div', { class: 'places' });
      PLACES.forEach((p, i) => {
        const name = w.places[p.id], key = String(i + 1);   // (the keys 1 to 9 lead to the first nine)
        const art = h('span', { class: 'art', 'aria-hidden': 'true',
          html: `<svg viewBox="0 0 50 28">${PLACE_ART[p.id]}</svg>` });
        grid.append(h('button', { type: 'button', 'data-place': p.id, 'aria-current': String(st.place === p.id),
          'aria-keyshortcuts': i < 9 ? key : null, title: name.title, on: { click: () => { if (!this.tour?.story) this.endTour(false); this.app.goPlace(p.id); this.toggle(null); } } },
          h('span', { class: 'n', 'aria-hidden': 'true' }, key), art, name.short));
      });
      body.append(grid);
      body.after(h('div', { class: 'panelRow routes' }, h('button', { type: 'button', class: 'chip primary', on: { click: () => { this.toggle(null); this.dismissIntro(); this.startTour(); } } }, w.tour.start),
        // (the opening again, from the Earth: opening.js)
        h('button', { type: 'button', class: 'chip', on: { click: () => { this.toggle(null); this.dismissIntro(); replayOpening(this.app); } } }, w.opening.replay)));
    } else if (id === 'look') {
      const seg = h('div', { class: 'seg looks', role: 'group', 'aria-label': w.dock.look });
      for (const k of ['model', 'ion', 'optical', 'mir', 'mm', 'co']) {
        seg.append(h('button', { type: 'button', 'data-choice': k, 'aria-pressed': String(st.look === k), disabled: !LOOKS[k],
          on: { click: () => this.app.setLook(k) } }, w.looks[k].label));
      }
      body.append(seg);
      // (the gas line: its three maps and the note of the one shown; the channel's velocity is set in the key, beside its colours)
      if (st.look === 'co') {
        const maps = h('div', { class: 'seg sub', role: 'group', 'aria-label': w.co.maps });
        for (const m of ['chan', 'm1', 'm0']) maps.append(h('button', { type: 'button', 'data-choice': m, 'aria-pressed': String(st.co.mode === m), on: { click: () => this.app.setCo({ mode: m }) } }, w.co.modes[m]));
        body.append(maps, h('p', { class: 'note' }, this.lookNote()));
      } else body.append(h('p', { class: 'note' }, this.lookNote()));
      if (st.look === 'ion') {
        const inp = h('input', { type: 'checkbox', on: { change: (ev) => this.app.setShow('marks', ev.target.checked) } });
        inp.checked = !!st.show.marks;
        body.append(h('div', { class: 'toggles opt' }, h('label', {}, inp, w.show.marks)));
      }
      // (an observed look through a telescope's beam: none, or one of those that image disks in its light, the sharpest first)
      if (BEAMS[st.look]) {
        const now = beamOf(st.look, st.beam)?.id || '', row = (id, ...kids) => h('button', { type: 'button', 'data-choice': `beam-${id}`, 'aria-pressed': String(id === now), on: { click: () => { this.app.setBeam(id || false); this.fill('look'); } } }, ...kids);
        body.append(h('h4', { class: 'beamT' }, w.beam.title), h('div', { class: 'beams', role: 'group', 'aria-label': w.beam.title }, row('', h('span', {}, w.beam.none)),
          ...BEAMS[st.look].map((b) => row(b.id, h('span', {}, b.tel, h('small', {}, [w.beam.how[b.id], b.band, b.soon && w.beam.soon].filter(Boolean).join(w.beam.sep))), h('b', {}, `${b.arcsec}″`), h('em', {}, `${auText(b.arcsec * DIST_PC)} au`)))), h('p', { class: 'note' }, w.beam.note(DIST_PC)),
          h('div', { class: 'beamWide', hidden: true }, h('p', { class: 'note' }, w.beam.wide), h('div', { class: 'panelRow' }, h('button', { type: 'button', class: 'chip', on: { click: () => this.beamOut() } }, w.beam.out))));
        this.beamShown();
      }
      body.append(this.viewGroup());
    } else if (id === 'show') {
      this.fillShow(body);
    } else if (id === 'model') {
      // (four tabs: the disk, its radius first; the planets; the wind; what lies around it. Whether the picture is still being made beside)
      this.e.readyDrafts();
      const wm = w.model, tab = this.modelTab || 'disk';
      body.append(h('div', { class: 'tabs' },
        h('div', { class: 'seg', role: 'tablist' }, ...['disk', 'planets', 'wind', 'around'].map((k) => [k, wm.tabs[k]]).map(([k, label]) =>
          h('button', { type: 'button', role: 'tab', 'data-choice': k, 'aria-selected': String(tab === k), 'aria-pressed': String(tab === k),
            on: { click: () => { if (this.modelTab !== k) { this.modelTab = k; this.fill('model'); } } } }, label))),
        h('span', { class: 'busy', role: 'status' })));
      if (tab === 'around') this.fillAround(body);
      else {
        if (tab === 'planets') this.fillPlanets(body);
        this.fillPhysics(body, tab);
      }
      this.modelShown();
    } else if (id === 'cut') {
      const c = st.cut || { kind: null, q: 'T' };
      // Separate the cut's geometry from the quantity painted on it.
      const kinds = h('div', { class: 'seg', role: 'group', 'aria-label': w.cut.kinds }), qs = h('div', { class: 'seg', role: 'group', 'aria-label': w.cut.shows });
      for (const k of [null, 'half', 'quarter']) kinds.append(h('button', { type: 'button', 'data-choice': k || 'uncut', 'aria-pressed': String(c.kind === k), on: { click: () => { this.app.setCut(k, c.q); this.fill('cut'); } } }, w.cut[k || 'none']));
      // (what the face shows: a quantity, or nothing, the model as it is cut: the owner, "a cut with no quantity too: just cut the 3D
      // model")
      for (const q of ['T', 'rho', 'layers', 'ion', 'mhd', 'none']) qs.append(h('button', { type: 'button', 'data-choice': q, 'aria-pressed': String(c.q === q), on: { click: () => { this.app.setCut(c.kind || 'half', q); this.fill('cut'); } } }, q === 'none' ? w.cut.plain : w.cut[q]));
      body.append(h('div', { class: 'row2 cutRow' }, h('span', {}, w.cut.kinds), kinds), h('div', { class: 'row2 cutRow' }, h('span', {}, w.cut.shows), qs));
      this.faceUp = null;
      if (c.kind) {
        // (the cut is fixed in the disk, which a drag turns with it: this turns the cut to face the eye again, as when it was opened)
        body.append(h('div', { class: 'panelRow' }, h('button', { type: 'button', class: 'chip', on: { click: () => this.app.setCut(c.kind, c.q, this.e.cutAz(c.kind)) } }, w.cut.face)));
        // (the see-through of the face's colours: a row as the show panel's palettes', the share taken away from 0 to 100 %, with
        // the chip back to the default while it is changed; faceUp shows the state in place, the slider being moved left as it is)
        if (c.q !== 'none') {
          const ws = w.show, out = h('output', {});
          const chip = h('button', { type: 'button', class: 'chip small', 'aria-label': w.cut.seeReset, on: { click: () => this.app.setFaceOp(FACE_OPACITY) } }, ws.def);
          const inp = h('input', { type: 'range', min: '0', max: '100', step: '1', value: opPos(st.faceOp), 'aria-label': w.cut.seeOf,
            on: { input: (ev) => { this.palBy = inp; try { this.app.setFaceOp(opOf(ev.target.value), true); } finally { this.palBy = null; } } } });
          body.append(h('div', { class: 'tune', style: 'margin-top:10px' }, h('span', { class: 'name' }, ws.opac), out, chip, inp));
          this.faceUp = () => {
            const v = st.faceOp, t = ws.opacVal(Math.round(100 * (1 - v)));
            if (this.palBy !== inp && inp.value !== opPos(v)) inp.value = opPos(v);
            out.textContent = t; inp.setAttribute('aria-valuetext', t);
            chip.classList.toggle('away', v === FACE_OPACITY);
          };
          this.faceUp();
        }
      }
      body.append(h('p', { class: 'note' }, c.kind && c.q === 'ion' ? w.looks.ion.note : c.kind && c.q === 'mhd' ? w.cut.mhdNote : w.cut.note));
    } else if (id === 'time') {
      // (the clock: run or stop it, and its speed; how fast it runs for this view below. With reduced motion it stays stopped)
      const c = this.e.clock;
      if (this.app.reduce) body.append(h('p', { class: 'note' }, w.time.reduced));
      else {
        const seg = h('div', { class: 'seg', role: 'group', 'aria-label': w.time.speed });
        for (const sp of SPEEDS) seg.append(h('button', { type: 'button', 'data-choice': sp, 'aria-pressed': String(Math.abs(c.speed - sp) < 1e-6), on: { click: () => this.app.setClock({ speed: sp }) } }, `\u00d7${sp}`));
        body.append(h('div', { class: 'panelRow timeRow' },
          h('button', { type: 'button', class: 'chip primary play', 'data-choice': 'play', 'aria-pressed': String(this.app.pictureClock?.run ?? c.run), on: { click: () => this.app.setClock({ run: !(this.app.pictureClock?.run ?? this.e.clock.run) }) } }, (this.app.pictureClock?.run ?? c.run) ? w.time.pause : w.time.play), seg),
          h('p', { class: 'note' }, w.time.note, h('span', { class: 'rate' })));
        this.clockRate(true);
      }
    } else if (id === 'talk') {
      this.fillTalk(body);
    } else if (id === 'share') {
      body.append(h('div', { class: 'panelRow' },
        h('button', { type: 'button', class: 'chip primary', on: { click: ev => this.copyLink(ev.currentTarget) } }, w.share.link),
        h('button', { type: 'button', class: 'chip', on: { click: () => this.qrShow() } }, w.qr.button),
        h('button', { type: 'button', class: 'chip saveImage', on: { click: () => this.saveImage() } }, w.share.image)));
      this.saveStatus();
      // (the picture's own lettering larger, for a slide: the old round 22j, a choice of this device)
      const lg = h('input', { type: 'checkbox', on: { change: (ev) => { try { localStorage.setItem('dl-dev-large', ev.target.checked ? '1' : '0'); } catch { /* private */ } } } });
      lg.checked = this.largeLetters();
      body.append(h('div', { class: 'toggles opt', style: 'margin-top:8px' }, h('label', {}, lg, w.share.large)));
      body.append(h('p', { class: 'note' }, this.join(w.share.note, w.share.letters)));
      body.append(h('h4', { style: 'margin-top:16px' }, w.cite.title), h('p', { class: 'note', style: 'margin-top:2px' }, w.cite.lead),
        h('p', { class: 'cite' }, ...citeParts().map((s, i) => (i === 1 ? h('span', {}, s) : s))),
        h('div', { class: 'panelRow', style: 'margin-top:8px' },
          h('button', { type: 'button', class: 'chip', on: { click: ev => this.copy(citeLine(), w.cite.copied, ev.currentTarget) } }, w.cite.copy)));
    }
    if (focused) $(`[data-choice="${focused}"]`, body)?.focus({ preventScroll: true });
  }

  // The show panel: the switches, two to a row, and the parts' palettes (the first Disk Lab's, app.js L1015-1094 and its opRow,
  // colRow and wbRow: its rounds 13a, 14a and 18a to 18d, the owner: "make each colour changeable", "the objects' transparency
  // too", "could the see-through's controls be more discreet?", "can't it go inside the colour palette?"). Beside a part's switch
  // its swatch, in the part's colour, opens the part's palette under its row: its colour in the model look, with a way back to the
  // default once it is changed, and its see-through in the looks where it acts (palette.js OP_LOOKS, the old opLooks); the wind's
  // also its brightness, and the stars' their number (the old page had that one in its Background). One palette open at a time; its
  // swatch pressed again closes it, and the panel opens with none open (toggle). A part with nothing to set in the look shown keeps
  // the plain swatch it had.
  // Gas and its illuminated surface share a switch. Keep both flags so old links can still select either.
  // Pebbles have their own visibility (main.js tuneNow). Wind asymmetry belongs with the physics controls.
  fillShow(body) {
    const w = this.w, ws = w.show, st = this.app.state, model = st.look === 'model';
    // (an observed look does not draw some of them: their switches stay, kept for the model look, but greyed, and the note says so)
    const off = this.notDrawn();
    // what a part's palette holds in the look shown: colours, a see-through, the stars' number
    const has = (p) => (p === 'stars' ? !off.includes('stars') : (model && !!COL_OF[p]) || (!!OP_LOOKS[p] && OP_LOOKS[p].includes(st.look)));
    if (this.pal && !has(this.pal)) this.pal = null;
    this.swEls = {};
    // A swatch's face: the part's colour in the model look (tuneShown); in the other looks, where its palette holds the see-through
    // alone, the old page's mark for that, a ring half filled (its opMark, app.js L805-811); the stars', three dots
    const swatch = (p) => {
      const name = p === 'stars' ? ws.starsOf : (model ? ws.pal : ws.palOp)(ws[p]);
      const face = p === 'stars' ? '⋯' : model ? h('i') : h('span', { class: 'opm', html: OP_MARK });
      const b = h('button', { type: 'button', class: 'swb', 'aria-expanded': String(this.pal === p), 'aria-label': name, title: name,
        on: { click: () => {
          this.pal = this.pal === p ? null : p;
          this.fill('show');
          // (the old palToggle: opened, the palette shown whole and the focus on its first control; closed, the focus on its swatch)
          const box = $('#panel .pal');
          if (box) box.scrollIntoView({ block: 'nearest' });
          ((box && $('input', box)) || this.swEls[p]).focus({ preventScroll: true });
        } } }, face);
      this.swEls[p] = b;
      return b;
    };
    const cells = [];
    const shows = this.app.story ? this.app.story.shown(st.show) : st.show;   // (a stage of "how planets form" leaves some of them out)
    for (const k of SHOW_KEYS) {
      if (k === 'skin') continue;   // (with the gas, on its switch)
      if (k === 'marks' && st.look !== 'ion' && !(st.cut.kind && st.cut.q === 'ion')) continue;   // (the ionization's own)
      const both = k === 'gas', dis = both ? off.includes('gas') && off.includes('skin') : off.includes(k);
      const inp = h('input', { type: 'checkbox', disabled: dis, on: { change: (ev) => { const on = ev.target.checked; this.app.setShows(both ? { gas: on, skin: on } : { [k]: on }); } } });
      inp.checked = both ? (!off.includes('gas') && shows.gas) || (!off.includes('skin') && shows.skin) : shows[k];
      const p = OP_KEYS.includes(k) || k === 'stars' ? k : null, cls = dis ? 'off' : '';
      if (p && has(p)) cells.push({ p, el: h('div', { class: 'tg' }, h('label', { class: cls }, inp, ws[k]), swatch(p)) });
      else cells.push({ el: h('label', { class: cls }, inp, ws[k], COL_OF[k] ? h('i', { class: 'sw', style: `background:${colValue(st.col, COL_OF[k][0])}` }) : null) });
    }
    // (the site's mark: a choice of this device, not of the view, so not in the link: share.js)
    const mk = h('input', { type: 'checkbox', on: { change: (ev) => setMarkShown(ev.target.checked) } });
    mk.checked = markShown();
    cells.push({ el: h('label', {}, mk, ws.mark) });
    this.palUp = [];
    for (let i = 0; i < cells.length; i += 2) {
      const row = cells.slice(i, i + 2);
      body.append(h('div', { class: 'toggles' }, ...row.map((c) => c.el)));
      if (this.pal && row.some((c) => c.p === this.pal)) body.append(this.palBox(this.pal));
    }
    if (off.length && ws.off[st.look]) body.append(h('p', { class: 'note' }, ws.off[st.look]));   // (off.model: by a massive star)
    body.append(this.qualityGroup());
    this.tuneShown();
  }

  // A part's palette: a row for its colours in the model look (a name, the colour's input, the chip back to that colour's default
  // while it is changed), then its sliders, each a row as the model's values' (its name, its value, the chip back to the default with
  // its place kept while it is hidden, the slider below): the see-through, the share taken away from 0 to 100 %; the wind's
  // brightness and the stars' number, times the default's on a log scale. palUp holds what shows each control's state (tuneShown).
  palBox(p) {
    const ws = this.w.show, st = this.app.state, app = this.app, model = st.look === 'model', name = ws[p] || ws.stars;
    const box = h('div', { class: 'pal', role: 'group', 'aria-label': p === 'stars' ? ws.starsOf : (model ? ws.pal : ws.palOp)(name) });
    // (a control that sets a value is left as the visitor has it while the state follows: palBy, the one whose event is being
    // answered; a slider's place is not always the place of the value it gave, rounded to two figures. Any other change, its chip's
    // or a link's, moves it)
    const by = (inp, set) => { this.palBy = inp; try { set(); } finally { this.palBy = null; } };
    const cols = model ? COL_OF[p] || [] : [];
    if (cols.length) {
      const line = h('div', { class: 'pcols' });
      for (const k of cols) {
        const one = cols.length === 1, what = one ? name : ws.colPart(name, ws[k]);
        const inp = h('input', { type: 'color', value: colValue(st.col, k), 'aria-label': ws.colOf(what),
          on: { input: (ev) => by(inp, () => app.setCol(k, ev.target.value, true)), change: (ev) => by(inp, () => app.setCol(k, ev.target.value)) } });
        const chip = h('button', { type: 'button', class: 'chip small', 'aria-label': ws.colReset(what), on: { click: () => app.setCol(k, null) } }, ws.def);
        line.append(h('span', { class: 'pcol' }, h('span', { class: 'name' }, one ? ws.col : ws[k]), inp, chip));
        this.palUp.push(() => { const v = colValue(st.col, k); if (this.palBy !== inp && inp.value !== v) inp.value = v; chip.classList.toggle('away', !st.col[k]); });
      }
      box.append(line);
    }
    // (idle: why the slider does nothing in this view, or '': it is disabled then with its chip, and the row's title says why)
    const slider = (label, aria, back, max, get, pos, of, text, set, idle = () => '') => {
      const out = h('output', {}), chip = h('button', { type: 'button', class: 'chip small', 'aria-label': back, on: { click: () => set(1) } }, ws.def);
      const inp = h('input', { type: 'range', min: '0', max: String(max), step: '1', value: pos(get()), 'aria-label': aria, on: { input: (ev) => by(inp, () => set(of(ev.target.value), true)) } });
      const row = h('div', { class: 'tune' }, h('span', { class: 'name' }, label), out, chip, inp);
      box.append(row);
      this.palUp.push(() => {
        const v = get(), t = text(v), why = idle();
        inp.disabled = chip.disabled = !!why; inp.title = row.title = why;
        if (this.palBy !== inp && inp.value !== pos(v)) inp.value = pos(v);
        out.textContent = t; inp.setAttribute('aria-valuetext', t);
        chip.classList.toggle('away', v === 1);
      });
    };
    const i = OP_KEYS.indexOf(p);
    if (i >= 0 && OP_LOOKS[p].includes(st.look)) {
      slider(ws.opac, ws.opacOf(name, p), ws.opacReset(name), 100, () => st.op[i], opPos, opOf, (f) => ws.opacVal(Math.round(100 * (1 - f))), (f, drag) => app.setSee(i, f, drag));
    }
    if (p === 'wind' && model) slider(ws.windGain, ws.windGainOf, ws.windGainReset, 1000, () => st.wb, wbPos, wbOf, factorText, (k, drag) => app.setWindGain(k, drag));
    if (p === 'stars') slider(ws.starsN, ws.starsOf, ws.starsReset, 1000, () => st.nstars, stPos, stOf, factorText, (k, drag) => app.setStarsN(k, drag), () => ((this.starsWere = this.starsPast()) ? ws.starsFar : ''));
    // (what the see-through does to the jet, which only shines: the old opacJet)
    if (p === 'jet' && i >= 0 && OP_LOOKS[p].includes(st.look)) box.append(h('p', { class: 'note' }, ws.opacJet));
    return box;
  }

  // The stars' number is that of the page's own few. From so far out that the sky beyond the disk's cloud stands in their place (engine/world.js
  // SKY_FROM), which has a number of its own, it does nothing: its slider follows the eye there (onFrame)
  starsPast() { return this.e.r.about?.world >= 1; }
  starsShown() { if (this.open === 'show' && this.pal === 'stars' && this.starsWere !== this.starsPast()) this.tuneShown(); }

  // the face's see-through as the state has it, where the cut's panel shows it (its row: fill)
  faceShown() { if (this.open === 'cut' && this.faceUp) this.faceUp(); }

  // the display settings as the state has them, where the show panel shows them: the swatches in the parts' colours (the pebbles' in
  // two halves, their rock and their ice), and the open palette's controls (but the one being moved: palBox, by)
  tuneShown() {
    if (this.open !== 'show' || !this.swEls) return;
    const col = this.app.state.col;
    for (const [p, b] of Object.entries(this.swEls)) {
      const c = (COL_OF[p] || []).map((k) => colValue(col, k)), dot = $('i', b);
      if (dot) dot.style.background = c.length > 1 ? `linear-gradient(90deg, ${c[0]} 50%, ${c[1]} 50%)` : c[0] || '';
    }
    for (const up of this.palUp || []) up();
  }

  // The finished picture's quality (engine.js QUALITY): a choice for this device, below the show panel's switches
  qualityGroup() {
    const wq = this.w.quality, cur = this.app.state.quality;
    const seg = h('div', { class: 'seg', role: 'group', 'aria-label': wq.title });
    this.qualBtns = {};
    for (const q of QUALITIES) {
      const b = h('button', { type: 'button', 'aria-pressed': String(cur === q), on: { click: () => this.app.setQuality(q) } }, wq.levels[q]);
      this.qualBtns[q] = b;
      seg.append(b);
    }
    return h('div', { class: 'pgroup quality' }, h('h4', {}, wq.title), seg, h('p', { class: 'note' }, wq.note));
  }

  qualityShown() {
    const cur = this.app.state.quality;
    if (this.open === 'show' && this.qualBtns) {
      for (const [q, b] of Object.entries(this.qualBtns)) if (b.isConnected) b.setAttribute('aria-pressed', String(cur === q));
    }
    if (this.open === 'talk') this.talkShown();
  }

  // The gas line's key (the old page's colour bar for it): the map's quantity and whether its range is the view's own or held, its
  // colours along the bar (by the square root of the value, the ticks at round values near given shares of the top, the old's), and
  // in the channel map the channel's velocity, a slider beside the colours it sets (the map's main control: there while the panels
  // are shut). Drawn again when what it says changes (onFrame: the automatic range, moment 1's range for the view).
  coKey(key = $('#key')) {
    const st = this.app.state, w = this.w.co, o = this.e.r.opt.co, mode = st.co.mode, ja = st.lang === 'ja';
    // (moment 1's ends as drawn, to a tenth of a km/s below 10)
    const span = mode === 'm1' ? this.e.r.coRange(this.e.camera()) : 0, rng = span < 9.95 ? span.toFixed(1) : String(Math.round(span)), top = (mode === 'm0' ? CO_LOOK.m0 : CO_LOOK.tb) * o.k;
    const ticks = mode === 'm1' ? [[0, `\u2212${rng}`], [0.5, '0'], [1, `+${rng}`]] : coTicks(top, mode === 'm0' ? [1 / 9, 4 / 9, 1] : [25 / 220, 100 / 220, 1]);
    const sig = [st.lang, mode, o.hold, ...ticks.flat()].join('|');
    key.hidden = false;
    const colOf = mode === 'm1' ? divAt : infernoAt;
    this.keySpec = { title: w.keys[mode], rng: (ja ? '\u30fb' : ' \u00b7 ') + (o.hold ? w.fixed : w.auto), stops: Array.from({ length: 25 }, (_, i) => [i / 24, css(colOf(i / 24))]),
      ticks, sw: null, lines: [], vel: mode === 'chan' ? [w.velocity, kms(st.co.v)] : null };
    if (sig !== this.coSig) {
      this.coSig = sig;
      // (the range's note kept whole and quieter: where the title is long it goes to a line of its own)
      $('.t', key).replaceChildren(w.keys[mode], h('span', { class: 'rng' }, (ja ? '\u30fb' : ' \u00b7 ') + (o.hold ? w.fixed : w.auto)));
      const col = mode === 'm1' ? divAt : infernoAt;
      $('.bar', key).style.background = `linear-gradient(to right, ${Array.from({ length: 25 }, (_, i) => `${css(col(i / 24))} ${(i / 24 * 100).toFixed(1)}%`).join(', ')})`;
      $('.bar', key).hidden = false; $('.ticks', key).hidden = false; $('.sw', key).hidden = true;
      $('.ticks', key).replaceChildren(...ticks.map(([u, t]) => tickOf(u, t)));
      $('.lines', key).replaceChildren();
    }
    // (its numbers step back while the view moves where the range may change, and are there again with the view at rest)
    $('.ticks', key).classList.toggle('away', this.e.rangeAway());
    // the channel's velocity (km/s, positive away from the eye), -12 to 12 by 0.25, as the old's, or twice as far where the gas looked at
    // moves faster; kept while it is dragged
    const chan = mode === 'chan', lang = chan ? st.lang : null;
    const go = chan ? Math.round(4 * Math.min(CO_LOOK.vmax, Math.max(-CO_LOOK.vmax, this.e.gazeV()))) / 4 : 0, far = CO_LOOK.vmax / (Math.max(Math.abs(go), Math.abs(st.co.v)) > 12 ? 1 : 2);
    if (!chan && this.coVel) { this.coVel.remove(); this.coVel = null; }
    if (chan && (!this.coVel || this.coVel.dataset.lang !== lang)) {
      if (this.coVel) this.coVel.remove();
      const out = h('output', {}, kms(st.co.v));
      const inp = h('input', { type: 'range', min: String(-far), max: String(far), step: '0.25', value: String(st.co.v), 'aria-label': `${w.velocity} (km/s)`,
        on: { input: (ev) => { const v = Number(ev.target.value); out.textContent = kms(v); this.app.setCo({ v }); } } });
      this.coVel = h('label', { class: 'vel', 'data-lang': lang }, h('span', {}, w.velocity), inp, out);
      key.append(this.coVel);
    } else if (chan) {
      const inp = $('input', this.coVel);
      if (Number(inp.max) !== far) { inp.min = String(-far); inp.max = String(far); inp.value = String(st.co.v); }
      if (document.activeElement !== inp && Number(inp.value) !== st.co.v) { inp.value = String(st.co.v); $('output', this.coVel).textContent = kms(st.co.v); }
    }
    // (a channel with hardly any gas in the picture, as from above or beside a planet: said so, with the velocity of the gas looked at)
    const none = chan && o.none ? `${st.lang} ${go}` : '', was = $('.none', key);
    if ((was ? was.dataset.sig : '') !== none) {
      was?.remove();
      if (none) key.append(h('div', { class: 'none', role: 'status', 'data-sig': none }, h('p', {}, w.none),
        go === st.co.v ? null : h('button', { type: 'button', class: 'chip small', on: { click: () => this.app.setCo({ v: go }) } }, w.seek(`${go > 0 ? '+' : go < 0 ? '\u2212' : ''}${Math.abs(go)} km/s`))));
    }
  }

  // On a short stage the cut's key comes folded: it stands opposite the text there (style.css), over the very face it explains, whose
  // parts the names in the picture tell. So do the regions' long list and the ionization's on an upright phone with the browser's bars, where it would
  // leave the picture a strip between itself and the text (whose words tell the colours too); a colour bar is short, and needed to read
  // the face. (The gas line's key holds a control: open.) Once the visitor has folded or opened it, as they left it.
  foldKey() {
    const { look, cut } = this.app.state;
    const short = matchMedia('(min-width:521px) and (max-height:600px)').matches || (this.tour?.story && matchMedia('(max-width:640px), (max-height:690px)').matches) || ((cut.q === 'layers' || cut.q === 'ion' || cut.q === 'mhd' || look === 'ion') && matchMedia('(max-width:520px) and (max-height:760px)').matches);
    if (!this.keyHeld) $('#key').open = !short || look === 'co' || $('#app').hasAttribute('data-present');
  }

  // The key's place while "how planets form" is told: the stage's small graph (plot.js), drawn once for the stage, the language and the
  // model's values, and the time it has come to (stageNow). (A cut that the visitor opens meanwhile goes without its key.)
  storyKey(key, s) {
    const w = this.w.story, words = w.plots[s.id], sig = [s.id, this.app.state.lang, this.e.model.M.parGen].join();
    key.hidden = false;
    if (this.plot?.sig === sig) return;
    this.keySpec = null;
    const mark = w.mark[s.id];
    // (folded, as on a phone, its line says whose the ring is)
    $('.t', key).replaceChildren(h('span', {}, words.title), ...(mark ? [h('span', { class: 'who' }, h('i'), tied(mark))] : []));
    for (const el of ['.bar', '.ticks', '.sw']) $(el, key).hidden = true;
    $('.lines', key).replaceChildren();
    this.plot = { sig, ...plotOf(s.id, words, { snow: this.app.numbers().snowR, short: w.short, names: this.w.opening, ticks: w.ticks, title: words.title }) };
    $('.graph', key).innerHTML = this.plot.svg;
    $('.read', key).textContent = tied(words.read);
    // (the ring's name, and the time: one line for the picture, the magnifier and the graph)
    $('.time', key).replaceChildren(...(mark ? [h('i'), h('b', {}, tied(mark))] : []), ...(s.time ? [h('span', {}, '\u00a0')] : []));
    $('.time', key).hidden = !mark && !s.time;
    this.stageNow(this.e.solids.t);
  }
  // Where the graph stands: in the card of the stage, between its sentence and the ladder, so that the words, the graph and the sizes are one
  // account; by itself, as the cut's key does, where there is no card (while presenting, in a scene)
  seatKey() {
    const key = $('#key'), cap = $('#caption'), told = !!this.app.story?.stage && !!this.tour?.story;
    if (told === (key.parentNode === cap)) return;
    if (!this.keyHome) { this.keyHome = key.nextSibling; key.addEventListener('toggle', () => this.fitCard()); new ResizeObserver(() => this.fitCard()).observe($('#app')); }
    if (told) cap.insertBefore(key, $('.ladder', cap)); else this.keyHome.parentNode.insertBefore(key, this.keyHome);
    key.classList.toggle('lg', !told);   // (no glass on glass)
  }
  // (ten times a second: story.js tick)
  stageNow(t) {
    const s = this.app.story?.stage, w = this.w.story;
    if (!s || !this.plot) return;
    const pl = this.app.story.set, now = this.plot.now && $('#key .graph .now'), at = now ? this.plot.now(t, { ...(pl.length ? { m: pl[0][2] * 317.83 } : {}), ...this.e.solids.tell }) : '';
    if (now && this.plot.at !== at) now.innerHTML = this.plot.at = at;
    const years = s.time ? yearsAt(s.id, t, pl) : null, line = $('#key .time span'), text = years > 0 ? w[s.time](w.yr(years)) : '\u00a0';
    if (line && line.textContent !== text) line.textContent = text;
  }

  // the cut's key: the colour bar of the quantity shown, or the regions' colours (each at the face's own opacity over the key's
  // ground: the see-through ones as the face shows them; the jet's while it is shown, the envelope's where the disk has one, the
  // magnetosphere's close to the star), and the lines drawn on the face
  updateKey(maps) {
    const key = $('#key'), c = this.app.state.cut, w = this.w.cut;
    const co = this.app.state.look === 'co';
    this.foldKey();
    key.classList.toggle('co', co);
    if (!co && this.coVel) { this.coVel.remove(); this.coVel = null; }
    this.coSig = co ? this.coSig : null;
    const told = this.app.story?.stage;
    if (told) $('#app').dataset.told = told.id; else delete $('#app').dataset.told;
    $('.graph', key).hidden = $('.read', key).hidden = !told;
    if (!told) $('.time', key).hidden = true;
    this.seatKey();
    if (told) { this.storyKey(key, told); return; }
    this.plot = null;
    if (co) { this.coKey(key); return; }
    $('.ticks', key).classList.remove('away');
    // (none without a cut, and none for the cut alone, whose face shows no quantity; but the look of the ionization's sources has their
    // colours on the disk itself)
    const face = !!(c && c.kind) && c.q !== 'none';
    if (!face && this.app.state.look !== 'ion') { key.hidden = true; this.keySpec = null; return; }
    const ion = !face || c.q === 'ion', mhd = !ion && c.q === 'mhd', lay = c.q === 'layers' || ion || mhd;   // (lay: the key names colours, and has no bar)
    // (the key's spec, kept for the lettering of a saved picture or a video's frame: lettering.js draws it as the page does)
    const spec = this.keySpec = { title: ion ? w.keyIon : mhd ? w.keyMhd : lay ? w.keyLay : c.q === 'rho' ? w.keyRho : w.keyT, rng: '', stops: null, ticks: null, sw: null, lines: [], vel: null };
    $('.t', key).textContent = spec.title;
    $('.bar', key).hidden = lay; $('.ticks', key).hidden = lay; $('.sw', key).hidden = !lay;
    if (ion || mhd) {
      spec.sw = ion ? SOURCES.map((k) => [ION_COLORS[k], w.src[k]]) : Object.entries(MHD).map(([k, col]) => [col, w.mhdKinds[k]]);
      $('.sw', key).replaceChildren(...spec.sw.map(([col, name]) => h('div', {}, h('i', { style: `background:${col}` }), name)));
    } else if (lay) {
      const names = (this.e.model.zoneDrawn() ? ['MRI'] : []).concat(['DEAD', 'ACC', 'BASE', 'WIND', 'WEAK'], this.app.state.show.jet ? ['JET'] : [], this.e.model.state.env ? ['ENV'] : [], this.keyMag ? ['MAG', 'STREAM'] : []);
      const rgba = (k) => `rgba(${hexRGB(LAYERS[k]).map((x) => Math.round(255 * x)).join(',')},${LAYERS.A[k] ?? 1})`;
      $('.sw', key).replaceChildren(...names.map((k) => h('div', {}, h('i', { style: `background:${rgba(k)}` }), w.lay[k])));
      spec.sw = names.map((k) => [rgba(k), w.lay[k]]);
    } else {
      const m = maps[c.q === 'rho' ? 'rho' : 'T'], at = (x) => (x - m.lo) / (m.hi - m.lo) * 100;
      $('.bar', key).style.background = `linear-gradient(to right, ${m.stops.map(([x, col]) => `${col} ${Math.min(Math.max(at(x), 0), 100).toFixed(1)}%`).join(', ')})`;
      const sup = (v) => { const e = Math.round(Math.log10(v)); return `10${String(e).replace('-', '\u207b').replace(/\d/g, (d) => '\u2070\u00b9\u00b2\u00b3\u2074\u2075\u2076\u2077\u2078\u2079'[d])}`; };
      // (a tick at the scale's low end stands for all that is less, which has the end's colour: the temperature's 30 K)
      spec.ticks = m.ticks.map((v) => [at(Math.log10(v)) / 100, (Math.log10(v) > m.lo ? '' : '\u2264 ') + (c.q === 'rho' ? (v === 1 ? '1' : sup(v)) : v)]);
      $('.ticks', key).replaceChildren(...spec.ticks.map(([u, t]) => tickOf(u, t)));
      spec.stops = m.stops.map(([x, col]) => [at(x) / 100, col]);
    }
    // (the field lines' entry while they are drawn: not once their see-through leaves under 5 % of them, the old lineDrawn, disk3d.js L8488)
    // (the snow line's entry on the temperature's face alone, where it is drawn: shaders.js face)
    const sh = this.app.state.show, fl = sh.field && this.app.state.op[5] > 0.05 && this.app.state.look !== 'ion';
    const peb = !ion && !mhd && sh.pebbles && this.app.state.op[1] > 0.05;
    // (the greys of what stands close to the star, on a quantity's face, as the regions' key has their two: onFrame)
    // (and of what the cut of the field's slip leaves out, the model having no field there: engine.js noField)
    const mag = this.keyMag && c.q !== 'layers', out = this.keyOut && mhd;
    if (face) spec.lines = [...(ion ? [['dec', w.decade], ...(sh.marks ? [['deep', w.deep]] : [])] : []), ...(sh.labels ? [['tau', w.tau1], ...(c.q === 'T' ? [['dash', w.snow]] : []), ...(peb ? [['peb', w.peb]] : [])] : []), ...(fl ? [['fl', w.field]] : []), ...(mag ? [['mag', w.mag]] : []), ...(out ? [['out', w.noField]] : [])];
    $('.lines', key).replaceChildren(...spec.lines.map(([k, txt]) => h('div', {}, h('i', k === 'tau' ? {} : { class: k }), txt)));
    key.hidden = false;
  }

  // the planets, a row each with its orbit's and its mass's sliders; their words change in place while a slider moves (modelShown)
  fillPlanets(body) {
    const w = this.w, st = this.app.state, wm = w.model, on = st.planets.map((p, i) => [p, i]).filter(([p]) => p[1]), far = orbitMax(st.par), note = wm.note(far);
    const list = h('div', { class: 'planets' });
    for (const [[a, , m], i] of on) {
      const limit = h('span', { class: 'limit', role: 'status' });
      const slider = (label, value, toTick, read, apply) => h('input', {
        type: 'range', min: 0, max: 1000, step: 1, value: toTick(value), 'aria-label': label,
        on: { blur: () => { limit.textContent = ''; }, input: ev => {
          const wanted = read(ev.target.value), actual = apply(wanted);
          // Keep native keyboard steps within one rounding interval. Only
          // move the thumb back when a neighbour really constrains it.
          if (actual !== wanted) ev.target.value = toTick(actual);
          const note = actual === wanted ? '' : wm.limit;
          if (limit.textContent !== note) limit.textContent = note;
        } }
      });
      const ra = slider(wm.orbitOf(i + 1), a, v => sliderOfA(v, far), v => aOf(v, far), v => this.app.movePlanet(i, v));
      const rm = slider(wm.massOf(i + 1), m, sliderOfM, mOf, v => this.app.massPlanet(i, v));
      list.append(h('div', { class: 'planet', 'data-i': i },
        h('div', { class: 'head' }, h('b', {}, wm.planet(i + 1)), limit,
          h('button', { type: 'button', class: 'x', 'aria-label': wm.remove(i + 1), on: { click: () => this.app.removePlanet(i) } }, '\u00d7')),
        h('label', {}, h('span', {}, wm.orbit), ra, h('output', { class: 'a' })),
        h('label', {}, h('span', {}, wm.mass), rm, h('output', { class: 'm' }))));
    }
    if (!on.length) list.append(h('p', { class: 'soon' }, wm.none));
    const full = on.length >= PL_MAX;
    body.append(list, h('div', { class: 'panelRow' },
      h('button', { type: 'button', class: 'chip', disabled: full, on: { click: () => this.setPlacing(true) } }, wm.place)),
      // (which gaps are outside the tests of their formulas, which have walls that the gas would not keep, and which are one with a neighbour's, while there are any: modelShown)
      ...['untested', 'falls', 'joined'].map((k) => h('p', { class: `note ${k}`, role: 'status', hidden: true })),
      h('p', { class: 'note' }, full ? this.join(wm.full, note) : note));
  }

  // The view's own settings, the first page's rail's View: the roll about the line of sight (its round 18a, the owner: "turn the
  // camera about the line of sight": -180 to 180 degrees, the picture counterclockwise; a chip back to 0 while it is not, a flight)
  // and the point looked at's four arrows (its round 18e, the owner: "let a drag turn the disk only, and move the camera from the
  // control panel"). The point back to the star is the chip under the picture (#home). A place's view is unrolled.
  viewGroup() {
    const w = this.w.view, roll = Math.round(this.e.view.roll || 0);
    const input = h('input', { type: 'range', min: -180, max: 180, step: 1, 'aria-label': w.rollOf, on: { input: (ev) => { this.c.stop(); this.c.set({ roll: Number(ev.target.value) }); } } });
    input.value = String(roll);
    const out = h('output', {}, w.rollVal(roll)), chip = h('button', { type: 'button', class: 'chip small', 'aria-label': w.rollReset, on: { click: () => this.c.fly({ roll: 0 }, { user: true }) } }, this.w.physics.def);
    chip.hidden = !roll;
    // (the point looked at back to the star, as the chip under the picture takes it (#home), while it is off the star: the owner's
    // "let the view's sideways move go back to the default too", 2026-12-08)
    const aimChip = h('button', { type: 'button', class: 'chip small home', 'aria-label': w.aimReset, on: { click: () => this.aimHome() } }, this.w.physics.def);
    aimChip.hidden = !this.aimOff();
    const angles = ANGLES.map((el, i) => h('button', { type: 'button', 'aria-pressed': String(Math.abs(this.e.view.el - el) < 0.01),
      on: { click: () => this.angleTo(el) }
    }, h('i', { 'aria-hidden': 'true' }), w.angles[i]));
    this.viewEls = { input, out, chip, aimChip, angles };
    const arrows = [['←', -1, 0, w.aimLeft], ['↑', 0, 1, w.aimUp], ['↓', 0, -1, w.aimDown], ['→', 1, 0, w.aimRight]].map(([t, x, y, label]) => this.aimButton(t, x, y, label));
    return h('div', { class: 'pgroup view' },
      h('div', { class: 'seg angles', role: 'group', 'aria-label': w.title }, ...angles),
      h('div', { class: 'param' }, h('span', { class: 'name' }, w.roll), out, chip, input),
      h('div', { class: 'param aim' }, h('span', { class: 'name' }, w.aim), h('div', { class: 'arrows' }, aimChip, ...arrows)));
  }
  // An angle button: the eye goes up or down about the point it looks at, its distance and the roll kept (of a flight under way,
  // where it was going). From the side, with no cut to look into, it stands back, about the star, until the whole disk is seen
  // (places.js sideD); the next button takes it back to where it was, unless the visitor has gone nearer or farther since.
  angleTo(el) {
    const { c, e, app } = this, v = c.flight ? c.along(c.flight, 1) : { ...e.view }, far = sideD(e.aspect, app.diskK()), was = this.side;
    const out = !el && !app.state.cut.kind && v.d < 0.99 * far, back = el && was && Math.abs(v.d / was.far - 1) < 0.01;
    if (!out && !c.flight && Math.abs(v.el - el) < 0.01) return;
    const planet = (i) => { const p = app.planetAt(i); return { ph: Math.atan2(p.y, p.x), a: Math.hypot(p.x, p.y) }; };
    const to = { ...v, el };
    if (out) {
      this.side = { far, d: v.d, tx: v.tx, ty: v.ty, tz: v.tz, follow: e.follow, planet: e.follow >= 0 ? planet(e.follow) : null };
      Object.assign(to, { d: far, tx: 0, ty: 0, tz: 0 });
      e.follow = -1;
    } else if (el) this.side = null;
    if (back) {
      // (a planet it was following, where it is by now; on another orbit since, framed as it was: engine.js stayBy)
      const on = was.follow >= 0 && app.state.planets[was.follow]?.[1], p = on && planet(was.follow);
      const at = turned({ tx: was.tx, ty: was.ty }, on ? p.ph - was.planet.ph : 0), k = on && beside(was.d, was.planet.a) ? p.a / was.planet.a : 1;
      Object.assign(to, { tx: k * at.tx, ty: k * at.ty, tz: k * was.tz, d: k * was.d });
      if (on) e.follow = was.follow;
    }
    c.fly(to, { duration: app.reduce ? 1 : out || back ? undefined : 650, user: true });
  }
  // whether the point looked at is off the star, by the rule of the chip under the picture (not at a place that looks at something
  // else, the planet's); and the flight back to the star (no planet followed then)
  aimOff() { return this.offStar() && !looksAside(this.app.story?.stage || placeById(this.app.state.place), this.e.aspect); }
  offStar() {
    const v = this.e.view, off = Math.hypot(v.tx, v.ty, v.tz);
    return off > 0.02 * Math.max(v.d, 0.05) && off > 1e-3;
  }
  aimHome() {
    if (this.placing) this.setPlacing(false);
    this.e.follow = -1;
    this.c.fly(this.afar() ? placeView(placeById('whole'), this.e.aspect, this.app.planetAt(), false, this.app.diskK()) : { tx: 0, ty: 0, tz: 0 }, { user: true, ...(this.app.reduce ? { duration: 1 } : {}) });
  }
  // whether the eye looks at something far outside the disk's cloud, the Solar System
  afar() { const v = this.e.view; return Math.hypot(v.tx, v.ty, v.tz) > 1e6; }
  // The chip under the header: the way out for an eye in the gas of a look that it leaves in the dark (engine.js gasOver: visible light and
  // the mid-infrared, zoomed into from the side or chosen at a cut); else the way back to the star, for a view that looks elsewhere.
  wayShown() {
    const home = $('#home');
    this.under = this.e.gasOver() > 1;
    const text = this.under ? (this.e.view.el < 0 ? '↓ ' : '↑ ') + this.w.riseOut : '← ' + (this.afar() ? this.w.backToDisk : this.w.backToStar);
    if (home.textContent !== text) home.textContent = text;
    home.hidden = !(this.under || this.aimOff());
  }
  // away from the midplane, at the same distance from what is looked at, to a little past where the gas over the eye is thin
  riseOut() {
    const v = this.e.view, s = v.el < 0 ? -1 : 1;
    let el = Math.abs(v.el);
    while (el < 80 && this.e.gasOver(this.e.camera({ ...v, el: s * el }).pos) > 0.03) el++;
    this.c.fly({ el: s * (el + 6) }, { user: true });
  }
  // the roll as the panel shows it, each frame while it is open (a flight to a place, a scene or the chip turn it)
  viewShown() {
    const el = this.viewEls;
    if (!el || this.open !== 'look' || !el.input.isConnected) return;
    el.angles.forEach((b, i) => {
      const active = String(Math.abs(this.e.view.el - ANGLES[i]) < 0.01);
      if (b.getAttribute('aria-pressed') !== active) b.setAttribute('aria-pressed', active);
    });
    const roll = Math.round(this.e.view.roll || 0), t = this.w.view.rollVal(roll);
    if (document.activeElement !== el.input && el.input.value !== String(roll)) el.input.value = String(roll);
    if (el.out.textContent !== t) el.out.textContent = t;
    if (el.chip.hidden !== !roll) el.chip.hidden = !roll;
    const off = this.aimOff();
    if (el.aimChip && el.aimChip.hidden !== !off) el.aimChip.hidden = !off;
  }
  // An arrow of the point looked at (the first page's AIM_WAIT, AIM_EVERY and AIM_CLICK): a step at the press, and while the press is
  // held a step every 120 ms after 400 ms, until it is lifted, leaves the arrow, the arrow is gone (the panel filled again under the
  // press: a look chosen meanwhile) or the page is hidden; a click that no lift made just before (the keyboard's Enter or Space, a
  // screen reader) is a step of its own
  aimButton(text, x, y, label) {
    let held = null, lifted = -1e9;
    const stop = () => { if (held) { clearTimeout(held); held = null; } };
    const step = () => this.c.nudge(x, y);
    const b = h('button', { type: 'button', class: 'chip small', 'aria-label': label, on: {
      pointerdown: (ev) => {
        if (ev.button !== 0) return;
        stop(); step();
        const on = () => { if (document.hidden || !b.isConnected) { stop(); return; } step(); held = setTimeout(on, 120); };
        held = setTimeout(on, 400);
      },
      pointerup: () => { stop(); lifted = performance.now(); }, pointerleave: stop, pointercancel: stop, contextmenu: (ev) => ev.preventDefault(),
      click: () => { if (performance.now() - lifted > 500) step(); lifted = -1e9; }
    } }, text);
    return b;
  }

  // the model's physical values by group (the old Model section's rows: a name, a slider on the value's own scale, the value with its
  // unit and, while it is not the default, a chip back to it), under each group the numbers that follow (modelShown)
  // (a value's name, which may quote the model's numbers: lambda's outer point is at the disk's radius)
  parName(k) { const n = this.w.physics.names[k]; return typeof n === 'function' ? n(this.app.numbers()) : n; }
  fillPhysics(body, tab) {
    const wp = this.w.physics, par = this.app.state.par;
    // (what the disk's values change, under them: its radius is the first thing of the panel, in sight on a phone held sideways too)
    const note = tab === 'planets' ? null : h('p', { class: 'note lead' }, wp.notes[tab]);
    if (note && tab !== 'disk') body.append(note);
    // (the wind's group: what its values mean, in a note under its name, and the one-sided wind, the model's as they are, a switch
    // as the show panel's rows'; it follows the state in place, modelShown, which the caption's button at the wind's place sets too)
    const asym = h('input', { type: 'checkbox', on: { change: (ev) => this.app.setAsym(ev.target.checked) } });
    asym.checked = !!this.app.state.asym;
    const lead = { wind: [h('p', { class: 'note about' }, wp.windNote), h('div', { class: 'toggles opt asym' }, h('label', {}, asym, wp.asym))] };
    for (const [g, keys] of PAR_GROUPS[tab]) {
      body.append(h('div', { class: 'pgroup' }, h('h4', {}, wp.groups[g]), ...(lead[g] || []), ...keys.map((k) => {
        const nm = this.parName(k), input = h('input', { type: 'range', min: 0, max: 1000, step: 1, 'aria-label': spokenOf(nm), on: { input: (ev) => { this.app.setParam(k, parOf(k, ev.target.value)); if (k === 'rOut') this.app.edgeAt(parValue(this.app.state.par, k)); } } });
        input.value = String(parPos(k, parValue(par, k)));
        // (the name, the value and the chip on a line, the slider the panel's width under them)
        return h('div', { class: 'param phys', 'data-k': k }, h('span', { class: 'name' }, subs(nm)), h('output', {}),
          h('button', { type: 'button', class: 'chip small', 'aria-label': wp.reset(spokenOf(nm)), on: { click: () => { this.app.setParam(k, parDef(k)); if (k === 'rOut') this.app.edgeAt(parDef(k)); } } }, wp.def), input);
      }), g === 'wind' ? h('p', { class: 'note about' }, subs(wp.baseNote)) : null, h('p', { class: 'derived', 'data-g': g }),
      g === 'wind' ? h('p', { class: 'note tooFast', role: 'status', hidden: true }) : null));
    }
    if (note && tab === 'disk') body.append(note);
    if (note) body.append(h('div', { class: 'panelRow' }, h('button', { type: 'button', class: 'chip resetAll', on: { click: () => this.app.setParams({}, false) } }, wp.resetAll)));
  }

  // What lies around the disk (engine/surroundings.js), a picture of its own: the quiet cloud with its streamers, or a massive star near the disk with
  // its distance and the disk's loss of gas, and the radius of the ionized front that follows; and the ways out to the scales at which
  // each is seen. Any of them brings the model look back, which alone draws it
  fillAround(body) {
    const w = this.w.around, { app } = this, st = app.state, a = st.around, look = () => { if (st.look !== 'model') app.setLook('model'); };
    const seg = h('div', { class: 'seg', role: 'group', 'aria-label': w.title }, ...['cloud', 'massive'].map((k) =>
      h('button', { type: 'button', 'data-choice': `around-${k}`, 'aria-pressed': String(a.kind === k), on: { click: () => { look(); app.setAround({ kind: k }); } } }, w.kinds[k])));
    body.append(seg, h('p', { class: 'note' }, w.notes[a.kind]));
    if (a.kind === 'cloud') {
      body.append(h('div', { class: 'toggles' }, ...['stream', 'cloud'].map((k) => {
        const inp = h('input', { type: 'checkbox', 'data-show': k, on: { change: (ev) => { look(); app.setShow(k, ev.target.checked); } } });
        inp.checked = !!st.show[k];
        return h('label', {}, inp, this.w.show[k]);
      })));
    } else {
      const rows = { dist: [DIST_SPEC, (v) => `${v < 0.1 ? v.toFixed(3).replace(/0$/, '') : v.toFixed(2)} pc`], loss: [LOSS_SPEC, (v) => `${sci(v)}${w.perYear}`] };
      body.append(...Object.entries(rows).map(([k, [S, text]]) => {
        const L = Math.log(S.max / S.min), pos = (v) => String(Math.round(1000 * Math.log(v / S.min) / L)), of = (p) => (p === pos(S.def) ? S.def : S.min * Math.exp(L * p / 1000));
        const input = h('input', { type: 'range', min: 0, max: 1000, step: 1, value: pos(a[k]), 'aria-label': w[k], 'aria-valuetext': text(a[k]), on: { input: (ev) => { look(); app.setAround({ [k]: of(ev.target.value) }); } } });
        return h('div', { class: 'param', 'data-a': k }, h('span', { class: 'name' }, w[k]), h('output', {}, text(a[k])),
          h('button', { type: 'button', class: 'chip small', 'aria-label': this.w.physics.reset(w[k]), on: { click: () => { app.setAround({ [k]: S.def }); } } }, this.w.physics.def), input);
      }), h('p', { class: 'derived front' }));
      this.aroundUp = () => {
        const now = st.around, R = frontOf(now.dist, now.loss);
        for (const [k, [S, text]] of Object.entries(rows)) {
          const row = $(`#panel [data-a=${k}]`), input = $('input', row), t = text(now[k]);
          $('output', row).textContent = t; input.setAttribute('aria-valuetext', t);
          if (document.activeElement !== input) input.value = String(Math.round(1000 * Math.log(now[k] / S.min) / Math.log(S.max / S.min)));
          $('button', row).classList.toggle('away', now[k] === S.def);
        }
        $('#panel .front').textContent = w.front(R >= 1000 ? Math.round(R / 100) * 100 : +R.toPrecision(2)) + (R < app.numbers().rOutR ? w.inside : '');
      };
      this.aroundUp();
    }
    body.append(h('h4', { class: 'seeAt' }, w.see), h('div', { class: 'panelRow scales' }, ...(a.kind === 'cloud' ? ['disk', 'env', 'core', 'cloud'] : ['disk', 'proplyd', 'cluster', 'nebula']).map((id) =>
      h('button', { type: 'button', class: 'chip', on: { click: () => { look(); this.flyLandmark(LANDMARKS.find((L) => L.id === id)); } } }, this.w.scale[id]))),
    h('p', { class: 'note' }, w.unit));
  }
  // (the surroundings changed: here, by a place, a link or a scene)
  aroundShown() {
    const kind = this.app.state.around.kind, was = this.aroundWas !== kind;
    this.aroundWas = kind;
    this.layoutRail(); this.updateRail(); this.updateLabels(true);
    if (this.open === 'model' && this.modelTab === 'around') { if (was) this.fill('model'); else if (kind === 'massive') this.aroundUp?.(); }
    else if (this.open === 'show' && was) this.fill('show');
  }

  // ---- talks: the moves, the scenes, the presenter (talk.js) ----
  // The panel: the built-in moves (one pressed while it plays; again, it stops), their pace, the scenes (a row each: its number, its
  // name to edit, go, up, down, remove), played in turn, linked, all removed (on a second press), and the presenter
  fillTalk(body) {
    const t = this.app.talk, w = this.w.talk, n = t.scenes.length;
    body.append(h('h4', {}, w.moveTitle), h('div', { class: 'moves' }, ...MOVES.filter((m) => !this.app.reduce || (m !== 'orbit' && m !== 'timelapse')).map((m) =>
      h('button', { type: 'button', 'aria-pressed': String(t.playing === m), on: { click: () => t.move(m) } }, w.moves[m]))),
      h('div', { class: 'row2' }, h('span', {}, w.pace.label), h('div', { class: 'seg sub', style: 'margin:0' }, ...Object.keys(PACES).map((p) =>
        h('button', { type: 'button', 'aria-pressed': String(t.pace === p), on: { click: () => t.setPace(p) } }, w.pace[p])))));
    // (the scenes' editing and the presenter are for laptops and desktops, the old page's owner's choice: a phone keeps the moves
    // and Play, which plays a link's scenes or the places; the presenter where there is a mouse or a trackpad: style.css)
    body.append(h('h4', { class: 'seq-edit', style: 'margin-top:16px' }, w.scenesTitle));
    const list = h('div', { class: 'scenes seq-edit' });
    t.scenes.forEach((sc, i) => {
      const name = h('input', { type: 'text', value: sc.name, 'aria-label': w.nameOf(i + 1), maxlength: 80,
        on: { change: (ev) => t.rename(i, ev.target.value), keydown: (ev) => { if (ev.key === 'Enter') ev.target.blur(); } } });
      list.append(h('div', { class: 'scene' + (t.presenting && !t.tells && t.at === i ? ' now' : '') },
        h('span', { class: 'i' }, String(i + 1)), name,
        h('button', { type: 'button', class: 'go', 'aria-label': w.goTo(i + 1), on: { click: () => t.go(i) } }, w.go),
        h('button', { type: 'button', 'aria-label': w.up(i + 1), disabled: i === 0, on: { click: () => t.shift(i, -1) } }, '\u2191'),
        h('button', { type: 'button', 'aria-label': w.down(i + 1), disabled: i === n - 1, on: { click: () => t.shift(i, 1) } }, '\u2193'),
        h('button', { type: 'button', 'aria-label': w.remove(i + 1), on: { click: () => t.remove(i) } }, '\u00d7')));
    });
    if (!n) list.append(h('p', { class: 'note', style: 'margin:2px 0 4px' }, w.none));
    // (the first Disk Lab's list on this device, while there is none here: offered to be taken in, talk.js oldWaiting)
    const old = n ? 0 : t.oldWaiting();
    if (old) list.append(h('p', { class: 'note', style: 'margin:2px 0 6px' }, w.oldFound(old) + ' ',
      h('button', { type: 'button', class: 'chip', on: { click: () => t.takeOld() } }, w.oldTake(old))));
    body.append(list);
    // (a scene's link: the same list opened elsewhere, with the pace)
    const clear = h('button', { type: 'button', class: 'chip ghost', disabled: !n, on: { click: () => {
      if (this.clearArmed) { this.clearArmed = false; t.clear(); return; }
      this.clearArmed = true; clear.textContent = w.clearAgain; setTimeout(() => { this.clearArmed = false; if (clear.isConnected) clear.textContent = w.clear; }, 3000);
    } } }, w.clear);
    body.append(h('div', { class: 'panelRow seq-edit' },
      h('button', { type: 'button', class: 'chip', on: { click: () => t.add() } }, '+ ' + w.add),
      h('button', { type: 'button', class: 'chip', disabled: !n, on: { click: ev => this.copy(t.link(), w.linkCopied, ev.currentTarget) } }, w.copyLink)));
    // (the list as a file, to be opened on another computer: the old page's)
    body.append(h('div', { class: 'panelRow seq-edit' },
      h('button', { type: 'button', class: 'chip ghost', disabled: !n, on: { click: () => t.save() } }, w.save),
      h('button', { type: 'button', class: 'chip ghost', on: { click: () => this.sceneFile().click() } }, w.open),
      clear,
      t.hasCleared() ? h('button', { type: 'button', class: 'chip ghost', on: { click: () => t.restoreCleared() } }, w.restoreCleared) : null,
      t.hasPrev() ? h('button', { type: 'button', class: 'chip ghost', on: { click: () => t.restore() } }, w.restore) : null));
    body.append(h('div', { class: 'panelRow' },
      h('button', { type: 'button', class: 'chip', 'aria-pressed': String(t.playing === 'play'), on: { click: () => t.play() } }, t.playing === 'play' ? w.stop : w.play),
      h('button', { type: 'button', class: 'chip primary present-only', on: { click: () => t.present(true) } }, w.present)));
    body.append(h('p', { class: 'note present-only' }, w.presentNote));
    if (videoOffered()) this.fillVideo(body);   // (asked for by the address alone: video.js)
  }

  // The video (video.js), for laptops and desktops as the presenter: what (the scenes, or a move), the size, the frame rate, the hold;
  // the plan in a line (its length, its frames, its size, the time it will take here) or why it cannot be made; Make
  fillVideo(body) {
    const w = this.w.video, t = this.app.talk, o = videoOpt(), p = planVideo(this.app, o);
    // (the browser asked once whether it encodes this size and rate; the panel shown again with its answer)
    if (!p.why && !videoAsked(o.size, o.fps)) videoConfig(o.size, o.fps).then(() => { if (this.open === 'talk') this.talkShown(); });
    const set = (q) => { setVideoOpt(q); this.talkShown(); };
    const what = h('select', { on: { change: (ev) => set({ what: ev.target.value }) } },
      h('option', { value: 'scenes' }, t.scenes.length ? w.scenes(t.scenes.length) : w.places),
      ...MOVES.filter((m) => m !== 'timelapse' || !this.app.reduce).map((m) => h('option', { value: m }, this.w.talk.moves[m])));
    what.value = o.what;
    const seg = (label, list, key, name) => h('div', { class: 'row2' }, h('span', {}, label),
      h('div', { class: 'seg sub', role: 'group', 'aria-label': label, style: 'margin:0' }, ...list.map((v) =>
        h('button', { type: 'button', 'aria-pressed': String(String(o[key]) === String(v)), on: { click: () => set({ [key]: v }) } }, name(v)))));
    body.append(h('h4', { class: 'present-only', style: 'margin-top:16px' }, w.title),
      h('div', { class: 'video present-only' },
        h('label', { class: 'row2' }, h('span', {}, w.what), what),
        seg(w.size, Object.keys(EX_SIZE), 'size', (k) => (k === '2160' ? '4K' : k + 'p')),
        seg(w.fps, EX_FPS, 'fps', (f) => w.fpsN(f)),
        seg(w.hold, EX_HOLD, 'hold', (s) => w.holdS(s)),
        h('p', { class: 'note plan', 'aria-live': 'polite' }, p.why ? w.why(p) : w.plan(p, w.about(p.ms / 1000))),
        h('div', { class: 'panelRow' }, h('button', { type: 'button', class: 'chip go-video', disabled: !!p.why, on: { click: () => makeVideo(this.app) } }, w.go)),
        h('p', { class: 'note' }, w.note)));
  }
  // the cover over the page while a video is made: its frames as they come, the progress, Cancel; the page inert behind it
  videoShown(on) {
    const v = $('#video'), w = this.w.video, b = $('button', v);
    v.hidden = !on;
    for (const el of document.querySelectorAll('#app > :not(#video):not(#toast)')) el.inert = on;
    if (on) {
      this.videoWas = document.activeElement;
      $('.t', v).textContent = w.making;
      $('.front', v).textContent = w.front;
      b.textContent = w.cancel; b.disabled = false;
      b.onclick = () => { if (cancelVideo()) { b.disabled = true; $('.st', v).textContent = w.cancelling; } };
      // (the preview at the device's pixels, so that the frame's lettering reads in it)
      const pv = $('canvas', v), dpr = Math.min(window.devicePixelRatio || 1, 2), cw = Math.min(720, window.innerWidth * 0.92);
      pv.width = Math.round(cw * dpr); pv.height = Math.round(cw * dpr * 9 / 16);
      const g = pv.getContext('2d');
      g.fillStyle = '#000'; g.fillRect(0, 0, pv.width, pv.height);
      this.videoProgress({ phase: 'prepare', i: 0, n: 1 });
      b.focus({ preventScroll: true });
    } else {
      // (the focus back where it was, or on Make in the panel made again meanwhile)
      const was = this.videoWas, back = was && was !== document.body && was.isConnected ? was : $('#panel .go-video');
      if (back) back.focus({ preventScroll: true });
    }
  }
  videoProgress(ex, c = null) {
    const v = $('#video'), w = this.w.video;
    if (c) {
      const pv = $('canvas', v), g = pv.getContext('2d');
      g.imageSmoothingQuality = 'high';
      g.drawImage(c, 0, 0, pv.width, pv.height);
    }
    const bar = $('progress', v);
    bar.max = Math.max(ex.n, ex.i, 1); bar.value = ex.i;
    let txt;
    if (ex.cancelled) txt = w.cancelling;
    else if (ex.phase === 'prepare') txt = w.preparing;
    else if (ex.phase === 'file') txt = w.writing;
    else {
      // (the time left: the plan's times for the frames to come, as shares (a hold's frames are quick, a flight's slow), scaled by the
      // time the frames so far took against theirs, the plan's own times counting as 3 s of frames: its views are the view's at the
      // start, and a first hold close by, where the march is cheap, said 11 s left of a video that took 21 more)
      const per = ex.plan && ex.plan.per, i = Math.min(ex.i, per ? per.length : 0), K = 3000;
      let done = 0, left = 0;
      if (per) { for (let j = 0; j < per.length; j++) { if (j < i) done += per[j]; else left += per[j]; } }
      const took = performance.now() - (ex.tf || performance.now());
      txt = w.progress(ex.i, Math.max(ex.n, ex.i), ex.i >= 4 && per ? w.about(left * (took + K) / (done + K) / 1000) : '');
    }
    $('.st', v).textContent = txt;
  }
  // the talk's state shown again where it shows: its panel (unless a scene's name is being typed), the dock's mark while one plays
  talkShown() {
    const t = this.app.talk, b = $('#dock [data-id=talk]');
    if (b) b.classList.toggle('running', !!t.playing);
    if (this.open === 'talk' && !(document.activeElement && document.activeElement.closest && document.activeElement.closest('.scene input'))) this.fill('talk');
  }

  // ---- the planets and the model's values ----
  // The model panel's rows as the state has them (their sliders too, but the one being moved: it is the state already), the numbers
  // that follow from the values (of the model the picture shows: the page's model changes with it), and whether the picture is still
  // being made for them; called as the state changes and, `made`, when the picture's model has (engine 'model'): then the texts and
  // the names that quote the model's numbers too.
  modelShown(made = false) {
    const st = this.app.state, busy = $('#panel .busy'), wp = this.w.physics, lang = st.lang;
    if (busy) busy.textContent = this.e.building ? this.w.model.busy : '';
    // (and, whatever is open, the line under the page's top edge while the worker makes the model: style.css #busy)
    $('#app').classList.toggle('building', !!this.e.building);
    // (the model's values' rows alone, .phys: the other panels' rows, the view's in the look panel, are .param too)
    for (const row of document.querySelectorAll('#panel .param.phys')) {
      const k = row.dataset.k, v = parValue(st.par, k), input = $('input', row), t = parText(k, v, lang);
      $('output', row).textContent = t;
      input.setAttribute('aria-valuetext', t);
      if (document.activeElement !== input) input.value = String(parPos(k, v));
      $('button', row).classList.toggle('away', !(k in st.par));
    }
    const all = $('#panel .resetAll');
    if (all) all.disabled = !Object.keys(st.par).length && !st.asym;
    const asym = $('#panel .asym input');
    if (asym) asym.checked = !!st.asym;
    if (document.querySelector('#panel .derived[data-g]')) {
      const d = this.e.model.M.parDerived(), z = this.app.numbers().elsasser, au = (v) => (v >= 10 ? String(Math.round(v)) : v >= 1 ? v.toFixed(2) : v.toPrecision(2));
      for (const p of document.querySelectorAll('#panel .derived[data-g]')) {
        const g = p.dataset.g;
        const Q = g === 'disk' && toomreLeast();
        p.textContent = Q ? wp.disk({ m: String(+diskMass().toPrecision(2)), Q: Q.Q.toFixed(1), R: String(+Q.R.toPrecision(2)) }) : g === 'heat' ? wp.heat({ rTI: au(d.rTI), rHot: au(d.rHot), edge: au(d.edge), zone: d.zone, beta: au(d.betaSat), elsasser: z && { L: au(z.L), R: au(z.R), holds: z.L > 1 }, snow: au(this.e.model.snowLine()), t1: String(Math.round(this.e.model.tMidCut(1))), tTI: String(Math.round(this.e.model.M.PAR.tTI)) })
          : g === 'wind' && d.mdotStar != null ? wp.wind({ star: sci(d.mdotStar), mdot: sci(this.e.model.M.PAR.mdot), out: sci(d.mdotOut), rTI: au(d.rTI), rOut: this.app.numbers().rOut, within: d.rTI < this.e.model.M.MAG.RT })
          : '';
        p.hidden = !p.textContent;
      }
    }
    // (the wind's group: values with which the gas at the disk's edge would have to come in faster than sound are no disk; the numbers stay as they are)
    const fast = $('#panel .tooFast');
    if (fast) {
      const text = edgeInflow().mach > 1 ? wp.tooFast : '';
      if (fast.textContent !== text) fast.textContent = text;
      fast.hidden = !text;
    }
    if (made) {
      this.recaption();
      if (this.app.story?.on) this.updateKey(this.app.faceMaps);   // (its graph, with the model's values)
      this.updateLabels(true);
      // (the names that quote the model's numbers, and the rail's mark of the disk, which goes with its radius)
      for (const row of document.querySelectorAll('#panel .param.phys')) {
        const k = row.dataset.k, nm = this.parName(k);
        $('.name', row).replaceChildren(...subs(nm));
        $('input', row).setAttribute('aria-label', spokenOf(nm));
        $('button', row).setAttribute('aria-label', this.w.physics.reset(spokenOf(nm)));
      }
      this.layoutRail();
    }
    for (const row of document.querySelectorAll('#panel .planet')) {
      const p = st.planets[+row.dataset.i];
      if (!p) continue;
      const [n, u, sub] = fmtM(p[2]);
      $('output.a', row).textContent = `${fmtA(p[0])} au`;
      $('output.m', row).replaceChildren(`${n}\u2009${u}`, sub === 'J' ? h('sub', {}, 'J') : sub);
      const [ra, rm] = row.querySelectorAll('input');
      ra.setAttribute('aria-valuetext', `${fmtA(p[0])} au`);
      rm.setAttribute('aria-valuetext', this.w.model.massValue(n, sub === 'J'));
      if (document.activeElement !== ra) ra.value = String(sliderOfA(p[0], orbitMax(st.par)));
      if (document.activeElement !== rm) rm.value = String(sliderOfM(p[2]));
    }
    // (the planets whose gaps are outside the range in which the formulas were tested, named as their rows are: with the state's planets, and the parameters
    // of the model that the picture shows; those on whose gaps' walls the gas's angular momentum falls outward, and those whose gaps are one with that of a
    // neighbour still there, in that model with all its planets: a planet that is being moved is spoken of as the picture still has it)
    const m = this.e.model, notes = { untested: (p) => m.gapBeyond(p[0], p[2]).length > 0, falls: (p, i) => !!m.planets[i] && m.gapFalls(m.planets[i]), joined: (p, i) => m.joins.some((j) => (j.i === i && st.planets[j.o]?.[1]) || (j.o === i && st.planets[j.i]?.[1])) };
    for (const [k, is] of Object.entries(notes)) {
      const note = $('#panel .' + k);
      if (!note) continue;
      const out = st.planets.flatMap((p, i) => (p[1] && is(p, i) ? [i + 1] : [])), text = out.length ? this.w.model[k](out) : '';
      if (note.textContent !== text) note.textContent = text;
      note.hidden = !text;
    }
  }

  // While a planet is being placed: what to do, or why the orbit was refused, and the way out.
  pickHint() {
    const w = this.w, text = w.model[this.placeError || 'placing'];
    $('#pickHint span').textContent = typeof text === 'function' ? text(orbitMax(this.app.state.par)) : text;
    $('#pickHint button').textContent = w.model.stopPlacing;
  }
  stopPicking() {
    if (document.activeElement === $('#pickHint button')) $('#dock [data-id=model]').focus({ preventScroll: true });
    if (this.placing) this.setPlacing(false);
  }

  tapAt(x, y, type) {
    if (this.placing) this.placeAt(x, y);
    else {
      const L = !this.putAway && this.nameAt(x, y, type === 'touch' ? 12 : 2);
      if (!L) return false;
      this.overName(null);
      this.endTour(false);
      this.app.goPlace(L.to);
      this.toggle(null);
    }
    return true;
  }

  // The name at a point of the stage, or within `reach` px of it, that leads to a place: the one whose words speak of what it names
  // (names.js to), but where those words are shown already. (Of several planets' names, the one that the planet's place is about.)
  nameAt(x, y, reach = 0) {
    const { place, planets } = this.app.state;
    if (this.placing || this.app.talk.presenting) return null;
    let best = null;
    for (const L of this.labels) {
      if (!L.box || !L.to || (place === L.to && this.captionFor === L.to) || (L.i != null && L.i !== planets.findIndex((p) => p[1]))) continue;
      const off = Math.max(L.box.left - x, x - L.box.right, L.box.top - y, y - L.box.bottom);
      if (off <= reach) { best = L; reach = off; }
    }
    return best;
  }
  overName(L) {
    if (this.over === L) return;
    if (this.over) this.over.el.classList.remove('over');
    if (L) L.el.classList.add('over');
    this.over = L;
    $('#stage').style.cursor = L ? 'pointer' : '';
  }

  // placing a planet: the next tap on the disk puts one at the radius under it, in the midplane (where the ray meets it; or, a ray along
  // it, nowhere)
  // (the panel is put away meanwhile, the whole disk in sight, and opened again on the new planet's row)
  setPlacing(on) {
    if (on && this.open) this.toggle(null);
    this.placing = on;
    this.placeError = null;
    this.pickHint();
    this.coverCaption();
    this.makeRoom();
    $('#app').classList.toggle('placing', on);
    $('#dock [data-id=model]').classList.toggle('on', on);
    if (on) this.dismissIntro();
  }
  placeAt(x, y) {
    const { ro, rd } = this.e.ray(x, y), t = Math.abs(rd[2]) > 1e-6 ? -ro[2] / rd[2] : -1;
    const R = Math.hypot(ro[0] + rd[0] * t, ro[1] + rd[1] * t);
    const result = t > 0 ? this.app.addPlanet(R) : 'noOrbit';
    if (typeof result === 'string') { this.placeError = result; this.pickHint(); return; }
    this.setPlacing(false);
    this.toggle('model');
    const row = $(`#panel .planet[data-i="${result.slot}"]`);
    row.scrollIntoView({ block: 'nearest' });
    $('input', row).focus({ preventScroll: true });
    this.toast(this.w.model.placed(fmtA(result.a)), 2500);
  }

  // ---- caption and tour ----
  // (enter: its entrance played, for a place shown; not for its words made again: recaption)
  showCaption(id, enter = true) {
    if (!this.w.places[id]) return;
    this.dismissIntro();
    this.captionFor = id;
    const cap = $('#caption'), said = this.captionWords(id);
    $('h2', cap).textContent = said.title;
    $('p', cap).textContent = said.text; $('p', cap).hidden = false;   // (a stage before it may have left its words folded: foldWords)
    $('.ladder', cap).hidden = $('.again', cap).hidden = $('.spine', cap).hidden = $('.chap', cap).hidden = $('.lead', cap).hidden = $('.tell', cap).hidden = true;
    const nav = $('.tourNav', cap);
    nav.hidden = !this.tour;
    if (this.tour) {
      $('.count', nav).textContent = this.w.tour.of(this.tour.i + 1, PLACES.length); $('.count', nav).disabled = true; $('.count', nav).title = '';
      $('.prev', nav).disabled = this.tour.i === 0;
      const last = this.tour.i === PLACES.length - 1;
      $('.next', nav).textContent = last ? this.w.tour.end : this.w.tour.next;
      $('.end', nav).textContent = this.w.tour.end;
      $('.end', nav).hidden = last;
    }
    this.placeActions();
    cap.hidden = false;
    // replay the entrance
    if (enter) { $('p', cap).scrollTop = 0; cap.style.animation = 'none'; void cap.offsetWidth; cap.style.animation = ''; }
  }

  // (made again as what they speak of changes: a model's numbers, the look, the gas line's map, the cut)
  recaption() {
    if (this.app.story?.closed) this.showClose(false);
    else if (this.tour?.story) { if (this.app.story.on) this.showStage(false); }
    else if (this.captionFor && !$('#caption').hidden) this.showCaption(this.captionFor, false);
  }

  // The card of a stage of "how planets form" (story.js): what it says in one sentence, how far up the ladder of sizes it has come, the
  // steps on and back; and, once asked for (and then at every stage), all of its words with the model's numbers and the papers they rest on
  showStage(enter = true) {
    const { story } = this.app, s = story.stage, { w, list } = story, said = w.stages[s.id], cap = $('#caption'), nav = $('.tourNav', cap), last = story.i === list.length - 1, on = !cap.hidden && !$('.spine', cap).hidden;
    this.seatKey();
    // (how far the story has come: a mark to a stage, in its chapters)
    $('.spine', cap).replaceChildren(...w.chapters.map((_, c) => h('span', { style: `flex:${list.filter((x) => x.chapter === c).length}` }, ...list.flatMap((x, i) => (x.chapter !== c ? [] : [h('i', { class: i < story.i ? 'done' : i === story.i ? 'here' : '' })])))));
    $('.spine', cap).hidden = false;
    this.dismissIntro();
    this.captionFor = null;
    $('.chap', cap).textContent = `${s.chapter + 1}. ${w.chapters[s.chapter]}`; $('.chap', cap).hidden = false;
    $('.play', cap).textContent = w.film.play; $('.play', cap).title = w.film.about(w.film.min(Math.round(wholeOf(list) / 30) / 2));
    if (this.app.film?.on) this.app.film.text();
    $('h2', cap).textContent = said.title;
    $('.lead', cap).textContent = this.leadOf(said); $('.lead', cap).hidden = false;
    this.showTold();
    $('p', cap).replaceChildren(tied(typeof said.text === 'function' ? said.text(this.storyNumbers(), w.yr) : said.text), h('small', { class: 'src' }, w.source + said.src + w.sizes + (story.own ? w.own : '')));
    const ladder = $('.ladder', cap);
    ladder.setAttribute('aria-label', w.ladder);
    if (s.rung != null) ladder.replaceChildren(...w.rungs.map(([name, size], i) => h('li', { class: i < s.rung && !s.apart ? 'done' : '', ...(i === s.rung ? { 'aria-current': 'step' } : {}) }, h('b', {}, name), h('small', {}, size), s.wall && i === 2 ? h('em', {}, w.wall) : null)));
    ladder.classList.toggle('walled', !!s.wall);
    // (each rung a small body, drawn once: lensview.js; plain dots without it)
    this.rungs ||= this.app.lens?.rungs() || [];
    ladder.classList.toggle('drawn', this.rungs.length > 0);
    [...ladder.children].forEach((li, i) => { if (this.rungs[i]) li.style.setProperty('--pic', `url(${this.rungs[i]})`); });
    ladder.hidden = s.rung == null; nav.hidden = false;
    this.foldWords();
    $('.count', nav).textContent = this.w.tour.of(story.i + 1, list.length); $('.count', nav).disabled = false; $('.count', nav).title = w.menu.all; $('.count', nav).setAttribute('aria-label', `${$('.count', nav).textContent}. ${w.menu.all}`);
    $('.prev', nav).disabled = story.i === 0;
    $('.next', nav).textContent = last ? w.close.title : this.w.tour.next;
    $('.again', nav).textContent = w.again;
    $('.again', nav).hidden = !s.once;   // (a stage that runs once)
    $('.end', nav).textContent = w.end;
    $('.end', nav).hidden = false;
    this.placeActions();
    cap.hidden = false;
    if (!enter) return;
    $('p', cap).scrollTop = 0;
    // (from stage to stage the card stays, and what it says comes in together with the picture and the close-up: lensview.js)
    if (on) { if (!this.app.reduce) for (const el of cap.querySelectorAll(':scope > :is(.chapRow,h2,.lead,#key,p)')) el.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 480, easing: 'cubic-bezier(.2,.8,.3,1)' }); return; }
    cap.style.animation = 'none'; void cap.offsetWidth; cap.style.animation = '';
  }
  // The story's close (story.js close): what it has told in one sentence, and the ways on: once more, to the main screen of Learn, to the disk
  showClose(enter = true) {
    const el = $('#finale'), { film, course, story: { w } } = this.app;
    $('#caption').hidden = true;
    $('h2', el).textContent = w.close.title; $('p', el).textContent = tied(w.close.text); $('small', el).textContent = w.close.note;
    $('.row', el).replaceChildren(h('button', { type: 'button', class: 'chip primary', on: { click: () => film.play(0) } }, w.close.play), h('button', { type: 'button', class: 'chip', on: { click: () => course.open() } }, w.menu.all), h('button', { type: 'button', class: 'chip', on: { click: () => this.endTour() } }, w.close.back));
    el.hidden = false; this.showTold(); this.placeTitle(); this.makeRoom();
    if (!enter) return;
    // (first the picture alone for a moment; then the words, and what the film had put away)
    if (!this.app.reduce) for (const [s, delay] of [['#finale', 2600], ['#top', 1800], ['#dock', 1800], ['#mark', 1800]]) $(s).animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 900, delay, fill: 'backwards', easing: 'ease' });
    $('.primary', el).focus({ preventScroll: true });
  }
  hideClose() { $('#finale').hidden = true; }

  leadOf(said) { return tied(typeof said.lead === 'function' ? said.lead(this.storyNumbers(), this.w.story.yr) : said.lead); }
  // (its words beyond the one sentence: folded away until they are asked for)
  foldWords() {
    const cap = $('#caption'), b = $('.tell', cap), on = !!this.saysAll;
    b.hidden = false; b.textContent = on ? this.w.story.less : this.w.story.more; b.setAttribute('aria-expanded', String(on));
    $('p', cap).hidden = !on;
    if (on) this.moreWords();
    cap.scrollTop = 0;
    this.fitCard();
  }
  // (all that a stage's card holds within it, however low the stage: style.css data-tight)
  fitCard() {
    const cap = $('#caption'), y = cap.scrollTop;
    delete cap.dataset.tight;
    if (!this.tour?.story || cap.hidden) return;
    // (the buttons at its foot keep clear of its edge)
    const nav = $('.tourNav', cap), full = () => cap.scrollHeight > cap.clientHeight + 1 || cap.getBoundingClientRect().bottom - nav.getBoundingClientRect().bottom < 8;
    for (const k of ['1', '2', '3']) { if (!full()) return; cap.dataset.tight = k; }
    cap.scrollTop = y;   // (the last scrolls: it stays where it was)
  }
  // what the presenter shows of a stage: its title and that sentence, over the picture's foot (style.css: while presenting alone)
  showTold() {
    this.seatKey();
    const s = this.app.story?.stage, said = s && this.w.story.stages[s.id];
    $('#dock [data-id=learn]')?.classList.toggle('on', !!s || !!this.app.course?.on);
    $('#told b').textContent = said ? said.title : ''; $('#told span').textContent = said ? this.leadOf(said) : '';
  }
  // The stages by chapters, each a button with its close-up: the main screen of Learn (course.js). at: the one told last; list, w: those of the part
  // of Learn that is shown, and its words
  stageList(go, at, list, w) {
    return w.chapters.map((name, c) => h('section', {}, h('h3', {}, name), h('ul', {}, ...list.flatMap((s, i) => (s.chapter !== c ? [] : [
      h('li', {}, h('button', { type: 'button', 'data-i': i, ...(i === at ? { 'aria-current': 'step' } : {}), on: { click: (ev) => go(i, ev) } }, h('i', { 'data-pic': s.id }), h('span', {}, h('small', {}, String(i + 1)), w.stages[s.id].title)))])))));
  }
  // (a copy of each)
  stagePics(el, list) {
    this.app.lens?.thumbs(list.map((s) => s.id), (id, pic) => {
      const at = $(`[data-pic=${id}]`, el); if (!at) return false;
      const c = h('canvas', { width: pic.width, height: pic.height }); c.getContext('2d').drawImage(pic, 0, 0); at.replaceChildren(c);
    });
  }
  // (kept for the model's values: the words are made again with each planet's model too)
  storyNumbers() {
    const gen = this.e.model.M.parGen;
    if (this.told?.gen !== gen) this.told = { gen, n: storyNumbers(this.app.numbers().snow) };
    return this.told.n;
  }

  // What the card says: the place's words, which speak of the picture in the place's own look and cut; while it is in another look, or
  // its cut is changed or closed, what is in the picture instead (other), in the words of the look's panel or of the cut's.
  captionWords(id) {
    const w = this.w, st = this.app.state, p = placeById(id), cut = st.cut && st.cut.kind ? st.cut : null;
    if (st.look === p.look && (!p.cut || (cut && cut.kind === p.cut.kind && cut.q === p.cut.q))) {
      const { title, text } = w.places[id];
      return { title, text: typeof text === 'function' ? text(this.app.numbers()) : text };
    }
    if (cut) return { other: true, title: cut.q === 'none' ? w.cut.title : w.cut.of(w.cut[cut.q]), text: cut.q === 'ion' ? w.looks.ion.note : cut.q === 'mhd' ? w.cut.mhdNote : w.cut.note };
    return { other: true, title: w.looks[st.look].label, text: this.lookNote() };
  }

  // (the look's note; the gas line's with its map's)
  lookNote() {
    const w = this.w, st = this.app.state, { note } = w.looks[st.look];
    return st.look === 'co' ? note + (st.lang === 'ja' ? '' : ' ') + w.co.notes[st.co.mode] : note;
  }

  // the last line fades while there are more words below it (a phone draws no scrollbar at rest)
  moreWords() {
    const p = $('#caption p');
    p.classList.toggle('more', p.scrollHeight - p.clientHeight - p.scrollTop > 4);
    p.classList.toggle('scrolls', p.scrollHeight - p.clientHeight > 4);   // (else a finger on them takes the card: sheet.js)
  }

  // The row under the caption's text: the place's own control (the wind's place: the one-sided wind; the planet's place: the waves;
  // the millimetre place: its planets), then the ways from here, on a line of their own where they do not fit beside it: back, when
  // the view has left the place (by the place's name where the card speaks of another look or cut: captionWords), and, always in the
  // same corner of the card, on (to the next place; from the last, to the first; not in the tour, which has its own), with that
  // place's name where it has the row to itself.
  // (made again as the state changes, under its own press too: the focus stays on the control of the same kind, data-k)
  placeActions() {
    const row = $('#caption .actions'), id = this.captionFor, w = this.w.caption, st = this.app.state;
    if (!row) return;
    const had = row.contains(document.activeElement) ? document.activeElement.dataset.k : null;
    let own = null, back = null, on = null;
    if (id === 'wind' || id === 'deadzone') own = h('button', { type: 'button', class: 'chip small', 'data-k': 'asym', 'aria-pressed': String(!!st.asym), on: { click: () => this.app.setAsym(!st.asym) } }, w.asym);
    if (id === 'planet') own = h('button', { type: 'button', class: 'chip small', 'data-k': 'waves', 'aria-pressed': String(!!st.waves), on: { click: () => this.app.setWaves(!st.waves) } }, w.waves);
    if (id === 'mm') own = h('button', { type: 'button', class: 'chip small', 'data-k': 'noplanet', 'aria-pressed': String(!st.planets.some((p) => p[1])), on: { click: () => this.app.planetsOff() } }, w.noplanet);
    if (id === 'core') own = h('button', { type: 'button', class: 'chip small', 'data-k': 'stream', 'aria-pressed': String(!!st.show.stream), on: { click: () => { this.app.setShow('stream', !st.show.stream); this.placeActions(); } } }, this.w.show.stream);
    if (id === 'proplyd') own = h('button', { type: 'button', class: 'chip small', 'data-k': 'around', on: { click: () => { this.modelTab = 'around'; if (this.open === 'model') this.fill('model'); else this.toggle('model'); } } }, w.around);
    const { other } = id ? this.captionWords(id) : {};
    if (id && (other || st.place !== id)) back = h('button', { type: 'button', class: 'chip small ghost', 'data-k': 'back', on: { click: () => this.app.goPlace(id) } }, other ? w.backTo(this.w.places[id].title) : w.back);
    if (id && !this.tour) {
      const i = PLACES.findIndex((p) => p.id === id), last = i === PLACES.length - 1, to = PLACES[last ? 0 : i + 1];
      const lead = last ? w.again : w.onward, name = lead + this.w.places[to.id].title, alone = !own && !back;
      on = h('button', { type: 'button', class: 'chip small ghost next', 'data-k': 'next', 'aria-label': alone ? null : name, on: { click: () => this.app.goPlace(to.id) } }, alone ? name : lead.replace(/\s*:\s*$/, ''),
        h('span', { 'aria-hidden': 'true', html: '<svg viewBox="0 0 16 16"><path d="m6 3 5 5-5 5"/></svg>' }));
    }
    const kids = [own, back, on].filter(Boolean);
    row.replaceChildren(...(own ? [own] : []), ...(back || on ? [h('div', { class: 'ways' }, back, on)] : []));
    row.hidden = !kids.length;
    const again = had && kids.find((b) => b.dataset.k === had);
    if (again) again.focus();
  }

  hideCaption() { $('#caption').hidden = true; this.captionFor = null; if (this.tour) this.endTour(); }

  startTour() {
    this.tour = { i: 0 };
    this.app.goPlace(PLACES[0].id);
  }

  tourStep(k) {
    if (!this.tour) return;
    if (this.tour.story) { this.app.story.step(k); return; }
    const i = this.tour.i + k;
    if (i >= PLACES.length) { this.endTour(); return; }
    if (i < 0) return;
    this.tour.i = i;
    this.app.goPlace(PLACES[i].id, { step: false });
  }

  endTour(hide = true) {
    if (!this.tour) return;
    if (this.tour.story) { this.app.story.end({ restore: hide }); return; }
    this.tour = null;
    if (hide) this.hideCaption();
    else if (this.captionFor) this.showCaption(this.captionFor);
  }

  // ---- intro, hint, toast ----
  // One line above the dock fades at the first touch. The tour is always available under Places.
  maybeIntro() {
    if (this.captionFor || this.tour || this.open) { this.dismissIntro(); return; }
    const first = window.frameElement?.dataset.firstVisit === '1' || !storeGet('dl-dev-seen');
    $('#hint').classList.toggle('first', first);
    $('#hint').classList.remove('gone');
    storeSet('dl-dev-seen', '1');
    this.fadeHint(first ? 14000 : 6000);
  }
  // (the line put away at once: a tour or a talk begun)
  dismissIntro() { this.fadeHint(0); }

  fadeHint(after = 0) {
    clearTimeout(this.hintT);
    if (after) this.hintT = setTimeout(() => {
      if (!$('#hint').contains(document.activeElement)) this.fadeHint();
    }, after);
    else $('#hint').classList.add('gone');
  }

  // (msg: words, or an element, a line with a link in it; ms 0: it stays until the next one)
  toast(msg, ms = 1800) {
    const t = $('#toast');
    t.replaceChildren(msg);
    t.classList.add('on');
    clearTimeout(this.toastT);
    if (ms > 0) this.toastT = setTimeout(() => t.classList.remove('on'), ms);
  }

  // ---- the QR code (share.js) ----
  // Over the stage: the view's link; in the presenter (Q), the scene's, or with scenes of one's own, the page with them (#seq=).
  // Again, Esc, a click beside it or a step to another scene closes it. It keeps what it shows in data-href and data-version.
  qrShow(inTalk = false) {
    const over = $('#qr');
    if (!over.hidden) { this.qrClose(); return; }
    const w = this.w.qr, t = this.app.talk, st = this.app.state;
    let href, said;
    if (inTalk && t.scenes.length) { href = t.link(); said = w.scenes(t.scenes.length); }
    else { this.app.writeHash(true); href = location.href; said = w.view; }
    const place = st.place || 'whole', q = qrFor(href, { place, lang: st.lang, title: w.label });
    if (!q) { this.toast(w.failed, 4000); return; }
    $('.code', over).innerHTML = q.svg;
    $('.url', over).textContent = q.url;
    $('.note', over).textContent = q.long ? w.tooLong(this.w.places[place].title) : said;
    Object.assign(over.dataset, { href: q.href, version: String(q.version) });
    over.setAttribute('aria-label', w.label);
    $('.close', over).setAttribute('aria-label', w.close);
    this.qrFrom = inTalk ? null : document.activeElement;
    over.hidden = false;
    if (!inTalk) $('.close', over).focus();
  }
  qrClose() {
    const over = $('#qr');
    if (over.hidden) return;
    over.hidden = true;
    $('.code', over).replaceChildren();
    if (this.qrFrom && this.qrFrom.isConnected && this.qrFrom.focus) this.qrFrom.focus();
    this.qrFrom = null;
  }
  get qrOpen() { return !$('#qr').hidden; }
  largeLetters() { try { return localStorage.getItem('dl-dev-large') === '1'; } catch { return false; } }

  // The picture's context lost (the GPU reset): a word over the stage until it is drawn again; after 8 s without it, or where it
  // could not be made again, the way out: a reload, the view kept in the link
  lostShown(kind) {
    const el = $('#lost'), w = this.w.lost, stuck = kind === 'failed';
    clearTimeout(this.lostT);
    if (kind === 'restored') { el.hidden = true; return; }
    $('p', el).textContent = stuck ? w.failed : w.lost;
    const b = $('button', el);
    b.textContent = w.reload;
    b.hidden = !stuck;
    b.onclick = () => { this.app.writeHash(true); location.reload(); };
    el.hidden = false;
    if (!stuck) this.lostT = setTimeout(() => { if (this.app.engine.lost) this.lostShown('failed'); }, 8000);
  }

  // (a file of scenes to open: one input, kept over the panel's fills)
  sceneFile() {
    if (!this.fileIn) {
      const f = this.fileIn = document.createElement('input');
      f.type = 'file'; f.accept = '.json,application/json'; f.hidden = true;
      f.addEventListener('change', () => { const file = f.files && f.files[0]; f.value = ''; if (file) this.app.talk.open(file); });
      document.body.append(f);
    }
    return this.fileIn;
  }
  async copyLink(button) {
    this.app.writeHash(true);
    await this.copy(location.href, this.w.share.copied, button);
  }
  // The stage is deliberately unselectable for gestures. If clipboard access
  // fails, keep the complete text selectable beside the button that requested it.
  async copy(text, said, button) {
    $('#panel .manualCopy')?.remove();
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const row = button?.closest('.panelRow'), w = this.w.share;
      if (!row?.isConnected || !this.open) { this.toast(w.blocked); return; }
      const field = h('textarea', { readonly: true, rows: 2, spellcheck: 'false', on: { keydown: ev => {
        if (ev.key === 'Escape') { ev.preventDefault(); box.remove(); button.focus(); }
      } } }, text);
      const box = h('label', { class: 'manualCopy' }, w.manual, field);
      row.after(box);
      box.scrollIntoView({ block: 'nearest' });
      field.focus({ preventScroll: true });
      field.select();
      return;
    }
    this.toast(said);
  }

  saveStatus() {
    const b = $('#panel .saveImage');
    if (!b) return;
    b.setAttribute('aria-busy', String(!!this.saving));
    b.setAttribute('aria-disabled', String(!!this.saving));
  }

  // The picture saved as a file. The picture is saved finished, at the quality chosen: at rest that is at once, but after a move of
  // the view, with the clock running or at the highest quality it is 6 to 15 s away (measured 2026-12-18), and the word that it was
  // being finished used to go after 1.8 s with nothing after it (the owner: 「画像の保存が機能してなくない？」). So the toast stays
  // and counts, in steps of a tenth, until the file is there; then it says so and holds the file's own link for a while: a download
  // started so long after the press is one a browser may hold back, and the visitor's own click on the link is not.
  async saveImage() {
    if (this.saving) return;
    this.saving = true;
    this.saveStatus();
    const name = `disk-lab-${this.app.state.place || 'view'}.png`;
    let said = -1, blob = null;
    this.toast(this.w.share.saving, 0);
    try {
      blob = await this.app.picture({ large: this.largeLetters(), progress: (f) => {
        const p = Math.floor(10 * f) * 10;
        if (p !== said) { said = p; this.toast(this.w.share.savingAt(p), 0); }
      } });
    } catch (err) {
      console.error('Disk Lab PNG export:', err);
    } finally { this.saving = false; this.saveStatus(); }
    const w = this.w.share;
    if (!blob) { this.toast(w.failed, 4000); return; }
    const url = URL.createObjectURL(blob), a = h('a', { href: url, download: name });
    document.body.append(a); a.click(); a.remove();
    this.toast(h('span', {}, this.join(w.saved, ''), h('a', { href: url, download: name }, w.again)), 12000);
    setTimeout(() => URL.revokeObjectURL(url), 120000);
  }

  // ---- the scale rail ----
  // The rail is the view's half-height at the point looked at, on a logarithmic axis down to 0.005 au from 1000 au or, in the model look,
  // which draws the cloud around the disk, from as far as the eye may go (main.js farthest); the landmarks sit where the view that frames
  // them puts the marker.
  buildRail() {
    const rail = $('#rail'), ticks = $('.ticks', rail), marks = $('.marks', rail);
    this.railTop = Math.log10(1000);
    this.railBot = Math.log10(0.005);
    for (const s of [1e4 * PC, 1e3 * PC, 100 * PC, 10 * PC, PC, 0.1 * PC, 1000, 100, 10, 1, 0.1, 0.01]) {
      ticks.append(h('span', { 'data-s': s }), h('em', { 'data-s': s }, s >= 1e3 * PC ? `${s / PC / 1000} kpc` : s > 1000 ? `${+(s / PC).toFixed(1)} pc` : String(s)));
    }
    for (const L of LANDMARKS) {
      const b = h('button', { type: 'button', 'data-id': L.id, on: { click: () => this.flyLandmark(L) } }, h('span'), h('i'));
      marks.append(b);
    }
    const now = $('.now', rail);
    let drag = null;
    now.addEventListener('pointerdown', (ev) => {
      if (drag || ev.button !== 0) return;
      now.setPointerCapture(ev.pointerId);
      drag = { id: ev.pointerId, y: ev.clientY, d: this.e.view.d };
      this.c.stop();
    });
    now.addEventListener('pointermove', (ev) => {
      if (drag?.id !== ev.pointerId) return;
      // (the rail's height as it is drawn, as the pointer moves: the presenter scales it, style.css)
      const H = Math.max(1, rail.getBoundingClientRect().height), dec = (this.railTop - this.railBot) * (ev.clientY - drag.y) / H;
      this.c.set({ d: drag.d * Math.pow(10, -dec) });
    });
    const end = ev => { if (drag?.id === ev.pointerId) drag = null; };
    now.addEventListener('pointerup', end);
    now.addEventListener('pointercancel', end);
    now.addEventListener('lostpointercapture', end);
    now.addEventListener('keydown', (ev) => {
      if (ev.key === 'ArrowUp' || ev.key === 'ArrowRight') this.c.zoomBy(1.25);
      else if (ev.key === 'ArrowDown' || ev.key === 'ArrowLeft') this.c.zoomBy(0.8);
      else if (ev.key === 'Home' || ev.key === 'End') {
        this.c.stop();
        this.c.set({ d: ev.key === 'Home' ? D_MIN : this.app.farthest() });
      } else return;
      ev.preventDefault();
    });
    this.layoutRail();
  }

  railY(s) {
    const H = $('#rail').clientHeight;
    return (this.railTop - Math.log10(Math.max(s, 1e-6))) / (this.railTop - this.railBot) * H;
  }

  layoutRail() {
    const rail = $('#rail');
    if (!rail.clientHeight) return;
    this.railOf = this.railFor();
    this.railTop = Math.log10(Math.max(1000, scaleOf(this.app.farthest())));
    for (const el of rail.querySelectorAll('.ticks [data-s]')) { el.style.top = `${this.railY(+el.dataset.s)}px`; el.hidden = Math.log10(+el.dataset.s) > this.railTop + 1e-6; }
    for (const b of $('.marks', rail).children) {
      const L = LANDMARKS.find((x) => x.id === b.dataset.id);
      b.hidden = !landmarkIn(L, this.surround(), this.app.marksK());
      b.style.top = `${this.railY(scaleOf(landmarkD(L, this.app.diskK(), this.app.marksK())))}px`;
    }
  }

  // what it is laid out for: its reach, the surroundings, and what the sizes of its marks go with
  railFor() { const { app } = this; return [app.farthest(), this.surround(), app.diskK(), ...Object.values(app.marksK())].join(); }

  // the surroundings that the picture has: 'cloud', 'massive', or null where none are drawn
  surround() { const st = this.app.state; return st.look !== 'model' || this.app.story?.on ? null : st.around.kind === 'massive' ? 'massive' : st.show.cloud ? 'cloud' : null; }

  flyLandmark(L) {
    if (this.placing) this.setPlacing(false);
    this.endTour(false);
    const v = this.e.view, to = { d: landmarkD(L, this.app.diskK(), this.app.marksK()), tx: 0, ty: 0, tz: 0 };
    if (L.view.el !== undefined) to.el = L.view.el;
    if (L.id === 'planet') { const p = this.app.planetAt(); to.tx = p.x; to.ty = p.y; }
    this.app.clearPlace();
    this.e.follow = -1;   // (a scale's own framing: no planet followed, as the first page's angles let it go)
    this.c.fly({ ...v, ...to }, { user: true });
  }

  updateRail() {
    if (this.railOf !== this.railFor()) this.layoutRail();   // (by a look, a switch, a link, the surroundings)
    const d = this.e.view.d, s = scaleOf(d), now = $('#rail .now'), y = this.railY(s);
    // (the landmarks lie about the star: none is near while the eye looks at something else, a planet or a point beside; and what
    // stands named in the picture is not named again here)
    const mark = this.offStar() ? null : nearestLandmark(d, this.app.diskK(), this.surround(), this.app.marksK()), text = lengthText(s);
    const near = this.labels.some((L) => L.id === mark && !L.el.hidden && L.el.style.opacity > 0) ? null : mark;
    // (its name shows while the scale changes and for a moment after: beside the pill at rest it read as the name of the length in it,
    // the disk of 15 au, or of what lay there in the picture, the turbulent zone's edge out on the cold face)
    if (d !== this.railD) {
      if (this.railD) {
        const rail = $('#rail');
        rail.classList.add('moving');
        clearTimeout(this.railT);
        this.railT = setTimeout(() => rail.classList.remove('moving'), 1600);
      }
      this.railD = d;
    }
    now.style.top = `${y}px`;
    if (now.getAttribute('aria-valuetext') !== text) {
      $('span', now).textContent = text;
      now.setAttribute('aria-valuetext', text);
    }
    // The slider's upward direction increases the field of view. Its ends
    // are the camera limits, even where the labelled ticks continue beyond.
    const value = String(Math.round(100 * Math.log(d / D_MIN) / Math.log(this.app.farthest() / D_MIN)));
    if (now.getAttribute('aria-valuenow') !== value) now.setAttribute('aria-valuenow', value);
    for (const b of $('#rail .marks').children) {
      b.classList.toggle('near', b.dataset.id === near);
      // (a name level with the pill, within its half height (11 px) and the name's (9 px), stands left of it: style.css .aside)
      b.classList.toggle('aside', Math.abs(parseFloat(b.style.top) - y) < 20);
    }
    // (a number level with the pill, whose half height is 11 px and the number's 6 px, would stick out beside it)
    for (const el of $('#rail .ticks').children) el.classList.toggle('under', Math.abs(parseFloat(el.style.top) - y) < 17);
  }

  // ---- names in the picture ----
  // (which, and where each stands: names.js)
  buildLabels() {
    const layer = $('#labels');
    for (const d of names(this.e, this.app)) {
      const el = h('div', { class: 'lbl' });
      if (d.mark) el.dataset.mark = d.mark;
      el.style.opacity = '0';
      layer.append(el);
      this.labels.push({ ...d, el, seen: 1 });
    }
  }

  // the page's own boxes, which names stay out of (not one that is hidden)
  keepOut(stage) {
    const out = [];
    for (const sel of ['#top .brand', '#top .tools', '#caption:not(.under)', '#panel', '#dock', '#key', '#pickHint', '#home', '#rail .track', '#rail .ticks em', '#rail .now', '#rail .near span', '#beam', '#hint:not(.gone)', '#mark']) {
      for (const el of document.querySelectorAll(sel)) {
        if (el.hidden || el.closest('[hidden]') || getComputedStyle(el).visibility === 'hidden') continue;
        const rc = el.getBoundingClientRect();
        if (rc.width > 0 && rc.height > 0) out.push({
          left: rc.left - stage.left, top: rc.top - stage.top, right: rc.right - stage.left, bottom: rc.bottom - stage.top
        });
      }
    }
    return out;
  }

  // the show panel's switches whose things the look does not draw (an observed look's draws; the model look draws them all)
  notDrawn(look = this.app.state.look) {
    const d = LOOKS[look] && LOOKS[look].params.draws;
    if (d) return ['gas', 'skin', 'wind', 'jet', 'env', 'stream', 'cloud', 'field', 'stars', ...(look === 'ion' ? ['pebbles'] : [])].filter((k) => !d.includes(k));
    return look === 'model' && this.app.state.around.kind === 'massive' ? ['env', 'stream'] : look === 'model' ? [] : ['stream', 'cloud'];
  }

  // The line has its own gas, envelope and wind switches. Opacity settings from
  // the continuum only apply in looks that provide the corresponding slider.
  partHidden(k) {
    const st = this.app.state, draws = LOOKS[st.look].params.draws;
    return !st.show[k] || (draws && !draws.includes(k)) ||
      (OP_LOOKS[k].includes(st.look) && st.op[OP_KEYS.indexOf(k)] === 0);
  }

  // the planets' names (of the model the picture shows): 'planet' alone; numbered as in the model panel where the picture holds more
  // than one, or while that panel is open
  planetNames() {
    const { e, w } = this, cam = e.camera(), { w: W, h: H } = e.size.css, all = this.labels.filter((L) => e.model.planets[L.i]?.on);
    const held = this.open === 'model' ? all : all.filter((L) => { const q = e.project(L.at(e.view), cam); return q.front && q.x >= 0 && q.x <= W && q.y >= 0 && q.y <= H; });
    for (const L of this.labels) {
      if (L.i == null) continue;
      const txt = w.labels.planet + (held.length > 1 ? ` ${L.i + 1}` : '');
      if (L.el.textContent !== txt) { L.el.textContent = txt; L.w = 0; }
    }
  }

  // a name's fade for the view's distance: 0 at its range's ends and beyond, 1 from 0.4 in ln d within them (a planet's from `near`
  // while the view looks at it: the planet's place). The page's names and the saved picture's and the video's (lettering.js) alike.
  labelFade(L, v) {
    // (a stage of "how planets form" names only what its words speak of)
    const told = this.app?.story?.stage;
    if (told && !told.names.includes(L.id)) return 0;
    if ((L.needs && this.partHidden(L.needs)) || (L.shown && !L.shown(v))) return 0;
    if (L.i != null) {
      const p = this.e.model.planets[L.i];
      if (!p?.on || !(p.amp > 0)) return 0;
    }
    let [lo, hi] = typeof L.range === 'function' ? L.range(v) : L.range;
    if (L.near) { const P = L.at(v); if (Math.hypot(P[0] - v.tx, P[1] - v.ty, P[2] - v.tz) < 0.5 * v.d) lo = L.near; }
    // fitDistance moves the eye back in portrait to keep the disk in frame: the far limit is judged by the span across the picture.
    return Math.min(1, Math.log(v.d / lo) / 0.4, Math.log(hi / (v.d * Math.min(1, this.e.aspect))) / 0.4) * (L.dim ? L.dim(v) : 1);
  }

  updateLabels(full) {
    const on = this.app.state.show.labels, v = this.e.view, cam = this.e.camera(), size = this.e.size.css;
    if (full || !this.out) this.out = this.keepOut($('#stage').getBoundingClientRect());
    if (full) this.planetNames();
    const occupied = this.out.slice();
    const unit = $('#app').hasAttribute('data-present') ? Math.max(1, 0.019 * Math.min(size.w, size.h) / 12) : 1;
    for (const L of this.labels) {
      let a = 0;
      L.box = null;   // (where the name stands, while it can be read: nameAt)
      const fade = this.labelFade(L, v);
      // A removed object must not linger through the label's CSS fade.
      const hidden = !on || !(fade > 0);
      if (L.el.hidden !== hidden) L.el.hidden = hidden;
      if (!hidden) {
        const P = L.at(v), q = this.e.project(P, cam);
        if (q.front && q.x >= 0 && q.x <= size.w && q.y >= 0 && q.y <= size.h) {
          if (full) L.seen = this.e.seen(P, cam, 48, L.body);
          a = fade * nameShown(L.seen);
          if (!L.w) L.w = L.el.offsetWidth;
          const pos = a > 0.01 && labelPosition(q, L, L.w, size, occupied, unit, L.off ? L.off() : 0);
          if (pos) {
            occupied.push(pos);
            if (a > 0.3) L.box = pos;
            L.el.classList.toggle('flip', pos.flip);
            L.el.style.transform = `translate(${pos.x.toFixed(1)}px,${pos.y.toFixed(1)}px) translate(0,-50%)`;
            if (pos.lead) this.leadTo(L, pos.lead);
          } else a = 0;
        }
      }
      const o = a.toFixed(2);
      if (L.el.style.opacity !== o) L.el.style.opacity = o;
    }
    if (this.over && !this.over.box) this.overName(null);
  }

  // the line from a name to its place (style.css .lbl): it changes only with the side the name stands on and a resolved star's size
  leadTo(L, [x1, y1, x2, y2]) {
    const key = `${Math.hypot(x1 - x2, y1 - y2).toFixed(1)}px ${Math.atan2(y1 - y2, x1 - x2).toFixed(3)}rad`;
    if (L.lead === key) return;
    L.lead = key;
    const [len, turn] = key.split(' ');
    L.el.style.setProperty('--len', len);
    L.el.style.setProperty('--turn', turn);
  }

  // every frame: the rail, the names, the chip that brings the eye back to the star
  // the clock's state on the page: the dock's mark while it runs, and the time panel's buttons
  clockShown() {
    $('#dock [data-id="time"]').classList.toggle('running', this.e.clock.run);
    if (this.open === 'time') this.fill('time');
  }

  // the clock's rate for this view, at the end of the time panel's note (as the old page's: shown while it runs slower than x1)
  clockRate(force = false) {
    const el = this.open === 'time' && $('#panel .rate');
    if (!el) return;
    const k = this.e.clockK(), n = 1 / k, txt = k < 0.97 ? this.w.time.rate(n < 9.95 ? n.toFixed(1) : String(Math.round(n))) : '';
    if (force || el.textContent !== txt) el.textContent = txt;
  }

  onFrame(still) {
    this.updateRail();
    this.clockRate();
    const t = performance.now();
    const full = still || !this.lastFull || t - this.lastFull > 120;
    if (full) this.lastFull = t;
    this.wayShown();
    this.beamShown();
    this.starsShown();
    this.updateLabels(full);
    this.viewShown();
    // (the magnetosphere's regions join the key as the eye comes within reach of them, and the envelope's and the turbulent zone's leave it with the model that has none; and the grey of the cut
    // of the field's slip is in it while such a place is in the picture. In Learn the key is a graph: there is no line to bring)
    const { cut } = this.app.state, slip = cut?.kind && cut.q === 'mhd' && !this.app.story?.on;
    const mag = (this.e.r.magVis || 0) > 0.5, env = !!this.e.model.state.env, zone = this.e.model.zoneDrawn(), out = !!slip && (full ? this.e.noField() : !!this.keyOut);
    if (mag !== !!this.keyMag || env !== (this.keyEnv ?? true) || zone !== (this.keyZone ?? true) || out !== !!this.keyOut) { this.keyMag = mag; this.keyEnv = env; this.keyZone = zone; this.keyOut = out; this.updateKey(this.app.faceMaps); }
    if (this.app.state.look === 'co' && full) this.coKey();
  }

  // The telescope's beam in the picture's lower right corner, as observers draw it in one (at the lower left beside the scale bar in
  // a saved picture: lettering.js): a circle of its FWHM at the point looked at, at its true size up to BEAM_MAX of the picture's
  // shorter side and the room beside the dock (beyond, its size alone), and its size in au; while the beam is on in an observed look.
  beamShown() {
    const el = $('#beam'), st = this.app.state, au = beamAu(st.look, st.beam);
    const { w, h: H } = this.e.size.css, d = au * H / (2 * this.e.view.d * Math.tan(this.e.fov * Math.PI / 360)), wide = $('#panel .beamWide');
    if (wide) wide.hidden = !(d > 0.5 * Math.min(w, H));
    if (!au) { if (!el.hidden) el.hidden = true; return; }
    const big = d > Math.min(BEAM_MAX * Math.min(w, H), this.beamRoom(el, w, H)), size = `${Math.max(d, 1).toFixed(1)}px`, i = el.firstElementChild;
    i.hidden = big;
    if (i.style.width !== size) { i.style.width = size; i.style.height = size; }
    const txt = `${this.w.beam.mark} ${beamAuText(st.look, st.beam)} au`;
    if (el.lastElementChild.textContent !== txt) el.lastElementChild.textContent = txt;
    if (el.hidden) el.hidden = false;
  }

  // From a view with a beam wider than half of it, all of it one blur (the look panel says so), out to where the picture is eight beams
  // across, the star in its middle: whether the telescope tells the disk's parts apart is seen there
  beamOut() {
    if (this.placing) this.setPlacing(false);
    this.e.follow = -1;
    this.c.fly({ tx: 0, ty: 0, tz: 0, d: 4 * beamAu(this.app.state.look, this.app.state.beam || true) / (Math.tan(this.e.fov * Math.PI / 360) * Math.min(1, this.e.aspect)) }, { user: true });
  }

  // the room across for the beam's circle where it is beside the dock (style.css #beam): from the dock's right end to the circle's
  // right, less a gap; measured again when the picture's size or the language (the dock's width) changes, and not while the dock is
  // not shown. Above the dock (narrow pictures) the share of the picture alone.
  beamRoom(el, w, H) {
    if ((this.narrowMq ||= matchMedia('(max-width:920px)')).matches) return Infinity;
    const dock = $('#dock'), key = `${w}x${H}${this.app.state.lang}`;
    if (this.beamKey !== key && dock.offsetWidth) {
      this.beamKey = key;
      this.beamW = (w - dock.offsetWidth) / 2 - parseFloat(getComputedStyle(el).right) - 12;
    }
    return this.beamKey === key ? this.beamW : Infinity;
  }
}
