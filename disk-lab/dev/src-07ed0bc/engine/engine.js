// The engine: the model on its grid, a look baked into tables, the renderer, and the loop that draws only when something changed.
//
// While the view moves, or the clock runs, frames are marched at a lower resolution that adapts to keep up with the screen, each laid
// into the picture before it carried along with what it shows (renderer.js resolve); once the view has held still for a moment the
// picture is refined at the chosen quality (sub-pixel jitter, frames averaged) and then the GPU rests.

import { makeGrid } from './grid.js';
import { MODEL_LOOK } from './looks/model.js';
import { LOOKS, isModelLook } from './looks/index.js';
import { Renderer, CUT_QS } from './renderer.js';
import { faceAlpha, faceReach, FACE_OPACITY } from './face.js';
import { LOOK_OF_MODE } from './beam.js';
import { cameraOf, FOV, turned, eyeAzOf, cutAzOf, beside } from './camera.js';
import { shiftOf } from './where.js';
import { SKY_FROM } from './world.js';
import { hasEnvelope } from './surroundings.js';
import * as Model from '../model/disk.js';
import { FieldLines, RING } from './lines.js';
import { IonMarks } from './marks.js';
import { Dust } from './dust.js';
import { SLIP, VEIL } from './processes.js';
import { LIGHTS, Solids, stirOf, stirGoes, iceOf } from './solids.js';
import { Work } from './work.js';
import { lin } from './tables.js';

export { LOOKS };   // (the looks the engine can draw: each bakes the model's fields into its tables, looks/)

const AU = 1.496e13, SIG1 = 1700;   // (cm; the gas's surface density at 1 au, g cm^-2, the unit of the model's)
const now = () => performance.now();
const ss = (a, b, x) => { const u = Math.min(Math.max((x - a) / (b - a), 0), 1); return u * u * (3 - 2 * u); };
const sameComp = (a, b) => a.gas === b.gas && a.wind === b.wind && a.env === b.env;
const modeOf = (id) => Math.max(0, LOOK_OF_MODE.indexOf(id));   // (a look's mode: beam.js)
// Whether a look's tables must keep the parts apart (looks/model.js, continuum.js: apart) for the display settings (setTune): for
// the see-through of the gas, the pebbles or the wind where the look draws them from its tables, and for the gas's and the
// pebbles' colours in the model look, which the plain tables hold mixed. (The envelope's and the jet's see-through, the other
// colours, the wind's brightness and the stars' number need no other tables; the millimetre's and the gas line's are the plain ones.)
const apartFor = (id, see, cols, gas = true) => {
  const part = see[0] < 1 || see[1] < 1;
  if (id === 'model') return !gas || part || see[2] < 1 || !!(cols && (cols.disk || cols.rock || cols.ice));
  if (id === 'optical') return part || see[2] < 1;
  return id === 'mir' && part;
};

// A change of what the picture shows is made under the picture as it was, which is then let go over so many ms: a new look, or a part
// (a cut, a switch, a map of the gas line, the model): keepShown; or from one draft of the model to the next, about as long as they
// take to come (draft); or the picture of one stage of "how planets form" to that of the next, while the eye is on its way (stage). HOLD_MS: how long it waits at most for what the change needs.
const LET_GO = { look: 500, part: 280, draft: 180, stage: 1400 }, HOLD_MS = 700, GROW_MS = 900;
const REST_MS = 150;   // the model left alone so long is made for good (rebuild), the drafts showing it until then; and the light about a massive star (aroundStep)
const SPIN = 0.004;   // the eye's slow turn with the clock, rad a second of it (the old engine's opt.spin: turnStep)
// The clock's seconds a second of the wall clock at the speed x1 where the view frames the whole disk (clockK 1): 1.2, the owner's
// choice of 2026-12-08 ("time could run about 1.2 times faster"), so that a year at 1 au, 12 s of the clock, passes in 10 s. The
// clock's reading keeps its meaning (the model's time; links' t=); the slow spin, by the clock, turns as much faster.
const CLOCK_RATE = 1.2;
const AT_MS = 450;      // the picture making room for what covers the stage (standAt)
const OVER = 2;         // the still takes the place of the picture that moved at its so many-th frame: the first has a fine weave, the second is
                        // cleaner and sharper than the picture that moved
const WAVES_MS = 900;   // the planets' waves' emphasis eased in or out over this time (setWaves)
const CPD_PX = [3, 6];  // a planet's own disk begins to be drawn at this radius in the picture (CSS px), and is wholly from the other on;
                        // a look may have its own (looks/mm.js)

// A still frame is sent to the GPU in bands of rows, each about this dear at most by the cost of its rows measured before (the GPU
// lessons' first rule, notes/gpu-lessons.md: one draw of a second or more loses the context, and a long one stalls the page), the
// cost kept in BAND_NB bands of the picture's height
export const BAND_MS = 16, BAND_NB = 64;
// The gas line's march (renderer.js opt.coMarch: see shaders.js coRay) while the picture moves, and for a still (at the highest
// quality the finer one). Against the old's full march (steps of 0.25 of the geometric step, halved up to 4 times where the line
// changes by more than 0.04 of its width, the moments' window searched in quarter steps) at the whole view, per pixel where the old's
// value is over 5 % of its 99th percentile: the still within 0.3 % at the median and 1.1 % (moment 0) and 4.9 % (the channel map)
// at the 99th percentile, its frame 11 and 5.5 times quicker than the old's; the finer within 0.1, 0.3 and 1.3 %, 7 and 2.9 times
// quicker; the moving within 1.4, 4.4 and 16 %. (The window searched in whole steps changed no value: 1.1 % against 1.05.)
const CO_MOVE = [1, 0, 0.04, 1], CO_STILL = [0.5, 0, 0.04, 1], CO_FINE = [0.25, 0, 0.04, 1];

// Quality levels: the pixels marched for a still picture (millions), and the frames averaged into it.
export const QUALITY = {
  low: { px: 0.5, spp: 12 },
  mid: { px: 1.0, spp: 18 },
  high: { px: 1.8, spp: 24 },
  max: { px: 3.2, spp: 36, coFine: true }
};

export class Engine {
  constructor(canvas, { quality = 'high', preserve = false, lines = null } = {}) {
    this.canvas = canvas;
    this.linesCanvas = lines;   // (the field lines' canvas over the picture; none: they are not drawn)
    this.quality = QUALITY[quality] ? quality : 'high';
    this.preserve = preserve;
    this.view = { az: 0.61, el: 38.63, d: 53.8, tx: 0, ty: 0, tz: 0, roll: 0 };
    this.at = [0, 0];           // where the point looked at stands in the picture (camera.js at), and its change under way
    this.glide = null;          // { turn, push }: turnStep
    this.atGo = null;           // { from, to, t0 } (standAt)
    this.listeners = new Set();
    this.moving = false;
    this.lastChange = 0;
    this.moveScale = 0.5;       // the share of the canvas's pixels (per side) marched while moving; adapts
    this.every = 16.7;          // the screen's time between two frames (ms), and the browser's time of the last (frame)
    this.frameAt = 0;
    this.raf = 0;
    this.hidden = false;
    this.coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
    this.clockTimer = 0;
    this.lastClock = 0;
    this.size = { w: 0, h: 0, css: { w: 0, h: 0 }, dpr: 1 };
    this.stats = { frames: 0, ms: 0 };
    // the automatic exposure: ln of the exposure now and of its goal; bias multiplies the goal (a look's or the visitor's)
    this.ae = { ln: 0, goal: 0, bias: 1, on: true, up: true, last: 0, t: 0, dt: 0, gpu: false };   // (up: false, never above 1, as the old
                                // ?aeup=0; gpu: kept on the GPU while the picture moves, ln and goal here waiting: exposeMove)
    // the model's clock (s: a year at 1 au is 12 s, the old engine's), stopped at the start (the owner's choice), and its speed
    this.clock = { t: 0, run: false, speed: 1, at: 0 };
    this.follow = -1;           // the planet followed, its slot in the model's list, or none (turnStep)
    this.carry = false;         // the visitor is changing its orbit (stayBy)
    this.turn = 0;              // the angle the eye has turned with it so far (rad)
    this.lookId = 'model';
    this.baked = {};            // the looks' tables, baked when first drawn and kept, so that a look chosen again is back at once
    this.baking = {};           // the looks asked of the worker and not yet back (bake)
    // the model the visitor sets (setModel) and its generations: wanted, shown, and available as a cut face
    this.want = null; this.wantGen = 0; this.builtGen = 0; this.faceGen = 0;
    this.wantAt = 0;            // (when it was last changed; rough: the one shown is a draft)
    this.rough = false;
    this.lookGo = null;         // a change of look whose tables are not here yet: { id, instant }
    this.over = null;           // the picture before a change, over the one there now: { ms, at, t0, still, cut } (keepShown)
    this.reduced = false;       // (reduced motion: a change shows at once)
    this.cutGo = null;          // a cut asked for and not shown yet: { kind, q, az, at } (setCut)
    this.cost = new Map();      // a kind of still frame's cost down the picture (bandRows): ms a pixel in BAND_NB bands, NaN unmeasured
    this.fences = [];           // the bands sent and not yet drawn, oldest first (bandReady)
  }

  // The model's fields, the first look's tables (`look`, the gas line's with its components `comp`) and the cut's face are made in
  // the worker (work.js), in turn, while the browser makes the shaders' programs (gl.js); the first picture is drawn once the fields,
  // the look and its programs are here, the face taken when it comes (until then a cut shows no face).
  // (tune: the display settings a link carries, setTune's: the first tables made as they need them, so that the first picture is theirs)
  async init({ look = 'model', comp = { gas: true, wind: true, env: true }, model = null, tune = null } = {}) {
    const t0 = now(), first = LOOKS[look] ? look : 'model';
    if (model) Model.setModel(model);
    this.want = { planets: Model.planetList(), par: Model.parChosen(), asym: Model.state.asym, env: Model.state.env };
    this.shownModel = this.want;
    this.work = new Work();
    const fields = this.work.ask({ type: 'fields', model: this.want });
    const apart = !!tune && apartFor(first, tune.see, tune.cols, tune.gas);
    const baked = this.work.ask({ type: 'bake', id: first, model: this.want, comp, apart });
    this.baking[first] = baked;
    this.grid = makeGrid();
    this.model = Model;
    this.look = { ...MODEL_LOOK };   // (the model look's numbers: the gas's true opacity, for pick)
    // (the canvas at its size before it is drawn on: later its context would wait until the GPU had done all it was sent, 0.2 s)
    this.fit();
    this.canvas.width = this.size.w; this.canvas.height = this.size.h;
    this.r = new Renderer(this.canvas, this.grid, { preserve: this.preserve });
    this.r.opt.dpr = this.size.dpr;
    this.r.opt.lstar = Model.M.lumBase;   // (the star's luminosity over its default: its glow in the observed looks, the old uLstar)
    this.lines = new FieldLines(this.linesCanvas || document.createElement('canvas'));
    this.lines.on = true; this.lines.amp = 1; this.linesKey = '';
    this.marks = new IonMarks(); this.marks.on = true;   // (the sources of ionization on their way: marksStep)
    this.solids = new Solids(); this.solids.dust = lines ? new Dust(document.getElementById('dust'), matchMedia('(pointer: coarse)').matches ? 45000 : 80000) : null;   // (the dust and what becomes of it, in the stages of "how planets form": setSolids)
    if (tune) this.tuneSet(tune);
    this.timer = this.r.gl.getExtension('EXT_disjoint_timer_query_webgl2');
    this.pending = [];
    const programs = this.r.made(this.r.begin(modeOf(first), apart, !!this.want.asym, LOOKS[first].params.own)).then(() => { this.stats.compile = now() - t0; });
    [this.F, this.baked[first]] = await Promise.all([fields, baked, programs]);
    this.baking[first] = null;
    this.lookId = first;
    this.ae.on = isModelLook(first);
    this.r.setLook(this.baked[first]);
    this.r.setStarlight(this.F);
    this.stats.init = now() - t0;
    this.stats.work = { fields: Math.round(this.F.ms), bake: Math.round(this.baked[first].ms), worker: !!this.work.w };
    this.loadFace();
    this.watchContext();
    this.fit();
    this.request();
    this.r.made(this.r.keptP);   // (so that the first change does not hold the page up for the program it is let go with)
  }

