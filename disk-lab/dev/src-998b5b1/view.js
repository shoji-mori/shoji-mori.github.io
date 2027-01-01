// Moving the eye. Drag rotates (and only rotates: the first Disk Lab's owner's choice), the wheel and a pinch bring the eye
// nearer to or farther from the point looked at, a double click or a double tap flies to the gas under the pointer. The arrow
// keys move the point looked at along the picture (the owner, 2026-12-24), with Shift they rotate, and + and - zoom. Flights between places keep the scale's change smooth: the distance moves in its logarithm, and a long
// move across the disk rises first and comes down after (as a map does when it flies between two towns).

import { FOV, turned } from './engine/camera.js';

const clamp = (x, a, b) => Math.min(Math.max(x, a), b);
const ease = (s) => (s < 0.5 ? 4 * s * s * s : 1 - Math.pow(-2 * s + 2, 3) / 2);
// a steady move's share: at a constant speed but for its first and last R of the time, where the speed ramps up and down (an
// orbit's turn, which the cubic easing would hurry through its middle at three times its mean speed)
const R_STEADY = 0.12;
const steady = (s, R = R_STEADY) => { const v = 1 / (1 - R); return s < R ? v * s * s / (2 * R) : s < 1 - R ? v * (s - R / 2) : 1 - v * (1 - s) * (1 - s) / (2 * R); };
const wrap = (a) => ((a + 540) % 360) - 180;
const SPAN = 2 * Math.tan(FOV * Math.PI / 360);

// (the farthest: some 36 kiloparsecs to the picture's top, the Galaxy whole; D_NEAR where there is no such
// cloud, in the observed looks and in the stages of "how planets form": main.js farthest)
export const D_MIN = 0.016, D_MAX = 2.6e10, D_NEAR = 1600;
// the arrow keys' ways: to the right and up
const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };

// Between two points that lie far apart for the scales they are looked at from (the disk and the Solar System, 140 parsecs from it), the
// path of van Wijk & Nuij (2003, "Smooth and efficient zooming and panning", equations 9 and 10): out until both are in the picture, across,
// and in again, the picture changing at an even pace all the way. w0, w1: the picture's width at the two, u: how far apart they are (all in
// one unit); from it: how many e-folds of the scale the way takes, and at a share s of it the width and how far along the line between
// them the point looked at is, from the nearer end (near: 0 or 1) so that it arrives exactly
const RHO = 1.42;
export function swoop(w0, w1, u) {
  const p = RHO * RHO, r0 = -Math.asinh((w1 * w1 - w0 * w0 + p * p * u * u) / (2 * w0 * p * u)), r1 = -Math.asinh((w1 * w1 - w0 * w0 - p * p * u * u) / (2 * w1 * p * u)), L = r1 - r0;
  const from = (w, r, x) => w / p * (Math.cosh(r) * Math.tanh(x + r) - Math.sinh(r)) / u;
  return { folds: L, at: (s) => ({ w: w0 * Math.cosh(r0) / Math.cosh(L * s + r0), near: s < 0.5 ? 0 : 1, off: s < 0.5 ? from(w0, r0, L * s) : from(w1, -r1, L * (1 - s)) }) };
}

