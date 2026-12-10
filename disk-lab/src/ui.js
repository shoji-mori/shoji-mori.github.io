// The page around the picture: the header, the dock and its panels, the caption and the tour, the scale rail, the names in the
// picture, the first visit's invitation, sharing. It reads and writes the state through the app (main.js) and the eye through the
// view control; it never draws into the picture.

import { PLACES, LANDMARKS, scaleOf, landmarkD } from './places.js';
import { SHOW_KEYS, SPEEDS, QUALITIES, storeGet, storeSet } from './state.js';
import { LAYERS, hexRGB, FACE_OPACITY } from './engine/face.js';
import { LOOKS } from './engine/engine.js';
import { CO_LOOK, INFERNO, CO_DIV } from './engine/looks/co.js';
import { BEAMS, beamAu, beamAuText } from './engine/beam.js';
import { aOf, sliderOfA, fmtA, mOf, sliderOfM, fmtM, PL_MAX } from './planets.js';
import { PAR_GROUPS, parDef, parOf, parPos, parText, parValue, sci } from './params.js';
import { MOVES, PACES } from './talk.js';
import { EX_SIZE, EX_FPS, EX_HOLD, videoOpt, setVideoOpt, planVideo, videoConfig, videoAsked, makeVideo, cancelVideo } from './video.js';
import { citeLine, markShown, setMarkShown, qrFor } from './share.js';
import { OP_KEYS, OP_LOOKS, COL_OF, colValue, opPos, opOf, wbPos, wbOf, stPos, stOf, factorText } from './palette.js';
import { replayOpening } from './opening.js';
import { versionText, openNews } from './changelog.js';
import { glass } from './glass.js';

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
  look: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  show: '<path d="M12 3.5 21 8l-9 4.5L3 8z"/><path d="m3 12 9 4.5 9-4.5"/><path d="m3 16 9 4.5 9-4.5"/>',
  model: '<circle cx="12" cy="12" r="4"/><path d="M4.6 15.6C2.4 17.4 1.7 19 2.4 19.7c1.2 1.2 6.6-1.4 11.6-6.4s7.6-10.4 6.4-11.6c-.7-.7-2.3 0-4.1 2.2"/>',
  cut: '<path d="M12 3a9 9 0 1 0 9 9h-9z"/><path d="M15 3.6A9 9 0 0 1 20.4 9H15z"/>',
  talk: '<rect x="3" y="4" width="18" height="12.5" rx="2"/><path d="M12 16.5V20M8.5 20h7"/><path d="m10.3 8 4 2.25-4 2.25z"/>',
  probe: '<circle cx="12" cy="12" r="7"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/><circle cx="12" cy="12" r="1.2"/>',
  time: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  share: '<circle cx="6" cy="12" r="2.3"/><circle cx="17.5" cy="6" r="2.3"/><circle cx="17.5" cy="18" r="2.3"/><path d="m8.1 10.9 7.3-3.8M8.1 13.1l7.3 3.8"/>'
};
// the mark of a see-through on a part's swatch, where its palette holds nothing else: a ring half filled (the old opMark, app.js L805-811)
const OP_MARK = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="5.5"/><path d="M8 2.5a5.5 5.5 0 0 0 0 11Z"/></svg>';

const SUP = (e) => String(e).replace('-', '\u207b').replace(/\d/g, (d) => '\u2070\u00b9\u00b2\u00b3\u2074\u2075\u2076\u2077\u2078\u2079'[d]);
// The probe's numbers, as the first Disk Lab's probe wrote them (its app.js sci, sig3 and pct, L1480-1482 and L1496): a power of ten
// with one decimal (the spaces about its \u00d7 hold the number together on a line); three figures from 10, two below; a share in per
// cent, two figures below 1 % and one decimal between 99 and 100 %
const pow10 = (v) => { const e = Math.floor(Math.log10(v)), m = v / Math.pow(10, e); return m.toFixed(1) === '10.0' ? `1.0\u00a0\u00d7\u00a010${SUP(e + 1)}` : `${m.toFixed(1)}\u00a0\u00d7\u00a010${SUP(e)}`; };
const sig3 = (v) => (v >= 100 ? String(Math.round(v)) : v >= 10 ? v.toFixed(1) : v.toPrecision(2));
const pct = (v) => { const x = 100 * v; return x < 1 ? x.toPrecision(2) : x > 99 && x < 100 ? x.toFixed(1) : String(Math.round(x)); };
// The probe's words as the card sets them: a letter below the line where they write it with an underscore (M_J, R_H, r_T: the old
// probe showed the underscore), and what belongs together held on one line where the line turns (the card is narrow, and its
// Japanese may turn anywhere): an equation (R = 0.52 au), a number and its unit (2 %, 247 K, 195 km/s, 0.26 R_H, 8 days: the units
// that the words' running lines have after a number and a space, the Earth's mass and the Japanese day among them; a number ends
// in a digit or, a power of ten, in a raised one), and a symbol and its value (lambda 4.00, H/r 0.24). \u00a0 is the space at
// which a line does not turn.
const subs = (s) => String(s).replace(/ = /g, '\u00a0=\u00a0')
  .replace(/([\d\u2070\u00b9\u00b2\u00b3\u2074-\u2079]) (?=(?:au|K|days)\b|%|km\/s|[MR]_|M\u2295|\u65e5)/g, '$1\u00a0')
  .replace(/(\u03bb|H\/[rR]) (?=\d)/g, '$1\u00a0')
  .split(/_([A-Za-z])/).map((t, i) => (i % 2 ? h('sub', {}, t) : t));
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
const kms = (v) => `${v >= 0 ? '+' : '\u2212'}${Math.abs(v).toFixed(2)} km/s`;
// the largest telescope beam drawn at its true size, as a share of the picture's shorter side (beamShown)
const BEAM_MAX = 0.2;
const fmtAu = (s) => (s >= 100 ? Math.round(s).toString() : s >= 10 ? s.toFixed(0) : s >= 1 ? s.toFixed(1) : s >= 0.1 ? s.toFixed(2) : s.toFixed(3));

export class UI {
  constructor(app) {
    this.app = app;
    this.e = app.engine;
    this.c = app.control;
    this.open = null;              // the panel shown
    this.tour = null;              // { i } while touring
    this.labels = [];
    this.build();
  }

  get w() { return this.app.words; }

