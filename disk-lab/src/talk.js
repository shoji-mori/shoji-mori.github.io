// Talks: the built-in moves, the scenes and the presenter (the first Disk Lab's round 11a, its app.js L3364-3900; its owner:
// 「プレゼンに使われるといい」「視点移動アニメーションの実装かなあ」). A move plays at once from the view as it is: flights (view.js
// flightPath), the clock's time-lapse, or the looks in turn, at the presenter's pace. The scenes are views with what they show (the
// link's form, state.js): named, ordered, kept on this device and shared as a link (#seq=); played one after another, or stepped
// through by the presenter: the picture alone, full screen, the scenes (with none of one's own, the places) on a clicker's
// keys, the screen kept awake.

import { PLACES, placeById, placeView, sideD } from './places.js';
import { placePlanets } from './planets.js';
import { defaults, fromHash, toHash, SHOW_KEYS } from './state.js';
import { aroundToLink } from './engine/surroundings.js';
import { parToLink } from './params.js';
import { turned } from './engine/camera.js';
import { bigLettering } from './lettering.js';
import { MAX_SCENES, oldList, isOldLink, oldFromLink, oldOnDevice } from './oldscenes.js';

export const MOVES = ['orbit', 'rise', 'powers', 'planet', 'timelapse', 'looks'];
export const PACES = { slow: 0.6, normal: 1, fast: 1.7 };   // the presenter's pace: the flights' and the moves' times divided by it
export const TIMELAPSE = { speed: 10, ms: 10000 }, LOOK_MS = 4000, LOOK_TOUR = ['model', 'optical', 'mir', 'mm'];
export const HOLD_S = 3;
export { MAX_SCENES };
const KEEP = 'dl-next-scenes', KEEP_PREV = 'dl-next-scenes-prev', KEEP_CLEAR = 'dl-next-scenes-cleared', KEEP_PACE = 'dl-next-pace';

// a list of scenes as kept or linked: { v: 1, scenes: [{ name, h }] }, each h a link's hash without its '#' (checked: strings,
// at most MAX_SCENES)
const checked = (o) => (o && Array.isArray(o.scenes) && o.scenes.length <= MAX_SCENES
  ? o.scenes.filter((s) => s && typeof s.h === 'string' && s.h.length < 2000).map((s) => ({ name: String(s.name || '').slice(0, 80), h: s.h }))
  : null);
const oversized = o => [o?.scenes, o?.keys].some(list => Array.isArray(list) && list.length > MAX_SCENES);
const write = (key, scenes) => localStorage.setItem(key, JSON.stringify({ v: 1, scenes }));
const read = (key) => { try { return checked(JSON.parse(localStorage.getItem(key) || 'null')); } catch { return null; } };
// base64url of UTF-8 text, and back (the scenes in a link)
// (the bytes made a string in pieces: a long list's 60 kB at once would be too many arguments for one call)
const b64 = (t) => {
  const u = new TextEncoder().encode(t);
  let s = '';
  for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const unb64 = (t) => new TextDecoder().decode(Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)));