// The path of a flight from the view a to the view b (what b leaves out, as a): its time T (ms) and the view at a share s of it,
// 0 to 1. Pure, so that a video can take it frame by frame (talk.js) as a flight here takes it on the clock. The distance moves in
// its logarithm, and a long move across the disk rises first and comes down after. Options: duration (ms; else from how far it
// goes), pace (the presenter's: the time divided by it), turns (whole turns about the axis added to the azimuth's change: an
// orbit), steady (at a constant speed but for its ends, as an orbit is, rather than eased: the powers of ten's long zoom).
export function flightPath(a, b0, { duration, pace = 1, turns = 0, steady: even = false } = {}) {
  const b = { ...a, ...b0 };
  b.el = clamp(b.el, -89.5, 89.5);
  b.d = clamp(b.d, D_MIN, D_MAX);
  const daz = wrap(b.az - a.az) + 360 * turns, del = b.el - a.el, droll = wrap((b.roll || 0) - (a.roll || 0));
  const la = Math.log(a.d), lb = Math.log(b.d);
  const move = Math.hypot(b.tx - a.tx, b.ty - a.ty, b.tz - a.tz);
  const T0 = Math.abs(lb - la) > 9 ? 330 * Math.abs(lb - la) : 3600;   // (a zoom through many scales takes its time)
  if (move > 3000 && move > 0.05 * Math.min(a.d, b.d)) {
    const W = swoop(a.d * SPAN, b.d * SPAN, move), T = (duration ?? clamp(330 * W.folds, 2600, 10500)) / pace;
    const at = (s) => {
      const e = steady(Math.min(Math.max(s, 0), 1), 0.3), q = W.at(e), [P, Q] = q.near ? [b, a] : [a, b], x = (k) => (e >= 1 ? b[k] : P[k] + (Q[k] - P[k]) * q.off);
      return { az: wrap(a.az + daz * e), el: a.el + del * e, d: e >= 1 ? b.d : q.w / SPAN, tx: x('tx'), ty: x('ty'), tz: x('tz'), roll: wrap((a.roll || 0) + droll * e) };
    };
    return { T, at, to: b };
  }
  // (the arc's height in ln d grows with the move measured in the larger of the two distances)
  const rise = Math.max(0, Math.log1p(move / Math.max(Math.min(a.d, b.d), 1e-6)) - Math.abs(lb - la)) * 0.5;
  const T = (duration ?? clamp(900 + 380 * Math.abs(lb - la) + 6 * Math.hypot(daz, del) + 300 * rise, 700, T0)) / pace;
  const shape = turns || even ? steady : T0 > 3600 ? (s) => steady(s, 0.3) : ease;
  const at = (s) => {
    const e = shape(Math.min(Math.max(s, 0), 1)), ld = la + (lb - la) * e + rise * Math.sin(Math.PI * e);
    return {
      az: wrap(a.az + daz * e), el: a.el + del * e, d: Math.exp(ld),
      tx: a.tx + (b.tx - a.tx) * e, ty: a.ty + (b.ty - a.ty) * e, tz: a.tz + (b.tz - a.tz) * e,
      roll: wrap((a.roll || 0) + droll * e)
    };
  };
  return { T, at, to: b };
}

export class ViewControl {
  constructor(el, engine, { onUser = () => {}, onFlight = () => {}, onTap = () => false, farthest = () => D_MAX } = {}) {
    this.el = el;
    this.e = engine;
    this.onUser = onUser;          // the visitor moved the eye (a flight they did not ask for is cancelled)
    this.onFlight = onFlight;      // a flight started or ended
    this.onTap = onTap;           // (x, y, the pointer's type) true when the tap took a reading, placed a planet or met a name
    this.farthest = farthest;     // how far the visitor may go
    this.pointers = new Map();
    this.flight = null;
    this.spin = null;              // inertia after a drag
    this.zoomTo = null;            // the wheel's target distance, approached smoothly
    this.enabled = true;
    this.bind();
  }

  bind() {
    const el = this.el;
    el.addEventListener('pointerdown', (ev) => this.down(ev));
    el.addEventListener('pointermove', (ev) => this.move(ev));
    el.addEventListener('pointerup', (ev) => this.up(ev));
    el.addEventListener('pointercancel', (ev) => this.up(ev));
    el.addEventListener('lostpointercapture', (ev) => this.up(ev));
    el.addEventListener('wheel', (ev) => this.wheel(ev), { passive: false });
    // A browser may also issue a mouse dblclick after the two touch releases.
    el.addEventListener('dblclick', (ev) => {
      if (this.enabled && this.mouseTap) this.dbl(ev.offsetX, ev.offsetY);
    });
    el.addEventListener('contextmenu', (ev) => ev.preventDefault());
  }

  get v() { return this.e.view; }

  set(v, user = true) {
    const n = { ...v };
    if (n.el !== undefined) n.el = clamp(n.el, -89.5, 89.5);
    if (n.d !== undefined) n.d = clamp(n.d, D_MIN, this.farthest());
    if (n.az !== undefined) n.az = wrap(n.az);
    this.e.setView(n);
    if (user) this.onUser();
  }

  stop() {
    const f = this.flight;
    if (f) { this.flight = null; this.onFlight(false); f.done(false); }
    this.spin = null;
    this.zoomTo = null;
  }