  build() {
    // the dock
    const dock = $('#dock');
    for (const id of ['places', 'look', 'show', 'model', 'cut', 'probe', 'time', 'talk', 'share']) {
      const b = h('button', { type: 'button', 'data-id': id, 'aria-expanded': 'false', on: { click: () => this.toggle(id) } });
      b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[id]}</svg><span></span>`;
      dock.append(b);
    }
    $('#langBtn').addEventListener('click', () => this.app.setLang(this.app.state.lang === 'ja' ? 'en' : 'ja'));
    $('#aboutBtn').addEventListener('click', () => $('#about').showModal());
    $('#newsBtn').addEventListener('click', openNews);
    $('#home').addEventListener('click', () => this.aimHome());   // (no planet followed then)
    $('#caption .close').addEventListener('click', () => this.hideCaption());
    $('#qr').addEventListener('click', (ev) => { if (ev.target === $('#qr') || ev.target.closest('.close')) this.qrClose(); });
    $('#caption .prev').addEventListener('click', () => this.tourStep(-1));
    $('#caption .next').addEventListener('click', () => this.tourStep(1));
    $('#caption .end').addEventListener('click', () => this.endTour());
    $('#intro .tour').addEventListener('click', () => { this.dismissIntro(); this.startTour(); });
    $('#intro .free').addEventListener('click', () => this.dismissIntro());
    // close the panel when the picture is touched; while probing, a tap (not a drag) reads the model there
    const stage = $('#stage');
    stage.addEventListener('pointerdown', (ev) => { if (this.open) this.toggle(null); this.fadeHint(); this.tap = { x: ev.clientX, y: ev.clientY, t: performance.now() }; });
    stage.addEventListener('pointerup', (ev) => {
      const t = this.tap;
      this.tap = null;
      if (!(this.probing || this.placing) || !t || performance.now() - t.t > 500 || Math.hypot(ev.clientX - t.x, ev.clientY - t.y) > 6) return;
      const rc = stage.getBoundingClientRect();
      if (this.placing) this.placeAt(ev.clientX - rc.left, ev.clientY - rc.top);
      else this.probeAt(ev.clientX - rc.left, ev.clientY - rc.top);
    });
    this.buildRail();
    this.buildLabels();
    this.text();
    glass();   // (the glass's lenses, its light, the press, the dock's pill: glass.js)
  }

  // all words on the page, in the language chosen
  text() {
    const w = this.w;
    document.documentElement.lang = this.app.state.lang;
    for (const b of $('#dock').querySelectorAll('button')) $('span', b).textContent = w.dock[b.dataset.id];
    $('#langBtn').textContent = w.lang;
    $('#aboutBtn').setAttribute('aria-label', w.about.title);
    $('#about h2').textContent = w.about.title;
    $('#about p').textContent = w.about.text;
    versionText(w, this.app.state.lang);
    $('#home').textContent = '← ' + w.backToStar;
    $('#hint').textContent = w.hint;
    $('#intro h1').textContent = w.intro.title;
    $('#intro p').textContent = w.intro.text;
    $('#intro .tour').textContent = w.tour.start;
    $('#intro .free').textContent = w.tour.free;
    $('#caption .prev').textContent = w.tour.prev;
    $('#caption .next').textContent = w.tour.next;
    $('#caption .end').textContent = w.tour.end;
    this.placeTitle();
    if (this.captionFor) this.showCaption(this.captionFor, false);
    this.updateKey(this.app.faceMaps);
    for (const b of $('#rail .marks').children) $('span', b).textContent = w.scale[b.dataset.id];
    for (const L of this.labels) { L.el.textContent = w.labels[L.id]; L.w = 0; }
    this.planetNames();
    if (this.open) this.fill(this.open);
    this.showReading();   // (the probe's card said again in the language chosen, as the first Disk Lab's was)
  }

  placeTitle() {
    const p = this.app.state.place;
    $('#placeTitle').textContent = p ? this.w.places[p].title : '';
    this.placeActions();   // (the way back when the view has left its place)
  }

  // ---- panels ----
  toggle(id) {
    this.pal = null;   // (the show panel opens with its palettes closed: fillShow)
    const next = id === this.open ? null : id;
    // the probe is a mode as well as a panel: it stays on when its panel closes, until it is put away
    if (next === 'probe') this.setProbing(true);
    this.open = next;
    for (const b of $('#dock').querySelectorAll('button')) b.setAttribute('aria-expanded', String(b.dataset.id === next));
    const panel = $('#panel');
    $('#caption').classList.toggle('under', !!next);
    $('#app').classList.toggle('paneled', !!next);   // (the toast then speaks from above the picture, not over the panel)
    // (the model's panel stands at the side on a wide stage: its sliders are moved while the picture they change is watched; the
    // key then beside it)
    // (and the talk's: a view is framed, then added as a scene)
    const side = next === 'model' || next === 'talk';
    $('#app').classList.toggle('sided', side);
    if (!next) { panel.hidden = true; return; }
    panel.hidden = false;
    panel.classList.toggle('side', side);
    this.fill(next);
  }

  fill(id) {
    const body = $('#panel .body'), w = this.w, st = this.app.state;
    body.replaceChildren();
    if (id === 'places') {
      body.append(h('h3', {}, w.dock.places));
      const grid = h('div', { class: 'places' });
      PLACES.forEach((p, i) => grid.append(h('button', { type: 'button', 'aria-current': String(st.place === p.id),
        on: { click: () => { this.endTour(false); this.app.goPlace(p.id); this.toggle(null); } } }, h('span', { class: 'n' }, String(i + 1)), w.places[p.id].short)));
      body.append(grid, h('div', { class: 'panelRow' }, h('button', { type: 'button', class: 'chip primary', on: { click: () => { this.toggle(null); this.dismissIntro(); this.startTour(); } } }, w.tour.start),
        // (the opening again, from the Earth: opening.js)
        h('button', { type: 'button', class: 'chip', on: { click: () => { this.toggle(null); this.dismissIntro(); replayOpening(this.app); } } }, w.opening.replay)));
    } else if (id === 'look') {
      body.append(h('h3', {}, w.dock.look));
      const seg = h('div', { class: 'seg' });
      for (const k of ['model', 'optical', 'mir', 'mm', 'co']) {
        seg.append(h('button', { type: 'button', 'aria-pressed': String(st.look === k), disabled: !LOOKS[k],
          on: { click: () => this.app.setLook(k) } }, w.looks[k].label));
      }
      body.append(seg);
      // (the gas line: its three maps and the note of the one shown; the channel's velocity is set in the key, beside its colours)
      if (st.look === 'co') {
        const maps = h('div', { class: 'seg sub', role: 'group', 'aria-label': w.co.maps });
        for (const m of ['chan', 'm1', 'm0']) maps.append(h('button', { type: 'button', 'aria-pressed': String(st.co.mode === m), on: { click: () => this.app.setCo({ mode: m }) } }, w.co.modes[m]));
        body.append(maps, h('p', { class: 'note' }, w.looks.co.note + (st.lang === 'ja' ? '' : ' ') + w.co.notes[st.co.mode]));
      } else body.append(h('p', { class: 'note' }, w.looks[st.look].note));
      // (an observed look's telescope beam: its switch, and the instrument it takes with the beam's size at the distance of Taurus)
      if (BEAMS[st.look]) {
        const b = BEAMS[st.look], inp = h('input', { type: 'checkbox', on: { change: (ev) => this.app.setBeam(ev.target.checked) } });
        inp.checked = !!st.beam;
        body.append(h('div', { class: 'toggles opt beam' }, h('label', {}, inp, w.beam.label)), h('p', { class: 'note' }, w.beam.note(b.tel, b.band, b.arcsec, beamAuText(st.look))));
      }
      body.append(this.viewGroup());
    } else if (id === 'show') {
      body.append(h('h3', {}, w.show.title));
      this.fillShow(body);
    } else if (id === 'model') {
      // (two tabs: the planets, and the model's physical values; whether the picture is still being made for them beside)
      const wm = w.model, tab = this.modelTab || 'planets';
      body.append(h('h3', {}, wm.title), h('div', { class: 'tabs' },
        h('div', { class: 'seg', role: 'tablist' }, ...[['planets', wm.planets], ['physics', w.physics.tab]].map(([k, label]) =>
          h('button', { type: 'button', role: 'tab', 'aria-selected': String(tab === k), 'aria-pressed': String(tab === k),
            on: { click: () => { if (this.modelTab !== k) { this.modelTab = k; this.fill('model'); } } } }, label))),
        h('span', { class: 'busy', role: 'status' })));
      if (tab === 'physics') this.fillPhysics(body);
      else this.fillPlanets(body);
      this.modelShown();
    } else if (id === 'cut') {
      const c = st.cut || { kind: null, q: 'T' };
      body.append(h('h3', {}, w.cut.title));
      const kinds = h('div', { class: 'seg' }), qs = h('div', { class: 'seg', style: 'margin-top:8px', role: 'group', 'aria-label': w.cut.shows });
      for (const k of [null, 'half', 'quarter']) kinds.append(h('button', { type: 'button', 'aria-pressed': String(c.kind === k), on: { click: () => { this.app.setCut(k, c.q); this.fill('cut'); } } }, w.cut[k || 'none']));
      // (what the face shows: a quantity, or nothing, the model as it is cut: the owner, "a cut with no quantity too: just cut the 3D
      // model")
      for (const q of ['T', 'rho', 'layers', 'none']) qs.append(h('button', { type: 'button', 'aria-pressed': String(c.q === q), on: { click: () => { this.app.setCut(c.kind || 'half', q); this.fill('cut'); } } }, q === 'none' ? w.cut.plain : w.cut[q]));
      body.append(kinds, qs);
      this.faceUp = null;
      if (c.kind) {
        // (the cut is fixed in the disk, which a drag turns with it: this turns the cut to face the eye again, as when it was opened)
        body.append(h('div', { class: 'panelRow' }, h('button', { type: 'button', class: 'chip', on: { click: () => this.app.setCut(c.kind, c.q, this.e.eyeAz()) } }, w.cut.face)));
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
      body.append(h('p', { class: 'note' }, w.cut.note));
    } else if (id === 'probe') {
      body.append(h('h3', {}, w.probe.title), h('p', { class: 'soon' }, w.probe.hint),
        h('div', { class: 'panelRow' }, h('button', { type: 'button', class: 'chip', on: { click: () => { this.setProbing(false); this.toggle(null); } } }, w.probe.off)));
    } else if (id === 'time') {
      // (the clock: run or stop it, and its speed; how fast it runs for this view below. With reduced motion it stays stopped)
      const c = this.e.clock;
      body.append(h('h3', {}, w.time.title));
      if (this.app.reduce) body.append(h('p', { class: 'note' }, w.time.reduced));
      else {
        const seg = h('div', { class: 'seg', role: 'group', 'aria-label': w.time.speed });
        for (const sp of SPEEDS) seg.append(h('button', { type: 'button', 'aria-pressed': String(Math.abs(c.speed - sp) < 1e-6), on: { click: () => this.app.setClock({ speed: sp }) } }, `\u00d7${sp}`));
        body.append(h('div', { class: 'panelRow timeRow' },
          h('button', { type: 'button', class: 'chip primary play', 'aria-pressed': String(c.run), on: { click: () => this.app.setClock({ run: !this.e.clock.run }) } }, c.run ? w.time.pause : w.time.play), seg),
          h('p', { class: 'note' }, w.time.note, h('span', { class: 'rate' })));
        this.clockRate(true);
      }
    } else if (id === 'talk') {
      this.fillTalk(body);
    } else if (id === 'share') {
      body.append(h('h3', {}, w.share.title));
      body.append(h('div', { class: 'panelRow' },
        h('button', { type: 'button', class: 'chip primary', on: { click: () => this.copyLink() } }, w.share.link),
        h('button', { type: 'button', class: 'chip', on: { click: () => this.qrShow() } }, w.qr.button),
        h('button', { type: 'button', class: 'chip', on: { click: () => this.saveImage() } }, w.share.image)));
      // (the picture's own lettering larger, for a slide: the old round 22j, a choice of this device)
      const lg = h('input', { type: 'checkbox', on: { change: (ev) => { try { localStorage.setItem('dl-next-large', ev.target.checked ? '1' : '0'); } catch { /* private */ } } } });
      lg.checked = this.largeLetters();
      body.append(h('div', { class: 'toggles', style: 'margin-top:8px' }, h('label', {}, lg, w.share.large)));
      body.append(h('p', { class: 'note' }, w.share.note + ' ' + w.share.letters));
      body.append(h('h4', { style: 'margin-top:16px' }, w.cite.title), h('p', { class: 'note', style: 'margin-top:2px' }, w.cite.lead),
        h('p', { class: 'cite' }, citeLine()),
        h('div', { class: 'panelRow', style: 'margin-top:8px' },
          h('button', { type: 'button', class: 'chip', on: { click: () => this.copy(citeLine(), w.cite.copied) } }, w.cite.copy)));
    }
  }

  // The show panel: the switches, two to a row, and the parts' palettes (the first Disk Lab's, app.js L1015-1094 and its opRow,
  // colRow and wbRow: its rounds 13a, 14a and 18a to 18d, the owner: "make each colour changeable", "the objects' transparency
  // too", "could the see-through's controls be more discreet?", "can't it go inside the colour palette?"). Beside a part's switch
  // its swatch, in the part's colour, opens the part's palette under its row: its colour in the model look, with a way back to the
  // default once it is changed, and its see-through in the looks where it acts (palette.js OP_LOOKS, the old opLooks); the wind's
  // also its brightness, and the stars' their number (the old page had that one in its Background). One palette open at a time; its
  // swatch pressed again closes it, and the panel opens with none open (toggle). The lit surface has none: its light is the gas's,
  // and goes with the gas's colour and see-through. The pebbles have no switch here (they are drawn with the gas's body) but a
  // palette of their own, as the old page's. A part with nothing to set in the look shown keeps the plain swatch it had.
  fillShow(body) {
    const w = this.w, ws = w.show, st = this.app.state, model = st.look === 'model';
    // (an observed look does not draw some of them: their switches stay, kept for the model look, but greyed, and the note says so)
    const off = this.notDrawn();
    const plain = { skin: '#ffe9cf' };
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
    let windAt = -1;
    for (const k of SHOW_KEYS) {
      const inp = h('input', { type: 'checkbox', disabled: off.includes(k), on: { change: (ev) => this.app.setShow(k, ev.target.checked) } });
      inp.checked = st.show[k];
      if (k === 'wind') windAt = cells.length;
      const p = OP_KEYS.includes(k) || k === 'stars' ? k : null, cls = off.includes(k) ? 'off' : '';
      if (p && has(p)) cells.push({ p, el: h('div', { class: 'tg' }, h('label', { class: cls }, inp, ws[k]), swatch(p)) });
      else cells.push({ el: h('label', { class: cls }, inp, ws[k], plain[k] || COL_OF[k] ? h('i', { class: 'sw', style: `background:${plain[k] || colValue(st.col, COL_OF[k][0])}` }) : null) });
      // (the pebbles after the gas and its lit surface, under the gas: a name and its swatch, no switch)
      if (k === 'skin' && has('pebbles')) cells.push({ p: 'pebbles', el: h('div', { class: 'tg' }, h('span', { class: 'nm' }, ws.pebbles), swatch('pebbles')) });
    }
    // (the site's mark: a choice of this device, not of the view, so not in the link: share.js)
    const mk = h('input', { type: 'checkbox', on: { change: (ev) => setMarkShown(ev.target.checked) } });
    mk.checked = markShown();
    cells.push({ el: h('label', {}, mk, ws.mark) });
    this.palUp = [];
    for (let i = 0; i < cells.length; i += 2) {
      const row = cells.slice(i, i + 2);
      body.append(h('div', { class: 'toggles' }, ...row.map((c) => c.el)));
      // The wind's option, under its row: the one-sided wind (the first Disk Lab's option under the wind's switch, app.js L838, L847
      // and L699), in every look that draws the wind. A switch as the rows', on a line of its own to the side of the wind's cell; it
      // follows the state in place (palUp, tuneShown), which the caption's button at the wind's place sets too.
      if (windAt >= i && windAt < i + 2 && !off.includes('wind')) {
        const inp = h('input', { type: 'checkbox', on: { change: (ev) => this.app.setAsym(ev.target.checked) } });
        body.append(h('div', { class: 'toggles opt' + (windAt > i ? ' end' : '') }, h('label', {}, inp, ws.asym)));
        this.palUp.push(() => { inp.checked = !!st.asym; });
      }
      if (this.pal && row.some((c) => c.p === this.pal)) body.append(this.palBox(this.pal));
    }
    if (off.length && ws.off[st.look]) body.append(h('p', { class: 'note' }, ws.off[st.look]));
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
    const slider = (label, aria, back, max, get, pos, of, text, set) => {
      const out = h('output', {}), chip = h('button', { type: 'button', class: 'chip small', 'aria-label': back, on: { click: () => set(1) } }, ws.def);
      const inp = h('input', { type: 'range', min: '0', max: String(max), step: '1', value: pos(get()), 'aria-label': aria, on: { input: (ev) => by(inp, () => set(of(ev.target.value), true)) } });
      box.append(h('div', { class: 'tune' }, h('span', { class: 'name' }, label), out, chip, inp));
      this.palUp.push(() => {
        const v = get(), t = text(v);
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
    if (p === 'stars') slider(ws.starsN, ws.starsOf, ws.starsReset, 1000, () => st.nstars, stPos, stOf, factorText, (k, drag) => app.setStarsN(k, drag));
    // (what the see-through does to the jet, which only shines: the old opacJet)
    if (p === 'jet' && i >= 0 && OP_LOOKS[p].includes(st.look)) box.append(h('p', { class: 'note' }, ws.opacJet));
    return box;
  }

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
    const rng = mode === 'm1' ? Math.round(this.e.r.coRange(this.e.camera())) : 0, top = (mode === 'm0' ? CO_LOOK.m0 : CO_LOOK.tb) * o.k;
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
      $('.ticks', key).replaceChildren(...ticks.map(([u, t]) => { const sp = h('span', {}, t); sp.style.left = `${(100 * u).toFixed(1)}%`; return sp; }));
      $('.lines', key).replaceChildren();
    }
    // the channel's velocity (km/s, positive away from the eye), -12 to 12 by 0.25, as the old's; kept while it is dragged
    const chan = mode === 'chan', lang = chan ? st.lang : null;
    if (!chan && this.coVel) { this.coVel.remove(); this.coVel = null; }
    if (chan && (!this.coVel || this.coVel.dataset.lang !== lang)) {
      if (this.coVel) this.coVel.remove();
      const out = h('output', {}, kms(st.co.v));
      const inp = h('input', { type: 'range', min: '-12', max: '12', step: '0.25', value: String(st.co.v), 'aria-label': `${w.velocity} (km/s)`,
        on: { input: (ev) => { const v = Number(ev.target.value); out.textContent = kms(v); this.app.setCo({ v }); } } });
      this.coVel = h('label', { class: 'vel', 'data-lang': lang }, h('span', {}, w.velocity), inp, out);
      key.append(this.coVel);
    } else if (chan) {
      const inp = $('input', this.coVel);
      if (document.activeElement !== inp && Number(inp.value) !== st.co.v) { inp.value = String(st.co.v); $('output', this.coVel).textContent = kms(st.co.v); }
    }
  }

  // the cut's key: the colour bar of the quantity shown, or the regions' colours (each at the face's own opacity over the key's
  // ground: the see-through ones as the face shows them; the jet's while it is shown, the magnetosphere's close to the star, the Hall
  // layer's while the face paints it, with the one-sided wind: the old key's HALL_SW, disk3d.js L8431-8435), and the lines drawn on
  // the face
  updateKey(maps) {
    const key = $('#key'), c = this.app.state.cut, w = this.w.cut;
    const co = this.app.state.look === 'co';
    key.classList.toggle('co', co);
    if (!co && this.coVel) { this.coVel.remove(); this.coVel = null; }
    this.coSig = co ? this.coSig : null;
    if (co) { this.coKey(key); return; }
    // (none without a cut, and none for the cut alone, whose face shows no quantity)
    if (!c || !c.kind || c.q === 'none') { key.hidden = true; this.keySpec = null; return; }
    const lay = c.q === 'layers';
    // (the key's spec, kept for the lettering of a saved picture or a video's frame: lettering.js draws it as the page does)
    const spec = this.keySpec = { title: lay ? w.keyLay : c.q === 'rho' ? w.keyRho : w.keyT, rng: '', stops: null, ticks: null, sw: null, lines: [], vel: null };
    $('.t', key).textContent = spec.title;
    $('.bar', key).hidden = lay; $('.ticks', key).hidden = lay; $('.sw', key).hidden = !lay;
    if (lay) {
      const names = ['MRI', 'DEAD', 'ACC', 'BASE', 'WIND', 'WEAK'].concat(this.keyHall ? ['HALL'] : [], this.app.state.show.jet ? ['JET'] : [], ['ENV'], this.keyMag ? ['MAG', 'STREAM'] : []);
      const rgba = (k) => `rgba(${hexRGB(LAYERS[k]).map((x) => Math.round(255 * x)).join(',')},${LAYERS.A[k] ?? 1})`;
      $('.sw', key).replaceChildren(...names.map((k) => h('div', {}, h('i', { style: `background:${rgba(k)}` }), w.lay[k])));
      spec.sw = names.map((k) => [rgba(k), w.lay[k]]);
    } else {
      const m = maps[c.q === 'rho' ? 'rho' : 'T'], at = (x) => (x - m.lo) / (m.hi - m.lo) * 100;
      $('.bar', key).style.background = `linear-gradient(to right, ${m.stops.map(([x, col]) => `${col} ${Math.min(Math.max(at(x), 0), 100).toFixed(1)}%`).join(', ')})`;
      const sup = (v) => { const e = Math.round(Math.log10(v)); return `10${String(e).replace('-', '\u207b').replace(/\d/g, (d) => '\u2070\u00b9\u00b2\u00b3\u2074\u2075\u2076\u2077\u2078\u2079'[d])}`; };
      $('.ticks', key).replaceChildren(...m.ticks.map((v) => { const sp = h('span', {}, c.q === 'rho' ? (v === 1 ? '1' : sup(v)) : String(v)); sp.style.left = `${at(Math.log10(v))}%`; return sp; }));
      spec.stops = m.stops.map(([x, col]) => [at(x) / 100, col]);
      spec.ticks = m.ticks.map((v) => [at(Math.log10(v)) / 100, c.q === 'rho' ? (v === 1 ? '1' : sup(v)) : String(v)]);
    }
    // (the field lines' entry while they are drawn: not once their see-through leaves under 5 % of them, the old lineDrawn, disk3d.js L8488)
    // (the snow line's entry on the temperature's face alone, where it is drawn: shaders.js face)
    const sh = this.app.state.show, fl = sh.field && this.app.state.op[5] > 0.05;
    spec.lines = [...(sh.labels ? [['tau', w.tau1], ...(c.q === 'T' ? [['dash', w.snow]] : []), ['peb', w.peb]] : []), ...(fl ? [['fl', w.field]] : [])];
    $('.lines', key).replaceChildren(...spec.lines.map(([k, txt]) => h('div', {}, h('i', k === 'tau' ? {} : { class: k }), txt)));
    key.hidden = false;
  }

  // the planets, a row each with its orbit's and its mass's sliders; their words change in place while a slider moves (modelShown)
  fillPlanets(body) {
    const w = this.w, st = this.app.state, wm = w.model, on = st.planets.map((p, i) => [p, i]).filter(([p]) => p[1]);
    const list = h('div', { class: 'planets' });
    for (const [[a, , m], i] of on) {
      const ra = h('input', { type: 'range', min: 0, max: 1000, step: 1, 'aria-label': wm.orbitOf(i + 1), on: { input: (ev) => this.app.movePlanet(i, aOf(ev.target.value)) } });
      const rm = h('input', { type: 'range', min: 0, max: 1000, step: 1, 'aria-label': wm.massOf(i + 1), on: { input: (ev) => this.app.massPlanet(i, mOf(ev.target.value)) } });
      ra.value = String(sliderOfA(a)); rm.value = String(sliderOfM(m));
      list.append(h('div', { class: 'planet', 'data-i': i },
        h('div', { class: 'head' }, h('b', {}, wm.planet(i + 1)),
          h('button', { type: 'button', class: 'x', 'aria-label': wm.remove(i + 1), on: { click: () => this.app.removePlanet(i) } }, '\u00d7')),
        h('label', {}, h('span', {}, wm.orbit), ra, h('output', { class: 'a' })),
        h('label', {}, h('span', {}, wm.mass), rm, h('output', { class: 'm' }))));
    }
    if (!on.length) list.append(h('p', { class: 'soon' }, wm.none));
    const full = on.length >= PL_MAX;
    body.append(list, h('div', { class: 'panelRow' },
      h('button', { type: 'button', class: 'chip' + (this.placing ? ' primary' : ''), disabled: full && !this.placing, 'aria-pressed': String(!!this.placing),
        on: { click: () => this.setPlacing(!this.placing) } }, this.placing ? wm.stopPlacing : wm.place)),
      h('p', { class: 'note' }, full ? wm.full + ' ' + wm.note : wm.note));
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
    this.viewEls = { input, out, chip, aimChip };
    const arrows = [['←', -1, 0, w.aimLeft], ['↑', 0, 1, w.aimUp], ['↓', 0, -1, w.aimDown], ['→', 1, 0, w.aimRight]].map(([t, x, y, label]) => this.aimButton(t, x, y, label));
    return h('div', { class: 'pgroup view' }, h('h4', {}, w.title), h('div', { class: 'param' }, h('span', { class: 'name' }, w.roll), out, chip, input),
      h('div', { class: 'param aim' }, h('span', { class: 'name' }, w.aim), h('div', { class: 'arrows' }, aimChip, ...arrows)));
  }
  // whether the point looked at is off the star, by the rule of the chip under the picture (not at the planet's place, which looks
  // at its planet); and the flight back to the star (no planet followed then)
  aimOff() {
    const v = this.e.view, off = Math.hypot(v.tx, v.ty, v.tz);
    return off > 0.02 * Math.max(v.d, 0.05) && off > 1e-3 && this.app.state.place !== 'planet';
  }
  aimHome() { this.e.follow = -1; this.c.fly({ tx: 0, ty: 0, tz: 0 }, { user: true }); }
  // the roll as the panel shows it, each frame while it is open (a flight to a place, a scene or the chip turn it)
  viewShown() {
    const el = this.viewEls;
    if (!el || this.open !== 'look' || !el.input.isConnected) return;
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
  fillPhysics(body) {
    const wp = this.w.physics, par = this.app.state.par;
    body.append(h('p', { class: 'note lead' }, wp.note));
    for (const [g, keys] of PAR_GROUPS) {
      body.append(h('div', { class: 'pgroup' }, h('h4', {}, wp.groups[g]), ...keys.map((k) => {
        const input = h('input', { type: 'range', min: 0, max: 1000, step: 1, 'aria-label': this.parName(k), on: { input: (ev) => this.app.setParam(k, parOf(k, ev.target.value)) } });
        input.value = String(parPos(k, parValue(par, k)));
        // (the name, the value and the chip on a line, the slider the panel's width under them)
        return h('div', { class: 'param phys', 'data-k': k }, h('span', { class: 'name' }, this.parName(k)), h('output', {}),
          h('button', { type: 'button', class: 'chip small', 'aria-label': wp.reset(this.parName(k)), on: { click: () => this.app.setParam(k, parDef(k)) } }, wp.def), input);
      }), h('p', { class: 'derived', 'data-g': g })));
    }
    body.append(h('div', { class: 'panelRow' }, h('button', { type: 'button', class: 'chip resetAll', on: { click: () => this.app.setParams({}) } }, wp.resetAll)));
  }

  // ---- talks: the moves, the scenes, the presenter (talk.js) ----
  // The panel: the built-in moves (one pressed while it plays; again, it stops), their pace, the scenes (a row each: its number, its
  // name to edit, go, up, down, remove), played in turn, linked, all removed (on a second press), and the presenter
  fillTalk(body) {
    const t = this.app.talk, w = this.w.talk, n = t.scenes.length;
    body.append(h('h3', {}, w.title));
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
      list.append(h('div', { class: 'scene' + (t.presenting && t.at === i ? ' now' : '') },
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
      h('button', { type: 'button', class: 'chip', disabled: !n, on: { click: () => this.copy(t.link(), w.linkCopied) } }, w.copyLink)));
    // (the list as a file, to be opened on another computer: the old page's)
    body.append(h('div', { class: 'panelRow seq-edit' },
      h('button', { type: 'button', class: 'chip ghost', disabled: !n, on: { click: () => t.save() } }, w.save),
      h('button', { type: 'button', class: 'chip ghost', on: { click: () => this.sceneFile().click() } }, w.open),
      clear,
      t.hasPrev() && !n ? h('button', { type: 'button', class: 'chip ghost', on: { click: () => t.restore() } }, w.restore) : null));
    body.append(h('div', { class: 'panelRow' },
      h('button', { type: 'button', class: 'chip', 'aria-pressed': String(t.playing === 'play'), on: { click: () => t.play() } }, t.playing === 'play' ? w.stop : w.play),
      h('button', { type: 'button', class: 'chip primary present-only', on: { click: () => t.present(true) } }, w.present)));
    body.append(h('p', { class: 'note present-only' }, w.presentNote));
    this.fillVideo(body);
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
  // the names that quote the model's numbers too, and the probe's reading, taken again.
  modelShown(made = false) {
    const st = this.app.state, busy = $('#panel .busy'), wp = this.w.physics, lang = st.lang;
    if (busy) busy.textContent = this.e.building ? this.w.model.busy : '';
    // (the model's values' rows alone, .phys: the other panels' rows, the view's in the look panel, are .param too)
    for (const row of document.querySelectorAll('#panel .param.phys')) {
      const k = row.dataset.k, v = parValue(st.par, k), input = $('input', row), t = parText(k, v, lang);
      $('output', row).textContent = t;
      input.setAttribute('aria-valuetext', t);
      if (document.activeElement !== input) input.value = String(parPos(k, v));
      $('button', row).classList.toggle('away', !(k in st.par));
    }
    const all = $('#panel .resetAll');
    if (all) all.disabled = !Object.keys(st.par).length;
    if (document.querySelector('#panel .derived')) {
      const d = this.e.model.M.parDerived(), au = (v) => (v >= 10 ? String(Math.round(v)) : v >= 1 ? v.toFixed(2) : v.toPrecision(2));
      for (const p of document.querySelectorAll('#panel .derived')) {
        const g = p.dataset.g;
        p.textContent = g === 'heat' ? wp.heat({ rTI: au(d.rTI), snow: au(d.snow), t1: String(Math.round(d.tMid1)) })
          : g === 'wind' && d.mdotStar != null ? wp.wind({ star: sci(d.mdotStar), fStar: String(Math.round(100 * d.fStar)), share: String(Math.round(100 * d.windShare)), rOut: this.app.numbers().rOut })
          : g === 'planets' ? wp.planets : '';
        p.hidden = !p.textContent;
      }
    }
    if (made) {
      if (this.captionFor && !$('#caption').hidden) this.showCaption(this.captionFor, false);
      this.reread();
      this.updateLabels(true);
      // (the names that quote the model's numbers, and the rail's mark of the disk, which goes with its radius)
      for (const row of document.querySelectorAll('#panel .param.phys')) {
        const k = row.dataset.k, nm = this.parName(k);
        $('.name', row).textContent = nm;
        $('input', row).setAttribute('aria-label', nm);
        $('button', row).setAttribute('aria-label', this.w.physics.reset(nm));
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
      if (document.activeElement !== ra) ra.value = String(sliderOfA(p[0]));
      if (document.activeElement !== rm) rm.value = String(sliderOfM(p[2]));
    }
    for (const L of this.labels) if (L.i != null) L.w = 0;
  }

  // placing a planet: the next tap on the disk puts one at the radius under it, in the midplane (where the ray meets it; or, a ray along
  // it, nowhere)
  // (the panel is put away meanwhile, the whole disk in sight, and opened again on the new planet's row)
  setPlacing(on) {
    if (on && this.probing) this.setProbing(false);
    this.placing = on;
    $('#app').classList.toggle('placing', on);
    $('#dock [data-id=model]').classList.toggle('on', on);
    if (on) { if (this.open) this.toggle(null); this.toast(this.w.model.placing, 4000); } else if (this.open === 'model') this.fill('model');
  }
  placeAt(x, y) {
    const { ro, rd } = this.e.ray(x, y), t = Math.abs(rd[2]) > 1e-6 ? -ro[2] / rd[2] : -1;
    if (!(t > 0)) { this.toast(this.w.model.noRoom, 3000); return; }
    const R = Math.hypot(ro[0] + rd[0] * t, ro[1] + rd[1] * t), why = this.app.addPlanet(R);
    if (why) { this.toast(this.w.model[why], 3000); return; }
    const p = this.app.state.planets.find((q) => q[1] && Math.abs(q[0] - R) / R < 0.2);
    this.setPlacing(false);
    this.toggle('model');
    this.toast(this.w.model.placed(fmtA(p ? p[0] : R)), 2500);
  }

  // ---- the probe ----
  setProbing(on) {
    if (on && this.placing) this.setPlacing(false);
    this.probing = on;
    $('#app').classList.toggle('probing', on);
    $('#dock [data-id=probe]').classList.toggle('on', on);
    if (!on) { this.reading = null; $('#probe').hidden = true; }
  }

  // A tap on the picture while probing: a planet's point if the tap is on one (the first Disk Lab's round 15a: its card is the
  // planet's), or the midplane within the planet's own disk where the tap is on that disk (round 13e: the gap's gas there, and a
  // line on the planet's disk), else the cut face's point if the tap is on it, else the first place the gas hides what is behind
  // (of the gas the picture shows: engine.js pick, for the probe). Where no gas along the line of sight hides what is behind, the
  // first Disk Lab's reading of a ray that misses the disk (round 15a, its engine's clickAt, L11331-11336): the point nearest the
  // star along it, where the model has the wind, the jet or the envelope (`miss`: the card's title says which point this is). But
  // through the star's cavity it is the midplane under the tap, as that page read the cavity. Nothing only where the line of sight
  // leads away from the star: the point nearest the star is then the eye's own, which has no place in the picture.
  probeAt(x, y) {
    const near = this.e.planetNear(x, y), pl = near && near.hit === 'planet' ? near : null;
    let hit = near || this.e.faceAt(x, y) || this.e.pick(x, y), miss = false;
    if (!hit.hit) {
      const { ro, rd } = this.e.ray(x, y), t = rd[2] ? -ro[2] / rd[2] : -1, mid = [ro[0] + rd[0] * t, ro[1] + rd[1] * t, 0];
      if (t > 0 && Math.hypot(mid[0], mid[1]) < this.e.model.MAG.RT) hit = { p: mid, hit: 'cavity' };
      else if (this.e.project(hit.p).front) miss = true;
      else { this.closeReading(); this.toast(this.w.probe.none); return; }
    }
    this.reading = { p: hit.p, planet: pl ? pl.i : null, miss, of: this.e.model.planets.length };
    this.reread();
  }

  // The reading taken (again) of what the picture now shows: at a tap, of the model made again (modelShown), or with a part of the
  // picture switched on or off (main.js applyShow). A planet's is taken where the planet now is, and put away with its planet:
  // when it is switched off, or when the list of planets grows or shrinks (a planet is known by its place in the list alone).
  // (t: the model's clock at the reading, for one within a planet's own disk: placeReading)
  reread() {
    const r = this.reading;
    if (!r) return;
    r.t = this.e.r.opt.clock || 0;
    if (r.planet != null) {
      const list = this.e.model.planets, pl = list[r.planet];
      if (!pl || !pl.on || list.length !== r.of) { this.closeReading(); return; }
      r.p = this.e.model.planetPosOf(pl, r.t);
    }
    r.v = this.e.probe(r.p);
    this.showReading();
  }
  closeReading() { this.reading = null; $('#probe').hidden = true; }

  // The card: what the first Disk Lab's probe said (its probeRender, app.js L1497-1571, in its words and its numbers' form). Under a
  // title that names the point, what the model has there, case by case (L1521-1550): in the disk the temperature, the gas's density,
  // the surface density, the scale height, the Keplerian speed and period, the turbulence's alpha, the region and the water's state
  // about the snow line (and, this page's own rows: the height in scale heights off the midplane, the number density and the optical
  // depth from the star); inside the magnetosphere r_T, the curtains, the free fall from r_T and the corotation radius; in the wind
  // its density, speeds, foot and lever arm; in the jet and the envelope their speed; in the outflow's cavity its name alone. Then
  // the lines: a wind or an envelope switched off, a planet's gap or pressure maximum at that radius, a planet's own disk at the
  // point; one sentence on what the physics does in the region; the model's note. For a planet's point (L1509-1519): its mass,
  // period, Hill radius and thermal mass, its gap as Kanagawa et al. (2016) give it, its own disk. Every number is the model's
  // (engine.js probe, model/disk.js) or the old card's own arithmetic on it. The region's row carries the rule that decides it,
  // shown on hovering, as the old row did.
  showReading() {
    const r = this.reading, w = this.w.probe, box = $('#probe');
    if (!r) { box.hidden = true; return; }
    const D = this.e.model, M = D.M, st = this.app.state;
    // (the numbers the region's sentence and the note quote, from the model's parameters and what follows from them: L1501-1504)
    const der = M.parDerived(), nums = { tTI: String(Math.round(M.PAR.tTI)), aIn: String(Number(M.PAR.alphaIn.toPrecision(1))), aOut: String(Number(der.alphaOut.toPrecision(1))), hf: der.hFactor.toFixed(1) };
    const said = (v) => (typeof v === 'function' ? v(nums) : v);
    const rows = [], lines = [], row = (k, v, title) => rows.push([k, v, title]), line = (t) => lines.push(t);
    const mass = (m) => { const [n, , sub] = fmtM(m); return `${n} M${sub === 'J' ? '_J' : sub}`; };
    // (a period in days below a tenth of a year, as the old disk's row; the old planet's row gave years alone: 0.011 at 0.05 au)
    const period = (P) => (P < 0.1 ? `${(P * 365.25).toFixed(1)} ${w.days}` : `${sig3(P)} ${w.yr}`);
    const pl = r.planet != null ? D.planets[r.planet] : null;
    let head, phys = '';
    if (pl) {
      // a planet's point: the planet, its gap as the model has it (the probe's planets) and its own disk (cpdState)
      const g = D.probe(pl.a, 0).planets.find((o) => o.a === pl.a), c = D.cpdState(pl);
      r.rad = c.rOut;   // (its own disk's radius as drawn, au: the card stands beside it, placeReading)
      head = w.planetTitle(fmtA(pl.a));
      row(w.mass, mass(pl.m)); row(w.P, period(Math.pow(pl.a, 1.5))); row(w.hill, `${sig3(c.rH)} au`); row(w.qth, sig3(c.qth));
      line(g ? w.gapOf({ depth: pct(g.depth), w: sig3(g.width), K: sig3(g.K), alpha: pow10(g.alpha) }) + (g.trap ? ' ' + w.bump(fmtA(g.trap)) : '') : w.noGap);
      line(w.cpdOf({ kind: c.D >= 0.5 ? 'disk' : 'envelope', rOut: sig3(c.rOut), rOutH: (c.rOut / c.rH).toFixed(2), T: sig3(c.at(0.5 * c.rOut).T), mdot: `${pow10(c.mdot)} M_J/${w.yr}`, auto: c.auto }));
    } else {
      const p = r.v, rr = Math.hypot(p.R, p.z), vK1 = p.vK * Math.sqrt(p.R);
      // (the old title for a point on the midplane: one whose height rounds to 0.0 H; else the point's own, this page's; and the old
      // one for the point nearest the star along a line of sight that meets nothing, L1522)
      const mid = Math.abs(p.zH) < 0.05, minus = p.z < 0 ? '\u2212' : '';
      head = r.miss ? w.aboveTitle({ below: p.z < 0, r: sig3(rr), R: fmtA(p.R), z: sig3(Math.abs(p.z)) })
        : mid ? w.head(fmtA(p.R)) : w.headAt({ R: fmtA(p.R), z: sig3(Math.abs(p.z)), below: p.z < 0 });
      const reg = () => row(w.region, w.regions[p.region] || p.region, p.rule);
      // (inside the magnetosphere, the cavity, there is no disk gas: only the orbit's numbers; a density of 0 is said so too)
      const gas = p.region !== 'cavity', num = (v, fn) => (gas && v > 0 ? fn(v) : w.noGas);
      const Mg = p.mag, Wd = p.wind;
      if (p.region === 'cavity' && Mg) {
        // inside the magnetosphere: r_T, the curtains' lines, the free fall from r_T, sqrt(2 G M (1/r - 1/r_T)) with G M from the
        // Keplerian speed, here and at the star's surface, and the corotation radius (Kepler's third law for the star's period)
        const ff = (x) => vK1 * Math.sqrt(Math.max(0, 2 * (1 / x - 1 / Mg.rT)));
        reg(); row(w.rT, `${sig3(Mg.rT)} au`); row(w.curtains, w.curtainsV(sig3(Mg.rT), sig3(Mg.rT * (1 + Mg.dl))));
        row(w.vff, w.vffV(String(Math.round(ff(Math.max(rr, Mg.rS)))), String(Math.round(ff(Mg.rS))))); row(w.rCo, w.rCoV(sig3(Math.pow(Mg.pDays / 365.25, 2 / 3)), String(Mg.pDays)));
      } else if (p.region === 'wind' && Wd) {
        // the wind from the model's mirror of its map (windProbe); the lever arm of the mass budget beside the line's where they differ
        const lamB = Math.abs(Wd.lamBud - Wd.lam) > 0.005 ? Wd.lamBud.toFixed(2) : '';
        reg(); row(w.windRho, `${pow10(Wd.rho)} g/cm\u00b3`); row(w.windV, `${sig3(Wd.vp)} km/s`); row(w.windRot, `${sig3(Wd.vphi)} km/s`);
        row(w.windFoot, w.windFootV(fmtA(Wd.foot), Wd.lam.toFixed(2), lamB)); row(w.windTerm, `${sig3(Wd.vInf)} km/s`);
      } else if (p.region === 'jet') {
        // (neither the jet nor the envelope has a density in physical units in the model: said so)
        reg(); row(w.jetV, `${Math.round(p.jetV)} km/s`); row(w.rho, w.noScale);
      } else if (p.region === 'envelope' && p.env) {
        // the envelope's fall on a parabolic orbit, |v| = (2 G M / r)^1/2
        reg(); row(w.envV, `${sig3(vK1 * Math.sqrt(2 / rr))} km/s`); row(w.rho, w.noScale);
        if (Math.atan2(p.R, Math.abs(p.z)) < p.env.thCav) line(w.inCavity);
        if (rr > p.env.R) line(w.beyondEnv);
      } else if (p.region === 'outflow') reg();   // (the envelope's emptied cavity has no disk's numbers: its name and what it is)
      else {
        if (!mid) row(w.z, `${minus}${Math.abs(p.zH).toFixed(1)} H`);
        row(w.T, num(p.T, (v) => `${sig3(v)} K`));
        row(w.rho, num(p.rho, (v) => `${pow10(v)} g/cm\u00b3`));
        row(w.n, num(p.n, (v) => `${pow10(v)} cm\u207b\u00b3`));
        row(w.sigma, num(p.sigma, (v) => `${sig3(v)} g/cm\u00b2`));
        row(w.H, num(p.H, (v) => `${sig3(v)} au (H/R ${(v / p.R).toFixed(3)})`));
        row(w.vK, `${p.vK.toFixed(1)} km/s`);
        row(w.P, period(p.P));
        row(w.alpha, !gas ? w.noGas : p.alpha < 1e-6 ? w.laminar : pow10(p.alpha));
        row(w.tau, !(p.tau > 0) ? '0' : p.tau >= 1e4 || p.tau < 0.01 ? pow10(p.tau) : sig3(p.tau));
        reg();
        // (the fourth case, cold inside the snow line's radius, is this page's: a layer above the midplane just inside it)
        row(w.water, (p.vapour ? (p.snow.inside ? w.snowIn : w.snowOutWarm) : p.snow.inside ? w.snowInCold : w.snowOut)(fmtA(p.snow.R)));
      }
      if ((p.region === 'wind' && !st.show.wind) || (p.region === 'envelope' && !st.show.env)) line(w.hidden);
      // (a planet's gap and its pressure maximum at that radius: of a point in the disk or the cavity, the old page's midplane points;
      // not of a line of sight that meets nothing, the old page's `miss`, L1553, nor of a point in the wind, the jet or the envelope,
      // which the old page read in no other way)
      if (!r.miss && !['wind', 'jet', 'envelope', 'outflow'].includes(p.region)) for (const g of p.planets) {
        const pc = 100 * g.gap;
        if (g.gap < 0.5) line(w.gap({ a: fmtA(g.a), f: pc < 1 ? pc.toPrecision(2) : String(Math.round(pc)), depth: pct(g.depth), w: sig3(g.width), bump: g.trap ? fmtA(g.trap) : '' }));
        if (g.atTrap) line(w.trap(fmtA(g.a)));
      }
      // inside a planet's own disk or envelope: its numbers at the point
      if (p.cpd) {
        const c = p.cpd;
        line(w.cpd({ a: fmtA(c.a), m: mass(c.m), r: `${sig3(c.r)} au`, rH: c.rH.toFixed(2), rOut: c.rOutH.toFixed(2), T: sig3(c.T), Hr: c.Hr.toFixed(2), mdot: `${pow10(c.mdot)} M_J/${w.yr}`, kind: c.kind }));
      }
      phys = said(w.physics[p.region]) || '';
    }
    // (the same reading read again, at a change of the model, the language or the clock, keeps its rows where they were scrolled)
    const card = $('.card', box), keep = r.shown && $('.body', card) ? $('.body', card).scrollTop : 0;
    card.replaceChildren(
      h('div', { class: 'head' }, h('b', {}, subs(head)),
        h('button', { type: 'button', class: 'x', 'aria-label': w.close, title: w.close, on: { click: () => this.closeReading() } }, '\u00d7')),
      h('div', { class: 'body' },
        h('dl', {}, ...rows.map(([k, v, title]) => h('div', title ? { title } : {}, h('dt', {}, subs(k)), h('dd', {}, subs(v))))),
        ...lines.map((t) => h('p', { class: 'line' }, subs(t))),
        phys ? h('p', { class: 'phys' }, phys) : null,
        h('p', { class: 'note' }, said(w.model))));
    if (keep) $('.body', card).scrollTop = keep;
    r.shown = true;
    box.hidden = false;
    this.placeReading();
  }

  // The card beside its point, in the room between the header and the dock and never taller than it (its rows then scroll, and fade
  // at the foot to say so): to the point's right or, where that leaves the stage, to its left, just below the point's line or as far
  // up as it takes to fit (the first Disk Lab's: beside the point, held within the stage). On a narrow stage, where neither side has
  // room: below or above the point, where it fits whole, else on the side with more room and no taller than that room. A planet's
  // card goes with its planet, clear of the planet's own disk. While the point is out of the picture the card is too.
  placeReading() {
    const r = this.reading, box = $('#probe');
    if (!r || box.hidden) return;
    const pl = r.planet != null ? this.e.model.planets[r.planet] : null, clock = this.e.r.opt.clock || 0;
    if (pl) r.p = this.e.model.planetPosOf(pl, clock);
    // (a reading within a planet's own disk is taken again as the clock moves the planet on, until the disk has left the point: four
    // times a second, and the card busy while the clock runs, so that a screen reader says it once, when it settles)
    else if (r.v.cpd && r.t !== clock && performance.now() - (r.at || 0) > 250) { r.at = performance.now(); this.reread(); return; }
    const busy = !pl && !!r.v.cpd && this.e.clock.run, card = $('.card', box);
    if (card.hasAttribute('aria-busy') !== busy) { if (busy) card.setAttribute('aria-busy', 'true'); else card.removeAttribute('aria-busy'); }
    const cam = this.e.camera(), q = this.e.project(r.p, cam), { w, h: H } = this.e.size.css;
    if (!q.front || q.x < 0 || q.x > w || q.y < 0 || q.y > H) { box.style.visibility = 'hidden'; return; }
    box.style.visibility = '';
    box.style.transform = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px)`;
    const body = $('.body', card), m = 8, top = 56, bottom = H - 96, room = bottom - top;
    // (its width, and its height were nothing to hold it: neither depends on the height it is held to)
    const cw = card.offsetWidth, full = card.offsetHeight - body.clientHeight + body.scrollHeight;
    // (a planet's card stands beside the planet's own disk as the picture draws it, not over it: the disk's radius on the screen,
    // as far as 80 px)
    const off = pl && r.rad ? Math.min(r.rad / q.z * H / (2 * cam.tanY), 80) : 0, gx = 14 + off, gy = 16 + off;
    const side = q.x + gx + cw <= w - m ? gx : q.x - gx - cw >= m ? -gx - cw : null;
    let cap = room, at;
    if (side !== null) at = [side, Math.max(top, Math.min(q.y + 10, bottom - Math.min(full, cap))) - q.y];
    else {
      const below = bottom - q.y - gy, above = q.y - gy - top, down = full <= below || (full > above && below >= above);
      cap = Math.min(room, Math.max(down ? below : above, 96));
      at = [Math.min(Math.max(q.x - cw / 2, m), w - m - cw) - q.x, down ? gy : -gy - Math.min(full, cap)];
    }
    const held = `${Math.round(cap)}px`;
    if (card.style.maxHeight !== held) card.style.maxHeight = held;
    card.classList.toggle('cut', full > cap + 1);
    card.style.transform = `translate(${at[0].toFixed(0)}px,${at[1].toFixed(0)}px)`;
  }