  // A lost WebGL context (the GPU reset, or the browser took it back): drawing stops and the engine says so ('lost'). When the browser
  // gives it back, the renderer is made again on the same canvas from what the engine keeps (the fields, the look's tables, the cut's
  // face, the renderer's options and cut) and the picture goes on as it was ('restored'; 'failed' where it cannot be made again).
  // (The old engine took its build down and made it anew, its static picture shown meanwhile.)
  watchContext() {
    this.canvas.addEventListener('webglcontextlost', (ev) => {
      ev.preventDefault();   // (so that the browser gives it back)
      this.lost = true;
      if (this.raf) { cancelAnimationFrame(this.raf); this.raf = 0; }
      if (this.clockTimer) { clearTimeout(this.clockTimer); this.clockTimer = 0; }
      this.fences = []; this.pending = []; this.q = null;   // (the GPU's syncs and queries were of the lost context)
      if (this.r) this.r.meterQ = this.r.exposed.asked = null;
      this.ae.gpu = false;
      this.over = null;
      if (this.r) this.r.world.end();
      this.stats.lost = (this.stats.lost || 0) + 1;
      this.emit('lost');
    });
    this.canvas.addEventListener('webglcontextrestored', () => {
      try { this.remake(); } catch (err) { console.error(err); this.emit('failed'); return; }
      this.lost = false;
      this.emit('restored');
      this.changed();
    });
  }
  remake() {
    const old = this.r, r = new Renderer(this.canvas, this.grid, { preserve: this.preserve });
    r.opt = old.opt;
    Object.assign(r.cut, old.cut);
    r.setLook(this.baked[this.lookId]);
    r.setStarlight(this.F);
    if (this.face) r.setFace(this.face);
    if (this.size.w > 0 && this.size.h > 0) r.resize(this.size.w, this.size.h, this.stillScale());
    this.r = r;
    this.timer = r.gl.getExtension('EXT_disjoint_timer_query_webgl2');
    this.linesKey = '';
  }

  // A look's tables, asked of the worker unless they are here and of the model now (and, the gas line's, of its components now) or
  // on their way. When they come back they are kept; those of the look shown are taken at once (the gas line's of other components:
  // its range kept, see coRead), and a change of look waiting for them is made (lookStep).
  // Every independent bake uses the displayed model. A new generation supersedes it.
  // (and with its parts kept apart or not as the display settings need now: apartWanted)
  fresh(id, b = this.baked[id]) { return !!b && (id !== 'co' || sameComp(b.comp, this.coComp())) && !!b.apart === this.apartWanted(id); }
  apartWanted(id) { const o = this.r ? this.r.opt : null; return !!o && apartFor(id, o.see, o.cols, o.show[0] > 0); }
  // A failed calculation is no longer pending. It must still veto an export.
  needsFace() { return !!this.r.cut.kind && !!this.faceQ(); }
  awaited() {
    return !!(this.building || this.baking[this.lookId] || (this.lookGo && this.baking[this.lookGo.id]) ||
      (this.needsFace() && !this.faceError && (!this.face || this.faceGen !== this.builtGen)) ||
      (this.wantsWorld(SKY_FROM[0]) && !this.r.world.ready && !this.r.world.failed));
  }
  exportError() {
    return this.modelError || this.lookError || this.meterError || (this.needsFace() && this.faceError);
  }
  loadFace() {
    const gen = this.builtGen;
    this.faceError = null;
    this.work.ask({ type: 'face', model: this.shownModel }).then((f) => {
      if (this.builtGen !== gen) return;
      if (this.needsFace()) this.keepShown();
      this.r.setFace(f);
      this.face = f;
      this.faceGen = gen;
      if (this.stats.work) this.stats.work.face = Math.round(f.ms);
      this.linesKey = '';
      if (this.needsFace()) this.changed();
    }).catch((err) => {
      if (this.builtGen !== gen) return;
      this.faceError = err;
      this.face = null;
      this.r.setFace(null);
      console.error(err);
      if (this.needsFace()) { this.emit('rendererror'); this.changed(); }
    });
  }
  retryExport() {
    if (this.modelError) this.rebuild();
    else if (this.needsFace() && this.faceError) this.loadFace();
    if (this.lookError) this.bake(this.lookId);
    if (this.meterError) { this.meterError = null; this.changed(); }
  }

  // The model the visitor sets: its planets, [a (au), on, m (M_J)] each (model/disk.js setPlanets), its parameters (par), the
  // one-sided wind (asym: 1 or 0, the first Disk Lab's opt.asym) and, by what lies around the disk, its envelope (env: 1 or 0, setAround). The fields, the look shown (or
  // coming) and the cut's face are made again in the worker, and the page's model changes with the picture, when they are back: the
  // names and the planets' points read the model the picture shows, never one a step ahead. Changes made meanwhile are
  // taken together, their last state made next, once they have rested; until then drafts show them (draft). The other looks are baked
  // again when they are chosen. 'model' is emitted when the picture's model changes.
  // (The old engine eased the wind's asymmetry in over about a second, its maps drawn again at each step. Here it is a value of the
  // model as the others are: the picture changes at once when the fields with it are back.)
  setModel(m) {
    if (m.planets) this.planetsGoing(m.planets);
    this.want = { ...this.want, ...m };
    this.wantGen++;
    this.wantAt = now();
    this.rebuild();
    this.draft();
  }
  // The planet's point and its own disk use the current list (planetsNow), so hide both at the next frame.
  // The gap and ring close when the worker returns the new fields.
  // The orbit can already have moved in the requested model. The free slots
  // preserved by planets.js identify the planets even across overlapping edits.
  planetsGoing(list) {
    let changed = false;
    Model.planets.forEach((p, i) => {
      const q = list[i], on = Array.isArray(q) ? q[1] : q?.on;
      if (p.amp > 0 && (!q || (on != null && !Number(on)))) { p.amp = 0; changed = true; }
    });
    if (changed && this.r) this.changed(true);
  }
  // (the march's program that the tables will need is begun as they are asked for, and made meanwhile: begun when they came, it held
  // the page up for a fifth of a second)
  askLook(id, model) {
    const apart = this.apartWanted(id);
    this.r.begin(modeOf(id), apart, !!model.asym, LOOKS[id].params.own);
    return this.work.ask({ type: 'bake', id, model, comp: this.coComp(), apart });
  }
  async rebuild() {
    if (this.building) return;
    this.building = true;
    this.modelError = null;
    let same = false;
    try {
      for (let again = false; this.builtGen !== this.wantGen || this.rough; again = true) {
        if (again && this.drafter()) for (let ms; (ms = this.wantAt + REST_MS - now()) > 0;) await new Promise((go) => setTimeout(go, ms));
        const gen = this.wantGen, model = JSON.parse(JSON.stringify(this.want)), id = this.lookId;
        const t0 = now();
        let F, b;
        try {
          [F, b] = await Promise.all([this.work.ask({ type: 'fields', model }), this.askLook(id, model)]);
          // Switches do not advance wantGen. Recheck them before installing the
          // fields and look as a pair. A new model supersedes the entire pair.
          while (gen === this.wantGen && id === this.lookId && !this.fresh(id, b)) b = await this.askLook(id, model);
        } catch (err) {
          console.error(err);
          if (gen !== this.wantGen) continue;
          this.modelError = err;
          for (const p of Model.planets) p.amp = p.on ? 1 : 0;
          break;
        }
        if (gen !== this.wantGen || id !== this.lookId) continue;
        // (in place of a draft of the same model they change the picture hardly at all: a still at once)
        same = this.rough && this.builtGen === gen;
        this.take(gen, model, id, F, b);
        this.stats.rebuild = { ms: Math.round(now() - t0), fields: Math.round(F.ms), bake: Math.round(b.ms), n: (this.stats.rebuild?.n || 0) + 1 };
        this.loadFace();
      }
    } finally {
      this.building = this.carry = false;
    }
    if (this.modelError) {
      this.changed();
      this.emit('rendererror');
      return;
    }
    // Draw the first frame at moving resolution. A listener can now start another build.
    if (this.lookGo) this.bake(this.lookGo.id);
    this.changed(!same, true);
    this.emit('model');
  }
  // the page and the picture take a model made again: its fields F and the tables b of the look id; or a draft of them (rough)
  take(gen, model, id, F, b, rough = false) {
    this.keepShown(rough ? 'draft' : 'part');
    const p = this.carry && Model.planets[this.follow];
    Model.setModel(model);
    if (p) this.stayBy(p, Model.planets[this.follow]);
    this.shownModel = model;
    this.builtGen = gen;
    this.rough = rough;
    this.r.opt.lstar = Model.M.lumBase;
    this.F = F;
    this.r.setStarlight(F);
    this.baked = { [id]: b };
    this.r.setLook(b);
    this.lookError = null;
    this.r.opt.co.hold = false;
  }

  // The planet followed is given another orbit by the visitor (carry: main.js movePlanet), p before and q now. An eye close to it goes
  // with it, all its distances in proportion to the orbit's, as its place frames a planet at any orbit (places.js placeView): it stays
  // where it is in the picture, its gap as wide. (Left where it stood, the eye lost it out of the picture.) What is in the picture is
  // only turned and scaled about the star by that, so that the pictures before lie on the new ones as they are.
  stayBy(p, q) {
    const v = this.view, t = this.clock.t;
    if (!q || !p.on || !q.on || !beside(v.d, p.a)) return;
    const [a, b] = [p, q].map((x) => Model.planetPosOf(x, t));
    this.turnBy(Math.atan2(b[1], b[0]) - Math.atan2(a[1], a[0]));
    for (const k of ['tx', 'ty', 'tz', 'd']) v[k] *= q.a / p.a;
    const cam = this.camera();
    for (const was of [this.r.kept, this.r.seen]) if (was) was.cam = cam;
  }

  // While the model is being changed, a slider dragged, the tables for good (rebuild: 0.6 s) are each time out of date before they are
  // done, and the picture would stand still until the hand does. Drafts show it meanwhile, some seven a second: the same tables from
  // fields on a coarse grid (work.js, grid.js DRAFT_DEF), made in a worker of their own, one after another, each of the model as it is
  // by then, and shown even when it has gone on since; the picture melts from each into the next. They end when the model as it is now
  // is shown, a draft or for good. Nothing else takes them for the model's tables: whatever waits for those (awaited) waits on.
  async draft() {
    const work = this.drafter();
    if (!work || this.drafting) return;
    this.drafting = true;
    try {
      while (this.building && this.builtGen !== this.wantGen) {
        const gen = this.wantGen, model = JSON.parse(JSON.stringify(this.want)), id = this.lookId, apart = this.apartWanted(id), t0 = now();
        const ask = (m) => work.ask({ ...m, model, draft: true });
        const [F, b, f] = await Promise.all([ask({ type: 'fields' }), ask({ type: 'bake', id, comp: this.coComp(), apart }),
          this.needsFace() ? ask({ type: 'face' }) : null, this.r.made(this.r.begin(modeOf(id), apart, !!model.asym, LOOKS[id].params.own))]);
        // (a later one is shown already, or another look or other parts of it)
        if (this.builtGen >= gen || id !== this.lookId || !this.fresh(id, b)) continue;
        this.take(gen, model, id, F, b, true);
        if (f) { this.r.setFace(f); this.face = f; this.faceError = null; }
        this.stats.draft = { ms: Math.round(now() - t0), n: (this.stats.draft?.n || 0) + 1 };
        this.linesKey = '';
        this.planetsGoing(this.want.planets);   // (one taken away since stays away)
        this.changed(true);
        this.emit('model');
      }
    } catch (err) {
      console.error(err);   // (the tables for good come all the same, or say what is wrong)
    } finally {
      this.drafting = false;
    }
  }
  // The drafts' worker, made when it is first needed: none where the page does the work itself (work.js), for a video's frames, or
  // behind another tab.
  drafter() {
    if (!this.work.w || this.manual || this.hidden) return null;
    this.sketch ||= new Work();
    return this.sketch.w ? this.sketch : null;
  }
  // (begun as the model's controls are shown, so that the first change is followed as quickly as the next)
  readyDrafts() {
    if (!this.sketch) this.drafter()?.ask({ type: 'fields', model: this.shownModel, draft: true }).catch((err) => console.error(err));
  }
  bake(id) {
    if (this.building || this.baking[id]) return;
    // Reverting a switch can make the displayed tables correct again without a job.
    if (id === this.lookId) this.lookError = null;
    if (this.fresh(id)) return;
    const gen = this.builtGen;
    this.baking[id] = this.askLook(id, this.shownModel).then((b) => {
      this.baking[id] = null;
      const needed = id === this.lookId || id === this.lookGo?.id;
      if (gen !== this.builtGen || !this.fresh(id, b)) { if (needed) this.bake(id); return; }
      this.baked[id] = b;
      if (id === this.lookId) { this.r.setLook(b); if (id === 'co') this.r.opt.co.hold = true; this.changed(); }
    }, (err) => {
      this.baking[id] = null;
      if (this.building || this.fresh(id) || (id !== this.lookId && id !== this.lookGo?.id)) return;
      if (gen !== this.builtGen) { this.bake(id); return; }
      console.error(err);
      if (this.lookGo?.id === id) this.lookGo = null;
      if (id === this.lookId) this.lookError = err;
      this.changed();
      this.emit('rendererror');
    }).finally(() => {
      // A superseded reply can be the last pending task even though it leaves
      // the displayed picture untouched. Give waiting exports a new still event.
      if (id === this.lookId || id === this.lookGo?.id) this.request();
    });
  }

