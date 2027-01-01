// How planets form, in eighteen stages of five chapters: the explanations that lectures on planet formation have in common (the owner,
// 2026-12-26: "look for the slides on planet formation out there, and let the typical explanations and understanding in them be had here
// too", and "find as many more (English) slides as you can": notes/journal.md has which), told on this disk. Each stage begins where the one before it ends (places.js). It has a view, what
// it leaves of the picture, what moves over it (engine/solids.js), a close-up (engine/closeups.js, in the magnifier), a small graph
// (plot.js) and its words (words.js story). It is told in the caption's card, as the tour is; the visitor may turn the disk meanwhile. What the visitor had set, the planets, the look, the cut and the view, is there again when it ends.

import { placeById, placeView, STAGES, stageAt, TRACKS, trackOf } from './places.js';
import { clockOf, MOON, TIMES } from './engine/solids.js';
import * as F from './model/form.js';
import { COUNT } from './model/worlds.js';
import { alphaFor, AT, dustUpTo, gasAt, heldFrom, inTime, leastXe, lost } from './model/mhd.js';
import { raysBeyond } from './model/ionize.js';
import { M, Omega, planets as modelPlanets } from './model/disk.js';
import { samePlanets } from './state.js';
import { parToLink } from './params.js';

const M_J = 317.83, ss = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };

const HIDE = ['field', 'jet', 'wind', 'env'];   // (none of them has a part in it, but where a stage keeps it: places.js)
const TRACE = 0.015;
const FROM = 5.2, TO = 1.5;   // (au: where the migrating planet sets out, the giant of two stages before, and where it is left)

// The planets of a stage at its time t, for those that change them: the gas giant's mass, the migrating one's orbit
export function planetsAt(id, t) {
  const { u } = clockOf(id, t);
  if (id === 'gas') return [[5.2, 1, u >= 1 ? 1 : +(10 / M_J * Math.pow(M_J / 10, u)).toPrecision(3)]];
  if (id === 'migrate') return [[+(FROM * Math.pow(TO / FROM, u * u * (3 - 2 * u))).toPrecision(3), 1, 1]];
  return null;
}
// How much of the gas is left: it goes in the stage of its lifetime, but for a trace. The stages before it
// have all of it, for they happen while it is there; those after it have none (places.js see)
export function gasLeft(id, t) {
  if (id !== 'life') return 1;
  // (thinner and thinner to a third, till a hole opens in it that grows outward, form.js holeAt: what it has not reached goes last)
  const { years, s, turn } = clockOf(id, t), y = Math.log(years), [h0, h1] = F.HOLE.map(Math.log), left = Math.max(TRACE, 1 - 0.65 * ss(Math.log(F.T_DISK), h0, y) - 0.35 * ss(0.4 * h0 + 0.6 * h1, h1, y));
  return turn && s < 0.6 ? TRACE + (left - TRACE) * ss(0, 0.6, s) : left;
}
// The model's time (yr) that a stage has come to: from the start, or since the stage before
export function yearsAt(id, t, planets) {
  if (id === 'gas') { const m = planets[0][2] * M_J; return m >= 317 ? F.runaway() : F.runaway() * (1 - Math.pow(m / 10, -3)); }
  if (id === 'migrate') { let y = 0; const n = 24, to = planets[0][0]; for (let i = 0; i < n; i++) { const a = FROM * Math.pow(to / FROM, (i + 0.5) / n); y += F.migration(317.8, a) * Math.log(FROM / to) / n; } return y; }
  return id === 'moon' ? MOON.years(t) : clockOf(id, t).years;
}

// The words of one of the two parts of Learn: those that both have, and over them the part's own (words.js story, story.disk)
export const wordsOf = (w, track) => (track === 'disk' ? { ...w, ...w.disk } : w);

