// The engine: the model on its grid, a look baked into tables, the renderer, and the loop that draws only when something changed.
//
// While the view moves, frames are marched at a lower resolution that adapts to keep up with the screen; once the view has held
// still for a moment the picture is refined at the chosen quality (sub-pixel jitter, frames averaged) and then the GPU rests.

import { makeGrid } from './grid.js';
import { MODEL_LOOK } from './looks/model.js';
import { LOOKS } from './looks/index.js';
import { Renderer, CUT_QS } from './renderer.js';
import { faceAlpha, FACE_OPACITY } from './face.js';
import { cameraOf, FOV, turned, eyeAzOf } from './camera.js';
import * as Model from '../model/disk.js';
import { FieldLines } from './lines.js';
import { Work } from './work.js';
import { lin } from './tables.js';

export { LOOKS };   // (the looks the engine can draw: each bakes the model's fields into its tables, looks/)

const AU = 1.496e13;
const now = () => performance.now();
const ss = (a, b, x) => { const u = Math.min(Math.max((x - a) / (b - a), 0), 1); return u * u * (3 - 2 * u); };
const sameComp = (a, b) => a.gas === b.gas && a.wind === b.wind && a.env === b.env;
// Whether a look's tables must keep the parts apart (looks/model.js, continuum.js: apart) for the display settings (setTune): for
// the see-through of the gas, the pebbles or the wind where the look draws them from its tables, and for the gas's and the
// pebbles' colours in the model look, which the plain tables hold mixed. (The envelope's and the jet's see-through, the other
// colours, the wind's brightness and the stars' number need no other tables; the millimetre's and the gas line's are the plain ones.)
const apartFor = (id, see, cols) => {
  const part = see[0] < 1 || see[1] < 1;
  if (id === 'model') return part || see[2] < 1 || !!(cols && (cols.disk || cols.rock || cols.ice));
  if (id === 'optical') return part || see[2] < 1;
  return id === 'mir' && part;
};

export const DIP_MS = 600;
const SPIN = 0.004;   // the eye's slow turn with the clock, rad a second of it (the old engine's opt.spin: turnStep)
// The clock's seconds a second of the wall clock at the speed x1 where the view frames the whole disk (clockK 1): 1.2, the owner's
// choice of 2026-12-08 ("time could run about 1.2 times faster"), so that a year at 1 au, 12 s of the clock, passes in 10 s. The
// clock's reading keeps its meaning (the model's time; links' t=); the slow spin, by the clock, turns as much faster.
const CLOCK_RATE = 1.2;
const WAVES_MS = 900;   // the planets' waves' emphasis eased in or out over this time (setWaves)   // a change of look: the picture dips to 8 % and back over this time, the new look taking over at the darkest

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
  mid: { px: 1.0, spp: 20 },
  high: { px: 1.8, spp: 28 },
  max: { px: 3.2, spp: 40, coFine: true }
};

export class Engine {
  constructor(canvas, { quality = 'high', preserve = false, lines = null } = {}) {
    this.canvas = canvas;
    this.linesCanvas = lines;   // (the field lines' canvas over the picture; none: they are not drawn)
    this.quality = QUALITY[quality] ? quality : 'high';
    this.preserve = preserve;
    this.view = { az: 0.61, el: 38.63, d: 53.8, tx: 0, ty: 0, tz: 0, roll: 0 };
    this.listeners = new Set();
    this.moving = false;
    this.lastChange = 0;
    this.moveScale = 0.5;       // the share of the canvas's pixels (per side) marched while moving; adapts
    this.raf = 0;
    this.hidden = false;
    this.coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
    this.clockTimer = 0;
    this.lastClock = 0;
    this.size = { w: 0, h: 0, css: { w: 0, h: 0 }, dpr: 1 };
    this.stats = { frames: 0, ms: 0 };
    // the automatic exposure: ln of the exposure now and of its goal; bias multiplies the goal (a look's or the visitor's)
    this.ae = { ln: 0, goal: 0, bias: 1, on: true, up: true, last: 0, t: 0 };   // (up: false, never above 1, as the old ?aeup=0)
    // the model's clock (s: a year at 1 au is 12 s, the old engine's), stopped at the start (the owner's choice), and its speed
    this.clock = { t: 0, run: false, speed: 1, at: 0 };
    this.follow = -1;           // the planet followed, its slot in the model's list, or none (turnStep)
    this.turn = 0;              // the angle the eye has turned with it so far (rad)
    this.lookId = 'model';
    this.baked = {};            // the looks' tables, baked when first drawn and kept, so that a look chosen again is back at once
    this.baking = {};           // the looks asked of the worker and not yet back (bake)
    // the model the visitor sets (setModel) and its generations: wanted, asked of the worker (its fields), shown
    this.want = null; this.wantGen = 0; this.askedGen = 0; this.builtGen = 0; this.faceGen = 0;
    this.lookGo = null;         // a change of look under way: { id, t0, done }, or { id, instant } waiting for its tables
    this.cost = new Map();      // a kind of still frame's cost down the picture (bandRows): ms a pixel in BAND_NB bands, NaN unmeasured
    this.fences = [];           // the bands sent and not yet drawn, oldest first (bandReady)
  }