  on(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  emit(kind) { for (const fn of this.listeners) fn(kind, this); }

  // the canvas follows its box on the page
  // (or at a size of its own, out: a video's frames)
  fit() {
    const c = this.canvas, o = this.outSize;
    const dpr = o ? o.k : Math.min(window.devicePixelRatio || 1, 2);
    const cw = o ? o.w / o.k : Math.max(1, c.clientWidth), ch = o ? o.h / o.k : Math.max(1, c.clientHeight);
    const w = o ? o.w : Math.round(cw * dpr), h = o ? o.h : Math.round(ch * dpr);
    if (w === this.size.w && h === this.size.h && dpr === this.size.dpr) return false;
    this.size = { w, h, css: { w: cw, h: ch }, dpr };
    if (this.r) this.r.opt.dpr = dpr;   // (the cut face's lines in CSS pixels)
    this.changed();
    return true;
  }

  // The picture drawn at a size of its own, apart from the canvas's box (a video's frames, video.js): w x h pixels, as a stage of
  // w/k x h/k CSS pixels (its lines, the cut face's lines and the lettering in those); null: the box's again
  out(o) {
    this.outSize = o ? { w: o.w, h: o.h, k: o.k } : null;
    this.fit();
  }

  get aspect() { return this.size.w / Math.max(this.size.h, 1); }
  // (a picture at a size of its own has the point looked at in its middle: nothing covers it)
  // (from beyond a kiloparsec or so the Galaxy's centre comes into the picture's middle: where.js shiftOf)
  camera(view = this.view) {
    if (view.d > 9e8) { const t = [view.tx || 0, view.ty || 0, view.tz || 0], s = shiftOf(view.d, t, this.r?.opt.around?.kind); view = { ...view, tx: t[0] + s[0], ty: t[1] + s[1], tz: t[2] + s[2] }; }
    return cameraOf(view, this.aspect, this.outSize ? undefined : this.at);
  }

  // Where the point looked at stands in the picture, [across, up] (camera.js at): its middle, or aside while something covers a part
  // of the stage (ui.js makeRoom). Eased over AT_MS, a new picture each frame drawn as while moving; or at once.
  standAt(to, instant = false) {
    const goal = this.atGo ? this.atGo.to : this.at;
    if (to[0] === goal[0] && to[1] === goal[1] && !(instant && this.atGo)) return;
    this.atGo = instant ? null : { from: this.at, to, t0: now() };
    if (instant) { this.at = to; this.changed(true); } else this.request();
  }
  atStep(t) {
    const { from, to, t0 } = this.atGo, u = Math.min(1, Math.max(0, (t - t0) / AT_MS)), k = u * u * (3 - 2 * u);
    this.at = u < 1 ? from.map((x, i) => x + (to[i] - x) * k) : to;
    if (u >= 1) this.atGo = null;
    this.moving = true; this.lastChange = t;
    this.r.reset();
  }

  // The cut: kind null, 'half' or 'quarter'; q, what its face shows: 'T', 'rho', 'layers', 'ion', 'mhd', or 'none' for the cut alone; az, the
  // azimuth it faces in the disk's frame (degrees; renderer.js cutPlanes): the one given (a place's, a link's, a scene's), else the
  // one it has while a cut stays open (another quantity of the same cut, or another kind of a cut turned away), else toward the eye
  // (cutAz), as a cut is opened. From then on a drag about the axis turns the disk with its cut (the owner: "in the cut's mode too,
  // let the disk, the part cut, be turned").
  // leaving: a flight begins with it. An eye that stands where the cut took the gas away then keeps the cut until it is out of that
  // gas, or its way ends: with the gas back at once it flew through the dark, half a second from the disk's temperature.
  setCut(kind, q = this.cutTo.q, az = null, { leaving = false } = {}) {
    const c = this.cutTo, d = c.kind ? (this.cutAz(c.kind) - c.az) / 360 : 0, stays = !!c.kind && (c.kind === kind || Math.abs(d - Math.round(d)) > 1e-3);
    this.cutGo = { kind: kind || null, q, az: az != null && Number.isFinite(az) ? az : kind && !stays ? this.cutAz(kind) : c.az, at: this.tnow() };
    if (this.lookGo || (leaving && this.r.cut.kind)) this.request(); else this.takeCut();
  }
  // the cut asked for: the one shown, or the one that waits
  get cutTo() { return this.cutGo || this.r.cut; }
  takeCut() {
    const c = this.r.cut, { kind, q, az } = this.cutGo;
    if (kind !== c.kind || (kind && (q !== c.q || az !== c.az))) this.keepShown();
    Object.assign(c, { kind, q, az });
    this.cutGo = null;
    if (this.needsFace() && this.faceError && !this.building) this.loadFace();
    this.changed();
  }
  // (with a look on its way, once that is there, so that the two show together; the eye in the gas or close to it: the star not seen
  // from there, or from a third lower. An observed look has no cut, and its gas hides less)
  cutStep(t) {
    const g = this.cutGo;
    if (!g || this.lookGo) return;
    const [x, y, z] = this.camera().pos;
    if (isModelLook(this.lookId) && (this.moving || t - g.at < 200) && this.r.tauAt([x, y, z / 1.5]) > 0.7) return;
    this.takeCut();
  }
  // the azimuth of the eye about the disk's axis, degrees: now, or of a view (camera.js)
  eyeAz(view = this.view) { return eyeAzOf(view); }
  // the azimuth a cut of this kind faces, opened now, or from a view (camera.js)
  cutAz(kind, view = this.view) { return cutAzOf(view, kind); }

  setView(v) {
    Object.assign(this.view, v);
    if (this.r) this.r.opt.co.hold = false;   // (a new view finds its own range for the gas line)
    this.changed(true);
  }

  // The look: 'model', 'ion' (what ionizes it), 'optical', 'mir', 'mm' or 'co', taken as soon as its tables are here (a tenth of a second the first time), the
  // picture before dissolving into it (keepShown; the old engine dipped both through the dark, its lookDip) or, with `instant`, gone at
  // once. The automatic exposure is the model look's alone (the old aeOn); an observed look has its own by the eye's distance (gain).
  setLook(id, { instant = false } = {}) {
    if (!LOOKS[id]) return false;
    const goal = this.lookGo ? this.lookGo.id : this.lookId;
    if (id === this.lookId && this.lookError) this.bake(id);
    if (id === goal) return false;
    this.bake(id);
    this.lookGo = { id, instant };
    if (instant && this.fresh(id)) this.lookStep();
    else this.request();
    return true;
  }

  applyLook(id) {
    if (id === this.lookId) return;   // (a change taken back before its tables came)
    this.lookId = id;
    this.lookError = null;
    this.r.setLook(this.baked[id]);
    this.ae.on = isModelLook(id);
    this.exposeBack();
    this.r.opt.co.hold = this.r.opt.co.none = false;
    this.changed();
  }

  // The gas line's components, as the show panel has them and, the envelope, as the disk has it (the old uComp.x, uComp.w and uCoEnv): its look
  // is baked again when they change (looks/co.js), at once if it is the one shown
  coComp() { const o = this.r ? this.r.opt : null; return { gas: !o || o.show[0] > 0, wind: !o || o.show[2] > 0, env: !o || hasEnvelope(o.env, o.around) }; }
  showChanged(move = false) {
    this.bake(this.lookId);
    if (this.lookGo) this.bake(this.lookGo.id);
    this.changed(move);
  }

  // The display settings (the page's palette.js; the first Disk Lab's opt.opac, box.diskColours, box.diskWindGain and opt.stars, its
  // rounds 13a, 14a, 18a-18d and 20n): see, the share seen of the gas, the pebbles, the wind, the envelope, the jet and the field
  // lines (1 wholly, 0 gone); cols, the model look's colours chosen ('#rrggbb' by the old keys disk, rock, ice, wind, jet, env and
  // field; none: the look's own); wind, the wind's brightness in the model look; stars, the number of the stars behind (both times
  // the defaults'). The renderer and the field lines take them at once (tuneSet). Where a look's tables must now keep the parts
  // apart, or need not any more, they are asked of the worker again and the picture follows when they are back (bake): until then it
  // is drawn from the tables it has. move: the picture drawn fast meanwhile, as for a view that moves (a slider dragged).
  setTune(t, move = false) {
    if (!move) this.keepShown();
    this.tuneSet(t);
    this.showChanged(move);
  }
  tuneSet({ see, cols, wind, stars }) {
    const o = this.r.opt, L = this.lines;
    o.see = see.slice();
    o.cols = Object.fromEntries(Object.entries(cols || {}).filter(([k]) => k !== 'field').map(([k, hex]) => [k, lin(hex)]));
    o.windK = wind; o.stars = stars;
    // (the field lines: their share seen and their colour; the pebbles' share for their sheet, lines.js)
    L.see = see[5]; L.tint = (cols && cols.field) || null; L.pebSee = see[1];
  }

  // the gas line's map ('chan', 'm1', 'm0') and the channel's velocity (km/s); the velocity dragged is drawn fast while it moves,
  // as the view is
  setCo({ mode, v } = {}) {
    const co = this.r.opt.co, m = !!mode && mode !== co.mode, dv = v != null && Number.isFinite(v) && v !== co.v;
    if (!m && !dv) return;
    if (m && this.lookId === 'co') this.keepShown();
    if (m) co.mode = mode;
    if (dv) co.v = v;
    co.hold = co.none = false;
    this.changed(dv && !m);
  }

  // The gas line's automatic range (the old coAim, found at once): the channel map's and moment 0's colours reach white at the base
  // (220 K, 730 K km/s) times k, from 1 to 250 (the samples reach 256: next to the star the old's 30 left most of moment 0 white). A view keeps the base unless more than 2 % of its picture is white there (its display
  // luminance over 0.92, the old's blown share: a value over 0.930 of the top, where inferno passes 0.92); then k is set so that 1 % is
  // (the old searched in factors of 2 until the share was between 0.3 and 2 %). The meter's samples are the values themselves, so k
  // is found from one reading, from the base whatever the range before: a view's picture does not depend on the way it was reached.
  // A change of the components alone keeps the range (hold), so that the maps with and without one are compared at one range, as the
  // old's coHold; a new view, look, map or channel lets it go. True when it changed (eased then: rangeStep; at once in a video's frame,
  // under a kept picture, where the map is another, and with less motion). While the picture moves the same rule is a shader's (expose.js).
  coRead(L) {
    const co = this.r.opt.co;
    if (L.co !== co.mode || co.mode === 'm1' || !L.length || co.hold) return false;
    const T = 0.930, n = L.length;
    let over = 0, lit = 0;
    for (let i = 0; i < n; i++) { if (L[i] > T) over++; if (L[i] > 0.05) lit++; }
    // (hardly any gas in the picture moves at the channel's velocity, on less than 3 % of it, or of the disk where that is small in it:
    // the key says so, ui.js coKey)
    co.none = co.mode === 'chan' && lit < 0.03 * n * Math.min(1, (30 * Model.reachK() / (this.view.d * Math.tan(FOV * Math.PI / 360))) ** 2);
    let goal = 1;
    if (over / n > 0.02) { const s = Float32Array.from(L).sort(); goal = Math.min(250, Math.max(1, s[Math.min(n - 1, Math.floor(0.99 * n))] / T)); }
    if (Math.abs(goal / co.goal - 1) < 0.02) return false;
    co.goal = goal;
    if (this.manual || this.over || this.reduced) co.k = goal;
    return true;
  }
  // The velocity along the line of sight (km/s, away from the eye) of the disk's gas at the point looked at, on its orbit; 0 with the
  // star there, around which gas of every such velocity turns, that of 0 across the whole disk
  gazeV(cam = this.camera()) {
    const [x, y] = cam.pos.map((p, i) => p + cam.d * cam.fwd[i]), R = Math.hypot(x, y);
    return R > 0.05 * cam.d ? 29.78 / Math.sqrt(R) * (x * cam.fwd[1] - y * cam.fwd[0]) / R : 0;
  }
  // whether the picture shown has such a range (moment 1's is the view's own: renderer.js coRange)
  ranged() { return this.lookId === 'co' && this.r.opt.co.mode !== 'm1'; }
  // whether the range may be another by now than the page knows (co.k): while the picture moves, the eye within reach of the views
  // whose range is not the base's
  rangeAway() {
    const co = this.r.opt.co;
    return this.ae.gpu && this.ranged() && !co.hold && (co.k > 1 || Math.hypot(...this.camera().pos) < (co.mode === 'm0' ? 45 : 10));
  }
  // the range on its way to its goal; false once it is there
  rangeStep(dt) {
    const co = this.r.opt.co, d = Math.log(co.goal / co.k);
    if (!d) return false;
    co.k = Math.abs(d) < 0.004 ? co.goal : co.k * Math.exp(d * Math.min(1, dt / 120));
    return true;
  }

  // An observed look's exposure, set by where the eye is and not, as the model look's, by what is in the picture: a brighter star
  // would be exposed away, and with it what changing L* shows in these looks. Its table (expo: [distance (au), exposure] from the
  // nearest on, a straight line between two in the logarithms) is for an eye that looks at the star; on an upright stage the distance
  // counts at which a wide one has the same width (as for the names, ui.js labelFade). Off the star the light where the eye looks
  // decides, as from five times that place's distance from the star. 1 in the looks without a table.
  gain(cam) {
    const T = this.r.look && this.r.look.expo;
    if (!T) return 1;
    const R = Math.hypot(...cam.pos.map((x, i) => x + cam.d * cam.fwd[i])), far = Math.hypot(cam.d * Math.min(1, cam.tanX / cam.tanY), 5 * R);
    // (A look whose light goes on to the edge of a disk larger than the default one, visible light's (reach: the disk's radius over the
    // default's, looks/continuum.js): the table is the default disk's, which fills the picture from 54 au and is small in it from
    // farther, where the table rises for the faint light about it. A disk k times as large fills the picture to k times that distance:
    // the exposure stays the one at 54 au until there, and from there on is the default's from k times nearer. With the table alone a
    // disk of 300 au, seen whole, had 7 times the default disk's exposure.)
    const k = this.r.look.reach || 1, d = Math.min(far, Math.max(54, far / k));
    const x = Math.log(Math.min(Math.max(d, T[0][0]), T[T.length - 1][0]));
    let i = 1;
    while (i < T.length - 1 && x > Math.log(T[i][0])) i++;
    const [[a, p], [b, q]] = [T[i - 1], T[i]];
    return p * Math.pow(q / p, (x - Math.log(a)) / Math.log(b / a));
  }

  // the look's change under way: made once its tables are here
  lookStep() {
    const g = this.lookGo;
    if (!g) return;
    if (!this.fresh(g.id)) { this.bake(g.id); return; }
    if (!g.instant && g.id !== this.lookId) this.keepShown('look');
    this.lookGo = null;
    this.applyLook(g.id);
  }

  // The picture as it is shown now, kept over the ones after a change (renderer.js keep), so that the eye sees what becomes of what:
  // wholly until what the change needs is here and a first picture of it is drawn, then let go (overStep). Asked for before the change
  // is made. (A second change before the first one's picture has come leaves the kept picture as it is; one after it keeps what is
  // shown then, the two in part.)
  // (one that comes while another is being let go does not hurry it: a planet's model comes from its worker in the midst of a stage's)
  keepShown(what = 'part', ms = LET_GO[what]) {
    if (!this.r?.presented || this.lost || this.reduced) return;
    const v = this.over, on = v && v.t0 === null ? v : null;
    if (on) on.ms = Math.max(on.ms, ms);
    else { const left = v ? v.ms - (this.tnow() - v.t0) : 0; this.r.keep(this.camera()); this.over = { ms: Math.max(ms, left), at: this.tnow(), t0: null, cut: { ...this.r.cut } }; }
    this.request();
  }
  // how much of it is left; and whether the picture under it is still waited for
  overStep(t) {
    const v = this.over;
    if (!v) return false;
    const u = v.t0 === null ? 0 : (t - v.t0) / v.ms;
    // (where its frames until here were drawn fast the still begins now)
    if (u >= 1) { this.over = null; this.r.letGo(); if (!this.manual && !v.still) this.r.reset(); return false; }
    this.r.over = 1 - u * u * (3 - 2 * u);
    if (v.t0 !== null) return false;
    v.still = this.quick();
    return (!this.fresh(this.lookId) || (this.needsFace() && !this.face && !this.faceError)) && t - v.at < HOLD_MS;
  }
  // whether a still's frame comes so soon that the picture after a change can be a still from the first: its cost known, four bands
  quick() {
    let ms = 0;
    for (const x of this.costOf()) { if (!(x > 0)) return false; ms += x; }
    return ms / BAND_NB * this.size.w * this.size.h * this.stillScale() ** 2 < 4 * BAND_MS;
  }

  // The planets' spiral waves exaggerated or at their physical amplitude (the old page's button 「惑星の波を強調」, its uWakeX in the disk
  // map): eased over WAVES_MS, a new picture each frame drawn as while moving; or at once
  setWaves(on, instant = false) {
    const to = on ? 1 : 0, o = this.r.opt;
    if (instant) { this.wavesGo = null; o.waves = to; this.changed(); return; }
    if (o.waves === to && !this.wavesGo) return;
    this.wavesGo = { from: o.waves || 0, to, t0: this.tnow() };
    this.request();
  }
  // (a picture begun again only when the amplitude moves: a video's frame is drawn again and again at its own time, shot, its average
  // going on)
  wavesStep(t) {
    const g = this.wavesGo, u = Math.min(1, Math.max(0, (t - g.t0) / WAVES_MS)), w = g.from + (g.to - g.from) * u * u * (3 - 2 * u);
    if (u >= 1) this.wavesGo = null;
    if (w === this.r.opt.waves) return;
    this.r.opt.waves = w;
    this.moving = true; this.lastChange = t;
    this.r.reset();
  }

  // The clock's rate for the view (the old engine's clockK and CLOCK): 1 where the view frames the whole disk (r_view = 30 au), and
  // slower zoomed in, as the orbital period at the radius in view, (r_view / 30 au)^1.5, where r_view is the point looked at (+) a
  // third of the eye's distance from it (about the view's half-height there). So every view shows the gas it frames turning as the
  // whole view shows the outer disk turning: at the snow line's place the clock runs at about 1/30, next to the star far slower.
  // (A choice for the picture: the clock's reading is the model's time.)
  clockK(v = this.view) { return Math.min(1, Math.pow(Math.hypot(Math.hypot(v.tx, v.ty, v.tz), v.d / 3) / 30, 1.5)); }

  // The eye's turn with the clock (the old engine's viewOff, L8031: its camera's azimuth plus `follow ? planetPhi(time) : spin *
  // time`), about the disk's axis with all it sees, from the clock's t0 to t1 (s): with a planet followed (its follow, its places'
  // and its links' p=1, L11808), the planet's orbit, so that the planet holds still in the picture and the disk turns about it;
  // else the slow spin, SPIN a second of the clock (its opt.spin, data-spin: 7 to 14 degrees a minute in the whole view; none with
  // reduced motion, where the clock does not run). turn: the angle turned so far, by which a flight under way turns its path and the
  // sky behind is turned back. A planet followed is let go when it is taken away (not while a model is being made again: its planets
  // may be the old ones a moment longer).
  turnStep(t0, t1) {
    const g = this.glide;   // (while the story is played through, film.js: quicker round, and slowly nearer)
    let d = SPIN * (t1 - t0) * (g ? g.turn : 1);
    if (g) this.view.d *= Math.exp(-g.push * (t1 - t0));
    if (this.follow >= 0) {
      const q = this.model.planets[this.follow];
      if (q && q.on) {
        const a = this.model.planetPosOf(q, t0), b = this.model.planetPosOf(q, t1);
        d = Math.atan2(b[1], b[0]) - Math.atan2(a[1], a[0]);
      } else if (!this.building) this.follow = -1;
      else return;
    }
    this.turnBy(d);
  }
  turnBy(d) {
    d -= 2 * Math.PI * Math.round(d / (2 * Math.PI));
    this.turn += d;
    this.r.opt.turn = this.turn;   // (the sky behind turned back by it: the stars hold still)
    Object.assign(this.view, turned(this.view, d));
    // (the cut turns with the eye here, so that its face stays where it is in the picture while the gas turns through it, as it did
    // when the cut followed the eye: only the visitor's own turn of the view shows the cut from another side)
    for (const c of [this.r.cut, this.cutGo]) if (c) c.az = turned({ az: c.az }, d).az;
  }

  // the clock: its reading t (s), whether it runs, its speed
  setClock({ t, run, speed } = {}) {
    const c = this.clock;
    if (speed != null) c.speed = speed;
    if (run != null && run !== c.run) { c.run = run; c.at = 0; }
    if (t != null) c.t = t;
    if (this.r) this.r.opt.clock = c.t;
    this.changed(false, true);
  }

  // The engine's time (ms): the wall clock's, or a video's frame's (vt, video.js: its frames drawn one by one, each at its own time
  // whatever the time it takes), on which the model's clock, a change's dissolve, the field lines' fade and the exposure move
  tnow() { return this.vt ?? now(); }

  // Whether the clock alone is moving the picture (notes/gpu-lessons.md): capped at 30 fps (20 fps on a phone) so a running clock
  // does not spin the GPU at 60-120 Hz; drags, flights, dissolves and wave eases run at the screen's full rate.
  clockOnly() { return !this.manual && (this.clock.run || this.stirs()) && !this.moving && !this.lookGo && !this.over && !this.wavesGo && !this.atGo; }

  // A hidden tab (notes/gpu-lessons.md): stop the loop and drop any timing baselines or solo measurements spanning the pause, so
  // background durations never reach adapt() or bandCost(); resume only when unfinished work remains.
  setHidden(hidden) {
    const h = !!hidden;
    if (h === this.hidden) return;
    this.hidden = h;
    this.clock.at = 0; this.ae.t = 0; this.linesT = 0; this.lastFrame = 0; this.lastClock = 0;
    if (h) {
      if (this.marksTimer) { clearTimeout(this.marksTimer); this.marksTimer = 0; }
      if (!this.manual) {
        if (this.raf) { cancelAnimationFrame(this.raf); this.raf = 0; }
        if (this.clockTimer) { clearTimeout(this.clockTimer); this.clockTimer = 0; }
      }
      for (const f of this.fences) f.solo = false;
      if (this.pending) for (const p of this.pending) { p.solo = false; p.fast = false; }
      return;
    }
    if (this.manual || !this.r || this.lost) return;
    const q = QUALITY[this.quality] || QUALITY.high;
    const linesGoal = this.lines && this.lines.on && this.lookId === 'model' ? 1 : 0;
    if (this.clock.run || this.moving || this.lookGo || this.cutGo || this.over || this.wavesGo || this.atGo || this.r.n < q.spp || this.r.meterQ || this.exposing() || (this.lines && this.lines.amp !== linesGoal)) {
      this.request();
    }
    this.marksTick();
  }

  // Something in the picture changed; `move` when it is the view (the picture is then drawn fast until it holds still). `same`: the
  // scene is the one it was, or changes little by little: the picture so far is carried on, not begun anew.
  changed(move = false, same = move) {
    if (!this.r) return;   // (not begun: init asks for the first picture once it has all that it needs)
    if (move) { this.moving = true; this.lastChange = this.tnow(); this.r.opt.co.none = false; }
    this.r.reset();
    if (!same) this.r.forget();
    if (this.clockTimer && (move || !this.clockOnly())) { clearTimeout(this.clockTimer); this.clockTimer = 0; }
    this.request();
  }

  request() {
    if (this.raf || this.lost || this.manual || this.hidden) return;
    if (this.clockOnly() && this.lastClock) {
      if (this.clockTimer) return;
      const wait = (this.coarse ? 45 : 28) - (now() - this.lastClock);
      if (wait > 1) {
        this.clockTimer = setTimeout(() => { this.clockTimer = 0; this.request(); }, wait);
        return;
      }
    } else if (this.clockTimer) {
      clearTimeout(this.clockTimer);
      this.clockTimer = 0;
    }
    this.raf = requestAnimationFrame((t) => this.frame(t));
  }

  // The finished picture's quality ('low', 'mid', 'high', 'max': QUALITY): the pixels marched at rest, the frames averaged into it
  // and, at 'max', the gas line's finer march. Moving frames still adapt on their own; at rest the picture is drawn again at once.
  setQuality(q) {
    if (!QUALITY[q] || q === this.quality) return false;
    this.quality = q;
    if (this.r && !this.lost) this.bandsDropped();
    this.changed();
    return true;
  }

  stillScale() {
    const q = QUALITY[this.quality] || QUALITY.high, px = this.size.w * this.size.h;
    return Math.min(1, Math.sqrt(q.px * 1e6 / Math.max(px, 1)));
  }

  frame(at) {
    this.raf = 0;
    // (the shortest of late between two of the browser's times for a frame: 8.3 ms on a screen of 120 a second)
    const gap = at - this.frameAt;
    this.frameAt = at;
    if (gap > 4 && gap < 50) this.every = Math.min(gap, 1.005 * this.every);
    if (!this.r || this.lost || (!this.manual && this.hidden)) return;
    this.stats.raf = (this.stats.raf || 0) + 1;   // (for the record: animation frames)
    this.fit();
    // (a video's frame, man: drawn at the video's time, always as a still, at its own scale and frames averaged: shot)
    const t = this.tnow(), man = this.manual;
    // (a draft is left as it moves, no still begun of it: the tables for good are on their way)
    if (this.moving && t - this.lastChange > 140 && !(this.rough && this.building)) { this.moving = false; if (!man) this.r.reset(); }
    // while the clock runs every frame is a new moment, drawn as while the view moves
    const c = this.clock;
    if (c.run) {
      const dt = (c.at ? Math.min((t - c.at) / 1000, 0.1) : 0) * CLOCK_RATE * c.speed * this.clockK();
      c.t += dt;
      c.at = t;
      this.r.opt.clock = c.t;
      if (dt) this.turnStep(c.t - dt, c.t);
      if (man && dt) this.r.reset();   // (a video's frame at a new moment: an average of its own)
    }
    // (a stage of how planets form whose gas itself moves: the arms of a heavy disk. Drawn as while the clock runs, till they have done)
    const stirs = this.stirs(), stir = this.lookId === 'model' ? stirOf(this.solids.stage, this.solids.t) : null;
    if ((stir?.key || '') !== (this.r.opt.stir?.key || '') || (this.stirred && !stirs)) { this.r.reset(); if (!stirs) this.r.forget(); }
    this.r.opt.stir = stir; this.stirred = stirs;
    this.lookStep();
    this.cutStep(t);
    const held = this.overStep(t);
    if (this.wavesGo) this.wavesStep(t);
    if (this.atGo && !man) this.atStep(t);
    this.lastClock = this.clockOnly() ? now() : 0;
    // (the pictures under one let go are drawn as while moving too, unless a still's frames come soon enough)
    const grows = this.growStep(t);
    this.fast = !man && (this.moving || c.run || stirs || grows || (!!this.over && !held && !this.over.still));
    // (each frame a sample of the picture, which is carried along: renderer.js resolve)
    const live = this.r.live = this.fast;
    this.r.calm = live && this.clockOnly();
    const q = man || QUALITY[this.quality] || QUALITY.high;
    const still = man ? man.scale : this.stillScale();
    let scale = this.fast ? Math.min(this.moveScale, still) : still;
    if (live) this.r.reset();
    this.r.resize(this.size.w, this.size.h, scale, still);
    this.worldStep();
    const cam = this.camera(), making = this.aroundStep(t);
    const more = this.fast || this.r.n < q.spp;
    const turning = this.iceStep(t), easing = this.exposeStep(t, cam) || !!this.over || turning;
    let done = false;
    if (this.fast) this.bandsDropped();
    // (a still frame in bands, one band a frame, while fewer than two are on their way: bandReady)
    if (more && (this.fast || this.bandReady())) {
      this.planetsNow(cam);
      this.r.opt.coMarch = this.fast ? CO_MOVE : q.coFine ? CO_FINE : CO_STILL;
      this.solo = !this.fences.length;   // (the GPU idle before this draw: its timer's reading is its own)
      this.timeBegin();
      done = this.r.draw(cam, this.fast ? 0 : this.bandRows());
      if (live) this.r.resolve(cam);
      else if (this.r.n >= OVER) this.r.picOn = false;
      this.timeEnd();
      if (this.fast && (this.ae.on || this.ranged())) this.exposeMove(t);
      if (!this.fast) this.bandSent();
      if (done && this.over && this.over.t0 === null && !held) this.over.t0 = t;
      if (done) { this.stats.frames++; this.r.present(cam); this.shown = true; this.stats.first = this.stats.first || now(); }   // (first: from the page's start)
      // a reading for the exposure, or the gas line's range: at the start and the end of a still picture's refinement
      if (!this.fast && done && (this.ae.on || this.ranged()) && (this.r.n === (this.over ? 1 : 2) || this.r.n === q.spp)) this.r.meter();
    }
    // (the picture shown again for an exposure that eases or a new range, but not a first frame half sent: its other rows are not yet
    // of this picture)
    if (this.exposeRead()) this.shown = false;
    if (!done && (easing || this.shown === false) && (this.r.n > 0 || this.r.picOn)) { this.r.present(cam); this.shown = true; }
    const fading = this.linesStep(t);
    this.marksStep(t);
    this.drawLines(cam);
    this.emit('frame');
    if (more || making || easing || fading || this.cutGo || this.r.meterQ || this.exposing()) this.request();
    else { this.emit('still'); this.aroundIdle(); }
    this.marksTick();
  }

  // A still is exportable only after its last sample, exposure and current
  // model are ready. Stop listening on every exit, including context loss.
  async finishedPicture(progress, ms = 60000) {
    if (this.lost || this.manual) return false;
    this.retryExport();
    const spp = () => (QUALITY[this.quality] || QUALITY.high).spp;
    const ready = () => !this.clock.run && !this.moving && !this.lookGo && !this.cutGo && !this.over && !this.atGo && !this.r.meterQ && !this.ae.gpu &&
      this.r.n >= spp() && !this.raf && !this.awaited() && !this.exportError();
    if (ready()) return true;
    return new Promise((resolve) => {
      const finish = ok => { off(); clearTimeout(timer); resolve(ok); };
      const timer = setTimeout(() => finish(false), ms);
      const off = this.on(kind => {
        if (this.lost || this.manual || this.clock.run || kind === 'lost' || kind === 'failed' || kind === 'rendererror' || this.exportError()) finish(false);
        else if (kind === 'still' && ready()) finish(true);
        else if (progress && (kind === 'frame' || kind === 'still')) progress(this.moving || this.awaited() ? 0 : Math.min(1, this.r.n / spp()));
      });
      this.request();
    });
  }

  // A video's frames (video.js): the page's loop stands aside, no animation frame of its own, and each frame is drawn to its end by
  // shot at the video's time. o: { spp, scale, coFine }, the frames averaged, the march's share of the pixels a side, the gas line's
  // finer march; null: the page's loop again, on the wall clock
  manualOn(o) {
    if (this.raf) { cancelAnimationFrame(this.raf); this.raf = 0; }
    if (this.clockTimer) { clearTimeout(this.clockTimer); this.clockTimer = 0; }
    this.bandsDropped();
    this.r.dropMeter();
    this.exposeBack();
    this.manual = { ...o };
    this.r.reset(); this.r.forget();
  }
  manualOff() {
    // (the engine's times were the video's, ahead of the wall clock or behind it: carried over, so that nothing jumps, the clock
    // backwards or the exposure the wrong way)
    const shift = now() - (this.vt ?? now());
    this.manual = null;
    this.vt = null;
    this.clock.at = 0; this.ae.t = 0; this.linesT = 0;
    this.lastChange += shift;
    if (this.cutGo) this.cutGo.at += shift;
    if (this.over) { this.over.at += shift; if (this.over.t0 !== null) this.over.t0 += shift; }
    if (this.wavesGo) this.wavesGo.t0 += shift;
    this.bandsDropped();
    this.r.dropMeter();
    this.changed();
  }
  // A video's frame: the state as it is set, at the video's time vt (ms), drawn to its end (its frames averaged, sent in bands as a
  // still's, at most two on their way: bandReady, each let through at an animation frame; a frame whose picture has not changed, a
  // hold's, is not drawn again), then shown and read at once. Resolves its pixels, or null when stopped (stop()) or the context lost.
  async shot(vt, stop = () => false, signal = null, ms = 60000) {
    if (!this.manual) return null;
    this.vt = vt;
    const end = now() + ms;
    for (;;) {
      if (this.lost || stop() || signal?.aborted || this.exportError()) return null;
      this.frame();
      if (this.r.n >= this.manual.spp && this.r.y === 0) break;
      // A hidden tab can suspend animation callbacks indefinitely. Cancellation
      // and a deadline must therefore both be able to release the pending frame.
      if (now() >= end || !(await new Promise(resolve => {
        const finish = ok => {
          clearTimeout(timer);
          if (!ok) cancelAnimationFrame(raf);
          signal?.removeEventListener('abort', abort);
          resolve(ok);
        };
        const abort = () => finish(false);
        const timer = setTimeout(abort, end - now());
        const raf = requestAnimationFrame(() => finish(true));
        signal?.addEventListener('abort', abort, { once: true });
      }))) return null;
    }
    if (this.lost || stop() || signal?.aborted || this.exportError()) return null;
    this.r.present(this.camera());
    return this.r.pixels();
  }
  // nothing on its way from the worker that would change the picture (awaited: the model, the looks' tables, the cut's face), for a
  // video's frame: true, or false after ms
  async idle(ms = 60000, stop = () => false) {
    const t0 = now();
    while (this.awaited()) {
      if (this.lost || stop() || this.exportError() || now() - t0 > ms) return false;
      await new Promise((ok) => setTimeout(ok, 25));
    }
    return !(this.lost || stop() || this.exportError());
  }

  // The planets for the march: each one's own disk, drawn as a volume (uCpd) while it is larger in the picture than the point of light
  // that stands for the planet from afar, CPD_PX (its radius, CSS px: none of it, all of it), and the points, which give way to it.
  // (The old engine draws the disk of one planet, the nearest by its orbit's size, and only within 1.5 to 5 au of a planet at 3 au: from
  // a little farther a disk still 20 pixels in radius was a point, and of two planets the one framed could be left without its disk.)
  planetsNow(cam) {
    const D = this.model, t = this.r.opt.clock || 0, eye = cam.pos, H = this.size.css.h / (2 * Math.tan(FOV * Math.PI / 360)), kept = this.keeps(), told = this.solids?.stage, light = !told || LIGHTS.has(told) ? 1 : 0;
    // (in an observed look, whose exposure grows with the eye's distance, a point keeps the light it has at 4, within its disk as from
    // afar, and goes out where its orbit is too small in the picture to tell it from the star: its glow would lie over the whole disk; in
    // visible light, where the planet's disk is too cool to be seen, the point stays)
    const lk = this.r.look, dim = lk && lk.expo ? Math.min(1, 4 / this.gain(cam)) : 0, px = H / Math.hypot(...eye);
    const plV = new Float32Array(16), plG = new Float32Array(16), cpd = new Float32Array(48);
    D.planets.forEach((p, i) => {
      if (i >= 4 || !(p.amp > 0)) return;
      const P = D.planetPosOf(p, t), on = kept(P) ? p.amp : 0, c = D.cpdOf(p);
      const v = ss(...(lk && lk.cpd || CPD_PX), c[4] * H / Math.max(Math.hypot(eye[0] - P[0], eye[1] - P[1], eye[2] - P[2]), 1e-9));
      plV.set([...P, on * v], 4 * i);
      if (dim) c[3] *= dim;
      cpd.set(c, 12 * i);
      plG.set([...P, light * on * D.glowOf(p) * (this.lookId === 'optical' ? 1 : 1 - ss(0.3, 0.8, v)) * (dim ? dim * ss(8, 24, p.a * px) : 1)], 4 * i);
    });
    this.r.planetU = { plV, plG, cpd };
  }

  // The disk outside the snow line takes the colour of icy dust in the stages that tell of it (solids.js iceOf), over half a second
  iceStep(t) {
    const o = this.r.opt, goal = this.lookId === 'model' ? iceOf(this.solids?.stage) : 0, dt = Math.min(t - (this.iceT || t), 100);
    this.iceT = t;
    if (o.ice === goal) return false;
    o.ice = this.manual || this.reduced ? goal : goal > o.ice ? Math.min(goal, o.ice + dt / 500) : Math.max(goal, o.ice - dt / 500);
    return true;
  }

  // The field lines fade in and out over 0.4 s when turned on or off; they are drawn in the model look only (the old engine's wantF).
  linesStep(t) {
    const L = this.lines, goal = L.on && this.lookId === 'model' ? 1 : 0, dt = Math.min(t - (this.linesT || t), 100);
    this.linesT = t;
    if (L.amp === goal) return false;
    L.amp = goal > L.amp ? Math.min(goal, L.amp + dt / 400) : Math.max(goal, L.amp - dt / 400);
    return true;
  }

  // The sources of ionization on their way (marks.js: streaks, arrows, sparks), on the face of a cut painted by them, or over the whole
  // disk in their look while no cut is open. They move by the wall clock and only their canvas is drawn again for it, 30 times a second
  // (20 on a phone), while the finished picture under them rests: a loop of its own beside the frames'. It stops in a hidden tab, with
  // reduced motion, and after a while without the visitor's hand, as the running clock does (rest, main.js armRest): they stand then.
  marksMode() {
    const c = this.r.cut;
    return c.kind ? (c.q === 'ion' ? 'face' : null) : this.lookId === 'ion' ? 'all' : null;
  }
  marksRun() { return !!(this.r && ((this.marks.on && this.marksMode()) || this.solids?.stage)) && !this.reduced && !this.resting && !this.hidden && !this.manual && !this.lost; }
  // whether the gas of the stage told moves now (solids.js stirGoes)
  stirs() { return !!this.solids?.stage && this.lookId === 'model' && this.marksRun() && stirGoes(this.solids.stage, this.solids.t); }
  marksStep(t) {
    const m = this.marks, mode = this.marksMode(), dt = Math.min(t - (this.marksT || t), 100);
    if (dt < 28 && !this.moving && !this.manual && this.marksT) return;   // (a still's frames come faster)
    this.marksT = t;
    if (mode !== m.mode) { m.mode = mode; m.amp = 0; }
    const goal = m.on && mode ? 1 : 0;
    m.amp = this.reduced || !mode ? goal : goal > m.amp ? Math.min(goal, m.amp + dt / 600) : Math.max(goal, m.amp - dt / 300);
    if (this.manual) m.t = t / 1000; else if (this.marksRun()) m.t += dt / 1000;
    const s = this.solids;
    if (!s?.stage) return;
    s.step(dt, { run: this.manual || this.marksRun(), still: this.reduced });
  }
  // What lies around the disk (around.js): { kind: 'cloud' or 'massive', dist (pc), loss (M_sun/yr), cloud, stream (whether each is drawn) }, or none.
  // The disk's envelope goes with it, in the picture at once and in the model, which is made again with or without that gas: the wind's share of the
  // place, the columns toward the star, the cut's density, the ionization, the slip, the looks' tables. (Until 2026-12-30 in the picture alone: the
  // cut of a disk near a massive star still had the envelope's gas.) The show panel's switch for the envelope (opt.env) is the picture's, not the model's
  setAround(o) {
    const k = JSON.stringify(o);
    if (!this.r || k === this.aroundKey) return;
    this.aroundKey = k;
    this.aroundAt = this.tnow();
    this.r.opt.around = o;
    const env = hasEnvelope(null, o) ? 1 : 0;
    if (env !== this.want.env) this.setModel({ env });
    this.changed(false, true);
  }
  // (the cloud is made a few slices a frame, from before the eye has come so far out that it shows; at once for a video. Where the eye is
  // out there already when it is done, the cloud comes over GROW_MS: in the picture as it moves, over the picture that stands. Where the
  // massive star has been moved the cloud's light is made again as many slices a frame, begun once the surroundings have been left alone for
  // REST_MS, so not at every step of the slider; the picture has the light it had until then, which dissolves into the new one)
  aroundStep(t) {
    const o = this.r.opt.around, a = this.r.around;
    if (this.lookId !== 'model' || !a.wants(o, this.view.d) || a.lit(o)) return false;
    const again = a.ready(o.kind);
    if (again && !this.manual && t - this.aroundAt < REST_MS) return true;
    if (!a.bake(o, this.manual ? Infinity : this.coarse ? 12 : 40, this.r.vao)) return true;
    if (this.fast && !again) { a.born = t; a.grown = 0; } else if (!this.manual) this.keepShown();
    this.r.reset();
    return false;
  }
  // (the sky beyond the cloud, world.js: made from before the eye is where it shows, or beforehand; it comes over the picture that stands)
  wantsWorld(from = 500) { return this.lookId === 'model' && !!this.r?.opt.around && this.view.d + Math.hypot(this.view.tx, this.view.ty, this.view.tz) > from; }
  worldStep(idle = false) {
    const w = this.r.world;
    if (w.busy || !(idle || this.wantsWorld())) return;
    w.begin(() => { if (this.r.world !== w || this.lost) return; if (this.wantsWorld(SKY_FROM[0]) && !this.fast && !this.manual) this.keepShown(); this.r.reset(); this.request(); });
  }
  growStep(t) {
    const a = this.r.around;
    if (a?.born == null) return false;
    const u = this.manual ? 1 : (t - a.born) / GROW_MS;
    a.grown = u >= 1 ? 1 : u * u * (3 - 2 * u);
    if (u < 1) return true;
    a.born = null; this.r.reset();
    return false;
  }
  // (and beforehand, while a finished picture stands: so that it is there when the eye goes out)
  aroundIdle() {
    const ready = () => { const o = this.r?.opt.around; return !this.manual && !this.lost && !this.hidden && !this.raf && this.lookId === 'model' && o && o.cloud !== false && !this.r.around.lit(o); };
    if (this.idleT || !ready()) return;
    const go = () => {
      this.idleT = 0;
      if (!ready()) return;
      if (!this.r.around.bake(this.r.opt.around, this.coarse ? 8 : 30, this.r.vao)) this.idleT = setTimeout(go, 20); else this.worldStep(true);
    };
    this.idleT = setTimeout(go, 900);
  }
  // The bodies of a stage of "how planets form" (solids.js), moving over the picture as the marks do; from its beginning, or none (null)
  // (slip, veil: what the cut's face brings out, where the stage tells of one of the ways in which the field slips, and how much it paints of the wind)
  setSolids(stage, data) { this.solids.set(stage, data); if (this.r) { this.r.opt.slip = SLIP[stage] || null; this.r.opt.veil = VEIL[stage] ?? 1; } this.marksT = 0; this.linesKey = ''; this.request(); this.marksTick(); }
  solidsOf() {
    if (!this.solids?.stage || this.lookId !== 'model') return null;
    const cut = this.r.cut, [a] = this.r.cutPlanes(cut);
    return { model: String(Model.M.parGen), quiet: !!this.alone, across: cut.kind ? [-a[1], a[0]] : [1, 0], snow: Model.snowLine(), planet: Model.planets.find((p) => p.on && p.amp > 0) || null, planets: Model.planets.filter((p) => p.on && p.amp > 0), clock: this.r.opt.clock || 0 };
  }
  marksTick() {
    const run = this.marksRun();
    if (run && !this.marksWas) this.emit('marks');   // (they begin to move)
    this.marksWas = run;
    // (on while they fade out too)
    const going = () => this.marksRun() || (((!this.marks.on && this.marks.amp > 0) || (this.solids?.coming && this.solids.prev)) && !this.hidden && !this.manual && !this.lost);
    if (this.marksTimer || !this.r || !going()) return;
    this.marksTimer = setTimeout(() => requestAnimationFrame(() => {
      this.marksTimer = 0;
      if (this.raf || !going()) return;   // (the picture's own frame draws them)
      this.marksStep(this.tnow());
      this.alone = true; this.drawLines(this.camera()); this.alone = false;   // (no frame of the disk's own with it)
      this.marksTick();
    }), this.coarse ? 38 : 22);
  }
  rest(on) { this.resting = !!on; this.marksT = 0; this.marksTick(); }
  // what they are drawn with: the painted faces' ways out from the axis (cutPlanes: a plane and the side of the other it borders on)
  marksOf(cam) {
    const m = this.marks;
    if (!m.mode || !(m.amp > 0)) return null;
    const cut = this.r.cut, [a, b] = this.r.cutPlanes(cut), paint = this.r.cutPaint(cam, cut), fa = this.r.opt.faceA ?? FACE_OPACITY, eye = cam.pos;
    const w = [a, b].map((n, i) => (n[3] > 0 && eye[0] * n[0] + eye[1] * n[1] > 0 ? paint[i] * Math.min(1, fa + 0.2) : 0));
    const planes = m.mode !== 'face' ? [] : b[3] > 0 ? [{ u: b, w: w[0] }, { u: a, w: w[1] }] : [{ u: [-a[1], a[0]], w: w[0] }, { u: [a[1], -a[0]], w: w[0] }];
    const model = [Model.M.parGen, this.builtGen, Model.state.asym].join();
    const reach = Math.min(1.3 * Math.tan(FOV * Math.PI / 360) * this.view.d * Math.max(1, this.aspect), 1.1 * this.faceOpt().faceR);   // (to the end of the painted face)
    return { mode: m.mode, planes, model, reach, quick: this.moving && this.marksRun(), view: [model, ...eye, this.lookId, cut.kind, cut.az].join(), tauAt: (P) => this.r.tauAt(P), seen: (P) => this.seen(P, cam, 14) };
  }

  // The field lines over the picture, drawn again when the view, the size, the cut, the clock or their fade changes. They are
  // hidden where the cut takes the gas away, and behind the cut's face as much as it is opaque there (faceAlpha: the display
  // pass's opacity of the quantity shown; of the plane's face as much as is painted for this eye, at the paint's own opacity;
  // none with the cut alone, which paints no face). While a picture before is let go, as they were cut in it too, by what is left of it.
  drawLines(cam) {
    const L = this.lines;
    if (!L) return;
    const now = this.r.cut, was = this.over ? this.over.cut : now, left = was.kind === now.kind && was.q === now.q && was.az === now.az ? 0 : this.r.over;
    const views = [[now, 1 - left], [was, left]].filter(([, share]) => share > 0).map(([cut, share]) => this.linesOf(cam, cut, share));
    // (the snow line's ring, with the names: while no cut is open, in the model look, as its name comes and goes with the distance)
    const o = this.r.opt, d = this.view.d, [lo, hi] = RING.RANGE, R = Model.snowLine();
    const a = (o.annot ?? 1) && !now.kind && this.lookId === 'model' ? Math.min(1, Math.log(d / lo) / 0.4, Math.log(hi / (d * Math.min(1, this.aspect))) / 0.4) * (1 - left) : 0;
    if (a > 0) Object.assign(views[0], { ring: { R, a, lit: !!this.solids?.stage && !!this.solids.dust?.ok, seen: (P) => Math.min(1, Math.max(0, (this.seen(P, cam, 24, true) - 0.1) / 0.3)) }, key: views[0].key + ',ring' + [R, a.toFixed(3), o.see[0], o.show[0], !!this.solids?.stage].join() });
    // (the disk's edge while its radius is being set, over whatever is there: main.js edgeAt)
    const E = this.edge;
    if (E && !left) Object.assign(views[0], { ring: { R: E.R, a: E.a, color: '#ffd9a0', seen: (P) => 0.35 + 0.65 * Math.min(1, this.seen(P, cam, 24, true) / 0.4) }, key: views[0].key + ',edge' + [E.R, E.a.toFixed(3)].join() });
    const base = [...cam.pos, ...cam.fwd, ...cam.up, ...cam.at, this.size.w, this.size.h, ...views.map((v) => v.key), this.r.opt.clock || 0, L.amp, Model.M.parGen, Model.state.asym, L.see, L.tint, L.pebSee].join(',');
    const mk = this.marksOf(cam), so = this.solidsOf(); if (!so) this.solids?.dust?.clear();
    const key = base + (mk ? [mk.view, mk.quick, this.marks.amp, this.marks.t] : '') + (so ? [this.solids.stage, this.solids.t, this.solids.amp, so.planet?.a, so.planet?.m] : '');
    if (key === this.linesKey) return;
    this.linesKey = key;
    const { w, h, dpr } = this.size;
    let pic = (mk || so) && this.linesPic;
    if (pic && pic.base === base) { L.g.setTransform(1, 0, 0, 1, 0, 0); L.g.clearRect(0, 0, w, h); L.g.drawImage(pic, 0, 0); }
    else L.draw(cam, w, h, dpr, ...views);
    if (!mk && !so) { this.linesPic = null; return; }
    // (the marks move over lines that stand: these are kept as they are drawn once)
    if (!pic || pic.base !== base) {
      pic = this.linesPic || (this.linesPic = document.createElement('canvas'));
      pic.width = w; pic.height = h; pic.base = base;
      if (L.drawn) pic.getContext('2d').drawImage(L.canvas, 0, 0);
    }
    if (mk) this.marks.draw(L.g, cam, w / dpr, h / dpr, dpr, mk);
    if (so) { this.solids.draw(L.g, cam, w / dpr, h / dpr, dpr, so); this.emit('solids'); }
    L.drawn = true;
  }
  // `share` of the lines as a cut shows them (lines.js lay)
  linesOf(cam, cut, share) {
    const k = cut.kind, fq = this.faceQ(cut), fo = this.faceOpt(), paint = this.r.cutPaint(cam, cut), fa = this.r.opt.faceA ?? FACE_OPACITY;
    // (close to the star, its own lines, fainter when the disk in front hides the star, unless a cut opens the view to it; those along the
    // falling gas where the picture draws the gas: shaders.js magLight)
    const mode = this.r.look ? this.r.look.mode || 0 : 0, fall = mode === 1 || (mode === 0 && this.r.opt.show[0] > 0 && this.r.opt.see[0] > 0.3);
    const { vis, clear, veil } = this.r.sceneFor(cam), star = fo.magVis > 0 ? { vis: fo.magVis * (k ? 1 : 0.35 + 0.65 * vis), axis: this.r.magAxis, e1: this.r.magE1, fall } : null;
    const planes = this.r.cutPlanes(cut).filter((n) => n[3] > 0), eye = cam.pos;
    const face = planes.length && this.face && fq ? (P) => {
      const dx = P[0] - eye[0], dy = P[1] - eye[1], dz = P[2] - eye[2], tP = Math.hypot(dx, dy, dz), s = this.r.cutSpan(eye, [dx / tP, dy / tP, dz / tP], cut);
      if (!s || !(s.hi > 0 && s.hi < tP) || !(paint[s.exit] > 0)) return 0;
      return fa * paint[s.exit] * faceAlpha(this.face, this.grid, fq, s.p, fo);
    } : null;
    return { share, time: this.r.opt.clock || 0, cut: planes.length ? (P) => !planes.every((n) => P[0] * n[0] + P[1] * n[1] + P[2] * n[2] > 0) : null, face, slice: !!k, star, clear, veil,
      key: [share, k, fq, cut.az, fa, star && star.vis, clear, veil, fall, fo.jet].join(',') };
  }
  // the face's quantity as the display pass numbers it (0: the cut alone) and what else its opacity takes (faceAlpha's o)
  faceQ(cut = this.r.cut) { return CUT_QS[cut.q] ?? 1; }
  faceOpt() { const o = this.r.opt; return { magVis: this.r.magVis || 0, faceR: o.faceR ?? faceReach(this.face?.rc), jet: o.show[3] > 0 && o.jet > 0 }; }

  // The automatic exposure, the old engine's rule (its AE: TARGET 0.46, BLOWN 0.02, PEAK 0.6, UP 8, MIN 0.01): the look is made
  // for an exposure of 1, which a view keeps unless the picture is too bright, its mean display level over 0.46 or more than 2%
  // of it blown out (then lowered until neither is, to 0.01 at most), or dim, its brightest part (the highest of cells about 1/24
  // of the picture across) under 0.6 (then raised until that part is at 0.6, 8 times at most, and never past the first rule).
  // The meter measures the scene before the exposure, so the exposure is found at once from one measurement: no trials. The star's
  // disk is not measured, and the star keeps its own light whatever the exposure (the display pass).
  exposeRead() {
    if (this.ae.gpu) return false;
    const L = this.r.meterRead();
    if (L === false) {
      this.meterError = new Error('Exposure fence failed');
      this.emit('rendererror');
      return false;
    }
    if (!L) return false;
    this.meterError = null;
    if (L.co) return this.coRead(L);
    const W = L.w, H = L.h, lv = (l, e) => (Number.isNaN(l) ? NaN : Math.asinh(Math.pow(2, l) * e / 0.012) / 7.2);
    const blocks = Array.from(L).filter((l) => !Number.isNaN(l));
    if (!blocks.length) return;
    // the cells for the brightest part: 2 x 2 blocks, their mean light
    const cells = [];
    for (let j = 0; j + 1 < H; j += 2) for (let i = 0; i + 1 < W; i += 2) {
      let s = 0, n = 0;
      for (const k of [j * W + i, j * W + i + 1, (j + 1) * W + i, (j + 1) * W + i + 1]) if (!Number.isNaN(L[k])) { s += Math.pow(2, L[k]); n++; }
      if (n >= 2) cells.push(Math.log2(s / n));
    }
    const top = cells.length ? Math.max(...cells) : Math.max(...blocks);
    const bright = (e) => {
      let m = 0, blown = 0;
      for (const l of blocks) { const v = lv(l, e); m += v; if (v >= 1) blown++; }
      return m / blocks.length > 0.46 || blown / blocks.length > 0.02;
    };
    let ln = 0;
    if (bright(1)) {
      let lo = Math.log(0.01), hi = 0;
      if (bright(Math.exp(lo))) ln = lo;
      else { for (let i = 0; i < 24; i++) { const m = 0.5 * (lo + hi); if (bright(Math.exp(m))) hi = m; else lo = m; } ln = lo; }
    } else if (this.ae.up && lv(top, 1) < 0.6) {
      // the brightest part to 0.6: 0.012 sinh(0.6 x 7.2) = 0.4514
      let up = Math.min(Math.log(0.4514) - top * Math.LN2, Math.log(8));
      if (bright(Math.exp(up))) { let lo = 0, hi = up; for (let i = 0; i < 24; i++) { const m = 0.5 * (lo + hi); if (bright(Math.exp(m))) hi = m; else lo = m; } up = lo; }
      ln = up;
    }
    const goal = ln + Math.log(this.ae.bias);
    // (a small change is let go, so that a picture being refined keeps its exposure)
    if (Math.abs(goal - this.ae.goal) > 0.05) this.ae.goal = goal;
    this.ae.top = top; this.ae.blocks = blocks.length;   // (for the record)
  }

  exposeStep(t, cam = this.camera()) {
    const a = this.ae, dt = a.dt = Math.min(t - (a.t || t), 100), X = this.r.exposed;
    a.t = t;
    // (while the picture moves the exposure is the GPU's; at rest the page takes it over as soon as it is back, and goes on from there)
    if (a.gpu && !this.fast) {
      const s = X.take();
      if (!s) { X.ask(); return false; }
      a.gpu = false;
      if (a.on) Object.assign(a, s);
      else if (this.ranged()) Object.assign(this.r.opt.co, { k: Math.exp(s.ln), goal: Math.exp(s.goal) });
    }
    if (a.on && this.fast) return false;
    if (!a.on) {
      const e = this.gain(cam), was = this.r.opt.exposure, eases = !this.fast && this.ranged() && this.rangeStep(dt);
      this.r.opt.exposure = e;
      return eases || Math.abs(e / was - 1) > 1e-4;
    }
    const d = a.goal - a.ln;
    if (Math.abs(d) < 0.004) { a.ln = a.goal; this.r.opt.exposure = Math.exp(a.ln); return false; }
    a.ln += d * Math.min(1, dt / (this.fast || this.over || (this.manual && this.moving) ? 120 : 260));
    this.r.opt.exposure = Math.exp(a.ln);
    return true;
  }

  // whether the exposure, or the gas line's range, is not yet where it goes, or not yet the page's own again
  exposing() {
    const a = this.ae, co = this.r.opt.co;
    return a.gpu || (a.on ? Math.abs(a.goal - a.ln) >= 0.004 : this.ranged() && co.k !== co.goal);
  }

  // The exposure while the picture moves (expose.js), or the gas line's range: the same rule, measured eleven times a second and eased in
  // every frame, in a shader
  exposeMove(t) {
    const a = this.ae, r = this.r, co = a.on ? null : r.opt.co, measure = t - a.last > 90 && !(co && co.hold);
    if (measure) a.last = t;
    r.dropMeter();
    r.exposed.step({ co: !!co, from: a.gpu ? null : co ? { ln: Math.log(co.k), goal: Math.log(co.goal) } : a, bias: a.bias, up: a.up,
      blocks: !measure ? null : co ? r.coBlocks() : r.meterBlocks(r.pic), ease: Math.min(1, a.dt / 120) });
    a.gpu = true;
  }
  // the page's own again, as it stood (a look that has none, a video)
  exposeBack() { this.ae.gpu = false; this.r.exposed.drop(); this.r.exposed.on = false; }

  // The GPU time of each draw, where the browser lets us measure it: a moving frame's keeps the moving scale near its budget (adapt),
  // a still band's is the cost of its rows (bandCost). Without the timer the frame interval stands in while moving, the band's fence
  // at rest (bandReady).
  timeBegin() {
    const gl = this.r.gl, T = this.timer;
    this.frameStart = now();
    if (!T) return;
    // (one left open by a frame that failed: with it none after it would ever be read)
    if (this.q) { gl.endQuery(T.TIME_ELAPSED_EXT); gl.deleteQuery(this.q); }
    this.q = gl.createQuery();
    gl.beginQuery(T.TIME_ELAPSED_EXT, this.q);
  }

  timeEnd() {
    const gl = this.r.gl, T = this.timer, a = this.r.acc;
    if (T && this.q) {
      gl.endQuery(T.TIME_ELAPSED_EXT);
      this.pending.push({ q: this.q, scale: this.r.scale, fast: this.fast, solo: this.solo, key: this.kindKey(), band: this.r.drawn, h: a.h, w: a.w });
      this.q = null;
    }
    // results come back a few frames later
    while (T && this.pending.length) {
      const p = this.pending[0];
      if (!gl.getQueryParameter(p.q, gl.QUERY_RESULT_AVAILABLE)) break;
      const disjoint = gl.getParameter(T.GPU_DISJOINT_EXT), ns = gl.getQueryParameter(p.q, gl.QUERY_RESULT);
      gl.deleteQuery(p.q);
      this.pending.shift();
      if (disjoint) continue;
      if (p.fast) this.adapt(ns / 1e6, p.scale);
      else this.bandCost(p.key, p.band, p.h, p.w, ns / 1e6, p.solo ? Infinity : 1);
    }
    if (!T && this.fast && !this.clockOnly()) {
      const dt = now() - (this.lastFrame || now());
      if (dt > 0 && dt < 200) this.adapt(dt * 0.6, this.r.scale);
    }
    this.lastFrame = now();
  }

  // A kind of still frame: the look, and the gas line's map (their costs differ several times); and the march's variant with the
  // parts seen through, dearer than the plain one (renderer.js marchNow), and its variant for the one-sided wind
  kindKey() { return this.lookId + (this.lookId === 'co' ? ':' + this.r.opt.co.mode : '') + (this.r.seeing() ? ':see' : '') + (this.r.sides === 2 ? ':asym' : ''); }
  costOf(key = this.kindKey()) {
    if (!this.cost.has(key)) this.cost.set(key, new Float32Array(BAND_NB).fill(NaN));
    return this.cost.get(key);
  }

  // The rows of a still frame's next band: as many as BAND_MS allows by the cost of its rows measured before in this kind of frame (at
  // another view, until this one's are measured: a picture costs much the same along its rows from one view to the next), the rows not
  // measured at the dearest measured; a kind not yet measured at all in sixteenths of the picture's height. The rest of the frame at
  // once where it fits (a cheap frame is sent whole).
  bandRows() {
    const a = this.r.acc, c = this.costOf(), h = a.h, y0 = this.r.y;
    let top = 0;
    for (const x of c) if (x > top) top = x;
    if (!(top > 0)) return Math.max(2, Math.ceil(h / 16));
    let ms = 0, y = y0;
    while (y < h) {
      const b = Math.min(BAND_NB - 1, Math.floor((y * BAND_NB) / h)), yb = Math.min(h, Math.floor(((b + 1) * h) / BAND_NB) + 1);
      const row = (c[b] > 0 ? c[b] : top) * a.w, fit = Math.floor((BAND_MS - ms) / row);
      if (fit < yb - y) { y += Math.max(fit, 0); break; }
      ms += row * (yb - y);
      y = yb;
    }
    return Math.max(2, y - y0);
  }

  // A band's GPU time (ms) as the cost of its rows (ms a pixel), each band of the height it covers in part taking it in that part.
  // most: the time is a bound, and the rows are taken as at most so many times as dear as thought. 1, a band sent behind another, whose
  // wait its time counts too: a cost measured while something else held the GPU, the opening's maps in the page's first second, is
  // so put right (it stayed, eight times too large, for the whole picture, whose bands of 10 ms had each 1 ms of work). Without the
  // timer the time is a bound at best (bandReady), and a band found drawn soon after its sending took less, perhaps much less: 0.7, so
  // that the bands grow until one is not found so soon, whose bound then makes them smaller again: each band about the budget's work.
  // (Taken at the bound alone, a band of a sixteenth of the picture stayed one: 7 s for a still that the timer's bands make in 1.8.)
  bandCost(key, band, h, w, ms, most = Infinity) {
    const c = this.cost.get(key);
    if (!c || !band || !(ms > 0) || !(band[1] > band[0])) return;
    const per = ms / ((band[1] - band[0]) * w);
    const log = this.stats.bands || (this.stats.bands = []);   // (the last bands measured, for the record: ms, rows, whether a bound)
    log.push([+ms.toFixed(2), band[1] - band[0], most < Infinity ? 1 : 0]);
    if (log.length > 256) log.shift();
    for (let b = Math.floor((band[0] * BAND_NB) / h); b < BAND_NB && (b * h) / BAND_NB < band[1]; b++) {
      const lo = Math.max(band[0], (b * h) / BAND_NB), hi = Math.min(band[1], ((b + 1) * h) / BAND_NB), f = (hi - lo) / (h / BAND_NB);
      const goal = Math.min(per, most * (c[b] > 0 ? c[b] : per));
      if (f > 0) c[b] = c[b] > 0 ? c[b] + Math.min(f, 1) * (goal - c[b]) : goal;
    }
  }

  // A band is sent while fewer than two are on their way (their fences): one drawn while the next waits, so that the GPU is kept busy
  // (one at a time left it idle a third of the time, waiting for the next animation frame to find the band done) and a move or a
  // click waits for two bands at most. A band whose time is to be measured is sent alone, the GPU idle: the timer's reading of a band
  // queued behind another counts its wait too (1.6 times the bands' time, in Chrome on Metal; notes/gpu-lessons.md). Alone are the
  // picture's second frame (its rows measured at this view) and a kind of frame not yet measured. Without the timer a band sent alone
  // is timed here: from its sending to the frame that finds it drawn, an upper bound (quick when within 20 ms: a fence is seen
  // signalled only at a frame, and in Chrome mostly at the second after its sending however short the band, 16.6 ms at 120 Hz).
  bandReady() {
    const gl = this.r.gl, F = this.fences, t = now();
    while (F.length && gl.getSyncParameter(F[0].sync, gl.SYNC_STATUS) === gl.SIGNALED) {
      const f = F.shift();
      gl.deleteSync(f.sync);
      if (!this.timer) this.bandCost(f.key, f.band, f.h, f.w, t - f.t, f.solo ? (t - f.t < 20 ? 0.7 : Infinity) : 1);
    }
    const alone = this.r.n === 1 || !this.costOf().some((x) => x > 0);
    return F.length < (alone ? 1 : 2);
  }
  bandSent() {
    const gl = this.r.gl, a = this.r.acc;
    this.stats.sent = (this.stats.sent || 0) + 1;   // (for the record: bands sent, and of them sent behind another)
    if (this.fences.length) this.stats.queued = (this.stats.queued || 0) + 1;
    this.fences.push({ sync: gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), t: now(), key: this.kindKey(), band: this.r.drawn, h: a.h, w: a.w, solo: this.solo });
    gl.flush();
  }
  bandsDropped() { for (const f of this.fences) this.r.gl.deleteSync(f.sync); this.fences.length = 0; }

