// Disk Lab next: the start. The state from the link and the device, the engine, the eye's control, the page around them.

import { Engine, LOOKS, QUALITY } from './engine/engine.js';
import { ViewControl } from './view.js';
import { WORDS } from './words.js';
import { placeById, placeView } from './places.js';
import { defaults, fromHash, toHash, PLANETS_DEF, samePlanets, storeSet } from './state.js';
import { UI } from './ui.js';
import { FACE_MAPS } from './engine/face.js';
import { moved, weighed, placed, removed, placePlanets } from './planets.js';
import { parClean, parToLink } from './params.js';
import { colClean } from './palette.js';
import { Talk } from './talk.js';
import { glWhy, showStills } from './stills.js';
import * as Model from './model/disk.js';
import { markShown, markPicture } from './share.js';
import { letter, bigLettering } from './lettering.js';
import { videoBusy } from './video.js';
import { takeOldLink } from './oldscenes.js';
import { openingWanted, startOpening } from './opening.js';

const app = {
  // (a link of the first Disk Lab's, in the address's query, made this page's first: oldscenes.js)
  state: fromHash(defaults(), takeOldLink() ?? location.hash),
  faceMaps: FACE_MAPS,
  get words() { return WORDS[this.state.lang] || WORDS.en; },

  // numbers the texts quote, from the model
  // (written as the old page wrote them, approx: 1.1 au, 0.7 au; snowR and rTI are the numbers themselves)
  numbers() {
    const m = Model, approx = (v) => (v >= 10 ? String(Math.round(v)) : v >= 0.1 ? v.toFixed(1) : v.toFixed(2));
    return { snow: approx(m.snowLine()), rTI: approx(m.NONIDEAL.R_TI), rOut: approx(m.MODEL.R_OUT), snowR: m.snowLine(), rTIR: m.NONIDEAL.R_TI, rOutR: m.MODEL.R_OUT };
  },
  // the disk's radius over the old engine's 30 au: the places and the rail's mark framed for the disk follow it (places.js)
  diskK() { return Model.MODEL.R_OUT / Model.R_OUT_SPEC.def; },

  // a planet where it is now (at the model's clock): the one in slot i, or the first that is on (the place and the rail's mark: at
  // 10 au where there is none); of the state's planets, or of a list about to be set (talk.js, the move to the planet): the model
  // follows them once the worker has made it again, and a place that sets a planet flies to it at once
  planetAt(i = -1, pl = this.state.planets) {
    const j = i >= 0 ? i : pl.findIndex((q) => q[1]);
    if (!(j >= 0 && pl[j])) return { x: 10, y: 0 };
    const [x, y] = this.engine.model.planetPosOf({ a: pl[j][0], phi0: Model.M.PLANETS.PHI0(j) }, this.engine.r.opt.clock || 0);
    return { x, y };
  },

  // The planets (planets.js): the state at once, the model and the picture when the worker has made them again (engine.js setModel;
  // the model panel says so meanwhile)
  setPlanets(list) {
    this.state.planets = list;
    this.engine.setModel({ planets: list });
    this.ui.modelShown();
    this.ui.placeActions();
    this.writeHash();
  },
  // The millimetre place's own control (the old page's 「惑星を消す」): the planets taken away, and back as they were (or the first
  // page's Jupiter at 10 au, from a link without them)
  planetsOff() {
    const st = this.state;
    if (st.planets.some((p) => p[1])) { this.planetsWere = st.planets.map((p) => [...p]); this.setPlanets([]); }
    else { this.setPlanets(this.planetsWere || PLANETS_DEF.map((p) => [...p])); this.planetsWere = null; }
    if (this.ui.open === 'model') this.ui.fill('model');   // (its list of planets, where it is open)
  },
  // The planet's place's own control (the old page's 「惑星の波を強調」, round 22u): the planets' waves exaggerated or not. At the
  // place's view the eye eases out to the place's wavesOut times its distance with them on, where they show, and back with them off;
  // a view the visitor has moved is left where it is. (fly: false, a scene's state set before its own flight: talk.js before)
  setWaves(on, { fly = true } = {}) {
    this.state.waves = !!on;
    this.engine.setWaves(on, this.reduce);
    if (fly && this.state.place === 'planet') {
      this.control.fly(placeView(placeById('planet'), this.engine.aspect, this.planetAt(), this.state.waves), this.reduce ? { duration: 1 } : {});
    }
    this.ui.placeActions();
    this.writeHash();
  },
  // The wind one-sided or symmetric (the first Disk Lab's opt.asym, the field aligned with the rotation: Mori, Bai & Tomida 2025;
  // its button at the wind's place, app.js L440-441, and its option under the wind's switch, L838 and L699). Part of the model, as
  // the planets and the values are: the state at once; the picture, the field lines, the cut's face and the probe when the worker
  // has made them again (engine.js setModel). The old engine eased it over about a second; here it is a switch.
  setAsym(on) {
    this.state.asym = !!on;
    this.engine.setModel({ asym: on ? 1 : 0 });
    this.ui.modelShown();
    this.ui.placeActions();
    this.ui.tuneShown();   // (the show panel's option, where it is open)
    this.writeHash();
  },
  // the model's parameters (params.js): all of them, those left out at their defaults; or one
  setParams(par) {
    this.state.par = parClean(par);
    this.engine.setModel({ par: this.state.par });
    this.ui.modelShown();
    this.writeHash();
  },
  setParam(k, v) { this.setParams({ ...this.state.par, [k]: v }); },
  movePlanet(i, a) { this.setPlanets(moved(this.state.planets, i, a)); },
  massPlanet(i, m) { this.setPlanets(weighed(this.state.planets, i, m)); },
  removePlanet(i) { this.setPlanets(removed(this.state.planets, i)); this.ui.fill('model'); },
  // a planet placed at R (au): the reason why not ('full', 'noRoom'), or '' when placed
  addPlanet(R) {
    const out = placed(this.state.planets, R);
    if (typeof out === 'string') return out;
    this.setPlanets(out);
    return '';
  },

  // a place: its look, its cut, its field lines, its caption, and the flight there (pace: the presenter's); resolves when there
  goPlace(id, { pace = 1 } = {}) {
    const p = placeById(id);
    if (!p) return Promise.resolve(false);
    this.state.place = id;
    this.ui.placeTitle();
    this.ui.showCaption(id);
    this.placeShows(p);
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const there = this.control.fly(placeView(p, this.engine.aspect, this.planetAt(), this.state.waves, this.diskK()), reduce ? { duration: 1 } : { pace });
    this.writeHash();
    return there;
  },

  // what a place shows: its look, its cut, its field lines (its words and the flight aside: goPlace; the talk's move to the planet)
  placeShows(p) {
    if (p.look && p.look !== this.state.look) this.setLook(p.look);
    // (the planets its words need: planets.js placePlanets)
    const to = placePlanets(p, this.state.planets);
    if (to) this.setPlanets(to);
    // (the planet's place follows the planet as the clock runs, its frame turning with it; the others do not: engine.js turnStep)
    this.engine.follow = p.view && p.view.p ? this.state.planets.findIndex((q) => q[1]) : -1;
    // (the place says whether its text speaks of the field lines: they are turned on or off on arriving, as the old page did)
    if (this.state.show.field !== !!p.field) { this.state.show.field = !!p.field; this.applyShow(); }
    // (its cut faces the place's own view from the start of the flight there: the eye arrives in front of it)
    this.setCut(p.cut ? p.cut.kind : null, p.cut ? p.cut.q : 'T', p.cut ? this.engine.eyeAz(placeView(p, this.engine.aspect, this.planetAt(), this.state.waves, this.diskK())) : null);
  },

  clearPlace() {
    if (!this.state.place) return;
    this.state.place = null;
    this.ui.placeTitle();
  },

  setLang(lang) {
    this.state.lang = lang;
    storeSet('dl-next-lang', lang);
    this.ui.text();
    this.writeHash();
  },

  // The finished picture's quality ('low', 'mid', 'high', 'max': engine.js QUALITY): a choice for this device (not in the link),
  // kept in storage, applied to the engine at once, and shown in the panel (and in the video's plan, which draws at it).
  setQuality(q) {
    if (!QUALITY[q] || this.state.quality === q) return;
    this.state.quality = q;
    storeSet('dl-next-quality', q);
    if (this.engine) this.engine.setQuality(q);
    if (this.ui) this.ui.qualityShown();
  },

  setLook(k) {
    if (!LOOKS[k]) return;
    this.state.look = k;
    // (an observed look has no cut: it is closed where the eye is, as the old page did)
    if (k !== 'model' && this.state.cut && this.state.cut.kind) this.setCut(null, this.state.cut.q);
    this.engine.setLook(k, { instant: this.reduce });
    if (this.ui.open === 'look' || this.ui.open === 'show') this.ui.fill(this.ui.open);
    this.ui.updateKey(FACE_MAPS);   // (the gas line's key, or none)
    this.ui.updateLabels(true);
    this.writeHash();
  },

  // the gas line's map ('chan', 'm1', 'm0') and the channel's velocity (km/s, -12 to 12)
  setCo({ mode, v } = {}) {
    const c = this.state.co;
    if (['chan', 'm1', 'm0'].includes(mode)) c.mode = mode;
    if (v != null && Number.isFinite(v)) c.v = Math.max(-12, Math.min(12, v));
    this.engine.setCo(c);
    if (mode && this.ui.open === 'look') this.ui.fill('look');
    this.ui.updateKey(FACE_MAPS);
    this.writeHash();
  },

  // the observed looks seen through their telescopes' beams (engine/beam.js; the look panel's switch, off at first): the picture
  // drawn again, and the gas line's range found again for its maps as the beam leaves them
  setBeam(on) {
    const o = this.engine.r.opt;
    this.state.beam = o.beam = !!on;
    o.co.hold = false;
    this.engine.changed();
    this.ui.beamShown();
    this.writeHash();
  },

  // the cut: its kind (null: none), what its face shows ('none': the cut alone) and the azimuth it faces, degrees (none given: as
  // it faces while it stays open, or toward the eye as it is opened: engine.js setCut)
  setCut(kind, q = 'T', az = null) {
    // (the cut's face shows the model: a cut chosen in an observed look brings the model look back, as the old page did)
    if (kind && this.state.look !== 'model') this.setLook('model');
    this.engine.setCut(kind, q, az);
    this.state.cut = { kind: kind || null, q, az: this.engine.r.cut.az };
    this.ui.updateKey(FACE_MAPS);
    if (this.ui.open === 'cut') this.ui.fill('cut');
    this.writeHash();
  },
  // the opacity of the colours on the cut's face (1: opaque; the default a little less, face.js FACE_OPACITY); drag: a slider on
  // its way, the picture drawn fast meanwhile
  setFaceOp(f, drag = false) {
    this.state.faceOp = f;
    this.engine.r.opt.faceA = f;
    this.engine.changed(drag);
    this.ui.faceShown();
    this.writeHash();
  },

  // the clock: run or stop it, its speed (the reading kept in the state for the link when it stops)
  setClock(o, { rest = false } = {}) {
    const e = this.engine;
    if (o.run && this.reduce) return;   // (with reduced motion the clock stays stopped)
    if (o.run != null && !rest) this.restClock = false;
    e.setClock(o);
    this.state.time = { t: e.clock.t, speed: e.clock.speed };
    this.ui.clockShown();
    if (this.armRest) this.armRest();
    this.writeHash();
  },

  setShow(k, on) {
    this.state.show[k] = on;
    this.applyShow();
    this.writeHash();
  },

  applyShow() {
    const s = this.state.show, o = this.engine.r.opt;
    o.show = [s.gas ? 1 : 0, s.skin ? 1 : 0, s.wind ? 1 : 0, s.jet ? 1 : 0];
    o.env = s.env ? null : 0;
    o.sky = s.stars ? 1 : 0.0;
    this.engine.showChanged();    // (the gas line's gas, wind and envelope: its look baked again)
    this.engine.lines.on = !!s.field;
    o.flines = s.field ? this.state.op[5] : 0;   // (and those in the cut's plane, on its face, with the lines' see-through: applyTune)
    o.annot = s.labels ? 1 : 0;   // (the cut face's lines, annotations as the labels are: the old ANN.CUT)
    document.getElementById('rail').hidden = !s.rail;
    this.ui.updateKey(FACE_MAPS);   // (the jet's region in the regions' key while it is shown)
    this.ui.reread();               // (and in the probe's card, with its line on a wind or an envelope that is not shown)
    this.engine.changed();
  },

  // The display settings (palette.js; the first Disk Lab's, its rounds 13a, 14a, 18a to 18d and 20n): a part's share seen (i its
  // place in OP_KEYS; 1 wholly seen, 0 gone), a colour of the model look ('#rrggbb', or null for the default), the wind's brightness
  // and the number of the stars behind (both times the default's). In the state and the link, and drawn at once; drag: a slider or
  // a colour on its way, the picture drawn fast as while the view moves.
  setSee(i, f, drag = false) { this.state.op[i] = f; this.applyTune(drag); this.writeHash(); },
  setCol(k, hex, drag = false) {
    this.state.col = colClean({ ...this.state.col, [k]: hex });
    this.applyTune(drag);
    this.writeHash();
  },
  setWindGain(k, drag = false) { this.state.wb = k; this.applyTune(drag); this.writeHash(); },
  setStarsN(k, drag = false) { this.state.nstars = k; this.applyTune(drag); this.writeHash(); },
  tuneNow() { const s = this.state; return { see: s.op, cols: s.col, wind: s.wb, stars: s.nstars }; },
  applyTune(move = false) {
    const s = this.state, e = this.engine;
    e.r.opt.flines = s.show.field ? s.op[5] : 0;   // (the field lines in the cut's plane, with the others: the old sliceFG's opacity, disk3d.js L8849)
    e.setTune(this.tuneNow(), move);
    this.ui.updateKey(FACE_MAPS);   // (the lines' entry in the cut's key, gone with them)
    this.ui.tuneShown();
  },

  // the link follows the view a moment after it stops moving
  writeHash(now = false) {
    clearTimeout(this.hashT);
    // (and the azimuth the cut faces, which turns with the eye as the clock runs: engine.js turnStep)
    if (this.engine) { this.state.time = { t: this.engine.clock.t, speed: this.engine.clock.speed }; this.state.follow = this.engine.follow >= 0; this.state.cut.az = this.engine.r.cut.az; }
    const write = () => history.replaceState(null, '', toHash(this.state, this.engine.view));
    if (now) write(); else this.hashT = setTimeout(write, 400);
  },

  // A link entered or stepped back to after the start: every part of the state read from defaults (those the link omits go back to
  // their defaults, the language and the quality kept unless the link names them) and applied to the engine and the page at once.
  applyHash(hash = location.hash) {
    const e = this.engine, q = new URLSearchParams(hash.replace(/^#/, '')), seq = q.get('seq');
    clearTimeout(this.hashT);
    // (a list of the first Disk Lab's is inflated as it is read: the answer may be a promise, talk.js fromLink)
    if (seq) { Promise.resolve(this.talk.fromLink(seq)).then((ok) => { if (ok) this.ui.toggle('talk'); }); this.writeHash(true); return; }
    if (this.opening) this.opening.stop();
    this.talk.stop();
    const st = fromHash({ ...defaults(), lang: this.state.lang, quality: this.state.quality }, hash);
    const p = placeById(st.place);
    st.place = p ? p.id : null;
    if (p && p.look && !q.has('look')) st.look = p.look;
    if (!LOOKS[st.look]) st.look = 'model';
    if (p && !st.view && !q.has('planets')) st.planets = placePlanets(p, st.planets) || st.planets;
    if (p && !st.view) st.show.field = !!p.field && st.show.field;
    if (st.look !== 'model') st.cut = { kind: null, q: st.cut ? st.cut.q : 'T', az: null };
    else if (p && p.cut && !st.view && !q.has('cut')) st.cut = { kind: p.cut.kind, q: p.cut.q, az: null };
    if (this.ui.tour) this.ui.endTour(false);
    this.planetsWere = null;
    const langChanged = st.lang !== this.state.lang;
    if (langChanged) { this.state.lang = st.lang; storeSet('dl-next-lang', st.lang); }
    const modelChanged = !samePlanets(st.planets, this.state.planets)
      || parToLink(st.par) !== parToLink(this.state.par)
      || !!st.asym !== !!this.state.asym;
    this.state.planets = st.planets;
    this.state.par = st.par;
    this.state.asym = !!st.asym;
    if (modelChanged) e.setModel({ planets: st.planets, par: st.par, asym: st.asym ? 1 : 0 });
    this.restClock = false;
    e.setClock({ t: st.time.t, speed: st.time.speed, run: false });
    this.state.time = { t: e.clock.t, speed: e.clock.speed };
    if (this.armRest) this.armRest();
    if (!!st.waves !== !!this.state.waves) e.setWaves(st.waves, true);
    this.state.waves = !!st.waves;
    this.state.place = st.place;
    this.state.look = st.look;
    this.state.co = st.co;
    this.state.beam = !!st.beam;
    this.state.faceOp = st.faceOp;
    this.state.op = st.op;
    this.state.col = st.col;
    this.state.wb = st.wb;
    this.state.nstars = st.nstars;
    this.state.show = st.show;
    e.r.opt.faceA = st.faceOp;
    e.r.opt.beam = this.state.beam;
    e.setCo(st.co);
    this.applyTune();
    this.applyShow();
    e.setLook(st.look, { instant: this.reduce });
    const diskK = (st.par.rOut ?? Model.R_OUT_SPEC.def) / Model.R_OUT_SPEC.def;
    const view = st.view || placeView(p || placeById('whole'), e.aspect, this.planetAt(-1, st.planets), st.waves, diskK);
    this.state.follow = st.view ? st.follow : !!(p && p.view.p);
    e.follow = this.state.follow ? st.planets.findIndex((x) => x[1]) : -1;
    e.setView(view);
    const cutAz = st.cut.kind ? (st.cut.az ?? e.eyeAz(view)) : null;
    e.setCut(st.cut.kind, st.cut.q, cutAz);
    this.state.cut = { kind: st.cut.kind || null, q: st.cut.q, az: e.r.cut.az };
    if (p) this.ui.showCaption(p.id, false);
    else this.ui.hideCaption();
    if (langChanged) this.ui.text();
    else {
      this.ui.placeTitle();
      this.ui.updateKey(FACE_MAPS);
      if (this.ui.open) this.ui.fill(this.ui.open);
    }
    this.ui.modelShown();
    this.ui.faceShown();
    this.ui.clockShown();
    this.ui.updateLabels(true);
    this.ui.updateRail();
  },

  // the picture at its finished quality, as a PNG, with its own lettering (the names, the key, a scale bar: lettering.js; larger, for
  // a slide, with `large`) and the site's mark unless it is hidden (a running clock is stopped for it, and runs on after)
  async picture({ large = false } = {}) {
    if (this.engine.lost) return null;   // (the GPU reset: no picture until it is drawn again)
    const mark = markShown() ? await markPicture() : null;
    return new Promise((done) => {
      const e = this.engine, ran = e.clock.run;
      if (ran) this.setClock({ run: false });
      const grab = () => {
        e.r.present(e.camera());
        const img = e.pixels(), c = document.createElement('canvas'), g = c.getContext('2d'), lc = e.lines && e.lines.canvas;
        c.width = img.width; c.height = img.height;
        g.putImageData(img, 0, 0);
        if (lc && lc.width && e.lines.amp > 0) g.drawImage(lc, 0, 0, c.width, c.height);   // (the field lines over it)
        const { w: cw, h: ch } = e.size.css;
        this.lastLetter = letter(c, this.ui, { k: c.width / cw, s: large ? bigLettering(cw, ch) : 1, mark });
        c.toBlob(done, 'image/png');
        if (ran) this.setClock({ run: true });
      };
      // (when the picture is still and nothing that would change it is on its way from the worker: engine.js awaited)
      const ready = () => !e.moving && e.r.n >= 1 && !e.raf && !e.awaited();
      if (ready()) grab();
      else { const off = e.on((kind) => { if (kind === 'still' && ready()) { off(); grab(); } }); }
    });
  }
};

// The way back to the site (the header's mark and name), as the first Disk Lab's (its app.js, "the way home"): when the page before
// this one in the tab is the site's home page, the link goes back to it rather than loading it anew, so that the home page comes back
// as it was left; elsewhere, or with a key held (a new tab), an ordinary link. (This page only replaces its address, main.js writeHash.)
function siteLink() {
  document.getElementById('siteLink').addEventListener('click', (ev) => {
    const nav = window.navigation;
    if (!nav || !nav.currentEntry || ev.button || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
    const prev = nav.entries()[nav.currentEntry.index - 1], u = prev && prev.url ? new URL(prev.url) : null;
    if (u && u.origin === location.origin && u.pathname === '/') { ev.preventDefault(); nav.back(); }
  });
}

async function start() {
  const root = document.getElementById('app');
  const canvas = document.getElementById('stage');
  document.getElementById('mark').hidden = !markShown();
  siteLink();
  // the link's look, or its place's when it names none (one not drawn yet: the model), the first the engine bakes (with the gas
  // line's components as the link shows them); an observed look has no cut
  const p = placeById(app.state.place);
  if (p && p.look && !new URLSearchParams(location.hash.replace(/^#/, '')).has('look')) app.state.look = p.look;
  if (!LOOKS[app.state.look]) app.state.look = 'model';
  // (a link that names a place and no view has the place's view, so the planets the place sets: planets.js placePlanets)
  if (p && !app.state.view) app.state.planets = placePlanets(p, app.state.planets) || app.state.planets;
  const s = app.state.show;
  // (where the browser cannot draw the live model, or with ?still=1, the stills: stills.js)
  const why = new URLSearchParams(location.search).get('still') === '1' ? 'forced' : glWhy();
  if (why) { showStills(app, why); window.__app = app; return; }
  // (on a plain visit, the opening, which plays while the engine starts under it: opening.js)
  if (openingWanted()) app.opening = startOpening(app);
  try {
    app.engine = new Engine(canvas, { quality: app.state.quality, lines: document.getElementById('lines') });
    // (and the link's display settings, so that the first picture is drawn with them: engine.js init)
    await app.engine.init({ look: app.state.look, comp: { gas: !!s.gas, wind: !!s.wind, env: !!s.env }, model: { planets: app.state.planets, par: app.state.par, asym: app.state.asym ? 1 : 0 }, tune: app.tuneNow() });
  } catch (err) {
    console.error(err);
    if (app.opening) app.opening.stop();
    showStills(app, 'failed', String(err && err.message || err).slice(0, 160));
    window.__app = app;
    return;
  }
  const e = app.engine;
  app.reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  e.setCo(app.state.co);
  if (app.state.look !== 'model') app.state.cut = { kind: null, q: app.state.cut ? app.state.cut.q : 'T', az: null };
  e.r.opt.faceA = app.state.faceOp;
  // (the link's telescope beam: the picture drawn again with it, for the first may already be shown without)
  if (app.state.beam) { e.r.opt.beam = true; e.changed(); }
  e.setClock({ t: app.state.time.t, speed: app.state.time.speed, run: false });
  if (app.state.waves) e.setWaves(true, true);
  app.control = new ViewControl(canvas, e, {
    // (the visitor's own move stops what plays: a move, the scenes in turn)
    onUser: () => { app.talk.userMoved(); app.clearPlace(); app.writeHash(); },
    // (and the link once a flight ends: written as a place's flight starts, it held a view on the way, 400 ms in)
    onFlight: (on) => { if (!on) app.writeHash(); }
  });
  app.talk = new Talk(app);
  app.ui = new UI(app);
  // the first view: the link's, or its place's, or the whole disk (the place's field lines unless the link hides them)
  if (p && !app.state.view) app.state.show.field = !!p.field && app.state.show.field;
  app.applyShow();
  if (app.state.view) e.setView(app.state.view);
  else e.setView(placeView(p || placeById('whole'), e.aspect, app.planetAt(), app.state.waves, app.diskK()));
  e.follow = (app.state.view ? app.state.follow : !!(p && p.view.p)) ? app.state.planets.findIndex((q) => q[1]) : -1;
  if (p) app.ui.showCaption(p.id);
  // (the cut faces as the link says, or the eye of the first view: the link's, or the place's)
  if (app.state.cut && app.state.cut.kind) app.setCut(app.state.cut.kind, app.state.cut.q, app.state.cut.az);
  else if (p && p.cut && !app.state.view) app.setCut(p.cut.kind, p.cut.q);
  app.ui.placeTitle();
  // (the first visit's introduction; or, while the opening plays, the engine given to it, which flies here at its end and then shows
  // the introduction)
  if (app.opening) app.opening.engineIn(); else app.ui.maybeIntro();
  e.on((kind) => {
    if (kind === 'model') app.ui.modelShown(true);
    else if (kind === 'lost' || kind === 'restored' || kind === 'failed') app.ui.lostShown(kind);
    else app.ui.onFrame(kind === 'still');
  });
  window.addEventListener('resize', () => { e.fit(); app.ui.layoutRail(); });
  // (a window moved to a screen of another pixel density: resize may not fire when the CSS box stays the same)
  let dprMql = null;
  const onDpr = () => {
    watchDpr();
    e.fit();
    app.ui.layoutRail();
    if (app.opening && app.opening.player) app.opening.player.size();
  };
  const watchDpr = () => {
    if (dprMql) dprMql.removeEventListener('change', onDpr);
    dprMql = matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
    dprMql.addEventListener('change', onDpr);
  };
  watchDpr();
  // Hidden tab and idle rest (notes/gpu-lessons.md): no drawing or timing while hidden; after 60 s without input (30 s on a phone,
  // 15 s while unfocused) a running clock stops so the still picture finishes and the GPU rests at 0 fps, resuming on real input
  // (never sensor events; suspended during a tour, talk, opening or video export).
  let lastInput = performance.now(), restT = 0, lastX = -1, lastY = -1;
  const restWait = () => (document.hidden || !document.hasFocus() ? 15000 : (e.coarse || window.innerWidth <= 640 ? 30000 : 60000));
  const restExempt = () => !!(app.talk.playing || app.talk.presenting || app.ui.tour || videoBusy() || app.opening);
  const armRest = app.armRest = () => {
    clearTimeout(restT);
    restT = 0;
    if (!e.clock.run) return;
    if (restExempt()) { restT = setTimeout(armRest, 5000); return; }
    const left = restWait() - (performance.now() - lastInput);
    if (left <= 0) {
      app.restClock = true;
      app.setClock({ run: false }, { rest: true });
      return;
    }
    restT = setTimeout(armRest, left + 20);
  };
  const onInput = (ev) => {
    if (ev.type === 'pointermove') {
      if (ev.clientX === lastX && ev.clientY === lastY) return;
      lastX = ev.clientX; lastY = ev.clientY;
    }
    lastInput = performance.now();
    if (app.restClock) {
      const space = ev.type === 'keydown' && ev.key === ' ' && !(ev.target && ev.target.closest && ev.target.closest('input, textarea, select, dialog, button, a, summary'));
      const playBtn = ev.target && ev.target.closest && ev.target.closest('.timeRow .play');
      app.restClock = false;
      if (!space && !playBtn && !videoBusy() && !app.opening && !e.clock.run) app.setClock({ run: true });
    } else if (e.clock.run) armRest();
  };
  for (const ev of ['pointerdown', 'pointermove', 'wheel', 'keydown', 'touchstart']) {
    window.addEventListener(ev, onInput, { capture: true, passive: true });
  }
  document.addEventListener('visibilitychange', () => {
    e.setHidden(document.hidden);
    if (!document.hidden) lastInput = performance.now();
    armRest();
  });
  window.addEventListener('blur', armRest);
  window.addEventListener('focus', () => { lastInput = performance.now(); armRest(); });
  e.setHidden(document.hidden);
  // (the presenter's keys first, before the page's own: its arrows step the scenes, not the view)
  // (while a video is made the page's keys do nothing: its cover's Cancel alone is at hand, video.js)
  window.addEventListener('keydown', (ev) => { if (videoBusy() || app.talk.key(ev)) ev.stopImmediatePropagation(); }, { capture: true });
  window.addEventListener('beforeunload', (ev) => { if (videoBusy()) { ev.preventDefault(); ev.returnValue = ''; } });
  // (and the pointer hidden while it is still)
  window.addEventListener('pointermove', () => {
    if (!app.talk.presenting) return;
    root.classList.remove('still');
    clearTimeout(app.stillT);
    app.stillT = setTimeout(() => root.classList.add('still'), 2500);
  }, { passive: true });
  window.addEventListener('keydown', (ev) => {
    if (ev.target.closest && ev.target.closest('input, textarea, select, dialog')) return;
    // (Esc puts away the topmost thing: the QR code, the placing of a planet, the probe's card (the probe stays on), the panel, the tour)
    if (ev.key === 'Escape') { if (app.ui.qrOpen) app.ui.qrClose(); else if (app.ui.placing) app.ui.setPlacing(false); else if (app.ui.reading) app.ui.closeReading(); else if (app.ui.open) app.ui.toggle(null); else if (app.ui.tour) app.ui.endTour(); return; }
    // (the space bar runs or stops the clock, unless a button or link has the focus: it presses that)
    if (ev.key === ' ' && !(ev.target.closest && ev.target.closest('button, a, summary'))) { app.setClock({ run: !e.clock.run }); ev.preventDefault(); return; }
    if (app.ui.tour && (ev.key === 'ArrowRight' || ev.key === 'PageDown')) { app.ui.tourStep(1); ev.preventDefault(); return; }
    if (app.ui.tour && (ev.key === 'ArrowLeft' || ev.key === 'PageUp')) { app.ui.tourStep(-1); ev.preventDefault(); return; }
    if (/^[1-9]$/.test(ev.key) && !ev.metaKey && !ev.ctrlKey) { const P = ['whole', 'wind', 'snow', 'planet', 'mm', 'heat', 'deadzone', 'star', 'afar'][+ev.key - 1]; app.goPlace(P); return; }
    if (app.control.key(ev)) ev.preventDefault();
  });
  window.addEventListener('hashchange', () => {
    if (videoBusy()) return;   // (a video holds the page; it puts the address back as it was when it ends)
    app.applyHash(location.hash);
  });
  // (a link with scenes: they are opened, the list there before kept to be brought back, and the talk's panel shown)
  const seq = new URLSearchParams(location.hash.replace(/^#/, '')).get('seq');
  if (seq) { Promise.resolve(app.talk.fromLink(seq)).then((ok) => { if (ok) { app.ui.dismissIntro && app.ui.dismissIntro(); app.ui.toggle('talk'); } }); app.writeHash(true); }
  root.dataset.state = 'ready';
  window.__app = app;   // for the development pages
}

start();