const samePlanets = (a, b) => a.length === b.length && a.every((p, i) => p[0] === b[i][0] && p[1] === b[i][1] && p[2] === b[i][2]);
// a scene's link: the link's form without the language, the place and the display settings (the old page's scenes left the
// settings as the presenter has them)
const linkOf = (st, view) => toHash(st, view).replace(/^#/, '').split('&').filter((x) => !/^(lang|place|op|col|wb|stars|faceop)=/.test(x)).join('&');
// the first Disk Lab's list (its file, its link or its list on this device, parsed: oldscenes.js) as a list of ours and its pace,
// or null
const fromOld = (o) => { const L = oldList(o); return L ? { list: L.scenes.map((x) => ({ name: x.name, h: linkOf(x.st, x.view) })), o: { pace: L.pace } } : null; };

export class Talk {
  constructor(app) {
    this.app = app;
    this.playing = '';                 // a move's name, 'play' (the scenes one after another), or ''
    this.token = 0;                    // what plays: a stop moves it on, and what was playing finds it changed
    this.sleepers = new Set();
    this.lapse = null;                 // the clock as it was before a time-lapse
    this.tourLook = '';                // the look a tour of the looks started from
    let pace = 'normal';
    try { pace = localStorage.getItem(KEEP_PACE) || 'normal'; } catch { /* private storage */ }
    this.pace = Object.hasOwn(PACES, pace) ? pace : 'normal';
    this.scenes = read(KEEP) || [];
    this.presenting = false;
    this.at = -1;                      // the presenter's scene (or place, or stage) now
    this.tells = false;                // whether the presenter goes through the stages of "how planets form" (story.js): begun while it was told
    this.lastPress = 0;
    this.wasFull = false;              // full screen seen while presenting (its end, the browser's own Esc, ends the presenter)
    this.wake = null;
    document.addEventListener('fullscreenchange', () => this.fullChanged());
    document.addEventListener('webkitfullscreenchange', () => this.fullChanged());
    document.addEventListener('visibilitychange', () => { if (this.presenting && document.visibilityState === 'visible') this.keepAwake(true); });
    window.addEventListener('resize', () => { if (this.presenting) this.talkK(); });
  }

  get k() { return PACES[this.pace] || 1; }
  // the visitor moved the eye: a move that flies, or the scenes in turn, gives way (the clock's time-lapse and the looks in turn go
  // on: they leave the eye to the visitor)
  userMoved() { if (this.playing && this.playing !== 'timelapse' && this.playing !== 'looks') this.stop(false); }
  get w() { return this.app.words.talk; }
  changed() { this.app.ui.talkShown(); }

  // ---- what plays ----
  sleep(ms) {
    return new Promise((ok) => { const wake = () => { clearTimeout(t); this.sleepers.delete(wake); ok(); }; const t = setTimeout(wake, ms); this.sleepers.add(wake); });
  }
  // stopped: its waits woken, its flight left where the eye is (view: the eye's own motions stopped too, unless the visitor's own
  // move stops it), the clock given back from a time-lapse
  stop(view = true) {
    this.token++;
    for (const wake of [...this.sleepers]) wake();
    if (view) this.app.control.stop();
    this.endLapse();
    if (this.playing) { this.playing = ''; this.tourLook = ''; this.changed(); }
  }
  endLapse() {
    const l = this.lapse;
    this.lapse = null;
    if (!l) return;
    const e = this.app.engine;
    if (Math.abs(e.clock.speed - TIMELAPSE.speed) < 1e-6) this.app.setClock({ speed: l.speed, run: l.run });
  }
  setPace(p) {
    if (!Object.hasOwn(PACES, p)) return;
    this.pace = p;
    try { localStorage.setItem(KEEP_PACE, p); } catch { /* private storage */ }
    this.changed();
  }

  // a move's flights from the view and the state now (the old moveLegs, L3567-3577): each { to, o } for flightPath, with what is
  // set as it leaves (show, set: read alone, the legs change nothing, so that the video counts its frames from them)
  legs(name) {
    const v = this.app.engine.view, k = this.k;
    if (name === 'orbit') return [{ to: {}, o: { duration: 24000, turns: 1, pace: k } }];
    // (from the side as the angle button has it: the whole disk, about the star, unless a cut is looked into; ui.js angleTo)
    if (name === 'rise') {
      const far = sideD(this.app.engine.aspect, this.app.diskK()), out = !this.app.state.cut.kind && v.d < 0.99 * far;
      const side = { to: { el: 2, ...(out ? { d: far, tx: 0, ty: 0, tz: 0 } : {}) }, o: { pace: k }, ...(out ? { set: () => { this.app.engine.follow = -1; } } : {}) };
      return [...(out || Math.abs(v.el - 2) > 1 ? [side] : []), { to: { el: 89 }, o: { duration: 6000, pace: k } }];
    }
    // (the zoom from afar to the star, steady at a factor of ten in 2.4 s, the old page's pace over its 7.7 e-folds: in the model look from
    // the Galaxy, 25 e-folds, the disk's place in its middle all the way; in the others, which do not draw it, from 340 au as before)
    if (name === 'powers') {
      const far = this.app.farthest() > 1e6, d = far ? 1.25e10 : 340;
      return [{ to: { el: far ? 42 : 14, az: v.az, d, tx: 0, ty: 0, tz: 0 }, o: { pace: k }, show: { env: true, cloud: true } }, { to: { el: 22, d: 0.15 }, o: { duration: 1035 * Math.log(d / 0.15), steady: true, pace: k } }];
    }
    if (name === 'planet') {
      // (what the planet's place shows, set as the first leg leaves, as the old page's leg did: its look, its field lines, its planets;
      // the planet it frames as the place will have it, where it is now)
      const p = this.app.planetAt(-1, placePlanets(placeById('planet'), this.app.state.planets) || this.app.state.planets), R = Math.hypot(p.x, p.y) || 10;
      const there = placeView(placeById('planet'), this.app.engine.aspect, p, this.app.state.waves);
      // (first from high over its gap, the star at one side and the planet at the other, on the side the eye comes from, so that the two
      // flights turn the same way: the old page's first leg, 17 au outside the planet and 16 degrees up, stands behind the outer disk,
      // which hides both, and its second came in through the gas)
      const back = Math.min(45, Math.max(-45, ((v.az - there.az) % 360 + 540) % 360 - 180));
      return [{ to: { el: 40, az: there.az + back, d: 2.7 * R * Math.max(1, 1.6 / this.app.engine.aspect), tx: 0.75 * p.x, ty: 0.75 * p.y, tz: 0 }, o: { pace: k }, set: () => this.app.placeShows(placeById('planet')) },
        { to: there, o: { pace: k } }];
    }
    return [];
  }

  // a move, played at once from the view as it is (its button again stops it)
  async move(name) {
    const again = this.playing === name;
    if (!again && this.legs(name).length) this.app.stepAway();
    this.stop();
    if (again || !MOVES.includes(name)) return;
    const token = this.token, app = this.app;
    this.playing = name;
    app.clearPlace();
    // (a move that takes the eye to other scales leaves the place's words behind; the planet's move ends at its place, its words then)
    if (name === 'powers' || name === 'planet') { if (app.story?.on) app.story.end(); app.ui.hideCaption(); }
    if (name === 'powers') app.engine.follow = -1;   // (it leaves the planet followed for the star)
    this.changed();
    if (name === 'timelapse') {
      const e = app.engine;
      this.lapse = { speed: e.clock.speed, run: e.clock.run };
      app.setClock({ speed: TIMELAPSE.speed, run: true });
      await this.sleep(TIMELAPSE.ms / this.k);
      if (token === this.token) this.endLapse();
    } else if (name === 'looks') {
      const order = LOOK_TOUR.filter((l) => l !== app.state.look).concat(app.state.look);
      this.tourLook = app.state.look;
      for (let i = 0; i < order.length && token === this.token; i++) { app.setLook(order[i]); if (i < order.length - 1) await this.sleep(LOOK_MS / this.k); }
    } else {
      // (the legs' places are where the move began, the planet's where it was: turned as far as the eye has turned since with the clock
      // (a planet followed, or the slow spin), so that each leg goes where its place is when it leaves; engine.js turnStep)
      const turn0 = app.engine.turn;
      for (const leg of this.legs(name)) {
        if (token !== this.token) break;
        this.leave(leg);
        if (!(await app.control.fly(turned(leg.to, app.engine.turn - turn0), leg.o))) break;
      }
    }
    if (token === this.token) {
      if (name === 'planet') { app.state.place = 'planet'; app.ui.placeTitle(); app.ui.showCaption('planet'); }
      this.playing = ''; this.tourLook = ''; this.changed(); app.writeHash();
    }
  }

  // what a move's leg sets as it leaves
  leave(leg) {
    const app = this.app;
    if (leg.show) for (const [s, on] of Object.entries(leg.show)) if (app.state.show[s] !== on) app.setShow(s, on);
    if (leg.set) leg.set();
  }

  // ---- the scenes ----
  // the scenes kept on the device, and the panel shown again (shown: not for a name typed in its own field, which shows it already:
  // the panel made again on the field's change, when a button is pressed, would take that button away under the press)
  keep(shown = true) {
    // A changed list invalidates the next index, including while holding a scene.
    if (shown && this.playing === 'play') this.stop();
    try { write(KEEP, this.scenes); } catch { this.app.ui.toast(this.w.keepFailed, 4000); }
    if (shown) this.changed();
  }
  // the view as a scene: the link's hash, without the language and the place (a scene is a view; its words are the presenter's)
  // (nor the display settings, op=, col=, wb= and stars=, palette.js: the old page left them out of its scenes, "a scene is a view,
  // not a palette", and a scene played leaves them as the presenter has them: before() below does not set them)
  hashNow() {
    this.app.state.follow = this.app.engine.follow >= 0;
    this.app.state.cut.az = this.app.engine.cutTo.az;   // (the azimuth the cut faces now: main.js writeHash)
    return linkOf(this.app.state, this.app.engine.view);
  }
  add() {
    if (this.scenes.length >= MAX_SCENES) { this.app.ui.toast(this.w.full(MAX_SCENES), 3000); return; }
    const pl = this.app.state.place, told = this.app.story?.stage, w = this.app.words;
    const name = told ? w.story.stages[told.id].title : pl && w.places[pl] ? w.places[pl].title : this.w.viewN(this.scenes.length + 1);
    this.scenes.push({ name, h: this.hashNow() });
    this.keep();
  }
  rename(i, name) { if (this.scenes[i]) { this.scenes[i].name = String(name).slice(0, 80); this.keep(false); } }
  shift(i, k) {
    const j = i + k;
    if (!this.scenes[i] || !this.scenes[j]) return;
    [this.scenes[i], this.scenes[j]] = [this.scenes[j], this.scenes[i]];
    this.keep();
  }
  remove(i) { this.scenes.splice(i, 1); this.keep(); }
  backup(key) {
    try { write(key, this.scenes); return true; }
    catch { this.app.ui.toast(this.w.backupFailed, 4000); return false; }
  }
  clear() {
    if (!this.scenes.length || !this.backup(KEEP_CLEAR)) return;
    this.scenes = [];
    this.keep();
  }
  hasPrev() { return !!read(KEEP_PREV)?.length; }
  hasCleared() { return !!read(KEEP_CLEAR)?.length; }
  // The first Disk Lab's list on this device, while there is none here: its number of scenes (0 for none), and the list taken in
  // (the talk's panel offers it, ui.js)
  oldWaiting() { if (this.scenes.length) return 0; const got = fromOld(oldOnDevice()); return got ? got.list.length : 0; }
  takeOld() {
    const got = fromOld(oldOnDevice());
    if (!got) return false;
    if (!this.take(got.list, got.o)) return false;
    this.app.ui.toast(this.w.loaded(got.list.length), 4000);
    return true;
  }
  restoreCleared() { this.restore(KEEP_CLEAR); }
  restore(key = KEEP_PREV) {
    const prev = read(key);
    if (!prev || !prev.length) return;
    // Keep the only copy of the original until the main list accepts it.
    // If swapping the backup fails, put the current list back on disk too.
    try { write(KEEP, prev); }
    catch { this.app.ui.toast(this.w.restoreFailed, 4000); return; }
    if (!this.backup(key)) { this.keep(false); return; }
    if (this.playing === 'play') this.stop();
    this.scenes = prev;
    this.changed();
    this.app.ui.toast(this.w.restored, 2500);
  }
  // the scenes as a link (with the pace), and a link's scenes taken in (the list there was kept to be brought back)
  link() {
    const u = new URL(location.href);
    u.hash = 'seq=' + b64(JSON.stringify({ v: 1, pace: this.pace, scenes: this.scenes }));
    return u.href;
  }
  // (true or false; for the first Disk Lab's link, whose list is inflated as it is read, a promise of it)
  fromLink(v) {
    if (isOldLink(v)) return oldFromLink(v).then((o) => this.linked(fromOld(o), o));
    let list = null, o = null;
    try { o = JSON.parse(unb64(v)); list = checked(o); } catch { /* not ours */ }
    return this.linked(list && { list, o }, o);
  }
  linked(got, input) {
    if (!got || !got.list.length) { this.app.ui.toast(oversized(input) ? this.w.full(MAX_SCENES) : this.w.linkFailed, 4000); return false; }
    if (!this.take(got.list, got.o)) return false;
    this.app.ui.toast(this.w.fromLink(got.list.length), 5000);
    return true;
  }
  // (a list from a link or a file in place of this one, which is kept to be brought back; a play of the old list stops)
  take(list, o) {
    if (this.playing) this.stop();
    if (this.scenes.length && !this.backup(KEEP_PREV)) return false;
    this.scenes = list;
    if (o && Object.hasOwn(PACES, o.pace)) this.pace = o.pace;   // (a file's or a link's: only a pace of ours)
    this.keep();
    return true;
  }
  // the scenes as a file and a file's scenes taken in (the old page's seqSave and its file: disk-lab-scenes-<date>.json, the list
  // with the pace; a file of the old page's is read as its scenes are here, oldscenes.js)
  save() {
    if (!this.scenes.length) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify({ v: 1, pace: this.pace, scenes: this.scenes }, null, 1)], { type: 'application/json' }));
    const d = new Date(), two = (n) => String(n).padStart(2, '0');   // (the day here, not in UTC)
    a.download = `disk-lab-scenes-${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}.json`;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  async open(file) {
    let list = null, o = null;
    try { if (file.size < 1 << 20) { o = JSON.parse(await file.text()); list = checked(o); } } catch { /* not ours */ }
    if (!list) { const old = fromOld(o); if (old) ({ list, o } = old); }
    if (!list || !list.length) { this.app.ui.toast(oversized(o) ? this.w.full(MAX_SCENES) : this.w.loadFailed, 4000); return false; }
    if (!this.take(list, o)) return false;
    this.app.ui.toast(this.w.loaded(list.length), 4000);
    return true;
  }

  // A scene shown: the model (the planets, the values and the one-sided wind: made again in the worker), what is shown, the look
  // with its map, the cut, the clock; then the flight to its view. A look dearer than the one shown (the gas line's) is taken on
  // arrival, so that the flight is no dearer than both its ends (the old guard's rule).
  async show(sc, { fly = true } = {}) {
    const app = this.app, st = this.stateOf(sc), token = this.token;
    const late = this.before(st);
    let there = true;
    if (st.view) there = fly && !app.reduce ? await app.control.fly(st.view, { pace: this.k }) : (app.control.stop(), app.engine.setView(st.view), true);
    if (token !== this.token) return false;   // (another scene was asked for meanwhile: its look is its own)
    if (late) late();
    app.writeHash();
    return there;
  }
  // a scene's state, as its link gives it
  stateOf(sc) { return fromHash(defaults(), '#' + sc.h); }
  // what a scene sets before its flight (show, and the video's scenes: video.js); returns what is left for its arrival, or null
  before(st) {
    const app = this.app;
    app.clearPlace();
    // (a stage of "how planets form", story.js, brings its own planets, look and cut)
    const told = app.story && st.stage;
    if (!told) app.story?.leave();
    if (!told && !samePlanets(st.planets, app.state.planets)) app.setPlanets(st.planets);
    if (!told) app.engine.follow = st.view && st.follow ? app.state.planets.findIndex((q) => q[1]) : -1;   // (before its flight, which turns with it)
    if (parToLink(st.par) !== parToLink(app.state.par)) app.setParams(st.par);
    if (!!st.asym !== !!app.state.asym) app.setAsym(st.asym);   // (the one-sided wind, the model's as they are: the old scenes' asym)
    if (aroundToLink(st.around) !== aroundToLink(app.state.around)) app.setAround(st.around);
    if (SHOW_KEYS.some((k) => app.state.show[k] !== st.show[k])) { Object.assign(app.state.show, st.show); app.applyShow(); }
    if (!!st.waves !== !!app.state.waves) app.setWaves(st.waves, { fly: false });
    const late = st.look === 'co' && app.state.look !== 'co';
    const looks = () => {
      if (st.look !== app.state.look) app.setLook(st.look);
      if (st.look === 'co') app.setCo(st.co);
      if (st.look !== 'model' && st.beam !== app.state.beam) app.setBeam(st.beam);
      // (the cut faces as the scene has it: its own azimuth, or as opened from its view)
      const az = st.cut.kind ? st.cut.az ?? (st.view ? app.engine.cutAz(st.cut.kind, st.view) : null) : null;
      if ((st.cut.kind || null) !== (app.state.cut.kind || null) || st.cut.q !== app.state.cut.q || (az != null && az !== app.engine.cutTo.az)) app.setCut(st.cut.kind, st.cut.q, az, !!st.view);
    };
    if (told) app.story.start(st.stage, { view: st.view, step: false, quiet: !app.ui.tour?.story, fly: false });
    else if (!late) looks();
    app.setClock({ t: st.time.t, speed: st.time.speed, run: false });
    return late ? looks : null;
  }
  async go(i) {
    if (this.scenes[i]) this.app.stepAway();
    this.stop();
    if (this.scenes[i]) await this.show(this.scenes[i]);
  }
  // the scenes one after another (with none of one's own, the places), each held HOLD_S once there
  async play() {
    const again = this.playing === 'play';
    if (!again) this.app.stepAway();
    this.stop();
    if (again) return;
    const token = this.token, n = this.count();
    this.playing = 'play';
    this.changed();
    try {
      for (let i = 0; i < n && token === this.token; i++) {
        if (!(await this.step0(i)) || token !== this.token) break;
        if (i < n - 1) await this.sleep(1000 * HOLD_S);
      }
    } finally {
      if (token === this.token) { this.playing = ''; this.changed(); }
    }
  }
  count() { return this.tells ? this.app.story.list.length : this.scenes.length || PLACES.length; }
  // the i-th of the list stepped through: a scene, or a place
  step0(i) {
    if (this.tells) { this.app.story.go(i); return true; }
    if (this.scenes.length) return this.show(this.scenes[i]);
    return this.app.goPlace(PLACES[i].id, { pace: this.k, step: false });
  }
  nameOf(i) { return this.tells ? this.app.words.story.stages[this.app.story.list[i].id].title : this.scenes.length ? this.scenes[i].name : this.app.words.places[PLACES[i].id].title; }

  // ---- the presenter ----
  // (the old present, L3655-3670: full screen where the browser allows it, else the window; the screen kept awake)
  present(on) {
    on = !!on;
    if (on === this.presenting) return;
    this.stop();
    this.app.ui.qrClose();
    this.presenting = on;
    this.at = -1;
    const root = document.getElementById('app');
    root.toggleAttribute('data-present', on);
    this.talkK();
    this.app.ui.foldKey();
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    if (on) {
      const ui = this.app.ui;
      ui.stopPicking();
      ui.toggle(null);
      const { story } = this.app;
      this.tells = !!story?.on;
      this.app.course?.hide(); if (this.tells) { if (story.closed) story.go(story.i); this.at = story.i; ui.tour = null; }   // (the story goes on, without its words)
      ui.hideCaption();   // (and the tour with it)
      ui.showTold();
      this.wasFull = !!(document.fullscreenElement || document.webkitFullscreenElement);
      this.fullscreen(true);
      this.keepAwake(true);
      this.hud(this.w.presentHint, '');
    } else {
      root.classList.remove('still');
      this.fullscreen(false);
      this.black(false);
      this.keepAwake(false);
      this.hud('', '');
      if (this.tells && this.app.story.on) { this.app.ui.tour = { i: this.app.story.i, story: true }; this.app.ui.showStage(); }
      this.tells = false;
    }
    this.changed();
  }
  // the key's and the scale's size for the room while presenting (style.css: their scale), by the stage's shorter side as the picture's
  // lettering for a talk (lettering.js bigLettering: 1 up to 520 px, 2.1 on a 1080p screen); none otherwise
  talkK() {
    const root = document.getElementById('app');
    if (this.presenting) root.style.setProperty('--talk-k', String(+bigLettering(innerWidth, innerHeight).toFixed(3)));
    else root.style.removeProperty('--talk-k');
    if (this.app.ui) { this.app.ui.layoutRail(); this.app.ui.updateRail(); }
  }
  fullscreen(on) {
    const de = document.documentElement, full = document.fullscreenElement || document.webkitFullscreenElement;
    try {
      const r = on ? !full && (de.requestFullscreen || de.webkitRequestFullscreen)?.call(de, { navigationUI: 'hide' })
        : full && (document.exitFullscreen || document.webkitExitFullscreen)?.call(document);
      if (r && r.catch) r.catch(() => {});   // (refused: the window then)
    } catch { /* the window then */ }
  }
  // (the browser's own Esc leaves full screen, and the presenter with it)
  fullChanged() {
    const full = !!(document.fullscreenElement || document.webkitFullscreenElement);
    if (full) this.wasFull = true;
    else if (this.wasFull && this.presenting) this.present(false);
  }
  async keepAwake(on) {
    try {
      if (on && navigator.wakeLock && !this.wake) { this.wake = await navigator.wakeLock.request('screen'); this.wake.addEventListener('release', () => { this.wake = null; }); }
      else if (!on && this.wake) { const w = this.wake; this.wake = null; await w.release(); }
    } catch { /* not allowed here: the system's own sleep then */ }
  }
  black(on) { document.getElementById('app').toggleAttribute('data-black', !!on); }
  // the scene's name and its number, for 4 s
  hud(caption, count) {
    const el = document.getElementById('hud');
    el.querySelector('.cap').textContent = caption;
    el.querySelector('.n').textContent = count;
    el.classList.toggle('on', !!(caption || count));
    clearTimeout(this.hudT);
    if (caption || count) this.hudT = setTimeout(() => el.classList.remove('on'), 4000);
  }
  // the next or the one before (k), or the first or the last (to): a second press within 0.4 s of the last, while flying, lands at
  // once and goes on
  async stepBy(k, to = null) {
    const n = this.count(), now = performance.now();
    if (this.app.control.flight && now - this.lastPress < 400) this.app.control.land();
    this.lastPress = now;
    const i = to != null ? to : Math.min(n - 1, Math.max(0, this.at + k));
    if (i === this.at && to == null) { if (k > 0) this.hud(this.w.last, `${n} / ${n}`); return; }
    this.app.ui.qrClose();
    this.stop();
    this.at = i;
    this.black(false);
    this.hud(this.tells ? '' : this.nameOf(i), `${i + 1} / ${n}`);   // (a stage's title stays on the picture: ui.js showTold)
    await this.step0(i);
  }
  // the presenter's keys (taken before the page's: a capture on the window), true when taken
  key(ev) {
    if (!this.presenting) return false;
    const k = ev.key;
    if (['ArrowRight', 'ArrowDown', 'PageDown', 'Enter'].includes(k)) this.stepBy(1);
    else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(k)) this.stepBy(-1);
    else if (k === 'Home') this.stepBy(0, 0);
    else if (k === 'End') this.stepBy(0, this.count() - 1);
    else if (k === 'b' || k === 'B' || k === '.') this.black(!document.getElementById('app').hasAttribute('data-black'));
    else if (k === 'f' || k === 'F') this.fullscreen(true);
    else if (k === 'q' || k === 'Q') this.app.ui.qrShow(true);
    else if (k === 'Escape') { if (this.app.ui.qrOpen) this.app.ui.qrClose(); else this.present(false); }
    else if (k === 'F5') { /* a clicker's "start the slides": not a reload in a talk */ }
    else return false;
    ev.preventDefault();
    ev.stopPropagation();
    return true;
  }
}