  // keep the moving frames near 9 ms (the march, and the frame laid into the picture), or near 7 where the screen takes 120 a second
  // and the frames follow one another as fast: the display and the page take some 4 more. The cost goes with the pixels, so the
  // scale goes with its square root; a cost far over it is met at once, a small change little by little
  adapt(ms, scale) {
    this.stats.ms = ms;
    if (!(ms > 0)) return;
    const goal = this.every < 12 && !this.clockOnly() ? 7 : 9, want = scale * Math.sqrt(goal / ms), k = ms > 1.5 * goal ? 0.6 : 0.2;
    // A quarter of each dimension still costs 22 ms in the last part of the opening on a
    // 2560 × 1600 canvas. Let the timer go down to the same pixel count as on a 1080p screen.
    // The full-size text, field lines and still-picture refinement are independent of this scale.
    // (a fifth where the frames are laid into one picture: from 0.19 of the canvas's side to 0.14, two thirds of the pixels, it keeps
    // the finished picture's detail almost as well, the correlation of the two 0.74 in place of 0.78 over the whole disk)
    const floor = 0.2 * Math.min(1, Math.sqrt(1920 * 1080 / (this.size.w * this.size.h)));
    this.moveScale = Math.min(1, Math.max(floor, (1 - k) * this.moveScale + k * want));
  }