  // ---- caption and tour ----
  // (enter: its entrance played, for a place shown; not for its words made again, a model's numbers or the language)
  showCaption(id, enter = true) {
    const w = this.w.places[id];
    if (!w) return;
    this.captionFor = id;
    const cap = $('#caption');
    $('h2', cap).textContent = w.title;
    $('p', cap).textContent = typeof w.text === 'function' ? w.text(this.app.numbers()) : w.text;
    const nav = $('.tourNav', cap);
    nav.hidden = !this.tour;
    if (this.tour) {
      $('.count', nav).textContent = this.w.tour.of(this.tour.i + 1, PLACES.length);
      $('.prev', nav).disabled = this.tour.i === 0;
      $('.next', nav).textContent = this.tour.i === PLACES.length - 1 ? this.w.tour.end : this.w.tour.next;
    }
    this.placeActions();
    // (not over the first visit's introduction, which it crowded on a laptop: shown as that is dismissed)
    cap.hidden = !$('#intro').hidden;
    // replay the entrance
    if (enter) { cap.style.animation = 'none'; void cap.offsetWidth; cap.style.animation = ''; }
  }

  // The row under the caption's text (the old page's renderActions): the place's own control (the wind's place: the one-sided wind;
  // the planet's place: the waves; the millimetre place: its planets), the way back when the view has left the place, or else the way
  // on (the next place; from the last, the first; not in the tour, which has its own). The old page's other one is not here: the
  // star's outburst at the snow line (this model has none).
  // (made again as the state changes, under its own press too: the focus stays on the control of the same kind, data-k)
  placeActions() {
    const row = $('#caption .actions'), id = this.captionFor, w = this.w.caption, st = this.app.state;
    if (!row) return;
    const kids = [], had = row.contains(document.activeElement) ? document.activeElement.dataset.k : null;
    if (id === 'wind') kids.push(h('button', { type: 'button', class: 'chip small', 'data-k': 'asym', 'aria-pressed': String(!!st.asym), on: { click: () => this.app.setAsym(!st.asym) } }, w.asym));
    if (id === 'planet') kids.push(h('button', { type: 'button', class: 'chip small', 'data-k': 'waves', 'aria-pressed': String(!!st.waves), on: { click: () => this.app.setWaves(!st.waves) } }, w.waves));
    if (id === 'mm') kids.push(h('button', { type: 'button', class: 'chip small', 'data-k': 'noplanet', 'aria-pressed': String(!st.planets.some((p) => p[1])), on: { click: () => this.app.planetsOff() } }, w.noplanet));
    if (id && st.place !== id) kids.push(h('button', { type: 'button', class: 'chip small ghost', 'data-k': 'back', on: { click: () => this.app.goPlace(id) } }, w.back));
    else if (id && !kids.length && !this.tour) {
      const i = PLACES.findIndex((p) => p.id === id), last = i === PLACES.length - 1, to = PLACES[last ? 0 : i + 1];
      kids.push(h('button', { type: 'button', class: 'chip small ghost next', 'data-k': 'next', on: { click: () => this.app.goPlace(to.id) } }, (last ? w.again : w.onward) + this.w.places[to.id].title,
        h('span', { 'aria-hidden': 'true', html: '<svg viewBox="0 0 16 16"><path d="m6 3 5 5-5 5"/></svg>' })));
    }
    row.replaceChildren(...kids);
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
    const i = this.tour.i + k;
    if (i >= PLACES.length) { this.endTour(); return; }
    if (i < 0) return;
    this.tour.i = i;
    this.app.goPlace(PLACES[i].id);
  }

