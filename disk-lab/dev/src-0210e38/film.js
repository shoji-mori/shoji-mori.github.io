// "How planets form" played through, as a film (the owner, 2026-12-28: "press one play button, and the scenes go on into one another like
// a natural video"): each stage runs once and gives way to the next by itself. The page's controls and the card are away; the title and the
// one sentence stand at the foot, as a film's words do, the magnifier beside them. From stage to stage the last picture dissolves while the
// eye is already on its way, and within a stage the eye never quite stands still: it goes slowly round and nearer (engine.js glide).
//
// It is the story itself that is played (story.js), live: the visitor may turn the disk meanwhile, stop at any moment, go to any stage by
// the bar at the foot, or open the card of the stage to read on, where the graph and the papers are.

import { STAGES } from './places.js';
import { TIMES } from './engine/solids.js';

const $ = (s) => document.querySelector(s);
const DISSOLVE = 1500, IDLE = 2600;   // (ms: the last picture's, and after which the bar goes while the pointer is still)
const GLIDE = { turn: 3, push: 0.0028 };   // (times the slow turn there is; the share of the distance that is left out in a second)
const LONG = { birth: 12, matter: 12, trap: 12, worlds: 14 };   // (s: the stages that go on without an end)
// how long a stage is played (s): its run, and long enough after it to see how it ended, before it would begin again
export const playTime = (id) => { const { wait = 0, run = 0, hold = 2.4 } = TIMES[id]; return LONG[id] || wait + run + Math.min(1.7, Math.max(0, hold - 0.75)); };
export const WHOLE = STAGES.reduce((s, x) => s + playTime(x.id), 0);

export class Film {
  constructor(app) {
    Object.assign(this, { app, on: false, paused: false, t: 0 });
    const bar = $('#film');
    if (!bar) return;
    bar.querySelector('.pp').addEventListener('click', () => this.toggle());
    bar.querySelector('.read').addEventListener('click', () => this.stop());
    bar.querySelector('.x').addEventListener('click', () => { this.stop(); this.app.ui.endTour(); });
    bar.querySelector('.run').addEventListener('click', (ev) => { const b = ev.target.closest('[data-i]'); if (b) { this.to(+b.dataset.i); if (this.paused) this.toggle(); } });
    window.addEventListener('pointermove', () => this.wake(), { passive: true });
    window.addEventListener('pointerdown', () => this.wake(), { passive: true });
    bar.addEventListener('focusin', () => this.wake());
  }
  get playing() { return this.on && !this.paused; }
  get w() { return this.app.words.story.film; }