  // A point on the screen (CSS pixels from the top left) as a ray, and the first place along it where the gas hides what is
  // behind (half the light gone at the true opacity), or the point nearest the star along it if nothing does: a point the picture
  // shows, for the double click's flight (view.js dbl). The part a cut removes is passed over, as the picture's
  // march passes it (shaders.js cutSpan: along a ray it is one span of t, or none): without that a tap beside the face's drawn
  // part, where the eye looks through the face at the gas behind, read the gas that is cut away (at the eye's own place where the
  // eye stands in it: the place of the disk's temperature), and a double click on the face flew to gas the picture does not show.
  // And where the gas at the eye itself hides what is behind (the eye in the disk, no cut shown), the point is half a step on from
  // the eye, under the tap: the eye's own point has no place in the picture (its card could not be shown, and a flight to it went
  // back from where it was).
  pick(px, py) {
    const { ro, rd, cam } = this.ray(px, py);
    const kT = this.look.kTrue * AU;
    // (the span of t the cut removes: none, unless a cut is shown and the ray passes through the part it takes away)
    const s = this.r.cutSpan(ro, rd), lo = s ? s.lo : -Infinity, hi = s ? s.hi : -Infinity;
    // Intersect the same star-centred sphere as the fragment shader. The ray
    // starts at the near surface for distant cameras, skipping the empty foreground.
    const rmax = this.r.look?.rmax ?? this.r.opt.rmax, b = ro[0] * rd[0] + ro[1] * rd[1] + ro[2] * rd[2];
    const disc = b * b + rmax * rmax - ro[0] ** 2 - ro[1] ** 2 - ro[2] ** 2;
    const span = Math.sqrt(Math.max(0, disc));
    let t = Math.max(0, -b - span), tau = 0;
    const tEnd = Math.min(-b + span, this.r.opt.far * cam.d);
    // ds grows as 0.004 r. Even a grazing ray through the central 0.05 au
    // can take about 5000 steps across the diameter of the 700 au sphere.
    for (let i = 0; i < 6000 && t < tEnd; i++) {
      if (t >= lo && t < hi) { t = hi; continue; }   // (a span with no end leaves nothing along the ray: t is then past tEnd)
      const p = ro.map((x, k) => x + rd[k] * t), r = Math.hypot(...p);
      if (r < 0.0093) return { p, hit: 'star' };
      const ds = Math.max(0.004 * r, 2e-4);
      tau += kT * this.rhoAt(p) * ds;
      if (tau > 0.7) return { p: t > 0 ? p : ro.map((x, k) => x + rd[k] * 0.5 * ds), hit: 'gas' };
      t += ds;
    }
    const tc = Math.max(0, -b);
    return { p: ro.map((x, k) => x + rd[k] * tc), hit: null };
  }