  down(ev) {
    if (!this.enabled || ev.button !== 0) return;
    this.el.setPointerCapture(ev.pointerId);
    this.stop();
    this.mouseTap = false;
    this.vel = { az: 0, el: 0 };
    const p = { x: ev.clientX, y: ev.clientY, t: performance.now(), tolerance: ev.pointerType === 'touch' ? 6 : 2 };
    this.pointers.set(ev.pointerId, p);
    // Wait for a deliberate move before turning the disk. One gesture can
    // never become a tap again once it starts a drag or gains a second finger.
    this.tap = this.pointers.size === 1 ? p : null;
    if (!this.tap) this.lastTap = null;
    if (this.pointers.size === 2) this.pinch = this.pinchState();
  }

  pinchState() {
    const [a, b] = [...this.pointers.values()];
    return { dist: Math.hypot(a.x - b.x, a.y - b.y), d: this.v.d };
  }

  move(ev) {
    const p = this.pointers.get(ev.pointerId);
    if (!p || !this.enabled) return;
    const dx = ev.clientX - p.x, dy = ev.clientY - p.y, t = performance.now(), dt = Math.max(t - p.t, 1);
    if (this.tap) {
      if (Math.hypot(dx, dy) <= p.tolerance) return;
      this.tap = this.lastTap = null;
    }
    p.x = ev.clientX; p.y = ev.clientY; p.t = t;
    if (this.pointers.size === 1) {
      // a full drag across the shorter side turns the view by about 200 degrees; under the view's roll, the picture's way as it is
      // drawn (the first Disk Lab's round 18a, L11361)
      const k = 200 / Math.min(this.e.size.css.w, this.e.size.css.h), r = (this.v.roll || 0) * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
      const daz = -(dx * c - dy * s) * k, del = (dx * s + dy * c) * k;
      this.set({ az: this.v.az + daz, el: this.v.el + del });
      this.vel = { az: 0.6 * (this.vel?.az || 0) + 0.4 * daz / dt, el: 0.6 * (this.vel?.el || 0) + 0.4 * del / dt, t };
    } else if (this.pointers.size === 2 && this.pinch) {
      const s = this.pinchState();
      if (s.dist > 0) this.set({ d: this.pinch.d * this.pinch.dist / s.dist });
    }
  }

  up(ev) {
    const p = this.pointers.get(ev.pointerId);
    if (!p) return;
    this.pointers.delete(ev.pointerId);
    this.pinch = this.pointers.size === 2 ? this.pinchState() : null;
    const tap = this.tap === p;
    this.tap = null;
    if (!this.enabled || ev.type !== 'pointerup') { this.lastTap = null; this.vel = null; return; }
    if (tap) {
      const last = this.lastTap, t = performance.now();
      this.lastTap = null;
      if (t - p.t > 500 || Math.hypot(ev.clientX - p.x, ev.clientY - p.y) > p.tolerance) return;
      const r = this.el.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top;
      if (this.onTap(x, y, ev.pointerType)) return;
      if (ev.pointerType !== 'touch') this.mouseTap = true;
      else if (last && t - last.t < 320 && Math.hypot(x - last.x, y - last.y) < 24) this.dbl(x, y);
      else this.lastTap = { x, y, t };
      return;
    }
    if (this.pointers.size === 0 && this.vel && performance.now() - (this.vel.t || 0) < 60) {
      const sp = Math.hypot(this.vel.az, this.vel.el);
      if (sp > 0.05) this.startSpin({ ...this.vel });
    }
  }

