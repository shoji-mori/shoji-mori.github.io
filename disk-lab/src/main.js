// Disk Lab next: the start. The state from the link and the device, the engine, the eye's control, the page around them.

import { Engine, LOOKS, QUALITY } from './engine/engine.js';
import { isModelLook } from './engine/looks/index.js';
import { ViewControl, D_MAX, D_NEAR } from './view.js';
import { WORDS } from './words.js';
import { PLACES, placeById, placeView, sideD } from './places.js';
import { defaults, fromHash, toHash, PLANETS_DEF, samePlanets, storeSet } from './state.js';
import { UI } from './ui.js';
import { FACE_MAPS } from './engine/face.js';
import { CO_LOOK } from './engine/looks/co.js';
import { moved, weighed, placed, removed, placePlanets, orbitMax, fmtM } from './planets.js';
import { parClean, parToLink } from './params.js';
import { colClean } from './palette.js';
import { Talk } from './talk.js';
import { glWhy, showStills } from './stills.js';
import * as Model from './model/disk.js';
import { leastElsasserZ } from './model/mhd.js';
import { markShown, markPicture } from './share.js';
import { letter, bigLettering } from './lettering.js';
import { videoBusy } from './video.js';
import { takeOldLink } from './oldscenes.js';
import { openingWanted, startOpening } from './opening.js';
import { LensView } from './lensview.js';
import { Story } from './story.js';
import { Course } from './course.js';
import { beamOf } from './engine/beam.js';
import { aroundClean, aroundToLink, hasEnvelope, frontK, frontApart } from './engine/surroundings.js';
import { Film } from './film.js';

// Only a link that names a place asks for its caption. A language or a set of
// display options still starts on the whole disk, with the picture unobstructed.
const startHash = takeOldLink() ?? location.hash;