  // the ray through a point of the screen (CSS pixels)
  ray(px, py, cam = this.camera()) {
    const { w, h } = this.size.css, nx = (px / w) * 2 - 1 - cam.at[0], ny = 1 - (py / h) * 2 - cam.at[1];
    const dir = [0, 1, 2].map((i) => cam.right[i] * nx * cam.tanX + cam.up[i] * ny * cam.tanY + cam.fwd[i]);
    const n = Math.hypot(...dir);
    return { ro: cam.pos, rd: dir.map((x) => x / n), cam };
  }

  // Where the ray meets the cut's face, if it does where the face is drawn (faceAlpha: above 0.1, so that the regions' see-through
  // wind and envelope read as theirs; of the plane's face as much as is painted for this eye, but not by the paint's own
  // see-through, which leaves the face the first thing seen there); else null. None with the cut alone, which paints no face; and
  // none where gas in front of the part cut away hides what is behind it (pick's point, nearer than that part: only for an eye in
  // the part kept).
  faceAt(px, py) {
    const fq = this.faceQ();
    if (!this.r.cut.kind || !this.face || !fq) return null;
    const { ro, rd, cam } = this.ray(px, py), s = this.r.cutSpan(ro, rd);
    if (!s || !(s.hi > 0) || !Number.isFinite(s.hi)) return null;
    if (this.r.cutPaint(cam)[s.exit] * faceAlpha(this.face, this.grid, fq, s.p, this.faceOpt()) < 0.1) return null;
    if (s.lo > 0) { const g = this.pick(px, py); if (g.hit && Math.hypot(g.p[0] - ro[0], g.p[1] - ro[1], g.p[2] - ro[2]) < s.lo) return null; }
    return { p: s.p, hit: 'face' };
  }