  // The model's fields, the first look's tables (`look`, the gas line's with its components `comp`) and the cut's face are made in
  // the worker (work.js), in turn, while the shaders compile here; the first picture is drawn once the fields and the look are back,
  // the face taken when it comes (until then a cut shows no face).
  // (tune: the display settings a link carries, setTune's: the first tables made as they need them, so that the first picture is theirs)
  async init({ look = 'model', comp = { gas: true, wind: true, env: true }, model = null, tune = null } = {}) {
    const t0 = now(), first = LOOKS[look] ? look : 'model';
    if (model) Model.setModel(model);
    this.want = { planets: Model.planetList(), par: Model.parChosen(), asym: Model.state.asym };
    this.work = new Work();
    const fields = this.work.ask({ type: 'fields', model: this.want });
    const baked = this.work.ask({ type: 'bake', id: first, comp, apart: !!tune && apartFor(first, tune.see, tune.cols) });
    this.baking[first] = baked;
    const face = this.work.ask({ type: 'face' });
    this.grid = makeGrid();
    this.model = Model;
    this.look = { ...MODEL_LOOK };   // (the model look's numbers: the gas's true opacity, for the probe's tap)
    this.r = new Renderer(this.canvas, this.grid, { preserve: this.preserve });
    this.r.opt.lstar = Model.M.lumBase;   // (the star's luminosity over its default: its glow in the observed looks, the old uLstar)
    this.lines = new FieldLines(this.linesCanvas || document.createElement('canvas'));
    this.lines.on = true; this.lines.amp = 1; this.linesKey = '';
    if (tune) this.tuneSet(tune);
    this.timer = this.r.gl.getExtension('EXT_disjoint_timer_query_webgl2');
    this.pending = [];
    this.stats.compile = now() - t0;
    [this.F, this.baked[first]] = await Promise.all([fields, baked]);
    this.baking[first] = null;
    this.lookId = first;
    this.ae.on = first === 'model';
    this.r.setLook(this.baked[first]);
    this.r.setStarlight(this.F);
    this.stats.init = now() - t0;
    this.stats.work = { fields: Math.round(this.F.ms), bake: Math.round(this.baked[first].ms), worker: !!this.work.w };
    face.then((f) => {
      this.face = f;
      this.r.setFace(f);
      this.stats.work.face = Math.round(f.ms);
      this.linesKey = '';
      if (this.r.cut.kind) this.changed();
    }, (err) => console.error(err));
    this.watchContext();
    this.fit();
    this.request();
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
      if (this.r) this.r.meterQ = null;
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
  // its range kept, see coRead), and a change of look waiting for them goes on (lookStep).
  // (each answer is of the fields asked last when it was asked, askedGen: one of fields not shown, builtGen, is let go, and asked again
  // if it is needed)
  // (and with its parts kept apart or not as the display settings need now: apartWanted)
  fresh(id) { const b = this.baked[id]; return !!b && (id !== 'co' || sameComp(b.comp, this.coComp())) && !!b.apart === this.apartWanted(id); }
  apartWanted(id) { const o = this.r ? this.r.opt : null; return !!o && apartFor(id, o.see, o.cols); }
  // something on its way from the worker that will change the picture: the model, the tables of the look shown or coming, or the
  // face of a cut (of the model the picture shows: faceGen, the model's whose face is shown; a model made again keeps the old face
  // until its own comes)
  awaited() { return !!(this.building || this.baking[this.lookId] || (this.lookGo && this.baking[this.lookGo.id]) || (this.r.cut.kind && (!this.face || this.faceGen !== this.builtGen))); }

  // The model the visitor sets: its planets, [a (au), on, m (M_J)] each (model/disk.js setPlanets), its parameters (par) and the
  // one-sided wind (asym: 1 or 0, the first Disk Lab's opt.asym). The fields, the look shown (or
  // coming) and the cut's face are made again in the worker, and the page's model changes with the picture, when they are back: the
  // probe, the names and the planets' points read the model the picture shows, never one a step ahead. Changes made meanwhile are
  // taken together, their last state made next. The other looks are baked again when they are chosen. 'model' is emitted when the
  // picture's model changes.
  // (The old engine eased the wind's asymmetry in over about a second, its maps drawn again at each step. Here it is a value of the
  // model as the others are: the picture changes at once when the fields with it are back.)
  setModel(m) {
    this.want = { ...this.want, ...m };
    this.wantGen++;
    this.rebuild();
  }
  async rebuild() {
    if (this.building) return;
    this.building = true;
    let last = false;
    try {
      while (this.builtGen !== this.wantGen) {
        const gen = this.wantGen, model = JSON.parse(JSON.stringify(this.want)), id = this.lookGo && !this.lookGo.instant ? this.lookGo.id : this.lookId;
        this.askedGen = gen;
        const t0 = now(), fields = this.work.ask({ type: 'fields', model }), baked = this.work.ask({ type: 'bake', id, comp: this.coComp(), apart: this.apartWanted(id) });
        const face = this.work.ask({ type: 'face' });
        let F, b;
        try { [F, b] = await Promise.all([fields, baked]); } catch (err) {
          // (the worker kept the fields it had: the picture and its model stay, and what is asked of it next is of them)
          console.error(err); this.askedGen = this.builtGen; this.wantGen = this.builtGen; face.catch(() => {}); break;
        }
        Model.setModel(model);
        this.r.opt.lstar = Model.M.lumBase;
        this.builtGen = gen;
        this.F = F;
        this.r.setStarlight(F);
        this.baked = { [id]: b };
        if (id === this.lookId) this.r.setLook(b);
        this.r.opt.co.hold = false;   // (a new model finds its own range for the gas line, as a new view does)
        this.stats.rebuild = { ms: Math.round(now() - t0), fields: Math.round(F.ms), bake: Math.round(b.ms), n: (this.stats.rebuild ? this.stats.rebuild.n : 0) + 1 };
        face.then((f) => { if (this.builtGen !== gen) return; this.face = f; this.faceGen = gen; this.r.setFace(f); this.linesKey = ''; if (this.r.cut.kind) this.changed(); },
          (err) => { console.error(err); if (this.builtGen === gen) this.faceGen = gen; });   // (the old face kept, not waited for)
        // (done when nothing more is wanted: said before the word goes out, which the page reads; a change made on hearing it makes
        // its own way)
        last = this.builtGen === this.wantGen;
        if (last) this.building = false;
        this.changed();
        this.emit('model');
        if (last) return;
      }
    } finally { if (!last) this.building = false; }
  }
  bake(id) {
    if (this.fresh(id) || this.baking[id]) return;
    const gen = this.askedGen;
    this.baking[id] = this.work.ask({ type: 'bake', id, comp: this.coComp(), apart: this.apartWanted(id) }).then((b) => {
      this.baking[id] = null;
      const needed = id === this.lookId || (this.lookGo && this.lookGo.id === id);
      if (gen !== this.builtGen) { if (needed) this.bake(id); return; }
      if (id === 'co' && !sameComp(b.comp, this.coComp())) { this.bake(id); return; }   // (its components changed meanwhile)
      if (!!b.apart !== this.apartWanted(id)) { if (needed) this.bake(id); return; }      // (or the display settings: its parts apart, or no longer)
      this.baked[id] = b;
      if (id === this.lookId) { this.r.setLook(b); if (id === 'co') this.r.opt.co.hold = true; this.changed(); }
      this.request();
    }, (err) => { this.baking[id] = null; console.error(err); });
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
  camera(view = this.view) { return cameraOf(view, this.aspect); }

  // The cut: kind null, 'half' or 'quarter'; q, what its face shows: 'T', 'rho', 'layers', or 'none' for the cut alone; az, the
  // azimuth it faces in the disk's frame (degrees; renderer.js cutPlanes): the one given (a place's, a link's, a scene's), else the
  // one it has while a cut stays open (another kind or quantity of the same cut), else the eye's, as a cut is opened. From then on a
  // drag about the axis turns the disk with its cut (the owner: "in the cut's mode too, let the disk, the part cut, be turned").
  setCut(kind, q = this.r.cut.q, az = null) {
    const c = this.r.cut;
    if (az != null && Number.isFinite(az)) c.az = az;
    else if (kind && !c.kind) c.az = this.eyeAz();
    c.kind = kind || null;
    c.q = q;
    this.changed();
  }
  // the azimuth of the eye about the disk's axis, degrees: now, or of a view (camera.js)
  eyeAz(view = this.view) { return eyeAzOf(view); }

  setView(v) {
    Object.assign(this.view, v);
    if (this.r) this.r.opt.co.hold = false;   // (a new view finds its own range for the gas line)
    this.changed(true);
  }

  // The look: 'model', 'optical', 'mir', 'mm' or 'co'. The picture dips to dark and back (the old engine's lookDip, 0.6 s), the new look's tables taking over at
  // the darkest (and the dip waiting there for them, if they are not yet back from the worker); with `instant` (reduced motion) the
  // look is taken as soon as its tables are here. The automatic exposure is the model look's alone (the old aeOn); an observed look
  // has its fixed gain for the eye's distance (gain).
  setLook(id, { instant = false } = {}) {
    if (!LOOKS[id]) return false;
    const goal = this.lookGo ? this.lookGo.id : this.lookId;
    if (id === goal) return false;
    this.bake(id);
    const g = this.lookGo && !this.lookGo.instant ? this.lookGo : null;
    if (instant) {
      this.r.opt.dip = 1;
      if (this.fresh(id)) { this.lookGo = null; this.applyLook(id); } else this.lookGo = { id, instant: true };
      return true;
    }
    // (a change already past its darkest goes on from there; one before it changes only the look it will take)
    if (g && !g.done) g.id = id;
    else { const t = this.tnow(); this.lookGo = { id, t0: t - (g ? Math.max(DIP_MS - (t - g.t0), 0) : 0), done: false }; }
    this.request();
    return true;
  }

  applyLook(id) {
    if (id === this.lookId) return;   // (a change taken back before its darkest: the dip alone)
    this.lookId = id;
    this.r.setLook(this.baked[id]);
    this.ae.on = id === 'model';
    this.r.opt.co.hold = false;
    this.changed();
  }

  // The gas line's components, as the show panel has them (the old uComp.x, uComp.w and uCoEnv): its look is baked again when they
  // change (looks/co.js), at once if it is the one shown
  coComp() { const o = this.r ? this.r.opt : null; return { gas: !o || o.show[0] > 0, wind: !o || o.show[2] > 0, env: !o || o.env !== 0 }; }
  showChanged() {
    if (this.lookId === 'co' || (this.lookGo && this.lookGo.id === 'co')) this.bake('co');
    this.changed();
  }

  // The display settings (the page's palette.js; the first Disk Lab's opt.opac, box.diskColours, box.diskWindGain and opt.stars, its
  // rounds 13a, 14a, 18a-18d and 20n): see, the share seen of the gas, the pebbles, the wind, the envelope, the jet and the field
  // lines (1 wholly, 0 gone); cols, the model look's colours chosen ('#rrggbb' by the old keys disk, rock, ice, wind, jet, env and
  // field; none: the look's own); wind, the wind's brightness in the model look; stars, the number of the stars behind (both times
  // the defaults'). The renderer and the field lines take them at once (tuneSet). Where a look's tables must now keep the parts
  // apart, or need not any more, they are asked of the worker again and the picture follows when they are back (bake): until then it
  // is drawn from the tables it has. move: the picture drawn fast meanwhile, as for a view that moves (a slider dragged).
  setTune(t, move = false) {
    this.tuneSet(t);
    for (const id of new Set([this.lookId, this.lookGo ? this.lookGo.id : this.lookId])) if (LOOKS[id] && !this.fresh(id)) this.bake(id);
    this.changed(move);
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
    if (m) co.mode = mode;
    if (dv) co.v = v;
    co.hold = false;
    this.changed(dv && !m);
  }

  // The gas line's automatic range (the old coAim, found at once): the channel map's and moment 0's colours reach white at the base
  // (220 K, 730 K km/s) times k, from 1 to 30. A view keeps the base unless more than 2 % of its picture is white there (its display
  // luminance over 0.92, the old's blown share: a value over 0.930 of the top, where inferno passes 0.92); then k is set so that 1 % is
  // (the old searched in factors of 2 until the share was between 0.3 and 2 %). The meter's samples are the values themselves, so k
  // is found from one reading, from the base whatever the range before: a view's picture does not depend on the way it was reached.
  // A change of the components alone keeps the range (hold), so that the maps with and without one are compared at one range, as the
  // old's coHold; a new view, look, map or channel lets it go. True when it changed.
  coRead(L) {
    const co = this.r.opt.co;
    if (L.co !== co.mode || co.mode === 'm1' || !L.length || co.hold) return false;
    const T = 0.930, n = L.length;
    let over = 0;
    for (let i = 0; i < n; i++) if (L[i] > T) over++;
    let goal = 1;
    if (over / n > 0.02) { const s = Float32Array.from(L).sort(); goal = Math.min(30, Math.max(1, s[Math.min(n - 1, Math.floor(0.99 * n))] / T)); }
    if (Math.abs(goal / co.k - 1) < 0.02) return false;
    co.k = goal;
    return true;
  }

  // the observed looks' exposure: their gain from afar (the old LOOK_GAIN, reached between 8 and 60 au from the star and let go again
  // between 120 and 300 au), 1 in the model look
  gain(cam) {
    const g = this.r.look && this.r.look.gain;
    if (!g) return 1;
    const d = Math.hypot(...cam.pos);
    return Math.pow(g, ss(8, 60, d) * (1 - ss(120, 300, d)));
  }

  // the look's change under way: the dip (1 - 0.92 sin(pi u), as the old), the tables taken over at its middle; true while it lasts
  lookStep(t) {
    const g = this.lookGo;
    if (!g) return false;
    if (g.instant) { if (this.fresh(g.id)) { this.lookGo = null; this.applyLook(g.id); } else this.bake(g.id); return false; }
    let u = (t - g.t0) / DIP_MS;
    if (u >= 0.5 && !g.done) {
      if (this.fresh(g.id)) { g.done = true; this.applyLook(g.id); }
      else { g.t0 = t - 0.5 * DIP_MS; u = 0.5; this.bake(g.id); }   // (its tables not yet back: the dip waits at its darkest)
    }
    // (the still starts again at the dip's end, its frames since the darkest drawn fast; a video's were stills already, the dip only
    // in the display pass: kept, 1.2 s a change of look at 720p)
    if (u >= 1) { this.lookGo = null; this.r.opt.dip = 1; if (!this.manual) this.r.reset(); return true; }
    this.r.opt.dip = 1 - 0.92 * Math.sin(Math.PI * Math.max(u, 0));
    return true;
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
    let d = SPIN * (t1 - t0);
    if (this.follow >= 0) {
      const q = this.model.planets[this.follow];
      if (q && q.on) {
        const a = this.model.planetPosOf(q, t0), b = this.model.planetPosOf(q, t1);
        d = Math.atan2(b[1], b[0]) - Math.atan2(a[1], a[0]);
        d -= 2 * Math.PI * Math.round(d / (2 * Math.PI));
      } else if (!this.building) this.follow = -1;
      else return;
    }
    this.turn += d;
    this.r.opt.turn = this.turn;   // (the sky behind turned back by it: the stars hold still)
    Object.assign(this.view, turned(this.view, d));
    // (the cut turns with the eye here, so that its face stays where it is in the picture while the gas turns through it, as it did
    // when the cut followed the eye: only the visitor's own turn of the view shows the cut from another side)
    this.r.cut.az = turned({ az: this.r.cut.az }, d).az;
  }

  // the clock: its reading t (s), whether it runs, its speed
  setClock({ t, run, speed } = {}) {
    const c = this.clock;
    if (speed != null) c.speed = speed;
    if (run != null && run !== c.run) { c.run = run; c.at = 0; }
    if (t != null) c.t = t;
    if (this.r) this.r.opt.clock = c.t;
    this.changed();
  }

  // The engine's time (ms): the wall clock's, or a video's frame's (vt, video.js: its frames drawn one by one, each at its own time
  // whatever the time it takes), on which the model's clock, the look's dip, the field lines' fade and the exposure move
  tnow() { return this.vt ?? now(); }

  // Whether the clock alone is moving the picture (notes/gpu-lessons.md): capped at 30 fps (20 fps on a phone) so a running clock
  // does not spin the GPU at 60-120 Hz; drags, flights, look dips and wave eases run at the screen's full rate.
  clockOnly() { return !this.manual && this.clock.run && !this.moving && !this.lookGo && !this.wavesGo; }

  // A hidden tab (notes/gpu-lessons.md): stop the loop and drop any timing baselines or solo measurements spanning the pause, so
  // background durations never reach adapt() or bandCost(); resume only when unfinished work remains.
  setHidden(hidden) {
    const h = !!hidden;
    if (h === this.hidden) return;
    this.hidden = h;
    this.clock.at = 0; this.ae.t = 0; this.linesT = 0; this.lastFrame = 0; this.lastClock = 0;
    if (h) {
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
    const aeMore = this.ae.on && Math.abs(this.ae.goal - this.ae.ln) >= 0.004;
    if (this.clock.run || this.moving || this.lookGo || this.wavesGo || this.r.n < q.spp || this.r.meterQ || aeMore || (this.lines && this.lines.amp !== linesGoal)) {
      this.request();
    }
  }

  // something in the picture changed; `move` when it is the view (the picture is then drawn fast until it holds still)
  changed(move = false) {
    if (move) { this.moving = true; this.lastChange = this.tnow(); }
    if (this.r) this.r.reset();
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

  frame() {
    this.raf = 0;
    if (!this.r || this.lost || (!this.manual && this.hidden)) return;
    this.stats.raf = (this.stats.raf || 0) + 1;   // (for the record: animation frames)
    this.fit();
    // (a video's frame, man: drawn at the video's time, always as a still, at its own scale and frames averaged: shot)
    const t = this.tnow(), man = this.manual;
    if (this.moving && t - this.lastChange > 140) { this.moving = false; if (!man) this.r.reset(); }
    // while the clock runs every frame is a new moment, drawn as while the view moves, and blended into the frames before it at a
    // fixed weight (the renderer's ema), so that the march's noise still averages over a few frames without smearing the motion
    const c = this.clock;
    if (c.run) {
      const dt = (c.at ? Math.min((t - c.at) / 1000, 0.1) : 0) * CLOCK_RATE * c.speed * this.clockK();
      c.t += dt;
      c.at = t;
      this.r.opt.clock = c.t;
      if (dt) this.turnStep(c.t - dt, c.t);
      if (man && dt) this.r.reset();   // (a video's frame at a new moment: an average of its own)
    }
    // (the new look's first frames, from the dip's darkest to its end, are drawn as while moving: the dip's light rises over pictures,
    // not over a still being sent in bands; the still starts at its end, lookStep)
    const dipping = this.lookStep(t);
    if (this.wavesGo) this.wavesStep(t);
    this.lastClock = this.clockOnly() ? now() : 0;
    this.fast = !man && (this.moving || c.run || !!(this.lookGo && this.lookGo.done));
    this.r.ema = !man && c.run;
    const q = man || QUALITY[this.quality] || QUALITY.high;
    const still = man ? man.scale : this.stillScale();
    let scale = this.fast ? Math.min(this.moveScale, still) : still;
    // (a fast frame keeps the size it has while the adapted scale stays within 8 % of it: a new size is a new target, its average
    // started again, which while the clock runs would be every frame, the adapted scale drifting by a pixel or two)
    if (this.fast && this.r.scale <= still && Math.abs(scale / this.r.scale - 1) < 0.08) scale = this.r.scale;
    this.r.resize(this.size.w, this.size.h, scale);
    const cam = this.camera();
    const more = this.fast || this.r.n < q.spp;
    const easing = this.exposeStep(t, cam) || dipping;
    let done = false;
    if (this.fast) this.bandsDropped();
    // (a still frame in bands, one band a frame, while fewer than two are on their way: bandReady)
    if (more && (this.fast || this.bandReady())) {
      this.planetsNow(cam);
      this.r.opt.coMarch = this.fast ? CO_MOVE : q.coFine ? CO_FINE : CO_STILL;
      this.solo = !this.fences.length;   // (the GPU idle before this draw: its timer's reading is its own)
      this.timeBegin();
      done = this.r.draw(cam, this.fast ? 0 : this.bandRows());
      this.timeEnd();
      if (!this.fast) this.bandSent();
      if (done) { this.stats.frames++; this.r.present(cam); this.shown = true; this.stats.first = this.stats.first || now(); }   // (first: from the page's start)
      // a reading for the exposure: often while moving, at the start and the end of a still picture's refinement
      const metered = this.ae.on || (this.lookId === 'co' && this.r.opt.co.mode !== 'm1');
      if (metered && (this.fast ? t - this.ae.last > 90 : done && (this.r.n === 2 || this.r.n === q.spp))) { if (this.r.meter()) this.ae.last = t; }
    }
    // (the picture shown again for an exposure that eases or a new range, but not a first frame half sent: its other rows are not yet
    // of this picture)
    if (this.exposeRead()) this.shown = false;
    if (!done && (easing || this.shown === false) && this.r.n > 0) { this.r.present(cam); this.shown = true; }
    const fading = this.linesStep(t);
    this.drawLines(cam);
    this.emit('frame');
    if (more || easing || fading || this.r.meterQ || (this.lookGo && !this.lookGo.instant)) this.request();
    else this.emit('still');
  }

  // A video's frames (video.js): the page's loop stands aside, no animation frame of its own, and each frame is drawn to its end by
  // shot at the video's time. o: { spp, scale, coFine }, the frames averaged, the march's share of the pixels a side, the gas line's
  // finer march; null: the page's loop again, on the wall clock
  manualOn(o) {
    if (this.raf) { cancelAnimationFrame(this.raf); this.raf = 0; }
    if (this.clockTimer) { clearTimeout(this.clockTimer); this.clockTimer = 0; }
    this.bandsDropped();
    this.r.dropMeter();
    this.manual = { ...o };
    this.r.reset();
  }
  manualOff() {
    // (the engine's times were the video's, ahead of the wall clock or behind it: carried over, so that nothing jumps, the clock
    // backwards or the exposure the wrong way)
    const shift = now() - (this.vt ?? now());
    this.manual = null;
    this.vt = null;
    this.clock.at = 0; this.ae.t = 0; this.linesT = 0;
    this.lastChange += shift;
    if (this.lookGo && this.lookGo.t0 != null) this.lookGo.t0 += shift;
    if (this.wavesGo) this.wavesGo.t0 += shift;
    this.bandsDropped();
    this.r.dropMeter();
    this.changed();
  }
  // A video's frame: the state as it is set, at the video's time vt (ms), drawn to its end (its frames averaged, sent in bands as a
  // still's, at most two on their way: bandReady, each let through at an animation frame; a frame whose picture has not changed, a
  // hold's, is not drawn again), then shown and read at once. Resolves its pixels, or null when stopped (stop()) or the context lost.
  async shot(vt, stop = () => false) {
    if (!this.manual) return null;
    this.vt = vt;
    for (;;) {
      if (this.lost || stop()) return null;
      this.frame();
      if (this.r.n >= this.manual.spp && this.r.y === 0) break;
      await new Promise((ok) => requestAnimationFrame(ok));
    }
    if (this.lost || stop()) return null;
    this.r.present(this.camera());
    return this.r.pixels();
  }
  // nothing on its way from the worker that would change the picture (awaited: the model, the looks' tables, the cut's face), for a
  // video's frame: true, or false after ms
  async idle(ms = 60000) {
    const t0 = now();
    while (this.awaited()) {
      if (this.lost || now() - t0 > ms) return false;
      await new Promise((ok) => setTimeout(ok, 25));
    }
    return true;
  }

  // The planets for the march, as the old engine sets them (its frame, L9857-9862, and planetGlowSet, L7936-7944): the one shown close
  // up is the most visible, within 1.5 to 5 au of the eye for a planet at 3 au and in proportion to the orbit for the others, its
  // own disk drawn as a volume (uCpd); every planet a point of light from afar, which gives way to the close one's disk as it shows.
  planetsNow(cam) {
    const D = this.model, t = this.r.opt.clock || 0, eye = cam.pos;
    const ss = (a, b, x) => { const u = Math.min(Math.max((x - a) / (b - a), 0), 1); return u * u * (3 - 2 * u); };
    const planes = this.r.cutPlanes().filter((n) => n[3] > 0);
    const kept = (P) => !planes.length || !planes.every((n) => P[0] * n[0] + P[1] * n[1] + P[2] * n[2] > 0);
    let pV = null, pVis = 0, pPos = [0, 0, 0];
    for (const p of D.planets) {
      if (!(p.amp > 0)) continue;
      const pos = D.planetPosOf(p, t), k = p.a / D.PLANET.A, v = p.amp * (1 - ss(1.5 * k, 5 * k, Math.hypot(eye[0] - pos[0], eye[1] - pos[1], eye[2] - pos[2])));
      if (v > pVis) { pVis = v; pV = p; pPos = pos; }
    }
    const plG = new Float32Array(16);
    D.planets.forEach((p, i) => {
      if (i >= 4 || !(p.amp > 0)) return;
      const P = D.planetPosOf(p, t), w = p.amp * D.glowOf(p) * (p === pV ? 1 - ss(0.3, 0.8, pVis) : 1) * (kept(P) ? 1 : 0);
      plG.set([P[0], P[1], P[2], w], 4 * i);
    });
    this.r.planetU = { plV: [...pPos, pV && kept(pPos) ? pVis : 0], plG, cpd: pV ? D.cpdOf(pV) : new Float32Array(12) };
  }

  // The field lines fade in and out over 0.4 s when turned on or off; they are drawn in the model look only (the old engine's wantF).
  linesStep(t) {
    const L = this.lines, goal = L.on && this.lookId === 'model' ? 1 : 0, dt = Math.min(t - (this.linesT || t), 100);
    this.linesT = t;
    if (L.amp === goal) return false;
    L.amp = goal > L.amp ? Math.min(goal, L.amp + dt / 400) : Math.max(goal, L.amp - dt / 400);
    return true;
  }

  // The field lines over the picture, drawn again when the view, the size, the cut, the clock or their fade changes. They are
  // hidden where the cut takes the gas away, and behind the cut's face as much as it is opaque there (faceAlpha: the display
  // pass's opacity of the quantity shown; of the plane's face as much as is painted for this eye, at the paint's own opacity;
  // none with the cut alone, which paints no face).
  drawLines(cam) {
    const L = this.lines;
    if (!L) return;
    const k = this.r.cut.kind, fq = this.faceQ(), fo = this.faceOpt(), paint = this.r.cutPaint(cam), fa = this.r.opt.faceA ?? FACE_OPACITY;
    const key = [...cam.pos, ...cam.fwd, ...cam.up, this.size.w, this.size.h, k, fq, this.r.cut.az, fa, fo.magVis > 0, fo.jet, this.r.opt.clock || 0, L.amp, Model.M.parGen, Model.state.asym, L.see, L.tint, L.pebSee].join(',');
    if (key === this.linesKey) return;
    this.linesKey = key;
    const planes = this.r.cutPlanes().filter((n) => n[3] > 0), eye = cam.pos;
    const cut = planes.length ? (P) => !planes.every((n) => P[0] * n[0] + P[1] * n[1] + P[2] * n[2] > 0) : null;
    const face = planes.length && this.face && fq ? (P) => {
      const dx = P[0] - eye[0], dy = P[1] - eye[1], dz = P[2] - eye[2], tP = Math.hypot(dx, dy, dz), s = this.r.cutSpan(eye, [dx / tP, dy / tP, dz / tP]);
      if (!s || !(s.hi > 0 && s.hi < tP) || !(paint[s.exit] > 0)) return 0;
      return fa * paint[s.exit] * faceAlpha(this.face, this.grid, fq, s.p, fo);
    } : null;
    L.draw(cam, this.size.w, this.size.h, this.size.dpr, { time: this.r.opt.clock || 0, cut, face, slice: !!k });
  }
  // the face's quantity as the display pass numbers it (0: the cut alone) and what else its opacity takes (faceAlpha's o)
  faceQ() { return CUT_QS[this.r.cut.q] ?? 1; }
  faceOpt() { const o = this.r.opt; return { magVis: this.r.magVis || 0, faceR: o.faceR ?? 80, jet: o.show[3] > 0 && o.jet > 0 }; }

  // The automatic exposure, the old engine's rule (its AE: TARGET 0.46, BLOWN 0.02, PEAK 0.6, UP 8, MIN 0.01): the look is made
  // for an exposure of 1, which a view keeps unless the picture is too bright, its mean display level over 0.46 or more than 2%
  // of it blown out (then lowered until neither is, to 0.01 at most), or dim, its brightest part (the highest of cells about 1/24
  // of the picture across) under 0.6 (then raised until that part is at 0.6, 8 times at most, and never past the first rule).
  // The meter measures the scene before the exposure, so the exposure is found at once from one measurement: no trials. The star's
  // disk is not measured, and the star keeps its own light whatever the exposure (the display pass).
  exposeRead() {
    const L = this.r.meterRead();
    if (!L) return false;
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
    const a = this.ae, dt = Math.min(t - (a.t || t), 100);
    a.t = t;
    if (!a.on) { const e = this.gain(cam), was = this.r.opt.exposure; this.r.opt.exposure = e; return Math.abs(e / was - 1) > 1e-4; }
    const d = a.goal - a.ln;
    if (Math.abs(d) < 0.004) { a.ln = a.goal; this.r.opt.exposure = Math.exp(a.ln); return false; }
    a.ln += d * Math.min(1, dt / (this.fast || (this.manual && this.moving) ? 120 : 260));
    this.r.opt.exposure = Math.exp(a.ln);
    return true;
  }

  // The GPU time of each draw, where the browser lets us measure it: a moving frame's keeps the moving scale near its budget (adapt),
  // a still band's is the cost of its rows (bandCost). Without the timer the frame interval stands in while moving, the band's fence
  // at rest (bandReady).
  timeBegin() {
    const gl = this.r.gl, T = this.timer;
    this.frameStart = now();
    if (!T) return;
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
      else if (p.solo) this.bandCost(p.key, p.band, p.h, p.w, ns / 1e6);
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
  // Without the timer the time is a bound (bandReady), and a band found drawn soon after its sending (`quick`) took less than the bound,
  // perhaps much less: its rows are then taken as 0.7 times as dear as thought (never dearer than the bound), so that the bands grow
  // until one is not found so soon, whose bound then makes them smaller again: each band about the budget's work.
  // (Taken at the bound alone, a band of a sixteenth of the picture stayed one: 7 s for a still that the timer's bands make in 1.8.)
  bandCost(key, band, h, w, ms, quick = false) {
    const c = this.cost.get(key);
    if (!c || !band || !(ms > 0) || !(band[1] > band[0])) return;
    const per = ms / ((band[1] - band[0]) * w);
    const log = this.stats.bands || (this.stats.bands = []);   // (the last bands measured, for the record: ms, rows, quick)
    log.push([+ms.toFixed(2), band[1] - band[0], quick ? 1 : 0]);
    if (log.length > 256) log.shift();
    for (let b = Math.floor((band[0] * BAND_NB) / h); b < BAND_NB && (b * h) / BAND_NB < band[1]; b++) {
      const lo = Math.max(band[0], (b * h) / BAND_NB), hi = Math.min(band[1], ((b + 1) * h) / BAND_NB), f = (hi - lo) / (h / BAND_NB);
      const goal = quick ? Math.min(per, 0.7 * (c[b] > 0 ? c[b] : per)) : per;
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
      if (!this.timer && f.solo) this.bandCost(f.key, f.band, f.h, f.w, t - f.t, t - f.t < 20);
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

  // keep the moving frames near 9 ms of march: the cost goes with the pixels, so the scale goes with its square root
  adapt(ms, scale) {
    this.stats.ms = ms;
    if (!(ms > 0)) return;
    const want = scale * Math.sqrt(9 / ms);
    this.moveScale = Math.min(1, Math.max(0.25, 0.8 * this.moveScale + 0.2 * want));
  }

  // A point on the screen (CSS pixels from the top left) as a ray, and the first place along it where the gas hides what is
  // behind (half the light gone at the true opacity), or the point nearest the star along it if nothing does: a point the picture
  // shows, for the probe and for the double click's flight (view.js dbl). The part a cut removes is passed over, as the picture's
  // march passes it (shaders.js cutSpan: along a ray it is one span of t, or none): without that a tap beside the face's drawn
  // part, where the eye looks through the face at the gas behind, read the gas that is cut away (at the eye's own place where the
  // eye stands in it: the place of the disk's temperature), and a double click on the face flew to gas the picture does not show.
  // And where the gas at the eye itself hides what is behind (the eye in the disk, no cut shown), the point is half a step on from
  // the eye, under the tap: the eye's own point has no place in the picture (its card could not be shown, and a flight to it went
  // back from where it was).
  pick(px, py) {
    const cam = this.camera(), { w, h } = this.size.css;
    const nx = (px / w) * 2 - 1, ny = 1 - (py / h) * 2;
    const dir = [0, 1, 2].map((i) => cam.right[i] * nx * cam.tanX + cam.up[i] * ny * cam.tanY + cam.fwd[i]);
    const n = Math.hypot(...dir), rd = dir.map((x) => x / n), ro = cam.pos;
    const kT = this.look.kTrue * AU;
    // (the span of t the cut removes: none, unless a cut is shown and the ray passes through the part it takes away)
    const s = this.r.cutSpan(ro, rd), lo = s ? s.lo : -Infinity, hi = s ? s.hi : -Infinity;
    let t = 0, tau = 0;
    const tEnd = Math.min(700, 30 * cam.d);
    for (let i = 0; i < 2000 && t < tEnd; i++) {
      if (t >= lo && t < hi) { t = hi; continue; }   // (a span with no end leaves nothing along the ray: t is then past tEnd)
      const p = ro.map((x, k) => x + rd[k] * t), r = Math.hypot(...p);
      if (r < 0.0093) return { p, hit: 'star' };
      const ds = Math.max(0.004 * r, 2e-4);
      tau += kT * this.rhoAt(p) * ds;
      if (tau > 0.7) return { p: t > 0 ? p : ro.map((x, k) => x + rd[k] * 0.5 * ds), hit: 'gas' };
      t += ds;
    }
    const tc = Math.max(0, -(ro[0] * rd[0] + ro[1] * rd[1] + ro[2] * rd[2]));
    return { p: ro.map((x, k) => x + rd[k] * tc), hit: null };
  }

  // the ray through a point of the screen (CSS pixels)
  ray(px, py, cam = this.camera()) {
    const { w, h } = this.size.css, nx = (px / w) * 2 - 1, ny = 1 - (py / h) * 2;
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

  // The planet whose point of light is under a point of the screen (CSS pixels; within tol of it: the old engine's 12 for the probe,
  // its clickAt, L11315-11323, "the point only, so that a tap on the disk reaches the probe"), or null. Of the planets the picture
  // draws, where it shows them: not cut away and not behind the star (the old's kept and behindStar, L7098: the segment from the eye
  // to the planet passes within the star's radius of its centre). And, which the old engine did not ask: in sight through the gas, as
  // its name is (ui.js updateLabels: more than 0.15 of its light reaches the eye), and not behind the cut's face where a tap reads the
  // face (faceAt). Without these a tap on the disk seen edge-on, or on the face, read a planet that the picture hides there.
  // Beside the point, the planet's own disk as the picture draws it (out to cpdState's rOut, in the midplane): a tap on it gives the
  // midplane's point under the tap (hit: 'cpd'), where the old page's probe read the gap's gas and the planet's disk about it.
  planetNear(px, py, tol = 12) {
    const D = this.model, cam = this.camera(), eye = cam.pos, t = this.r.opt.clock || 0;
    const planes = this.r.cutPlanes().filter((n) => n[3] > 0);
    const kept = (P) => !planes.length || !planes.every((n) => P[0] * n[0] + P[1] * n[1] + P[2] * n[2] > 0);
    const face = this.faceAt(px, py), dFace = face ? Math.hypot(face.p[0] - eye[0], face.p[1] - eye[1], face.p[2] - eye[2]) : Infinity;
    const { rd } = this.ray(px, py, cam), tm = Math.abs(rd[2]) > 1e-6 ? -eye[2] / rd[2] : -1, X = tm > 0 ? [eye[0] + rd[0] * tm, eye[1] + rd[1] * tm, 0] : null;
    let own = null;
    for (let i = 0; i < D.planets.length; i++) {
      const p = D.planets[i];
      if (!p.on) continue;
      const P = D.planetPosOf(p, t), q = this.project(P, cam), at = Math.hypot(px - q.x, py - q.y) < tol;
      if (!q.front || !kept(P) || !(at || (!own && X && Math.hypot(X[0] - P[0], X[1] - P[1]) < D.cpdState(p).rOut))) continue;
      const v = [P[0] - eye[0], P[1] - eye[1], P[2] - eye[2]], dd = v[0] * v[0] + v[1] * v[1] + v[2] * v[2];
      const u = -(eye[0] * v[0] + eye[1] * v[1] + eye[2] * v[2]) / dd;
      if (u > 0 && u < 1 && Math.hypot(eye[0] + u * v[0], eye[1] + u * v[1], eye[2] + u * v[2]) < D.MAG.RS) continue;
      if (Math.sqrt(dd) > dFace || !(this.seen(P, cam, 48, true) > 0.15)) continue;
      if (at) return { p: P, hit: 'planet', i };
      own = { p: X, hit: 'cpd', i };
    }
    return own;
  }

  // What the model says at a point, for the probe: the old engine's probe (model/disk.js), and tau* = e^x. With the point's azimuth
  // at the model's clock, for a planet's own disk there, and the jet as the picture has it: shown, and in a look that draws it (the
  // old engine's jetAmp and JET.LOOK, L12196; the cut's face paints the jet's region by the same switch, renderer.js uJetF)
  probe(p) {
    const o = this.r.opt, R = Math.hypot(p[0], p[1]), jet = o.show[3] > 0 ? o.jet * ((this.r.look && this.r.look.jet) ?? 1) : 0;
    const v = this.model.probe(R, p[2], { phi: Math.atan2(p[1], p[0]), t: o.clock || 0, jet });
    return { ...v, tau: Math.exp(v.x) };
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

  // A point in au to CSS pixels: { x, y, z (distance along the view), front }
  project(p, cam = this.camera()) {
    const v = [p[0] - cam.pos[0], p[1] - cam.pos[1], p[2] - cam.pos[2]];
    const z = v[0] * cam.fwd[0] + v[1] * cam.fwd[1] + v[2] * cam.fwd[2];
    const x = (v[0] * cam.right[0] + v[1] * cam.right[1] + v[2] * cam.right[2]) / (z * cam.tanX);
    const y = (v[0] * cam.up[0] + v[1] * cam.up[1] + v[2] * cam.up[2]) / (z * cam.tanY);
    const { w, h } = this.size.css;
    return { x: (x + 1) * 0.5 * w, y: (1 - y) * 0.5 * h, z, front: z > 1e-6 };
  }

  // how much of the light from a point reaches the eye (the true opacity along the way), for labels
  seen(p, cam = this.camera(), n = 48, body = false) {
    // (the gas hides at its true opacity in the model look and in visible light, 17 times less in the mid-infrared; in the millimetre
    // nothing. What the model look draws through the gas's body, the planet, at the body's soft opacity, as it is drawn)
    const kG = this.lookId === 'model' ? (body ? this.look.kSoft : this.look.kTrue) : LOOKS[this.lookId].params.kGas || 0;
    if (!kG) return 1;
    const kT = kG * AU, ro = cam.pos;
    const v = [p[0] - ro[0], p[1] - ro[1], p[2] - ro[2]], L = Math.hypot(...v);
    let tau = 0;
    // samples crowded toward both ends, where the gas near the point and near the eye changes fastest
    for (let i = 0; i < n; i++) {
      const s = (i + 0.5) / n, u = 0.5 - 0.5 * Math.cos(Math.PI * s), du = 0.5 * Math.PI * Math.sin(Math.PI * s) / n;
      const q = [ro[0] + v[0] * u, ro[1] + v[1] * u, ro[2] + v[2] * u];
      tau += kT * this.rhoAt(q) * L * du;
      if (tau > 20) break;
    }
    return Math.exp(-tau);
  }

  // the picture as it is now (after the still picture is done, for saving)
  pixels() { return this.r.pixels(); }

  get fov() { return FOV; }
}