  endTour(hide = true) {
    if (!this.tour) return;
    this.tour = null;
    if (hide) $('#caption').hidden = true;
    else if (this.captionFor) this.showCaption(this.captionFor);
  }

  // ---- intro, hint, toast ----
  maybeIntro() {
    if (storeGet('dl-next-seen')) { this.fadeHint(6000); return; }
    $('#intro').hidden = false;
    $('#hint').hidden = true;
    $('#caption').hidden = true;
  }

  dismissIntro() {
    if ($('#intro').hidden) return;
    $('#intro').hidden = true;
    $('#hint').hidden = false;
    storeSet('dl-next-seen', '1');
    if (this.captionFor) this.showCaption(this.captionFor);
    this.fadeHint(5000);
  }

  fadeHint(after = 0) { clearTimeout(this.hintT); this.hintT = setTimeout(() => $('#hint').classList.add('gone'), after); }

  toast(msg, ms = 1800) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(this.toastT);
    this.toastT = setTimeout(() => t.classList.remove('on'), ms);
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
  largeLetters() { try { return localStorage.getItem('dl-next-large') === '1'; } catch { return false; } }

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
  async copyLink() {
    this.app.writeHash(true);
    await this.copy(location.href, this.w.share.copied);
  }
  // text to the clipboard, and a word that it went (where the browser refuses, the text itself, to be copied by hand)
  async copy(text, said) {
    try { await navigator.clipboard.writeText(text); this.toast(said); } catch { this.toast(text, 6000); }
  }

