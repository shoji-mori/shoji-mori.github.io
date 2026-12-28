// How planets form, in eighteen stages of five chapters: the explanations that lectures on planet formation have in common (the owner,
// 2026-12-26: "look for the slides on planet formation out there, and let the typical explanations and understanding in them be had here
// too", and "find as many more (English) slides as you can": notes/journal.md has which), told on this disk. Each stage begins where the one before it ends (places.js). It has a view, what
// it leaves of the picture, what moves over it (engine/solids.js), a close-up (engine/closeups.js, in the magnifier), a small graph
// (plot.js) and its words (words.js story). It is told in the caption's card, as the tour is; the visitor may turn the disk meanwhile. What the visitor had set, the planets, the look, the cut and the view, is there again when it ends.

import { placeById, placeView, STAGES, stageAt } from './places.js';
import { clockOf, MOON, TIMES } from './engine/solids.js';
import * as F from './model/form.js';
import { COUNT } from './model/worlds.js';
import { samePlanets } from './state.js';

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
  const { years, s, turn } = clockOf(id, t), left = 1 - (1 - TRACE) * ss(Math.log(F.T_DISK), Math.log(3.6 * F.T_DISK), Math.log(years));
  return turn && s < 0.6 ? TRACE + (left - TRACE) * ss(0, 0.6, s) : left;
}
// The model's time (yr) that a stage has come to: from the start, or since the stage before
export function yearsAt(id, t, planets) {
  if (id === 'gas') { const m = planets[0][2] * M_J; return m >= 317 ? F.runaway() : F.runaway() * (1 - Math.pow(m / 10, -3)); }
  if (id === 'migrate') { let y = 0; const n = 24, to = planets[0][0]; for (let i = 0; i < n; i++) { const a = FROM * Math.pow(to / FROM, (i + 0.5) / n); y += F.migration(317.8, a) * Math.log(FROM / to) / n; } return y; }
  return id === 'moon' ? MOON.years(t) : clockOf(id, t).years;
}

// The numbers its words quote, from the model
export function storyNumbers(snow) {
  const way = F.descent(100, 5), cm = (R) => F.growTime(R) * Math.log(1e4);
  return { snow, ice: 2, small1: cm(1), small10: cm(10), fall: way.years, turns: way.turns, iso1: F.isolation(1), iso5: F.isolation(5), time1: F.isolated(1), time5: F.isolated(5), core: F.migration(10, 5.2), giant: F.migration(317.8, 5.2), runs: F.runaway(), slow: F.runaway(F.CORE, 1), small: F.runaway(F.CORE / 2), wind: F.headwind(5), hold: F.hold(5.2), quick: held(), many: F.HEAVY.many, edge: F.HEAVY.edge, worlds: COUNT };
}
// (when a protoplanet at 5.2 au that eats pebbles holds them off, yr)
function held() {
  let lo = 1e4, hi = 1e8;
  for (let i = 0; i < 40; i++) { const m = Math.sqrt(lo * hi); if (F.onPebbles(m) < 0.999 * F.hold(5.2)) lo = m; else hi = m; }
  return lo;
}

export class Story {
  constructor(app) { this.app = app; this.on = false; this.i = 0; this.busy = false; this.freed = new Set(); this.gas = 1; this.run = 0; }
  get stage() { return this.on ? STAGES[this.i] : null; }

  // begun at a stage (view: the one its link gives; step: the browser's Back returns to what was before; quiet: a scene's, without the
  // words and the flight)
  start(id = STAGES[0].id, { view = null, step = true, quiet = false, fly = true } = {}) {
    const { app } = this, i = Math.max(0, stageAt(id));
    if (!this.on) {
      if (step) app.stepAway();
      const st = app.state;
      // (from a link: the whole disk, for no view was left)
      this.was = { planets: st.planets.map((p) => [...p]), look: st.look, cut: { ...st.cut }, place: step ? st.place : 'whole', view: step ? { ...app.engine.view } : null, follow: step ? app.engine.follow : -1 };
      this.freed.clear();
    }
    this.on = true;
    app.ui.stopPicking();
    app.ui.tour = quiet ? null : { i, story: true };
    this.go(i, { view, quiet, fly });
    clearInterval(this.timer);
    this.timer = setInterval(() => this.tick(), 100);
  }
  // a step on or back; past the last the story ends
  step(k) {
    const i = this.i + k;
    if (i >= STAGES.length) { this.app.ui.endTour(); return; }
    if (i >= 0) this.go(i);
  }
  // (fly: false where the eye is moved by what calls it, a scene; or how it flies, view.js flightPath: film.js)
  go(i, { view = null, quiet = !this.app.ui.tour, fly = true } = {}) {
    const { app } = this, { engine: e, ui } = app, s = STAGES[i];
    this.busy = true;
    this.i = i; this.gas = 1;
    if (ui.tour) ui.tour.i = i;
    app.state.place = null; app.state.stage = s.id;
    ui.placeTitle();
    if (app.state.look !== 'model') app.setLook('model');
    this.toPlanets((app.reduce && planetsAt(s.id, TIMES[s.id].still)) || s.planets || []);
    e.follow = s.view.p ? app.state.planets.findIndex((p) => p[1]) : -1;
    const to = view || placeView(s, e.aspect, app.planetAt());
    app.setCut(s.cut ? s.cut.kind : null, s.cut ? s.cut.q : 'T', s.cut ? e.cutAz(s.cut.kind, to) : null, true);
    e.setSolids(s.id, { names: app.words.opening, words: app.words.story.marks, from: s.planets ? s.planets[0][0] : 0 });
    app.applyShow(); app.applyTune();
    app.lens?.show(s.id);
    if (quiet) { ui.hideCaption(); ui.showTold(); } else ui.showStage();
    ui.updateKey(app.faceMaps);
    if (fly) { if (view) { app.control.stop(); e.setView(view); } else app.control.fly(to, app.reduce ? { duration: 1 } : fly === true ? {} : fly); }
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
    if (!s) return;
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
  // the switches of the show panel: its own, but for those that the visitor has pressed meanwhile
  shown(show) { return this.on ? { ...show, ...Object.fromEntries(HIDE.filter((k) => !this.freed.has(k)).map((k) => [k, !!this.stage.keep?.includes(k)])) } : show; }

  // its end. restore: what the visitor had before is set again (not where another place, a scene or a link sets its own)
  end({ restore = true } = {}) {
    if (!this.on) return;
    this.app.film?.stop();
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
    if (restore) {
      if (s.cut && st.cut.kind === s.cut.kind && st.cut.q === s.cut.q) app.setCut(null, this.was.cut.q);
      if (this.was.look !== st.look && st.look === 'model') app.setLook(this.was.look);
      if (this.was.cut.kind && !st.cut.kind) app.setCut(this.was.cut.kind, this.was.cut.q, this.was.cut.az);
      st.place = this.was.place; app.ui.placeTitle();
      app.engine.follow = this.was.follow;
      app.control.fly(this.was.view || placeView(placeById('whole'), app.engine.aspect, app.planetAt(), false, app.diskK()), app.reduce ? { duration: 1 } : {});
    }
    app.applyShow(); app.applyTune();
    app.ui.updateKey(app.faceMaps);
    this.busy = false;
    app.writeHash();
  }
  // (another place, look, scene or move is asked for)
  leave() { if (this.on && !this.busy) this.end({ restore: false }); }
}
