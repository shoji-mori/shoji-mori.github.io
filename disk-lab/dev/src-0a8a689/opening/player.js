// The opening's player (opening.js starts it): its own part of the page over the stage (index.html #opening: the picture, the
// words, a scale, the way out), its clock and its end. The live model starts under it: once the page has its engine and first view
// (engineIn), the engine is set to the view the opening ends at, the newborn star from afar (path.js FAR), and draws that while the
// opening plays. The Earth is held still until the engine has drawn it (its start is the page's heaviest work, which would make the
// flight stutter) and the opening's own bakes are done; then the flight. At its end the opening's picture fades into the engine's
// own, which flies on into the whole disk, the page's first view; then the page's parts, and the first visit's introduction.
//
// Skipped at any moment by its button, any key, a click or a tap, or the wheel: the page as it would have been, at once. Where the
// visitor asks for less motion it plays only when asked again (the places panel), as a few stills without the flight.

import { OpeningRender } from './render.js';
import { frameAt, project, T_END, T_PEAK, CAPTIONS, FAR, M, PLANETS } from './path.js';
import { placeById } from '../places.js';

const HOLD_MIN = 1.6;      // the Earth's shortest hold (s), and its longest while the engine starts
const HOLD_MAX = 5;
const FADE_IN = 0.7;       // the Earth's fade from the night (s)
const CROSS = 0.9;         // the fade into the engine's picture (s)
const LAND_MAX = 4;        // the longest wait at the end for the engine's still picture (s)
const STILL_S = 2.6;       // a still's time, with less motion
const STILLS = [0.0, 7.9, 11.0, T_PEAK, 21.9, T_END];   // (the path's moments then)
const SAFE_PX = 2.4e6;     // the floating-point picture's most pixels at first (the GPU's time then sets it)

const el = (tag, cls, attrs = {}) => { const e = document.createElement(tag); if (cls) e.className = cls; for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); return e; };
const ss = (a, b, x) => { const u = Math.min(Math.max((x - a) / (b - a), 0), 1); return u * u * (3 - 2 * u); };
// (a round length at or below x: 1, 2 or 5 times a power of ten, without the binary fractions' tails)
const nice = (x) => { const p = Math.pow(10, Math.floor(Math.log10(x))), m = x / p; return +((m >= 5 ? 5 : m >= 2 ? 2 : 1) * p).toPrecision(1); };
const UNIT_M = { km: 1e3, au: M.AU, ly: M.LY };

export class Player {
  constructor(app, op) {
    this.app = app;
    this.op = op;
    this.root = document.getElementById('app');
    this.sec = document.getElementById('opening');
    this.reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.state = 'prep';
    this.t = 0;            // the path's time (s)
    this.hold = 0;         // the Earth's hold so far (s)
    this.since = 0;        // the time in the present state (s)
    this.last = null;
    this.paused = false;   // (held at a moment: the development pages' pictures)
    this.stats = { start: performance.now(), frames: 0, dts: [], scales: [] };
    op.stats = this.stats;
    // (the development frame's size for the picture, its page being perhaps hidden: dev/frame.html oout)
    const fo = window.frameElement && window.frameElement.dataset.openingOut;
    if (fo) { const [w, h, k] = fo.split(',').map(Number); this.out = { w, h, k }; }
    this.dom();
    this.listen();
    try {
      this.r = new OpeningRender(this.canvas, { keep: window.top !== window });
      this.size();
    } catch (err) { this.fail(err); return; }
    // (the Earth's maps at their larger size where the Earth is more than 800 pixels across at the start: two thirds of the
    // picture's height, or of its width over 1.3 where it is tall, path.js fitK; not on a phone held upright)
    const big = Math.min(this.canvas.height, this.canvas.width / 1.3) > 1200;
    this.r.prepare({ big, onEarth: () => { this.earth = true; this.stats.earth = performance.now() - this.stats.start; } })
      .then(() => { this.stats.ready = performance.now() - this.stats.start; this.stats.bake = this.r.times; })
      .catch((err) => this.fail(err));
    if (op.engine) this.engineIn();
    this.raf = requestAnimationFrame((now) => this.tick(now));
  }