  // Whether the picture shows, on the cut of the field's slip, a place where the model sets no field, which the face paints grey (face.js fieldR): the key has a line for it then
  // (ui.js onFrame). Looked for just past the field's end, on every face painted for this eye: beyond the disk's end by a twenty-fifth of its radius, up and down
  // from the midplane. It has to be in the picture, painted, and a thirtieth of the picture's height across (beyond the end the face
  // fades out within about an eighth of the radius); or the picture is all within it, as a few rays through it tell. (Within the disk's inner edge, about the axis,
  // the face keeps its colours: nothing to tell of)
  noField(cam = this.camera()) {
    const f = this.face, { w, h } = this.size.css;
    if (!this.r.cut.kind || !f || this.faceQ() !== CUT_QS.mhd) return false;
    const planes = this.r.cutPlanes(), paint = this.r.cutPaint(cam), fo = this.faceOpt(), b = f.fieldR[1], top = 0.5 * fo.faceR;
    const painted = (P, k) => paint[k] * faceAlpha(f, this.grid, CUT_QS.mhd, P, fo) > 0.03;
    const shown = (P, k, wide) => { const q = this.project(P, cam); return q.front && q.x > 0 && q.x < w && q.y > 0 && q.y < h && wide > 2 * q.z * cam.tanY / 30 && painted(P, k); };
    for (let k = 0; k < 2; k++) {
      const n = planes[k], o = planes[1 - k];
      if (!(n[3] > 0 && cam.pos[0] * n[0] + cam.pos[1] * n[1] > 0)) continue;
      for (const s of [-1, 1]) {
        const x = -s * n[1], y = s * n[0];
        if (o[3] > 0 && !(x * o[0] + y * o[1] > 0)) continue;   // (of a quarter's plane the half that borders on the part cut away)
        for (let i = -8; i <= 8; i++) if (shown([1.04 * b * x, 1.04 * b * y, top * i / 8], k, 0.12 * b)) return true;
      }
    }
    return [[0.5, 0.5], [0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]].some(([u, v]) => { const { ro, rd } = this.ray(u * w, v * h, cam), s = this.r.cutSpan(ro, rd); return !!s && s.hi > 0 && Number.isFinite(s.hi) && Math.hypot(s.p[0], s.p[1]) > b && painted(s.p, s.exit); });
  }