  startSpin(vel) {
    this.spin = { az: vel.az, el: vel.el, t: performance.now() };
    const step = () => {
      if (!this.spin) return;
      const t = performance.now(), dt = Math.min(t - this.spin.t, 50);
      this.spin.t = t;
      const f = Math.exp(-dt / 260);
      this.spin.az *= f; this.spin.el *= f;
      if (Math.hypot(this.spin.az, this.spin.el) < 0.004) { this.spin = null; return; }
      this.set({ az: this.v.az + this.spin.az * dt, el: this.v.el + this.spin.el * dt });
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  wheel(ev) {
    if (!this.enabled) return;
    ev.preventDefault();
    this.lastTap = null;
    // pixels or lines; a trackpad's pinch arrives as a wheel with ctrlKey
    const unit = ev.deltaMode === 1 ? 16 : ev.deltaMode === 2 ? 400 : 1;
    const k = ev.ctrlKey ? 0.01 : 0.0022;
    this.zoomBy(Math.exp(ev.deltaY * unit * k));
  }

  zoomBy(f) {
    if (this.flight) this.stop();
    const goal = clamp((this.zoomTo ?? this.v.d) * f, D_MIN, this.farthest());
    const was = this.zoomTo;
    this.zoomTo = goal;
    if (was !== null && was !== undefined) return;
    let last = performance.now();
    const step = () => {
      if (this.zoomTo === null || this.zoomTo === undefined) return;
      const t = performance.now(), dt = Math.min(t - last, 50);
      last = t;
      const ld = Math.log(this.v.d), lg = Math.log(this.zoomTo), a = 1 - Math.exp(-dt / 90);
      const nd = Math.exp(ld + (lg - ld) * a);
      if (Math.abs(lg - ld) < 0.002) { this.set({ d: this.zoomTo }); this.zoomTo = null; return; }
      this.set({ d: nd });
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  dbl(x, y) {
    const hit = this.e.faceAt(x, y) || this.e.pick(x, y);   // (the cut's face where it is drawn)
    if (!hit) return;
    const [tx, ty, tz] = hit.p;
    const dist = Math.hypot(tx - this.v.tx, ty - this.v.ty, tz - this.v.tz);
    // nearer: half the way, but never nearer than a tenth of the point's own distance from the star
    const rp = Math.hypot(tx, ty, tz);
    const d = clamp(Math.max(this.v.d * 0.45, 0.12 * rp), D_MIN, this.farthest());
    this.fly({ tx, ty, tz, d, az: this.v.az, el: this.v.el }, { user: true });
    return dist;
  }

  // Fly to a view; resolves when it arrives (true) or is interrupted (false). Options as flightPath's.
  fly(to, { user = false, ...o } = {}) {
    this.stop();
    const P = flightPath({ ...this.v }, to, o), t0 = performance.now();
    return new Promise((done) => {
      const me = this.flight = { done, P, t0, turn0: this.e.turn };
      this.onFlight(true);
      const step = () => {
        if (this.flight !== me) return;   // (stopped, or another flight took over: stop() answered it)
        const s = Math.min((performance.now() - t0) / P.T, 1);
        this.e.setView(this.along(me, s));
        if (s < 1) requestAnimationFrame(step);
        else { this.flight = null; this.onFlight(false); if (user) this.onUser(); done(true); }
      };
      requestAnimationFrame(step);
    });
  }

  // a flight's view at a share s of it, its path turned as far as the eye has turned with the clock since it began (a planet followed,
  // so that it arrives where the planet's place is when it arrives; or the slow spin: engine.js turnStep)
  along(f, s) { const d = this.e.turn - f.turn0; return d ? turned(f.P.at(s), d) : f.P.at(s); }

  // A step of the point looked at along the picture as it is drawn (the first Disk Lab's round 18e, its diskNudge, L8141-8146): x to
  // the right and y up, a tenth of the picture's height at the point's distance each, the point going the arrow's way and the picture
  // the other; a short flight there, from where the last step goes while one is under way (a held arrow's steps do not fall behind)
  nudge(x, y) {
    const f = this.flight, v = f && f.nudge ? this.along(f, 1) : this.v, cam = this.e.camera(), a = 0.2 * v.d * cam.tanY;
    const to = { tx: v.tx + (x * cam.right[0] + y * cam.up[0]) * a, ty: v.ty + (x * cam.right[1] + y * cam.up[1]) * a, tz: v.tz + (x * cam.right[2] + y * cam.up[2]) * a };
    const there = this.fly(to, { duration: 220, user: true });
    this.flight.nudge = true;
    return there;
  }

  // a flight under way, there at once (the presenter's second press)
  land() {
    const f = this.flight;
    if (!f) return;
    this.flight = null;
    this.e.setView(this.along(f, 1));
    this.onFlight(false);
    f.done(true);
  }

  key(ev) {
    if (!this.enabled) return false;
    const k = ev.key, f = ev.shiftKey ? 3 : 1, a = ARROWS[k];
    if (!a && !['+', '=', '-', '_'].includes(k)) return false;
    this.lastTap = null;
    if (a && !ev.shiftKey) {
      // (a held arrow's steps add up: nudge goes on from where the last step goes; any other flight, and the slow spin, stop)
      if (this.spin || (this.flight && !this.flight.nudge)) this.stop();
      this.nudge(a[0], a[1]);
      return true;
    }
    if (this.flight || this.spin) this.stop();
    if (a) this.set({ az: this.v.az - 4 * a[0], el: this.v.el + 3 * a[1] });
    else if (k === '+' || k === '=') this.zoomBy(Math.pow(0.8, f));
    else this.zoomBy(Math.pow(1.25, f));
    return true;
  }
}