  async saveImage() {
    this.toast(this.w.share.saving);
    const blob = await this.app.picture({ large: this.largeLetters() });
    if (!blob) return;
    const a = h('a', { href: URL.createObjectURL(blob), download: `disk-lab-${this.app.state.place || 'view'}.png` });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  // ---- the scale rail ----
  // The rail is the view's half-height at the point looked at, on a logarithmic axis from 1000 au down to 0.005 au; the landmarks
  // sit where the view that frames them puts the marker.
  buildRail() {
    const rail = $('#rail'), ticks = $('.ticks', rail), marks = $('.marks', rail);
    this.railTop = Math.log10(1000);
    this.railBot = Math.log10(0.005);
    for (const s of [1000, 100, 10, 1, 0.1, 0.01]) {
      ticks.append(h('span', { 'data-s': s }), h('em', { 'data-s': s }, String(s)));
    }
    for (const L of LANDMARKS) {
      const b = h('button', { type: 'button', 'data-id': L.id, on: { click: () => this.flyLandmark(L) } }, h('span'), h('i'));
      marks.append(b);
    }
    const now = $('.now', rail);
    let drag = null;
    now.addEventListener('pointerdown', (ev) => { now.setPointerCapture(ev.pointerId); drag = { y: ev.clientY, d: this.e.view.d }; this.c.stop(); });
    now.addEventListener('pointermove', (ev) => {
      if (!drag) return;
      // (the rail's height as it is drawn, as the pointer moves: the presenter scales it, style.css)
      const H = Math.max(1, rail.getBoundingClientRect().height), dec = (this.railTop - this.railBot) * (ev.clientY - drag.y) / H;
      this.c.set({ d: drag.d * Math.pow(10, -dec) });
    });
    const end = () => { drag = null; };
    now.addEventListener('pointerup', end);
    now.addEventListener('pointercancel', end);
    now.addEventListener('keydown', (ev) => {
      if (ev.key === 'ArrowUp') { this.c.zoomBy(1.25); ev.preventDefault(); }
      if (ev.key === 'ArrowDown') { this.c.zoomBy(0.8); ev.preventDefault(); }
    });
    this.layoutRail();
  }

  railY(s) {
    const H = $('#rail').clientHeight;
    return (this.railTop - Math.log10(Math.max(s, 1e-6))) / (this.railTop - this.railBot) * H;
  }

  layoutRail() {
    const rail = $('#rail');
    for (const el of rail.querySelectorAll('.ticks [data-s]')) el.style.top = `${this.railY(+el.dataset.s)}px`;
    for (const b of $('.marks', rail).children) {
      const L = LANDMARKS.find((x) => x.id === b.dataset.id);
      b.style.top = `${this.railY(scaleOf(landmarkD(L, this.app.diskK())))}px`;
    }
  }

  flyLandmark(L) {
    this.endTour(false);
    const v = this.e.view, to = { d: landmarkD(L, this.app.diskK()), tx: 0, ty: 0, tz: 0 };
    if (L.view.el !== undefined) to.el = L.view.el;
    if (L.id === 'planet') { const p = this.app.planetAt(); to.tx = p.x; to.ty = p.y; }
    this.app.clearPlace();
    this.e.follow = -1;   // (a scale's own framing: no planet followed, as the first page's angles let it go)
    this.c.fly({ ...v, ...to }, { user: true });
  }

  updateRail() {
    const s = scaleOf(this.e.view.d), now = $('#rail .now'), y = this.railY(s);
    now.style.top = `${y}px`;
    $('span', now).textContent = `${fmtAu(s)} au`;
    now.setAttribute('aria-valuenow', String(Math.round(100 * (this.railTop - Math.log10(s)) / (this.railTop - this.railBot))));
    for (const b of $('#rail .marks').children) {
      const L = LANDMARKS.find((x) => x.id === b.dataset.id);
      b.classList.toggle('near', Math.abs(Math.log10(scaleOf(landmarkD(L, this.app.diskK())) / s)) < 0.18);
      // (a name level with the pill, within its half height (11 px) and the name's (9 px), stands left of it: style.css .aside)
      b.classList.toggle('aside', Math.abs(parseFloat(b.style.top) - y) < 20);
    }
  }

  // ---- names in the picture ----
  // Each name has an anchor (a function of the view: some sit on the side of a ring nearest the eye) and the range of scales
  // over which it helps; it fades with how much gas lies between it and the eye.
  buildLabels() {
    const layer = $('#labels');
    const ring = (R) => (v) => { const a = v.az * Math.PI / 180; return [R * Math.cos(a), R * Math.sin(a), 0]; };
    const defs = [
      // (beside the star's disk once it is resolved, at its upper right)
      { id: 'star', at: () => [0, 0, 0], range: [0.03, 140], dx: 10, dy: -10, off: () => { const st = this.e.r.starOnScreen; return st ? 0.72 * st.px * this.e.size.css.w / st.W : 0; } },
      // (the planets, one name each: their disks are drawn through the gas's body, at the soft opacity in the model look, and their
      // names fade as they do; numbered as in the model panel when there are more than one. near: the range's low end for a planet
      // looked at, as at the planet's place (1.6 au from its Jupiter at 3 au): 2.5 keeps the names of planets behind a close view away.
      // Where the picture has it: the model's planet, which follows the state's once the worker has made it again)
      ...[0, 1, 2, 3].map((i) => ({ id: 'planet', i, at: () => { const q = this.e.model.planets[i]; return q ? this.e.model.planetPosOf(q, this.e.r.opt.clock || 0) : [10, 0, 0]; }, range: [2.5, 160], near: 0.3, dx: 10, dy: -10, body: true })),
      { id: 'snow', at: (v) => ring(this.app.numbers().snowR)(v), range: [1.2, 22], dx: 0, dy: 14 },
      { id: 'rim', at: ring(0.08), range: [0.1, 1.2], dx: 0, dy: 14 },
      // (the jet, the wind, the envelope and its cavity: named in the looks that draw them)
      { id: 'jet', at: (v) => [0, 0, Math.min(Math.max(0.12 * v.d, 0.6), 160)], range: [3, 900], dx: 12, dy: 0, needs: 'jet' },
      { id: 'wind', at: (v) => { const a = (v.az + 90) * Math.PI / 180; return [9 * Math.cos(a), 9 * Math.sin(a), 9]; }, range: [25, 260], dx: 0, dy: 0, needs: 'wind' },
      { id: 'env', at: (v) => { const a = (v.az + 60) * Math.PI / 180; return [200 * Math.cos(a), 200 * Math.sin(a), 160]; }, range: [180, 1600], dx: 0, dy: 0, needs: 'env' },
      { id: 'cavity', at: () => [0, 0, 120], range: [200, 1600], dx: 14, dy: 0, needs: 'env' }
    ];
    for (const d of defs) {
      const el = h('div', { class: 'lbl' });
      el.style.opacity = '0';
      layer.append(el);
      this.labels.push({ ...d, el, seen: 1, shown: 0 });
    }
  }

  // the page's own boxes, which names stay out of (not one that is hidden: the probe's card is, while its point is out of the picture)
  keepOut() {
    const out = [];
    for (const sel of ['#top .brand', '#top .tools', '#caption', '#panel', '#dock', '#key', '#intro', '#probe .card', '#home', '#rail .now']) {
      const el = $(sel);
      if (!el || el.hidden || el.closest('[hidden]') || getComputedStyle(el).visibility === 'hidden') continue;
      const rc = el.getBoundingClientRect();
      if (rc.width > 0 && rc.height > 0) out.push(rc);
    }
    return out;
  }

  // the show panel's switches whose things the look does not draw (an observed look's draws; the model look draws them all)
  notDrawn(look = this.app.state.look) {
    const d = LOOKS[look] && LOOKS[look].params.draws;
    return d ? ['gas', 'skin', 'wind', 'jet', 'env', 'field', 'stars'].filter((k) => !d.includes(k)) : [];
  }

  // the planets' names: 'planet' alone, or numbered as in the model panel when more than one is on (of the model the picture shows)
  planetNames() {
    const pl = this.e.model.planets, many = pl.filter((p) => p.on).length > 1, w = this.w;
    for (const L of this.labels) {
      if (L.i == null) continue;
      const txt = many ? w.model.planet(L.i + 1) : w.labels.planet;
      if (L.el.textContent !== txt) { L.el.textContent = txt; L.w = 0; }
    }
  }

  // a name's fade for the view's distance: 1 within its range, to 0 over 0.4 in ln d beyond its ends (a planet's from `near` while the
  // view looks at it: the planet's place). The page's names and the saved picture's and the video's (lettering.js) alike.
  labelFade(L, v) {
    let [lo, hi] = L.range;
    if (L.near) { const P = L.at(v); if (Math.hypot(P[0] - v.tx, P[1] - v.ty, P[2] - v.tz) < 0.5 * v.d) lo = L.near; }
    return Math.min(1, Math.log(v.d / lo) / 0.4, Math.log(hi / v.d) / 0.4);
  }

  updateLabels(full) {
    const on = this.app.state.show.labels, v = this.e.view, cam = this.e.camera(), { w, h: H } = this.e.size.css, off = this.notDrawn();
    if (full || !this.out) this.out = this.keepOut();
    if (full) this.planetNames();
    const stage = $('#stage').getBoundingClientRect(), pl = this.e.model.planets;
    for (const L of this.labels) {
      let a = 0;
      const fade = this.labelFade(L, v);
      let p = null;
      const there = L.i == null || (pl[L.i] && pl[L.i].on);
      if (on && there && fade > 0 && !(L.needs && off.includes(L.needs))) {   // (the names of what the look does not draw are not shown)
        const P = L.at(v), q = this.e.project(P, cam);
        if (q.front && q.x > -40 && q.x < w + 40 && q.y > -20 && q.y < H + 20) {
          if (full) L.seen = this.e.seen(P, cam, 48, L.body);
          a = fade * Math.min(1, Math.max(0, (L.seen - 0.15) / 0.5));
          p = q;
          // hidden where it would fall on the page's own boxes
          const k = L.off ? L.off() : 0;
          L.ox = L.dx + k; L.oy = L.dy - k;
          const lw = L.w || (L.w = L.el.offsetWidth || 60), x0 = stage.left + q.x + L.ox - 6, y0 = stage.top + q.y + L.oy - 10;
          if (this.out.some((rc) => x0 < rc.right && x0 + lw + 12 > rc.left && y0 < rc.bottom && y0 + 20 > rc.top)) a = 0;
        }
      }
      if (p) L.el.style.transform = `translate(${(p.x + (L.ox ?? L.dx)).toFixed(1)}px,${(p.y + (L.oy ?? L.dy)).toFixed(1)}px) translate(0,-50%)`;
      const o = a.toFixed(2);
      if (L.el.style.opacity !== o) L.el.style.opacity = o;
    }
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
    this.updateLabels(full);
    this.placeReading();
    this.viewShown();
    // (the magnetosphere's regions join the key as the eye comes within reach of them; the Hall layer's while the face shown paints
    // it: renderer.js faceU, face.js low[1], the old asymSm() > 0.5)
    const mag = (this.e.r.magVis || 0) > 0.5, hall = !!(this.e.r.faceU && this.e.r.faceU.low[1] > 0.5);
    if (mag !== !!this.keyMag || hall !== !!this.keyHall) { this.keyMag = mag; this.keyHall = hall; this.updateKey(this.app.faceMaps); }
    if (this.app.state.look === 'co' && full) this.coKey();
    $('#home').hidden = !this.aimOff();
    this.beamShown();
  }

  // The telescope's beam in the picture's lower right corner, as observers draw it in one (at the lower left beside the scale bar in
  // a saved picture: lettering.js): a circle of its FWHM at the point looked at, at its true size up to BEAM_MAX of the picture's
  // shorter side and the room beside the dock (beyond, its size alone), and its size in au; while the beam is on in an observed look.
  beamShown() {
    const el = $('#beam'), st = this.app.state, au = st.beam ? beamAu(st.look) : 0;
    if (!au) { if (!el.hidden) el.hidden = true; return; }
    const { w, h: H } = this.e.size.css, d = au * H / (2 * this.e.view.d * Math.tan(this.e.fov * Math.PI / 360));
    const big = d > Math.min(BEAM_MAX * Math.min(w, H), this.beamRoom(el, w, H)), size = `${Math.max(d, 1).toFixed(1)}px`, i = el.firstElementChild;
    i.hidden = big;
    if (i.style.width !== size) { i.style.width = size; i.style.height = size; }
    const txt = `${this.w.beam.mark} ${beamAuText(st.look)} au`;
    if (el.lastElementChild.textContent !== txt) el.lastElementChild.textContent = txt;
    if (el.hidden) el.hidden = false;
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