  dom() {
    const s = this.sec, w = this.app.words.opening;
    s.replaceChildren();
    s.hidden = false;
    s.setAttribute('aria-label', w.label);
    this.canvas = el('canvas', '', { 'aria-hidden': 'true' });
    this.wait = el('div', 'wait', { 'aria-hidden': 'true' });
    this.wait.append(el('span'));
    this.cap = el('div', 'cap', { 'aria-live': 'polite' });
    this.capT = el('h2');
    this.capP = el('p');
    this.cap.append(this.capT, this.capP);
    this.bar = el('div', 'scale', { 'aria-hidden': 'true' });
    this.barI = el('i');
    this.barS = el('span');
    this.bar.append(this.barI, this.barS);
    this.marks = ['sun', ...PLANETS.map((p) => p.id)].map((k) => { const m = el('div', k === 'sun' ? 'mk' : 'mk pl', { 'aria-hidden': 'true' }); m.append(el('b'), el('span')); m.lastChild.textContent = w[k]; return m; });
    this.skipB = el('button', 'skip chip lg clear', { type: 'button' });   // (clear glass: style.css "the glass")
    this.skipB.innerHTML = '<span></span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m6 3 5 5-5 5"/></svg>';
    this.skipB.firstChild.textContent = w.skip;
    s.append(this.canvas, this.wait, ...this.marks, this.cap, this.bar, this.skipB);
    this.capId = null;
  }