// The numbers that the words of the disk's physics quote (wordsphys.js), from the model: where a stage looks, and the Hall parameters of an electron and an ion
// there; how many electrons there are to 10^14 molecules at 5 au, and how many times fewer than where the Elsasser number of Ohm's dissipation is 1; how well the gas and the field are held together there, and from which height on they are; up to which height the dust takes the most of the charges; how long turbulence takes
// from 10 au, and the alpha with which it alone takes in 1e-8 and 1e-7 solar masses a year there; and from where on (au) the cosmic rays ionize the midplane the most, whole
// where it is within 0.2 of a whole number. Of the disk as it is, with its planets: a Jupiter at 10 au takes a fifth of the gas over the midplane at 5 au, and the cosmic rays
// leave 10 electrons there where the disk without planets, which the stage shows, has 8 (kept by the parameters alone, the words quoted the page's disk in the stage's)
let physics = null;
function physicsNumbers() {
  if (physics?.key === M.parGen && physics.planets === modelPlanets) return physics.n;
  const two = (x) => +x.toPrecision(x < 0.1 ? 1 : 2), au = (x) => (Math.abs(x - Math.round(x)) <= 0.2 ? Math.round(x) : +x.toFixed(1)), at = Object.fromEntries(['ohm', 'hall', 'ambi'].map((id) => { const g = gasAt(...AT[id]); return [id, [AT[id][0], two(g.e), two(g.i)]]; })), g = gasAt(...AT.tied), { xe } = g;
  const n = { lost: Math.round(100 * lost(10, 1)), quickIn: inTime(10, 1e-2), midIn: inTime(10, 1e-3), slowIn: inTime(10, 1e-4), need8: +alphaFor(10, 1e-8).toPrecision(2), need7: +alphaFor(10, 1e-7).toPrecision(2), crOut: au(raysBeyond()), few: +(xe * 1e14).toPrecision(1), short: +(leastXe(AT.tied[0], g.rho, g.T, g.B) / xe).toPrecision(1), firm: +g.hold.toPrecision(1), held: heldFrom(AT.tied[0])?.toFixed(1) ?? null, dusty: dustUpTo(AT.ions[0]).toFixed(1), at };
  physics = { key: M.parGen, planets: modelPlanets, n };
  return n;
}
// The numbers its words quote, from the model
export function storyNumbers(snow) {
  const way = F.descent(F.BOULDER, 5), cm = (R) => F.growTime(R) * Math.log(1e4);
  return { ...physicsNumbers(), snow, ice: 2, small1: cm(1), small10: cm(10), fall: way.years, near: +(F.NEAR * M.MODEL.R_IN).toPrecision(2), inner: M.MODEL.R_IN, turns: way.turns, iso1: F.isolation(1), iso5: F.isolation(5), time1: F.isolated(1), time5: F.isolated(5), core: F.arrival(10, 5.2), giant: F.arrival(317.8, 5.2), runs: F.runaway(), slow: F.runaway(F.CORE, 1), small: F.runaway(F.CORE / 2), wind: F.headwind(5), hold: F.hold(5.2), seed: F.seeded(), quick: F.heldAt() - F.seeded(), many: F.HEAVY.many, edge: F.HEAVY.edge, worlds: COUNT };
}

export class Story {
  // (track: which of the two parts of Learn is told, or was told last, places.js TRACKS)
  constructor(app) { this.app = app; this.track = 'planets'; this.on = this.closed = false; this.i = 0; this.busy = false; this.freed = new Set(); this.gas = 1; this.run = 0; }
  get list() { return TRACKS[this.track]; }
  get stage() { return this.on ? this.list[this.i] : null; }
  get w() { return wordsOf(this.app.words.story, this.track); }
  // whether the model has other values than those that the words are about
  get own() { return !!(parToLink(this.app.state.par) || this.app.state.asym); }