// A place supplies defaults only where the link gave no view or explicit planets.
function pageState(st, hash) {
  fromHash(st, hash);
  const p = placeById(st.place);
  if (p && !st.view) {
    if (!new URLSearchParams(hash.replace(/^#/, '')).has('planets')) st.planets = placePlanets(p, st.planets) || st.planets;
    st.show.field = !!p.field && st.show.field;
  }
  return st;
}

const app = {
  // (a link of the first Disk Lab's, in the address's query, made this page's first: oldscenes.js)
  state: pageState(defaults(), startHash),
  faceMaps: FACE_MAPS,
  get words() { return WORDS[this.state.lang] || WORDS.en; },

  // numbers the texts quote, from the model
  // (written as the old page wrote them, approx: 1.1 au, 0.7 au; snowR and rTIR are the numbers themselves. rTI: the radius at which viscous heating alone
  // would make T_TI, the wind's reference; rHot: out to which the accretion rate keeps the inner disk hot and turbulent, and edge, where that zone ends in
  // the picture, 0.95 of it (rHotR and edgeR the numbers); zone: whether the picture has it, its edge outside the dust's; betaSat: the gas's pressure over the
  // field's in it; elsasser: { L, R }, the least of Ohm's Elsasser number of its vertical field and the radius (au) where that is, null without a zone: under 1
  // the field cannot keep that gas turbulent. heat: the radius inside which the midplane is the hottest part, or null; planets: those that are on, with what their places' words tell of them, by the conditions of
  // the names in the picture: gap, a gap at its orbit; own, by the planet's own depth; lane, with pebbles there for the millimetre look to
  // show it dark; planet: of these the one that the eye is on, else the first, or null; front: near a massive star, whether the front is drawn,
  // else null; cloud: whether the cloud, and with it the nebula, is shown; waves: whether the planets' waves are drawn stronger, which the
  // planet's place then says)
  numbers() {
    const m = Model, approx = (v) => (v >= 10 ? String(Math.round(v)) : v >= 0.1 ? v.toFixed(1) : v.toFixed(2)), hot = m.hotMidR();
    const told = (p) => p && { m: p.m, mass: fmtM(p.m), gap: m.gapOpen(p), own: m.gapOwn(p), lane: m.laneOpen(p), ring: m.ringLies(p), disk: m.diskFlat(p) }, on = m.planets.filter((p) => p.on && p.amp > 0), at = m.planets[this.engine?.follow];
    return { snow: approx(m.snowLine()), rTI: approx(m.NONIDEAL.R_TI), rOut: approx(m.MODEL.R_OUT), snowR: m.snowLine(), rTIR: m.NONIDEAL.R_TI, rOutR: m.MODEL.R_OUT,
      rHot: approx(m.NONIDEAL.R_HOT), rHotR: m.NONIDEAL.R_HOT, edge: approx(m.turbEdge()), edgeR: m.turbEdge(), zone: m.zoneDrawn(), betaSat: m.M.betaSat(), elsasser: leastElsasserZ(),
      heat: hot && approx(hot), planets: on.map(told), planet: told(on.includes(at) ? at : on[0]) ?? null,
      front: this.state.around?.kind === 'massive' ? frontApart(this.state.around, m.MODEL.R_OUT) > 0 : null, cloud: !!this.state.show?.cloud, waves: !!this.state.waves };
  },
  // the disk's radius over the old engine's 30 au: the places and the rail's mark framed for the disk follow it (places.js)
  diskK() { return Model.MODEL.R_OUT / Model.R_OUT_SPEC.def; },
  // the same of the rail's marks that stand for something of a size of its own, by their id (places.js landmarkD): the snow line, the edge of the
  // turbulent zone, a proplyd's front where it is a large one. null: there is no such mark, as where the turbulent zone would end within the dust's
  // inner rim, and for the ionized nebula, which is the cloud's gas, with the cloud switched off
  marksK() {
    const m = Model;
    return { snow: m.snowLine() / m.MARKS_DEF.snow, mri: m.zoneDrawn() ? m.turbEdge() / m.MARKS_DEF.mri : null, proplyd: frontK(this.state.around), nebula: this.state.show.cloud ? 1 : null };
  },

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
    this.ui.recaption();   // (the planet's place says that its waves are drawn stronger: words.js)
    this.ui.placeActions();
    this.writeHash();
  },
  // The wind one-sided or symmetric (the first Disk Lab's opt.asym, the field aligned with the rotation: Mori, Bai & Tomida 2025;
  // its button at the wind's place, app.js L440-441, and its option under the wind's switch, L838 and L699). Part of the model, as
  // the planets and the values are: the state at once; the picture, the field lines and the cut's face when the worker
  // has made them again (engine.js setModel). The old engine eased it over about a second; here it is a switch.
  setAsym(on) {
    this.state.asym = !!on;
    this.engine.setModel({ asym: on ? 1 : 0 });
    this.ui.modelShown();   // (and its switch among the wind's values, where the model's panel is open)
    this.ui.placeActions();
    this.writeHash();
  },
  // the model's parameters (params.js): all of them, those left out at their defaults; or one
  setParams(par, asym = this.state.asym) {
    this.state.par = parClean(par);
    this.state.asym = asym;
    this.engine.setModel({ par: this.state.par, asym: asym ? 1 : 0 });
    this.ui.modelShown();
    this.ui.placeActions();
    this.writeHash();
  },
  setParam(k, v) { this.setParams({ ...this.state.par, [k]: v }); },
  // What lies around the disk (engine/surroundings.js; the owner, 2026-12-29: "it would be fun to zoom out to the scale of the molecular
  // cloud ... and to see a proplyd"): the quiet cloud, or a massive star near the disk, with its distance and the disk's mass-loss rate.
  // Its distance and the mass loss are the picture's alone; whether the disk has an envelope is the model's (engine.js setAround).
  // (byPlace: a place that shows it has set it, and it goes with the place)
  setAround(o, { byPlace = false } = {}) {
    const next = aroundClean({ ...this.state.around, ...o });
    this.aroundBy = byPlace ? this.aroundBy ?? this.state.around.kind : null;   // (what the visitor had: through several such places)
    if (next.kind !== this.state.around.kind) this.engine.keepShown();
    this.state.around = next;
    this.applyAround();
    this.ui.aroundShown();
    this.ui.recaption();   // (the open place's words say what is drawn of the surroundings: the proplyd's front, words.js)
    this.writeHash();
  },
  // (none in a stage of "how planets form", which has its own cloud, on the main screen of Learn, and until the opening is over)
  applyAround() {
    const s = this.state.show, on = !this.story?.on && !this.course?.on && !(this.opening && !this.opening.over);
    this.engine.setAround(on ? { ...this.state.around, cloud: !!s.cloud, stream: !!s.stream } : null);
  },
  // The disk's radius as it is being set: a ring at the edge, for a moment after too; and the eye farther out where that edge would leave
  // the picture, or nearer where the disk has become small in it (else it stays, so that the disk is seen to grow and to shrink)
  edgeAt(R) {
    const e = this.engine, c = this.control, v = e.view, half = Math.tan(e.fov * Math.PI / 360);
    clearTimeout(this.edgeT);
    e.edge = { R, a: 1 };
    const fade = () => { if (!e.edge) return; e.edge.a -= 0.1; if (e.edge.a <= 0.05) e.edge = null; else this.edgeT = setTimeout(fade, 40); e.request(); };
    this.edgeT = setTimeout(fade, 2400);
    e.request();
    if (this.story?.on || this.ui.offStar()) return;
    const fit = 1.25 * R / half * Math.max(1 / e.aspect, Math.abs(Math.sin(v.el * Math.PI / 180))), d = c.zoomTo ?? v.d, to = d < fit ? fit : d > 3 * fit ? 1.8 * fit : null;
    if (to) { if (this.reduce) c.set({ d: to }); else c.zoomBy(to / d); }
  },
  // how far out the eye may go: to the whole of the cloud where that is drawn
  farthest() { return this.state.look === 'model' && !this.story?.on ? D_MAX : D_NEAR; },
  // A logarithmic slider can pass many raw ticks at the same rounded value
  // or against a neighbouring orbit. Only rebuild when a planet changes.
  movePlanet(i, a) {
    const next = moved(this.state.planets, i, a, orbitMax(this.state.par)), e = this.engine;
    if (next[i][0] !== this.state.planets[i][0]) {
      if (e.follow === i) { this.control.stop(); e.carry = true; }   // (an eye close to it goes with it: engine.js stayBy)
      this.setPlanets(next);
    }
    return next[i][0];
  },
  massPlanet(i, m) {
    const next = weighed(this.state.planets, i, m);
    if (next[i][2] !== this.state.planets[i][2]) this.setPlanets(next);
    return next[i][2];
  },
  removePlanet(i) { this.setPlanets(removed(this.state.planets, i)); this.ui.fill('model'); },
  // The actual orbit in au, including when a vacant slot is reused, or a reason for rejection.
  addPlanet(R) {
    const out = placed(this.state.planets, R, orbitMax(this.state.par));
    if (typeof out === 'string') return out;
    const slot = out.findIndex((p, i) => p[1] && !this.state.planets[i]?.[1]);
    this.setPlanets(out);
    return { slot, a: out[slot][0] };
  },

  // a place: its look, its cut, its field lines, its caption, and the flight there (pace: the presenter's); resolves when there
  // (step: the browser's Back returns to the view left here, stepAway; not between a tour's or a talk's own steps)
  goPlace(id, { pace = 1, caption = true, step = true } = {}) {
    const p = placeById(id);
    if (!p) return Promise.resolve(false);
    if (step && (this.ui.tour || this.state.place !== id)) this.stepAway();
    this.story?.leave();
    this.ui.stopPicking();
    this.state.place = id;
    this.ui.placeTitle();
    if (caption) this.ui.showCaption(id);
    else this.ui.hideCaption();
    this.placeShows(p);
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const there = this.control.fly(placeView(p, this.engine.aspect, this.planetAt(), this.state.waves, this.diskK(), this.state.around), reduce ? { duration: 1 } : { pace });
    this.writeHash();
    return there;
  },

  // what a place shows: its look, its cut, its field lines (its words and the flight aside: goPlace; the talk's move to the planet)
  placeShows(p) {
    this.story?.leave();
    if (p.look && p.look !== this.state.look) this.setLook(p.look);
    // (the planets its words need: planets.js placePlanets)
    const to = placePlanets(p, this.state.planets);
    if (to) this.setPlanets(to);
    // (the planet's place follows the planet as the clock runs, its frame turning with it; the others do not: engine.js turnStep)
    this.engine.follow = p.view && p.view.p ? this.state.planets.findIndex((q) => q[1]) : -1;
    // (the place says whether its text speaks of the field lines: they are turned on or off on arriving, as the old page did)
    if (this.state.show.field !== !!p.field) { this.state.show.field = !!p.field; this.applyShow(); }
    // (the surroundings it speaks of; those that a place before it had set go with that place)
    if (p.around === 'any') { /* (seen from wherever the disk is) */ } else if (p.around) { if (p.around !== this.state.around.kind) this.setAround({ kind: p.around }, { byPlace: true }); } else if (this.aroundBy) this.setAround({ kind: this.aroundBy });
    // (its cut faces the place's own view from the start of the flight there: the eye arrives in front of it; an eye in the gas that
    // the cut before took away leaves it first)
    this.setCut(p.cut ? p.cut.kind : null, p.cut ? p.cut.q : 'T', p.cut ? this.engine.cutAz(p.cut.kind, placeView(p, this.engine.aspect, this.planetAt(), this.state.waves, this.diskK())) : null, true);
  },

  clearPlace() {
    if (!this.state.place) return;
    this.state.place = null;
    this.ui.placeTitle();
  },

  setLang(lang) {
    this.state.lang = lang;
    storeSet('dl-next-lang', lang);
    if (this.story?.on) Object.assign(this.engine.solids.data, { names: this.words.opening, words: this.story.w.marks });   // (the planets' names in the picture)
    this.ui.text(); this.lens?.say();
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

  // (a place is its look and its cut too: another of either leaves it as a move of the view does, its title gone and the way back in
  // its card, which speaks of the look or the cut shown instead: ui.js captionWords)
  setLook(k) {
    if (!Object.hasOwn(LOOKS, k)) return;
    if (k !== 'model') this.story?.leave();   // (how planets form is told on the model)
    const was = this.state.look;
    this.state.look = k;
    if (this.state.place && placeById(this.state.place).look !== k) this.clearPlace();
    this.engine.setLook(k, { instant: this.reduce });
    // (from out in the cloud, which the observed looks do not draw, to where the whole disk is seen)
    // (and from the Solar System)
    const v = this.engine.view, far = Math.hypot(v.tx, v.ty, v.tz) > 1e5;
    if (v.d > this.farthest() || (far && k !== 'model')) this.control?.fly({ ...(far ? { tx: 0, ty: 0, tz: 0 } : {}), d: 1.6 * sideD(this.engine.aspect, this.diskK()) }, this.reduce ? { duration: 1 } : {});
    // (an observed look has no cut: it is closed where the eye is, as the old page did, as the look takes over)
    const c = this.state.cut;
    if (!isModelLook(k) && c && c.kind) this.setCut(null, c.q);
    // (what ionizes the disk lies in layers under its surface: that look opens a cut painted by it, or paints the one that is open; the
    // cut it opened goes with it)
    else if (k === 'ion' && was !== 'ion' && !(c.kind && c.q === 'ion')) { this.ionCut = c.kind ? null : c.q; this.setCut(c.kind || 'quarter', 'ion', c.kind ? c.az : null); }
    else if (k === 'model' && was === 'ion' && this.ionCut && c.kind === 'quarter' && c.q === 'ion') this.setCut(null, this.ionCut);
    if (k !== 'ion') this.ionCut = null;
    if (this.ui.open === 'look' || this.ui.open === 'show') this.ui.fill(this.ui.open);
    this.ui.updateKey(FACE_MAPS);   // (the gas line's key, or none)
    this.ui.recaption();
    this.ui.updateLabels(true);
    this.writeHash();
  },

  // the gas line's map ('chan', 'm1', 'm0') and the channel's velocity (km/s, CO_LOOK.vmax at most either way)
  setCo({ mode, v } = {}) {
    const c = this.state.co;
    if (['chan', 'm1', 'm0'].includes(mode)) c.mode = mode;
    if (v != null && Number.isFinite(v)) c.v = Math.max(-CO_LOOK.vmax, Math.min(CO_LOOK.vmax, v));
    this.engine.setCo(c);
    if (mode && this.ui.open === 'look') this.ui.fill('look');
    if (mode) this.ui.recaption();
    this.ui.updateKey(FACE_MAPS);
    this.writeHash();
  },

  // the observed looks seen through their telescopes' beams (engine/beam.js; the look panel's switch, off at first): the picture
  // drawn again, and the gas line's range found again for its maps as the beam leaves them
  // (beam: the telescope's id, engine/beam.js; true: the sharpest that the look has; false: none)
  setBeam(beam) {
    const o = this.engine.r.opt;
    if (!isModelLook(this.state.look)) this.engine.keepShown();
    this.state.beam = o.beam = beamOf(this.state.look, beam)?.id ?? (beam || false);
    o.co.hold = false;
    this.engine.changed();
    this.ui.beamShown();
    this.writeHash();
  },

  // the cut: its kind (null: none), what its face shows ('none': the cut alone) and the azimuth it faces, degrees (none given: as
  // it faces while it stays open, or toward the eye as it is opened); leaving: a flight begins with it (both: engine.js setCut)
  setCut(kind, q = 'T', az = null, leaving = false) {
    // (the cut's face shows the model: a cut chosen in an observed look brings the model look back, as the old page did)
    if (kind && !isModelLook(this.state.look)) this.setLook('model');
    this.engine.setCut(kind, q, az, { leaving });
    this.state.cut = { kind: kind || null, q, az: this.engine.cutTo.az };
    const own = this.state.place && placeById(this.state.place).cut;
    if (own && (own.kind !== kind || own.q !== q)) this.clearPlace();
    this.ui.recaption();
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
    // Remember play/pause requests during the PNG pass without keeping the
    // renderer in motion. Apply the last request when the pass is released.
    if (this.pictureClock && o.run != null) {
      this.pictureClock.run = o.run;
      o = { ...o, run: false };
    }
    e.setClock(o);
    this.state.time = { t: e.clock.t, speed: e.clock.speed };
    this.ui.clockShown();
    if (this.armRest) this.armRest();
    this.writeHash();
  },

  setShow(k, on) { this.setShows({ [k]: on }); },
  // (several at once: the gas's body and its lit surface, one switch in the show panel)
  setShows(o) {
    Object.assign(this.state.show, o);
    if (this.story?.on) for (const k of Object.keys(o)) this.story.freed.add(k);
    this.applyShow();
    if ('cloud' in o) this.ui.recaption();   // (the nebula goes with the cloud, and the proplyd's place says whether it is seen)
    this.writeHash();
  },

  // (what is shown: a stage of "how planets form" leaves out what has no part in it, story.js)
  shows() { return this.story ? this.story.shown(this.state.show) : this.state.show; },
  applyShow() {
    const s = this.shows(), o = this.engine.r.opt;
    const to = { show: [s.gas ? 1 : 0, s.skin ? 1 : 0, s.wind ? 1 : 0, s.jet ? 1 : 0], env: s.env ? this.story?.env ?? null : 0, sky: s.stars ? 1 : 0.0 };
    // (a cut's face has the field lines in its plane, with the lines' see-through: applyTune; and its own lines, annotations as the
    // labels are: the old ANN.CUT)
    const face = { flines: s.field ? this.state.op[5] : 0, annot: s.labels && (this.story?.annot ?? true) ? 1 : 0 };
    if (Object.entries(this.engine.r.cut.kind ? { ...to, ...face } : to).some(([k, v]) => String(v) !== String(o[k]))) this.engine.keepShown();
    Object.assign(o, to, face);
    const tune = this.tuneNow();
    if (o.see[0] !== tune.see[0] || o.see[1] !== tune.see[1]) this.engine.setTune(tune);
    this.applyAround();
    this.engine.showChanged();    // (the gas line's gas, wind and envelope: its look baked again)
    this.engine.lines.on = !!s.field;
    this.engine.marks.on = !!s.marks;
    const rail = document.getElementById('rail'), reveal = s.rail && rail.hidden;
    rail.hidden = !s.rail;
    if (reveal) { this.ui.layoutRail(); this.ui.updateRail(); }
    this.ui.updateKey(FACE_MAPS);   // (the jet's region in the regions' key while it is shown)
    this.engine.changed();
  },

  // The display settings (palette.js; the first Disk Lab's, its rounds 13a, 14a, 18a to 18d and 20n): a part's share seen (i its
  // place in OP_KEYS; 1 wholly seen, 0 gone), a colour of the model look ('#rrggbb', or null for the default), the wind's brightness
  // and the number of the stars behind (both times the default's). In the state and the link, and drawn at once; drag: a slider or
  // a colour on its way, the picture drawn fast as while the view moves.
  setSee(i, f, drag = false) {
    this.state.op[i] = f;
    this.applyTune(drag);
    this.writeHash();
  },
  setCol(k, hex, drag = false) {
    this.state.col = colClean({ ...this.state.col, [k]: hex });
    this.applyTune(drag);
    this.writeHash();
  },
  setWindGain(k, drag = false) { this.state.wb = k; this.applyTune(drag); this.writeHash(); },
  setStarsN(k, drag = false) { this.state.nstars = k; this.applyTune(drag); this.writeHash(); },
  // The independent switches select the separate gas and pebble tables without overwriting either opacity slider.
  tuneNow() {
    const s = this.state, see = s.op.slice();
    if (!s.show.gas && !s.show.skin) see[0] = 0;
    if (!s.show.pebbles) see[1] = 0;
    return { see: this.story ? this.story.see(see) : see, gas: s.show.gas, cols: s.col, wind: s.wb, stars: s.nstars };
  },
  applyTune(move = false) {
    const s = this.state, e = this.engine;
    e.r.opt.flines = this.shows().field ? s.op[5] : 0;   // (the field lines in the cut's plane, with the others: the old sliceFG's opacity, disk3d.js L8849)
    e.setTune(this.tuneNow(), move);
    this.ui.updateKey(FACE_MAPS);   // (the lines' entry in the cut's key, gone with them)
    this.ui.tuneShown();
  },

  // the link follows the view a moment after it stops moving
  writeHash(now = false) {
    clearTimeout(this.hashT);
    // (and the azimuth the cut faces, which turns with the eye as the clock runs: engine.js turnStep)
    if (this.engine) { this.state.time = { t: this.engine.clock.t, speed: this.engine.clock.speed }; this.state.follow = this.engine.follow >= 0; this.state.cut.az = this.engine.cutTo.az; }
    // (in a flight, the view it goes to; words: the caption that is open, for the way back, below)
    const view = () => { const c = this.control, f = c && c.flight; return f ? c.along(f, 1) : this.engine.view; };
    const write = () => { if (!this.story?.closed) history.replaceState({ words: this.ui ? this.ui.captionFor : null, course: !!this.course?.on }, '', toHash(this.state, view())); };
    if (now) write(); else this.hashT = setTimeout(write, 400);
  },

  // The names in the picture and the captions lead from place to place as links do, so the browser's Back leads back, not out of the
  // page: the view left is kept in its own entry of the history, and what follows is written in a new one. (For what is asked for by
  // name: a place, the tour as a whole, a scene, a move, the opening again. The visitor's own turns and settings stay in one entry.)
  stepAway() {
    this.writeHash(true);
    history.pushState(history.state, '', location.href);
  },

  // A link entered or stepped back to after the start: every part of the state read from defaults (those the link omits go back to
  // their defaults, the language and the quality kept unless the link names them) and applied to the engine and the page at once.
  // (back: the entry's own notes, of a view left before, stepAway: the eye flies back to it, and its words are shown if they were)
  applyHash(hash = location.hash, back = null) {
    const e = this.engine, q = new URLSearchParams(hash.replace(/^#/, '')), seq = q.get('seq');
    clearTimeout(this.hashT);
    // (a list of the first Disk Lab's is inflated as it is read: the answer may be a promise, talk.js fromLink)
    if (seq) { Promise.resolve(this.talk.fromLink(seq)).then((ok) => { if (ok) this.ui.toggle('talk'); }); this.writeHash(true); return; }
    if (this.opening) this.opening.stop();
    this.talk.stop();
    this.course.hide(); this.story.end({ restore: false });
    const st = pageState({ ...defaults(), lang: this.state.lang, quality: this.state.quality }, hash);
    const p = placeById(st.place);
    if (this.ui.tour) this.ui.endTour(false);
    this.ui.stopPicking();
    this.planetsWere = null;
    const langChanged = st.lang !== this.state.lang;
    if (langChanged) { this.state.lang = st.lang; storeSet('dl-next-lang', st.lang); }
    const modelChanged = !samePlanets(st.planets, this.state.planets)
      || parToLink(st.par) !== parToLink(this.state.par)
      || !!st.asym !== !!this.state.asym;
    this.state.planets = st.planets;
    this.state.par = st.par;
    this.state.asym = !!st.asym;
    if (modelChanged) e.setModel({ planets: st.planets, par: st.par, asym: st.asym ? 1 : 0, env: hasEnvelope(null, st.around) ? 1 : 0 });
    this.restClock = false;
    e.setClock({ t: st.time.t, speed: st.time.speed, run: false });
    this.state.time = { t: e.clock.t, speed: e.clock.speed };
    if (this.armRest) this.armRest();
    if (!!st.waves !== !!this.state.waves) e.setWaves(st.waves, true);
    this.state.waves = !!st.waves;
    this.state.place = st.place;
    this.state.look = st.look;
    this.state.co = st.co;
    this.state.beam = st.beam;
    this.state.faceOp = st.faceOp;
    this.state.op = st.op;
    this.state.col = st.col;
    this.state.wb = st.wb;
    this.state.nstars = st.nstars;
    this.state.show = st.show;
    this.state.around = st.around; this.aroundBy = null;
    e.r.opt.faceA = st.faceOp;
    e.r.opt.beam = this.state.beam;
    e.setCo(st.co);
    this.applyTune();
    this.applyShow();
    e.setLook(st.look, { instant: this.reduce });
    const diskK = (st.par.rOut ?? Model.R_OUT_SPEC.def) / Model.R_OUT_SPEC.def;
    const view = st.view || placeView(p || placeById('whole'), e.aspect, this.planetAt(-1, st.planets), st.waves, diskK, st.around);
    view.d = Math.min(view.d, this.farthest());
    this.state.follow = st.view ? st.follow : !!(p && p.view.p);
    e.follow = this.state.follow ? st.planets.findIndex((x) => x[1]) : -1;
    if (back && !this.reduce) this.control.fly(view); else e.setView(view);
    const cutAz = st.cut.kind ? (st.cut.az ?? e.cutAz(st.cut.kind, view)) : null;
    e.setCut(st.cut.kind, st.cut.q, cutAz, { leaving: !!back });
    this.state.cut = { kind: st.cut.kind || null, q: st.cut.q, az: e.cutTo.az };
    if (p && (back ? back.words === p.id : q.has('place'))) this.ui.showCaption(p.id, false);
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
    if (st.stage) this.story.start(st.stage, { view: st.view, step: false }); else if (back?.course) this.course.open({ step: false });
    this.ui.updateLabels(true);
    this.ui.updateRail();
  },

  // the picture at its finished quality, as a PNG, with its own lettering (the names, the key, a scale bar: lettering.js; larger, for
  // a slide, with `large`, or by s) and the site's mark unless it is hidden (a running clock is stopped for it, and runs on after)
  // (progress: told the share of the finished picture's frames that are in, 0 to 1, as they come: after a move of the view or with
  // the clock running the picture is some seconds from finished, 6 to 15 s where this was measured, and the page says how far it is)
  async picture({ large = false, s = null, progress = null } = {}) {
    if (this.engine.lost) return null;   // (the GPU reset: no picture until it is drawn again)
    const mark = markShown() ? await markPicture() : null;
    const e = this.engine;
    if (e.lost || this.pictureClock || videoBusy()) return null;
    const ran = e.clock.run;
    if (ran) this.setClock({ run: false });
    this.pictureClock = { run: ran };
    try {
      if (!(await e.finishedPicture(progress)) || e.lost || e.exportError()) return null;
      e.r.present(e.camera());
      const img = e.pixels(), c = document.createElement('canvas'), g = c.getContext('2d'), lc = e.lines && e.lines.canvas;
      c.width = img.width; c.height = img.height;
      g.putImageData(img, 0, 0);
      if (e.solids?.dust?.on) g.drawImage(e.solids.dust.canvas, 0, 0, c.width, c.height);
      if (lc && lc.width && e.lines.drawn) g.drawImage(lc, 0, 0, c.width, c.height);   // (the field lines over it)
      this.lens?.paint(g, c.width / e.size.css.w);
      const { w: cw, h: ch } = e.size.css;
      this.lastLetter = letter(c, this.ui, { k: c.width / cw, s: s ?? (large ? bigLettering(cw, ch) : 1), mark });
      return new Promise((done) => c.toBlob(done, 'image/png'));
    } finally {
      const { run } = this.pictureClock;
      this.pictureClock = null;
      this.ui.makeRoom();
      if (run) this.setClock({ run: true });
    }
  }
};

// The way back to the site (the header's mark and name), as the first Disk Lab's (its app.js, "the way home"): when the page before
// this one in the tab is the site's home page, the link goes back to it rather than loading it anew, so that the home page comes back
// as it was left; elsewhere, or with a key held (a new tab), an ordinary link. (This page's own views left on the way, stepAway above,
// lie between and are passed over.)
function siteLink() {
  document.getElementById('siteLink').addEventListener('click', (ev) => {
    const nav = window.navigation;
    if (!nav || !nav.currentEntry || ev.button || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
    const urlOf = (e) => (e && e.url ? new URL(e.url) : null), here = urlOf(nav.currentEntry);
    const prev = nav.entries().slice(0, nav.currentEntry.index).findLast((e) => urlOf(e)?.pathname !== here.pathname), u = urlOf(prev);
    if (u && u.origin === location.origin && u.pathname === '/') { ev.preventDefault(); nav.traverseTo(prev.key); }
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
  const s = app.state.show;
  // (where the browser cannot draw the live model, or with ?still=1, the stills: stills.js)
  const why = new URLSearchParams(location.search).get('still') === '1' ? 'forced' : glWhy();
  if (why) { showStills(app, why); window.__app = app; return; }
  // (on a plain visit, the opening, which plays while the engine starts under it: opening.js)
  if (openingWanted()) app.opening = startOpening(app);
  try {
    app.engine = new Engine(canvas, { quality: app.state.quality, lines: document.getElementById('lines') });
    // (and the link's display settings, so that the first picture is drawn with them: engine.js init)
    await app.engine.init({ look: app.state.look, comp: { gas: !!s.gas, wind: !!s.wind, env: hasEnvelope(s.env ? null : 0, app.state.around) }, model: { planets: app.state.planets, par: app.state.par, asym: app.state.asym ? 1 : 0, env: hasEnvelope(null, app.state.around) ? 1 : 0 }, tune: app.tuneNow() });
  } catch (err) {
    console.error(err);
    if (app.opening) app.opening.stop();
    showStills(app, 'failed', String(err && err.message || err).slice(0, 160));
    window.__app = app;
    return;
  }
  const e = app.engine;
  app.reduce = e.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  e.setCo(app.state.co);
  e.r.opt.faceA = app.state.faceOp;
  // (the link's telescope beam: the picture drawn again with it, for the first may already be shown without)
  if (app.state.beam) { e.r.opt.beam = app.state.beam; e.changed(); }
  e.setClock({ t: app.state.time.t, speed: app.state.time.speed, run: false });
  if (app.state.waves) e.setWaves(true, true);
  app.control = new ViewControl(canvas, e, {
    onTap: (x, y, type) => app.ui.tapAt(x, y, type),
    // (the visitor's own move stops what plays: a move, the scenes in turn)
    onUser: () => { app.talk.userMoved(); app.clearPlace(); app.writeHash(); },
    farthest: () => app.farthest(),
    // (and the link once a flight ends, where it was stopped or where it was going: until then the link has its goal, writeHash)
    onFlight: (on) => { if (!on) app.writeHash(); }
  });
  app.talk = new Talk(app);
  app.story = new Story(app); app.lens = new LensView(app); app.film = new Film(app); app.course = new Course(app);
  app.ui = new UI(app);
  // the first view: the link's, or its place's, or the whole disk (the place's field lines unless the link hides them)
  app.applyShow();
  if (app.state.view) e.setView({ ...app.state.view, d: Math.min(app.state.view.d, app.farthest()) });
  else e.setView(placeView(p || placeById('whole'), e.aspect, app.planetAt(), app.state.waves, app.diskK(), app.state.around));
  e.follow = (app.state.view ? app.state.follow : !!(p && p.view.p)) ? app.state.planets.findIndex((q) => q[1]) : -1;
  // (a link's place comes with its words; a plain visit's first view comes without: the owner, 2026-12-18, wanted no window of
  // explanation at the start. They are a press away, under Places, and come with every place gone to)
  if (p && new URLSearchParams(startHash.replace(/^#/, '')).has('place')) app.ui.showCaption(p.id);
  // (the cut faces as the link says, or the eye of the first view: the link's, or the place's)
  if (app.state.cut && app.state.cut.kind) app.setCut(app.state.cut.kind, app.state.cut.q, app.state.cut.az);
  app.ui.placeTitle();
  if (app.state.stage) app.story.start(app.state.stage, { view: app.state.view, step: false });
  // (the first view's line, ui.js maybeIntro; or, while the opening plays, the engine given to it, which flies here at its end and
  // then shows the line)
  if (app.opening) app.opening.engineIn(); else app.ui.maybeIntro();
  e.on((kind) => {
    // (the numbers that Learn's words quote are of the model now shown: its snow line goes with the planets, by which ui.js does not keep them)
    if (kind === 'model') { app.ui.told = null; app.ui.modelShown(true); app.writeHash(); }
    else if (kind === 'rendererror') {
      app.ui.modelShown();
      if (!e.lookGo && app.state.look !== e.lookId) app.setLook(e.lookId);
      app.ui.toast(app.words.model.failed, 5000);
    }
    else if (kind === 'lost' || kind === 'restored' || kind === 'failed') app.ui.lostShown(kind);
    else app.ui.onFrame(kind === 'still');
  });
  window.addEventListener('resize', () => { e.fit(); app.ui.layoutRail(); app.ui.foldKey(); app.ui.makeRoom(true); });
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
  // (while how planets form is told, whose stages move as they are read: longer; it is no reason to keep the picture from resting)
  const restWait = () => (app.story.on && !document.hidden ? (document.hasFocus() ? 300000 : 120000) : document.hidden || !document.hasFocus() ? 15000 : (e.coarse || window.innerWidth <= 640 ? 30000 : 60000));
  const restExempt = () => !!(app.film.playing || app.talk.playing || app.talk.presenting || (app.ui.tour && !app.ui.tour.story) || videoBusy() || app.opening);
  const armRest = app.armRest = () => {
    clearTimeout(restT);
    restT = 0;
    if (!e.clock.run && !e.marksRun()) return;
    if (restExempt()) { restT = setTimeout(armRest, 5000); return; }
    const left = restWait() - (performance.now() - lastInput);
    if (left <= 0) {
      e.rest(true);   // (the marks of the ionization's sources: engine.js marksStep)
      if (!e.clock.run) return;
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
    if (app.film.paused) return;   // (stopped by the visitor: it stays so while the picture is turned)
    if (e.resting) e.rest(false);
    if (app.restClock) {
      const space = ev.type === 'keydown' && ev.key === ' ' && !(ev.target && ev.target.closest && ev.target.closest('input, textarea, select, dialog, button, a, summary'));
      const playBtn = ev.target && ev.target.closest && ev.target.closest('.timeRow .play');
      app.restClock = false;
      if (!space && !playBtn && !videoBusy() && !app.opening && !e.clock.run) app.setClock({ run: true });
    } else if (e.clock.run || e.marksRun()) armRest();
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
  // (the ionization's marks began to move: by a look, a cut, a switch, or, already, the link the page was opened with)
  e.on((kind) => { if (kind === 'marks') armRest(); else if (kind === 'solids') app.lens.draw(); });
  armRest();
  window.addEventListener('focus', () => { lastInput = performance.now(); armRest(); });
  e.setHidden(document.hidden);
  // (the presenter's keys first, before the page's own: its arrows step the scenes, not the view)
  // (while a video is made the page's keys do nothing: its cover's Cancel alone is at hand, video.js)
  window.addEventListener('keydown', (ev) => { if (videoBusy() || app.talk.key(ev) || app.film.key(ev)) ev.stopImmediatePropagation(); }, { capture: true });
  window.addEventListener('beforeunload', (ev) => { if (videoBusy()) { ev.preventDefault(); ev.returnValue = ''; } });
  // (and the pointer hidden while it is still)
  window.addEventListener('pointermove', () => {
    if (!app.talk.presenting) return;
    root.classList.remove('still');
    clearTimeout(app.stillT);
    app.stillT = setTimeout(() => root.classList.add('still'), 2500);
  }, { passive: true });
  window.addEventListener('keydown', (ev) => {
    if (ev.defaultPrevented || ev.isComposing || ev.altKey || ev.ctrlKey || ev.metaKey || ev.target.closest?.('dialog')) return;
    if (ev.target.closest?.('input, textarea, select, [contenteditable]') &&
        !(ev.key === 'Escape' && ev.target.matches('input:is([type="range"], [type="checkbox"])'))) return;
    // Dismiss the frontmost layer first.
    const ui = app.ui;
    if (ev.key === 'Escape') {
      if (ui.qrOpen) ui.qrClose();
      else if (ui.open) ui.toggle(null);
      else if (ui.placing) ui.stopPicking();
      else if (app.course.on) app.course.leave();
      else if (ui.tour) ui.endTour();
      else if (ui.captionFor) ui.hideCaption();
      return;
    }
    if (ui.qrOpen) return;
    if (ev.key === '?') { document.getElementById('aboutBtn').click(); ev.preventDefault(); return; }
    // (the space bar runs or stops the clock, unless a button or link has the focus: it presses that)
    if (ev.key === ' ' && !(ev.target.closest && ev.target.closest('button, a, summary'))) { app.setClock({ run: !(app.pictureClock?.run ?? e.clock.run) }); ev.preventDefault(); return; }
    if (ui.tour && !ui.captionCovered && (ev.key === 'ArrowRight' || ev.key === 'PageDown')) { app.ui.tourStep(1); ev.preventDefault(); return; }
    if (ui.tour && !ui.captionCovered && (ev.key === 'ArrowLeft' || ev.key === 'PageUp')) { app.ui.tourStep(-1); ev.preventDefault(); return; }
    if (/^[1-9]$/.test(ev.key)) {
      const i = +ev.key - 1;
      if (app.ui.tour?.story) { app.story.go(i); return; }
      if (app.ui.tour) app.ui.tour.i = i;
      if (app.ui.open === 'places') app.ui.toggle(null);
      app.goPlace(PLACES[i].id, { step: !app.ui.tour });
      return;
    }
    if (app.control.key(ev)) ev.preventDefault();
  });
  window.addEventListener('hashchange', () => {
    if (videoBusy()) return;   // (a video holds the page; it puts the address back as it was when it ends)
    app.applyHash(location.hash, history.state);   // (a link newly opened has no notes)
  });
  // (a link with scenes: they are opened, the list there before kept to be brought back, and the talk's panel shown)
  const seq = new URLSearchParams(location.hash.replace(/^#/, '')).get('seq');
  if (seq) { Promise.resolve(app.talk.fromLink(seq)).then((ok) => { if (ok) { app.ui.dismissIntro && app.ui.dismissIntro(); app.ui.toggle('talk'); } }); app.writeHash(true); }
  root.dataset.state = 'ready';
  window.__app = app;   // for the development pages
}

start();