  // from a stage on (none: the one that is told, or the first)
  play(i = this.app.story.on ? this.app.story.i : 0) {
    const { app } = this, { ui, story } = app;
    app.talk.present(false); ui.toggle(null); ui.stopPicking(); ui.dismissIntro();
    this.dissolve();
    if (!story.on) story.start(STAGES[i].id, { fly: false });
    this.on = true; this.paused = false;
    app.engine.glide = app.reduce ? null : GLIDE;
    app.talk.keepAwake(true);
    this.text();
    $('#film').hidden = false;
    this.show();
    ui.makeRoom();
    if (!app.engine.clock.run) app.setClock({ run: true });
    this.to(i, false);
    $('#film .pp').focus({ preventScroll: true });
    this.wake();
  }
  // to a stage, the picture before it dissolving over its beginning
  to(i, dissolve = true) {
    if (dissolve) this.dissolve();
    this.t = 0;
    this.app.story.go(i, { fly: { pace: 0.72 } });
    this.app.engine.solids.amp = 1;   // (it comes in by the dissolve)
    const told = $('#told');
    if (!this.app.reduce) told.animate?.([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 900, delay: 650, fill: 'backwards', easing: 'cubic-bezier(.2,.8,.3,1)' });
    this.mark();
  }
  // (ten times a second: story.js tick)
  tick() {
    if (!this.on) return;
    if (this.paused) return;
    const { story, engine: e } = this.app, id = STAGES[story.i].id;
    // (with reduced motion each stage is one still picture: the time it is shown is counted here)
    this.t = this.app.reduce ? this.t + 0.1 : e.solids.t;
    this.mark();
    if (this.t < playTime(id)) return;
    if (story.i === STAGES.length - 1) { this.stop(); return; }   // (the last one's card stays open)
    this.to(story.i + 1);
  }
  toggle() {
    if (!this.on) { this.play(); return; }
    const { app } = this, e = app.engine;
    this.paused = !this.paused;
    e.rest(this.paused);
    app.setClock({ run: !this.paused });
    this.show(); this.wake();
  }
  // the end of the playing: the card of the stage it has come to is there again
  stop() {
    if (!this.on) return;
    const { app } = this, held = this.paused;
    this.on = this.paused = false;
    clearTimeout(this.idleT);
    app.engine.glide = null;
    if (held) { app.engine.rest(false); app.setClock({ run: true }); }
    app.talk.keepAwake(false);
    $('#film').hidden = true;
    this.show();
    if (app.story.on && app.ui.tour?.story) { app.ui.showStage(false); app.ui.makeRoom(); $('#caption .play').focus({ preventScroll: true }); }
  }
  show(idle = false) {
    const app = $('#app');
    if (this.on) app.dataset.film = this.paused ? 'paused' : idle ? 'idle' : 'on'; else delete app.dataset.film;
    const pp = $('#film .pp');
    pp.dataset.is = this.paused ? 'paused' : 'playing';
    pp.setAttribute('aria-label', this.paused ? this.w.resume : this.w.pause); pp.title = this.paused ? this.w.resume : this.w.pause;
  }
  // the bar is there while the pointer moves, and while it is stopped
  wake() {
    if (!this.on) return;
    clearTimeout(this.idleT);
    this.show();
    if (!this.paused) this.idleT = setTimeout(() => { if (this.playing && !$('#film').matches(':hover, :has(:focus-visible)')) this.show(true); }, IDLE);
  }
  // its words, in the language chosen; a piece of the bar to each stage, as long as it is played
  text() {
    const w = this.w, all = this.app.words.story.stages, bar = $('#film');
    bar.setAttribute('aria-label', w.label);
    bar.querySelector('.read').textContent = w.read;
    bar.querySelector('.x').setAttribute('aria-label', w.leave); bar.querySelector('.x').title = w.leave;
    bar.querySelector('.run').replaceChildren(...STAGES.map((s, i) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.i = i; b.tabIndex = -1; b.title = `${i + 1}. ${all[s.id].title}`; b.setAttribute('aria-label', b.title); b.style.flexGrow = playTime(s.id).toFixed(1); b.classList.toggle('chapter', i > 0 && STAGES[i - 1].chapter !== s.chapter); b.append(document.createElement('i')); return b; }));
    this.show(); this.mark();
  }
  mark() {
    const { i } = this.app.story, f = Math.min(1, this.t / playTime(STAGES[i].id));
    $('#film').querySelectorAll('.run i').forEach((el, k) => { el.style.transform = `scaleX(${k < i ? 1 : k > i ? 0 : f.toFixed(3)})`; });
    $('#film .n').textContent = this.app.words.tour.of(i + 1, STAGES.length);
  }
  // The picture as it is now, laid over the next and gone in DISSOLVE ms: the disk, the dust and the lines, at one pixel to a CSS pixel
  // (it is seen fading only)
  dissolve() {
    const { engine: e, reduce } = this.app, c = $('#veil'), { w, h } = e.size.css;
    if (!c || e.lost || document.hidden) return;
    try {
      e.r.present(e.camera());
      c.width = Math.round(w); c.height = Math.round(h);
      const g = c.getContext('2d');
      g.drawImage($('#stage'), 0, 0, c.width, c.height);
      if (e.solids.dust?.on) g.drawImage(e.solids.dust.canvas, 0, 0, c.width, c.height);
      if (e.lines?.drawn) g.drawImage(e.lines.canvas, 0, 0, c.width, c.height);
    } catch { return; }
    c.hidden = false;
    this.veil?.cancel?.();
    const a = this.veil = c.animate?.([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: reduce ? 'none' : 'scale(1.045)' }], { duration: reduce ? 500 : DISSOLVE, easing: 'cubic-bezier(.4,.1,.5,1)' });
    if (!a) { c.hidden = true; return; }
    a.onfinish = () => { c.hidden = true; };
  }
  // the keys, before the page's own (main.js); true when taken
  key(ev) {
    if (!this.on || ev.altKey || ev.ctrlKey || ev.metaKey) return false;
    const k = ev.key, { story } = this.app;
    if (k === ' ' || k === 'k') { if (ev.target.closest?.('#film button')) { if (k === ' ') return false; } this.toggle(); } else if (k === 'ArrowRight' || k === 'PageDown') { if (story.i < STAGES.length - 1) this.to(story.i + 1); } else if (k === 'ArrowLeft' || k === 'PageUp') this.to(this.t > 3 ? story.i : Math.max(0, story.i - 1));   // (back to its beginning first, as a player does)
    else if (k === 'Escape') this.stop();
    else return false;
    this.wake();
    ev.preventDefault();
    return true;
  }
}