  // begun at a stage (view: the one its link gives; step: the browser's Back returns to what was before; quiet: a scene's, without the
  // words and the flight)
  start(id = STAGES[0].id, { view = null, step = true, quiet = false, fly = true, was = null } = {}) {
    const { app } = this, i = Math.max(0, stageAt(id));
    this.track = trackOf(id) || 'planets';
    app.course?.hide();
    if (!this.on) {
      if (step) app.stepAway();
      const st = app.state;
      // (from a link: the whole disk, for no view was left)
      this.was = was || { planets: st.planets.map((p) => [...p]), look: st.look, cut: { ...st.cut }, place: step ? st.place : 'whole', view: step ? { ...app.engine.view } : null, follow: step ? app.engine.follow : -1 };
      // (told on the model as it is by default, for its words are about that one; the visitor's own values are set again at its end. A link's own values stay, and the card says so: own)
      this.was.par = this.was.asym = null;
      if (step && (parToLink(st.par) || st.asym)) { this.was.par = { ...st.par }; this.was.asym = st.asym; app.setParams({}, false); }
      this.freed.clear();
    }
    const first = !this.on && !was;
    this.on = true;
    app.ui.stopPicking();
    app.ui.tour = quiet ? null : { i, story: true };
    this.go(i, { view, quiet, fly, first });
    clearInterval(this.timer);
    this.timer = setInterval(() => this.tick(), 100);
  }
  // a step on or back; past the last comes its close, and past that the end
  step(k) {
    const n = this.list.length, i = this.closed ? (k > 0 ? n + 1 : n - 1) : this.i + k;
    if (i === n) this.close(); else if (i > n) this.app.ui.endTour(); else if (i >= 0) this.go(i);
  }
  // Its close (the owner, 2026-12-29: "make the way it ends better"; a film played through had stopped on the last stage's card): the eye goes back
  // from the last star until that is one of many (solids.js end), and the chapters are there once more (ui.js showClose). From there it is
  // begun again, or the page is as it was before
  close() {
    const { app } = this, { engine: e, ui } = app, { control: c } = app, now = c.flight ? c.along(c.flight, 1) : e.view;
    if (!this.on || this.closed) return;
    this.closed = true;
    app.film?.stop({ card: false });
    e.follow = -1;
    // (that of the disk's physics: the disk whole again, with its wind, its jet and its field lines)
    const disk = this.track === 'disk', to = { ...now, tx: 0, ty: 0, tz: 0, d: disk ? 130 : 700 };
    if (disk) { app.setCut(null, app.state.cut.q, null, true); e.setSolids(null); app.applyShow(); ui.updateKey(app.faceMaps); }
    else e.setSolids('end', { names: app.words.opening, words: this.w.marks, from: 0, d: to.d, az: to.az, come: 1600 });
    app.lens?.show(null);
    ui.showClose();
    if (!app.reduce) e.glide = { turn: 2, push: 0 };
    c.fly(to, { duration: app.reduce ? 1 : 5600 });
    app.writeHash();
  }
  // (another stage is told, or none)
  reopen() { if (this.closed) { this.closed = false; if (this.track === 'disk') this.app.applyShow(); this.app.ui.hideClose(); if (!this.app.film?.on) this.app.engine.glide = null; } }
  // Where the eye goes for a stage: as near as it asks, to what it is about; but from the side and the height that the eye has by now, or is on
  // its way to (the owner, 2026-12-28: "the angle is to be handed on from scene to scene"): it is one disk that is looked at all the while
  viewOf(s) {
    const { engine: e, control: c } = this.app, to = placeView(s, e.aspect, this.app.planetAt()), now = c.flight ? c.along(c.flight, 1) : e.view;
    return { ...to, az: now.az, el: now.el, roll: now.roll || 0 };
  }
  // how long it is on its way there (ms), while one stage gives way to the next: slow enough to be followed
  wayOf(to) { const v = this.app.engine.view; return Math.min(3000, Math.max(1500, 900 + 480 * Math.abs(Math.log(to.d / v.d)))); }
  // (a planet goes on from where the stage before had it: the clock is put on to when it stands there, under the picture that is let go)
  planetOn() {
    const { app } = this, e = app.engine, at = e.solids.left?.jupiter, i = app.state.planets.findIndex((p) => p[1]);
    if (at == null || i < 0) return;
    const { x, y } = app.planetAt(i), d = at - Math.atan2(y, x), on = d - 2 * Math.PI * Math.floor(d / (2 * Math.PI));
    if (Math.min(on, 2 * Math.PI - on) > 0.05) e.setClock({ t: e.clock.t + on / Omega(app.state.planets[i][0]) });
  }
  // (fly: false where the eye is moved by what calls it, a scene; or how it flies, view.js flightPath: film.js. first: none is told yet)
  go(i, { view = null, quiet = !this.app.ui.tour, fly = true, first = false } = {}) {
    const { app } = this, { engine: e, ui } = app, s = this.list[i];
    this.busy = true; this.reopen();
    e.keepShown?.('stage');
    this.i = i; this.gas = 1;
    if (ui.tour) ui.tour.i = i;
    app.state.place = null; app.state.stage = s.id;
    ui.placeTitle();
    if (app.state.look !== 'model') app.setLook('model');
    this.toPlanets((app.reduce && planetsAt(s.id, TIMES[s.id].still)) || s.planets || []);
    this.planetOn();
    e.follow = s.view.p ? app.state.planets.findIndex((p) => p[1]) : -1;
    const to = view || (first ? placeView(s, e.aspect, app.planetAt()) : this.viewOf(s)), pace = fly?.pace || 1, way = this.wayOf(to);
    e.keepShown?.('stage', way / pace);
    app.setCut(s.cut ? s.cut.kind : null, s.cut ? s.cut.q : 'T', s.cut ? e.cutAz(s.cut.kind, to) : null, true);
    e.setSolids(s.id, { names: app.words.opening, words: this.w.marks, from: s.planets ? s.planets[0][0] : 0, d: to.d, az: to.az, come: way / pace });
    app.applyShow(); app.applyTune();
    app.lens?.show(s.id);
    if (quiet) { ui.hideCaption(); ui.showTold(); } else ui.showStage();
    ui.updateKey(app.faceMaps);
    if (fly) { if (view) { app.control.stop(); e.setView(view); } else app.control.fly(to, app.reduce ? { duration: 1 } : { duration: way, ...(fly === true ? {} : fly) }); }
    this.busy = false;
    this.tick();
    app.writeHash();
  }
  // (the same stage from its beginning: those that run once)
  again() { this.go(this.i); }