  listen() {
    const signal = (this.ac = new AbortController()).signal;
    // (every key while it plays is its own: a key skips it, unless it is held with a modifier, the browser's; Tab moves to the button)
    window.addEventListener('keydown', (ev) => {
      if (ev.metaKey || ev.ctrlKey || ev.altKey || ['Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'Tab'].includes(ev.key)) return;
      if (ev.key === 'Enter' && ev.target === this.skipB) return;   // (the button's own press)
      ev.preventDefault();
      ev.stopImmediatePropagation();
      if (!ev.repeat) this.skip();
    }, { capture: true, signal });
    // (a click or a tap, not a drag; the wheel)
    this.sec.addEventListener('pointerdown', (ev) => { this.down = { x: ev.clientX, y: ev.clientY }; }, { signal });
    this.sec.addEventListener('pointerup', (ev) => {
      const d = this.down;
      this.down = null;
      if (d && Math.hypot(ev.clientX - d.x, ev.clientY - d.y) < 12) this.skip();
    }, { signal });
    this.sec.addEventListener('wheel', (ev) => { ev.preventDefault(); this.skip(); }, { passive: false, signal });
    this.skipB.addEventListener('pointerup', (ev) => ev.stopPropagation(), { signal });
    this.skipB.addEventListener('click', () => this.skip(), { signal });
    // (hidden, nothing is drawn, as no animation frame comes; on its return the clock goes on from where it was)
    document.addEventListener('visibilitychange', () => { this.last = null; }, { signal });
    window.addEventListener('resize', () => {
      try { this.size(); } catch (err) { this.fail(err); }
    }, { signal });
    this.canvas.addEventListener('webglcontextlost', () => { if (this.state !== 'done') this.end('fail'); }, { signal });
  }

  // The engine, with its first view set (main.js): set to the view the opening ends at, its stills awaited. A replay first puts the
  // page at the whole disk's place (its look, planets, cut and lines), the clock stopped, the tour ended.
  engineIn() {
    if (this.state === 'done' || this.engineSet) return;
    this.engineSet = true;
    const app = this.app, e = app.engine;
    if (this.op.replay) {
      app.stepAway();   // (the browser's Back: to the view the replay was asked for from)
      app.control.stop();
      if (app.ui.tour) app.ui.endTour(false);
      if (e.clock.run) app.setClock({ run: false });
      app.placeShows(placeById('whole'));
    } else this.home = { ...e.view };
    e.follow = -1;
    e.setView({ ...FAR });
    if (this.r) this.r.requestEngineFields(e, () => { this.dirty = true; });
    this.offEngine = e.on((kind) => {
      if (kind === 'still') this.engineStill = !e.awaited();
      else if (kind === 'model') { this.engineStill = false; if (this.r) this.r.requestEngineFields(e, () => { this.dirty = true; }); }
      else if (kind === 'frame' && e.moving) this.engineStill = false;
    });
  }

  // the canvas's size: the section's at the device's pixels (two a CSS pixel at most), or, for the development pages, a size set
  // (out: { w, h, k }, k the pixels a CSS pixel), as their page may be hidden and of no size
  size() {
    const c = this.canvas, o = this.out, dpr = o ? o.k : Math.min(window.devicePixelRatio || 1, 2);
    const w = o ? o.w : Math.max(1, Math.round(this.sec.clientWidth * dpr)), h = o ? o.h : Math.max(1, Math.round(this.sec.clientHeight * dpr));
    if (c.width === w && c.height === h && this.s0) return;
    c.width = w;
    c.height = h;
    if (this.r) {
      this.s0 = Math.min(1, Math.sqrt(SAFE_PX / (w * h)));
      this.r.scale = this.s0;
      this.r.dpr = dpr;
      this.r.fit();
    }
    this.dirty = true;
  }

  fail(err) {
    if (this.state === 'done') return;
    console.error(err);
    this.stats.error = String(err?.message || err).slice(0, 4000);
    this.end('fail');
  }

  tick(now) {
    if (this.state === 'done' || this.state === 'fly') return;
    try { this.advance(now); } catch (err) { this.fail(err); }
  }

  advance(now) {
    this.raf = requestAnimationFrame((n) => this.tick(n));
    const dt = this.last == null ? 0 : Math.min((now - this.last) / 1000, 0.1);
    this.last = now;
    this.since += dt;
    const st = this.state;
    if (st === 'prep') {
      if (!this.earth) return;
      this.state = 'hold';
      this.since = 0;
      this.wait.hidden = true;
    }
    if (this.paused) { if (this.dirty) this.render(); return; }
    if (this.state === 'hold') {
      this.hold += dt;
      const ready = this.r.ready && (this.engineStill || this.hold >= HOLD_MAX);
      if (this.hold >= HOLD_MIN && ready) { this.state = this.reduce ? 'stills' : 'run'; this.since = 0; }
      this.fade = ss(0, FADE_IN, this.hold);
      if (this.fade < 1 || this.dirty) this.render();
      this.words();
      return;
    }
    if (this.state === 'stills') {
      const i = Math.min(Math.floor(this.since / STILL_S), STILLS.length - 1);
      if (STILLS[i] !== this.t || this.dirty) { this.t = STILLS[i]; this.render(); }
      this.words();
      if (this.since >= STILLS.length * STILL_S) this.toLand();
      return;
    }
    if (this.state === 'run') {
      this.t = Math.min(this.t + dt, T_END);
      this.render();
      this.words();
      this.adapt(now, dt);
      if (this.t >= T_END) this.toLand();
      return;
    }
    if (this.state === 'land') {
      if (this.dirty) this.render();
      this.words();
      const engine = this.op.engine && (this.engineStill || this.since >= LAND_MAX);
      if (engine && this.since >= 0.3) { this.state = 'cross'; this.since = 0; }
      return;
    }
    if (this.state === 'cross') {
      // (with less motion, at once: the page's own fades are off there too)
      const u = this.reduce ? 1 : ss(0, CROSS, this.since);
      this.sec.style.opacity = String(1 - u);
      if (u >= 1) this.fly();
    }
  }

  // Both the last still and the last moving frame already drew FAR. Do not queue the expensive last draw twice.
  toLand() { this.t = T_END; this.state = 'land'; this.since = 0; }

  // the frame of the path's moment, and its record
  render() {
    const fr = frameAt(this.t, this.canvas.width / this.canvas.height);
    // (the newborn star's radius, cavity, wind, exposure, jet and planets coupled to the live engine's model and settings)
    if (this.engineSet && fr.layers.star > 0) this.r.syncEngine(this.app.engine, fr.eye.P.pos, () => { this.dirty = true; });
    this.r.draw(fr, { fade: this.state === 'hold' ? this.fade : 1 });
    this.fr = fr;
    this.dirty = false;
    this.stats.frames++;
  }

  // the words over the picture: the stage's caption, the scale, the marks
  words() {
    const fr = this.fr;
    if (!fr) return;
    const w = this.app.words.opening, t = this.t, stills = this.state === 'stills';
    // the caption whose span holds t (the first, the Earth's, rises with the hold)
    let id = null, a = 0;
    for (const [k, t0, t1] of CAPTIONS) {
      if (t < t0 - 0.01 || t > t1 + (k === 'star' ? 99 : 0)) continue;
      id = k;
      a = stills ? 1 : this.state === 'hold' ? ss(0.2, 0.8, this.hold) : (k === 'earth' ? 1 : ss(t0, t0 + 0.45, t)) * (k === 'star' ? 1 : 1 - ss(t1 - 0.45, t1, t));
    }
    if (id && id !== this.capId) { this.capId = id; this.capT.textContent = w.stages[id].title; this.capP.textContent = w.stages[id].text; }
    this.cap.style.opacity = (a * (id ? 1 : 0)).toFixed(3);
    // the scale: a bar of a round length, a tenth of the picture's width or so, at the point looked at
    const H = this.sec.clientHeight, W = this.sec.clientWidth, out = t < T_PEAK, L = fr.logS;
    const unit = out ? (L < 9.8 ? 'km' : L < 16.4 ? 'au' : 'ly') : (L < 15.3 ? 'au' : 'ly');
    const mPerPx = 2 * fr.S / H, v = nice(Math.min(Math.max(0.1 * W, 80), 170) * mPerPx / UNIT_M[unit]);
    this.barI.style.width = (v * UNIT_M[unit] / mPerPx).toFixed(1) + 'px';
    const label = w.scale(v, unit);
    if (this.barS.textContent !== label) this.barS.textContent = label;
    this.bar.style.opacity = stills || this.state !== 'hold' ? '1' : ss(0.4, 1.0, this.hold).toFixed(3);
    // the marks: the Sun among the stars and in the Galaxy (on the way in until the eye nears it, where Taurus is ahead and the Sun
    // soon behind), and the Sun and the planets in the Solar System: the inner four while their orbits are apart in the picture, then
    // the outer four
    const aspect = W / H, s = fr.scale, inner = ss(10.8, 11.1, s) * (1 - ss(11.85, 12.1, s)), outer = ss(12.2, 12.5, s) * (1 - ss(12.8, 12.95, s)), placed = [];
    const marks = [
      [this.marks[0], fr.eye.L, [0, 0, 0], out ? ss(10.7, 11.0, s) : ss(19.0, 19.5, L)],
      ...PLANETS.map((p, i) => [this.marks[i + 1], fr.eye.S, p.pos, !out ? 0 : p.id === 'earth' ? ss(9.6, 10.1, s) * (1 - ss(11.85, 12.1, s)) : i < 4 ? inner : outer])
    ];
    this.marks[0].firstChild.style.opacity = out ? ss(14.6, 15.2, L).toFixed(3) : '1';   // (its ring, not among the orbits)
    for (const [m, eye, p, k] of marks) {
      const q = k > 0.01 && project(eye, p, aspect);
      const on = q && q.front && Math.abs(q.x) < 0.92 && Math.abs(q.y) < 0.9;
      if (!on) { m.style.opacity = '0'; continue; }
      // (gone before the picture's edge cuts its name)
      const x = (q.x + 1) / 2 * W, room = W - 6 - (x + 15 + (m.nameW ||= m.lastChild.offsetWidth));
      // (and giving way to a name set before it, the Sun's first, as the two come close)
      const y = (1 - q.y) / 2 * H, apart = Math.min(...placed.map((o) => Math.max(Math.abs(y - o.y) - 14, x - o.x1, o.x0 - x - 15 - m.nameW)), 6);
      const a = k * Math.min(Math.max(room / 12, 0), 1) * Math.max(apart / 6, 0);
      if (a > 0.02) placed.push({ x0: x, x1: x + 15 + m.nameW, y });
      m.style.opacity = a.toFixed(3);
      m.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    }
  }

  // The picture's share of the canvas's pixels, from the GPU's time (or the frames' interval where it is not measured), every 0.2 s:
  // a frame's cost goes as its pixels, the square of the share, so the share is set at once to what would take 11 ms (down by 40 %
  // at most, up by 15 %), when a frame took more than 14 ms or less than 7. (The Milky Way, marched through, is the dearest part.)
  adapt(now, dt) {
    const r = this.r, s = this.stats;
    if (dt > 0) s.dts.push(+(dt * 1000).toFixed(1));
    if (!this.adaptAt) { this.adaptAt = now; this.seen = r.gpuN; }
    if (now - this.adaptAt < 200) return;
    const n = Math.min(r.gpuN - this.seen, r.gpu.length), gpu = n > 0 ? r.gpu.slice(-n) : [], mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
    this.adaptAt = now;
    this.seen = r.gpuN;
    let k = 1;
    if (gpu.length >= 3) { const g = mean(gpu); if (g > 14 || g < 7) k = Math.sqrt(11 / g); }
    else if (s.dts.length) { const f = mean(s.dts.slice(-12)); k = f > 22 ? 0.8 : f < 17.5 ? 1.08 : 1; }
    const was = r.scale;
    r.scale = Math.min(this.s0, Math.max(0.4, was * Math.min(Math.max(k, 0.6), 1.15)));
    if (r.scale !== was) s.scales.push([+this.t.toFixed(2), +r.scale.toFixed(3)]);
  }

  skip() {
    if (this.state === 'done') return;
    if (this.state === 'fly') { this.app.control.land(); return; }
    this.end('skip');
  }

  // the engine's flight on into the whole disk (the first view the page has; a replay, the place itself), then the end
  fly() {
    this.state = 'fly';
    this.sec.style.pointerEvents = 'none';
    const app = this.app;
    const pace = 0.75;
    const there = this.op.replay ? app.goPlace('whole', { pace, caption: false, step: false })
      : app.control.fly(this.home, { pace }).then((ok) => { if (ok) clearTimeout(app.hashT); return ok; });   // (the address stays plain, as without the opening)
    there.then(() => this.finish(), (err) => this.fail(err));
  }

  // Over before its end: skipped, failed or stopped (the engine failed: the stills). The eye where the page would have had it.
  end(how) {
    if (this.state === 'done') return;
    const app = this.app;
    if (how !== 'stop' && this.engineSet && this.state !== 'fly') {
      if (this.op.replay) { app.goPlace('whole', { caption: false, step: false }); app.control.land(); }
      else { app.control.stop(); app.engine.setView(this.home); }
    }
    this.stats.ended = how;
    this.finish();
  }

  finish() {
    if (this.state === 'done') return;
    this.state = 'done';
    cancelAnimationFrame(this.raf);
    this.ac.abort();
    if (this.offEngine) this.offEngine();
    if (this.r) this.r.dispose();
    this.stats.ended = this.stats.ended || 'done';
    this.stats.total = performance.now() - this.stats.start;
    this.stats.gpu = this.r ? this.r.gpu.slice() : [];
    const s = this.sec;
    s.hidden = true;
    s.replaceChildren();
    s.removeAttribute('style');
    s.removeAttribute('aria-label');
    // (the introduction the page put off for the opening: main.js gave the engine to it rather than show that)
    const engine = this.engineSet || this.op.engine;
    this.op.close();
    if (engine && !this.op.replay) this.app.ui.maybeIntro();
  }

  // (the development pages: held at a moment of the path and drawn, or let go on; the picture alone)
  async seek(t) {
    while (!(this.r && this.r.ready)) {
      if (this.state === 'done') return false;
      await new Promise((ok) => setTimeout(ok, 50));
    }
    if (this.engineSet) await this.r.requestEngineFields(this.app.engine);
    this.size();
    this.paused = true;
    this.state = 'run';
    this.wait.hidden = true;
    this.t = t;
    this.render();
    this.words();
    return true;
  }
  resume() { this.paused = false; this.last = null; }
  picture() { this.render(); return new Promise((ok) => this.canvas.toBlob(ok, 'image/png')); }
}