  rhoAt(p) {
    const g = this.grid, r = Math.hypot(p[0], p[1], p[2]);
    if (r < g.R0 || r > g.R1) return 0;
    const lnr = Math.log(r), lam = Math.asin(Math.min(Math.abs(p[2]) / r, 1));
    const x = (lnr - g.L0) / (g.L1 - g.L0) * (g.NR - 1), i = Math.min(Math.floor(x), g.NR - 2), fx = x - i;
    const y = g.v(lnr, lam) * (g.NV - 1), j = Math.min(Math.floor(y), g.NV - 2), fy = y - j;
    const D = this.F.rho, NR = g.NR, k = j * NR + i;
    return (D[k] * (1 - fx) + D[k + 1] * fx) * (1 - fy) + (D[k + NR] * (1 - fx) + D[k + NR + 1] * fx) * fy;
  }

  // How much gas is over a point, as an optical depth, in an observed look whose light the gas stops (visible light and the mid-
  // infrared; 0 in the others): an eye with more than 1 over itself sees next to nothing. The smooth disk's, half its column at the
  // midplane and less with height as its density is: an eye in a planet's gap looks into the gas beyond. (The model look is drawn for
  // an eye in there: renderer.js sceneFor.)
  gasOver(p = this.camera().pos) {
    const k = this.r.opt.see[0] > 0.7 ? LOOKS[this.lookId].params.kGas || 0 : 0, R = Math.hypot(p[0], p[1]);
    return k && 0.5 * k * SIG1 * Model.M.SigmaJS(R) * Math.exp(-0.5 * (p[2] / Model.M.Hof(R)) ** 2);
  }

  // A point in au to CSS pixels: { x, y, z (distance along the view), front }
  project(p, cam = this.camera()) {
    const v = [p[0] - cam.pos[0], p[1] - cam.pos[1], p[2] - cam.pos[2]];
    const z = v[0] * cam.fwd[0] + v[1] * cam.fwd[1] + v[2] * cam.fwd[2];
    const x = (v[0] * cam.right[0] + v[1] * cam.right[1] + v[2] * cam.right[2]) / (z * cam.tanX) + cam.at[0];
    const y = (v[0] * cam.up[0] + v[1] * cam.up[1] + v[2] * cam.up[2]) / (z * cam.tanY) + cam.at[1];
    const { w, h } = this.size.css;
    return { x: (x + 1) * 0.5 * w, y: (1 - y) * 0.5 * h, z, front: z > 1e-6 };
  }

  // Whether a point stands in the picture as it is cut now: a test for the points of one moment (renderer.js cutPlanes)
  keeps() {
    const planes = this.r.cutPlanes().filter((n) => n[3] > 0);
    return (P) => !planes.length || !planes.every((n) => P[0] * n[0] + P[1] * n[1] + P[2] * n[2] > 0);
  }

  // how much of the light from a point reaches the eye (the true opacity along the way), for labels: none past the star's ball (the
  // way passes within its radius of its centre), and all of it across the part cut away
  seen(p, cam = this.camera(), n = 48, body = false) {
    const ro = cam.pos, v = [p[0] - ro[0], p[1] - ro[1], p[2] - ro[2]], L = Math.hypot(...v);
    const u = -(ro[0] * v[0] + ro[1] * v[1] + ro[2] * v[2]) / (L * L);   // (where the way passes nearest the star)
    if (u > 0 && (1 - u) * L > 1e-6 && Math.hypot(ro[0] + u * v[0], ro[1] + u * v[1], ro[2] + u * v[2]) < Model.MAG.RS) return 0;
    // (the gas hides at its true opacity in the model look and in visible light, 17 times less in the mid-infrared; in the millimetre
    // nothing. What the model look draws through the gas's body, the planets and the midplane's rings, at the opacity the body is
    // drawn with for this eye: soft, and raised to the true one as the eye goes into the disk's shadow, renderer.js sceneFor)
    const kG = isModelLook(this.lookId) ? (body ? this.look.kSoft * this.r.sceneFor(cam).occ : this.look.kTrue) : LOOKS[this.lookId].params.kGas || 0;
    if (!kG) return 1;
    const kT = kG * AU, kept = this.keeps();
    let tau = 0;
    // samples crowded toward both ends, where the gas near the point and near the eye changes fastest
    for (let i = 0; i < n; i++) {
      const s = (i + 0.5) / n, u = 0.5 - 0.5 * Math.cos(Math.PI * s), du = 0.5 * Math.PI * Math.sin(Math.PI * s) / n;
      const q = [ro[0] + v[0] * u, ro[1] + v[1] * u, ro[2] + v[2] * u];
      if (kept(q)) tau += kT * this.rhoAt(q) * L * du;
      if (tau > 20) break;
    }
    return Math.exp(-tau);
  }

  // the picture as it is now (after the still picture is done, for saving)
  pixels() { return this.r.pixels(); }

  get fov() { return FOV; }
}