  toPlanets(list) {
    this.set = list.map((p) => [...p]);
    if (!samePlanets(list, this.app.state.planets)) this.app.setPlanets(this.set);
  }
  // ten times a second: the planets and the gas that change with the stage's time, and the graph
  tick() {
    const { app } = this, s = this.stage, t = app.engine.solids.t;
    if (!s || this.closed) return;
    const list = planetsAt(s.id, t);
    // (not those that the visitor has changed)
    if (list && samePlanets(this.set, app.state.planets)) this.toPlanets(list);
    const gas = gasLeft(s.id, t);
    // (by steps that show, and to where it comes to rest)
    if (Math.abs(gas - this.gas) > 0.02 || (gas !== this.gas && gas === this.gasWas)) { this.gas = gas; app.applyTune(true); }
    this.gasWas = gas;
    app.lens?.place();
    app.ui.stageNow(t);
    if (!this.busy) app.film?.tick();
  }
  // the share seen of each part of the picture (palette.js OP_KEYS: the gas, the pebbles) while it is told
  see(op) { const s = this.stage; return s ? op.map((v, k) => (k > 1 ? v : v * s.see[k] * (k ? 1 : this.gas))) : op; }
  // whether the lines that annotate the disk are there: the snow line's ring, the star's reach on a cut. Only where the words speak of them
  get annot() { const s = this.stage; return !s || s.names.includes('snow'); }
  // how much of the cloud is left about the disk (null: as much as there is from where the eye is)
  get env() { return this.stage?.env ?? null; }
  // the switches of the show panel: its own, but for those that the visitor has pressed meanwhile
  shown(show) { return this.closed && this.track === 'disk' ? { ...show, field: true, jet: true, wind: true } : this.on ? { ...show, ...Object.fromEntries(HIDE.filter((k) => !this.freed.has(k)).map((k) => [k, !!this.stage.keep?.includes(k)])) } : show; }

  // its end. restore: what the visitor had before is set again (not where another place, a scene or a link sets its own)
  // (fly: false where the eye is moved by what calls it: course.js)
  end({ restore = true, fly = true } = {}) {
    if (!this.on) return;
    this.app.film?.stop(); this.reopen();
    const { app } = this, st = app.state, s = this.stage, own = samePlanets(this.set, st.planets);
    clearInterval(this.timer);
    this.on = false; this.busy = true; this.gas = 1;
    st.stage = null;
    app.engine.setSolids(null);
    app.lens?.show(null);
    app.engine.follow = -1;
    app.ui.placeTitle(); app.ui.showTold();
    if (app.ui.tour?.story) { app.ui.tour = null; app.ui.hideCaption(); }
    if (own) app.setPlanets(this.was.planets);
    if (this.was.par && !this.own) app.setParams(this.was.par, this.was.asym);
    if (restore) {
      if (s.cut && st.cut.kind === s.cut.kind && st.cut.q === s.cut.q) app.setCut(null, this.was.cut.q);
      if (this.was.look !== st.look && st.look === 'model') app.setLook(this.was.look);
      if (this.was.cut.kind && !st.cut.kind) app.setCut(this.was.cut.kind, this.was.cut.q, this.was.cut.az);
      st.place = this.was.place; app.ui.placeTitle();
      app.engine.follow = this.was.follow;
      if (fly) app.control.fly(this.was.view || placeView(placeById('whole'), app.engine.aspect, app.planetAt(), false, app.diskK()), app.reduce ? { duration: 1 } : {});
    }
    app.applyShow(); app.applyTune();
    app.ui.updateKey(app.faceMaps);
    this.busy = false;
    app.writeHash();
  }
  // (another place, look, scene or move is asked for)
  leave() { this.app.course?.hide(); if (this.on && !this.busy) this.end({ restore: false }); }
}
