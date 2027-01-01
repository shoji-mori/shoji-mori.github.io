// The main screen of Learn (the owner, 2026-12-29: "a main screen for the learning mode, from which a tap leads to each explanation, laid out
// with the disk that stands in the middle"). The disk that the visitor was looking at stays, a little farther off, and the stages of "how planets
// form" (story.js) stand round it on one line, in the order of time, from the lower left over the top to the lower right: each the round picture
// that its magnifier shows, with its number and title, and before each chapter the chapter's name. At the pointer, or the focus, the beam of the
// magnifier goes from that picture to the distance from the star that the stage is about (engine/solids.js course), and its one sentence is
// told in the middle; a press goes there. On a narrow or low stage, where there is no room round the disk, the same list stands under it or beside it.
// There are two parts of Learn, how planets form and the physics of the disk (places.js TRACKS), with a switch between them over the words in the middle.
// The model is the visitor's own all the while: no stage is told, and on leaving the eye goes back to where it was.

import { FOV } from './engine/camera.js';
import { STAGES, TRACKS, placeById, placeView } from './places.js';
import { wholeOf } from './film.js';
import { wordsOf } from './story.js';

const $ = (s, el = document) => el.querySelector(s);
// How far from the star what a stage follows is as the stage begins, au: where its magnifier looks (engine/solids.js, each stage's spot). None
// for those that show the whole from farther off, or another star
export const WHERE = { matter: 14, unstable: 20.5, settle: 3, snow: 2.1, drift: 11, clump: 2.1, oligarch: 2.9, pebble: 5.2, gas: 5.2, trap: 8.4, migrate: 5.2, scatter: 20.2, impact: 0.83, moon: 1, ages: 1,
  spin: 6, mri: 0.14, eddy: 0.14, sling: 2.8, brake: 3, ions: 5, tied: 5, ohm: 0.8, hall: 5, ambi: 5 };
// The line round the disk: |x/a|^N + |y/b|^N = 1, between an ellipse and the stage's own shape; how
// wide the opening at its foot is (px to either side), for the words in it and the dock
const N = 2.5, OPEN = 344;
const sg = (v, p) => Math.sign(v) * Math.pow(Math.abs(v), p);

// The places of the stages and of the chapters' names round the disk, in a stage of w by h px with `top` and `foot` px taken at its edges; s: how
// large a picture is; heads: how much of the line each chapter's name takes, a stage's 1. null where there is no room for them. Each { x, y, n: the way in to the disk, at: how far along the line, px }
export function ringOf(w, h, { top = 62, heads = [], list = STAGES } = {}) {
  const s = Math.round(Math.min(78, Math.max(54, Math.min(w / 19, h / 12)))), a = Math.min(w / 2 - s / 2 - 34, 760), y0 = top + s / 2 + 8, y1 = h - s / 2 - 34, b = (y1 - y0) / 2, cy = (y0 + y1) / 2;
  if (w < 1000 || h < 640) return null;
  const at = (u) => [a * sg(Math.sin(u), 2 / N), -b * sg(Math.cos(u), 2 / N)], M = 2400, end = Math.PI - 0.0001, pts = [];   // (u: 0 at the top, clockwise)
  let len = 0, was = null;
  for (let i = 0; i <= M; i++) { const p = at(-end + 2 * end * i / M); if (p[1] > 0 && Math.abs(p[0]) < OPEN && p[1] > 0.6 * b) continue; if (was) len += Math.hypot(p[0] - was[0], p[1] - was[1]); pts.push([p[0], p[1], len]); was = p; }
  const nodes = [];
  list.forEach((x, i) => { if (!i || x.chapter !== list[i - 1].chapter) nodes.push({ chapter: x.chapter, k: heads[x.chapter] ?? 0.62 }); nodes.push({ i, k: 1 }); });
  let sum = 0; nodes.forEach((n, j) => { if (j) sum += (n.k + nodes[j - 1].k) / 2; n.u = sum; });
  const step = len / sum, find = (d) => { let lo = 0, hi = pts.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (pts[m][2] < d) lo = m; else hi = m; } const p = pts[lo], q = pts[hi], f = q[2] > p[2] ? (d - p[2]) / (q[2] - p[2]) : 0; return [p[0] + f * (q[0] - p[0]), p[1] + f * (q[1] - p[1])]; };
  for (const n of nodes) { n.at = n.u * step; const [x, y] = find(n.at), gx = sg(x / a, N - 1) / a, gy = sg(y / b, N - 1) / b, l = Math.hypot(gx, gy); n.x = w / 2 + x; n.y = cy + y; n.n = [-gx / l, -gy / l]; }
  return { s, a, b, cy, step, len, nodes, find: (d) => { const [x, y] = find(Math.min(len, Math.max(0, d))); return [w / 2 + x, cy + y]; } };
}

const nodesOf = (ring) => ring.nodes.filter((n) => n.chapter != null);

export class Course {
  constructor(app) {
    this.app = app; this.el = $('#course'); this.on = false; this.lasts = {}; this.track = 'planets'; this.ring = null;
    new ResizeObserver(() => { if (this.on) this.lay(); }).observe($('#app'));
    const over = (ev) => { const b = ev.target.closest?.('[data-i]'); if (b) this.pick(+b.dataset.i); };
    this.el.addEventListener('pointerover', (ev) => { if (ev.pointerType === 'mouse') over(ev); });
    this.el.addEventListener('focusin', over);
    for (const k of ['pointerout', 'focusout']) this.el.addEventListener(k, (ev) => { if (!ev.relatedTarget?.closest?.('#course [data-i]')) this.pick(null); });
  }
  get w() { return wordsOf(this.app.words.story, this.track); }
  get list() { return TRACKS[this.track]; }
  // (the one told last, in each part)
  get last() { return this.lasts[this.track] ?? null; }
  set last(i) { this.lasts[this.track] = i; }
  // the other part of Learn
  turn(track) {
    if (track === this.track) return;
    this.pick(null); clearTimeout(this.soon); this.track = track;
    this.text(); this.lay(); this.app.ui.placeTitle();
    if (!this.app.reduce) this.el.querySelectorAll('[data-i],h3').forEach((el, i) => el.animate?.([{ opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1 }], { duration: 320, delay: 14 * i, fill: 'backwards', easing: 'cubic-bezier(.2,.8,.3,1)' }));
    $(`.tracks [data-track=${track}]`, this.el).focus({ preventScroll: true });
  }
  toggle() { if (this.on && !this.app.ui.open) this.leave(); else this.open(); }

  // step: the browser's Back returns to what was before
  open({ step = true } = {}) {
    const { app } = this, { ui, story, engine: e } = app;
    app.talk.present(false); ui.toggle(null); ui.stopPicking(); ui.dismissIntro();
    if (this.on) return;
    if (story.on) { this.track = story.track; this.last = story.closed ? null : story.i; const { was } = story; story.end({ fly: false }); this.was = was.view ? was : { ...was, view: this.whole() }; }
    else { if (step) app.stepAway(); if (ui.tour) ui.endTour(false); this.was = { view: { ...e.view }, follow: e.follow, place: app.state.place }; }
    ui.hideCaption();
    this.on = true; e.follow = -1; app.state.place = null; app.applyAround();
    $('#app').classList.add('course'); this.el.hidden = false;
    this.text(); this.lay();
    ui.placeTitle(); ui.showTold(); ui.makeRoom();
    app.control.fly(this.view(), app.reduce ? { duration: 1 } : {});
    if (!app.reduce) this.el.querySelectorAll('[data-i],h3,.base').forEach((el, i) => el.animate?.([{ opacity: 0, scale: 0.86 }, { opacity: 1, scale: 1 }], { duration: 420, delay: 120 + 34 * i, fill: 'backwards', easing: 'cubic-bezier(.2,.8,.3,1)' }));
    app.writeHash();
  }
  // the disk again, as it was looked at before
  leave() {
    const { app, was } = this;
    if (!this.on) return;
    this.hide();
    app.state.place = was.place; app.ui.placeTitle();
    app.engine.follow = was.follow;
    app.control.fly(was.view, app.reduce ? { duration: 1 } : {});
    app.writeHash();
  }
  // (something else is shown)
  hide() {
    if (!this.on) return;
    this.pick(null); this.on = false; this.el.hidden = true; $('#app').classList.remove('course'); this.app.applyAround();
    this.app.ui.placeTitle(); this.app.ui.showTold(); this.app.ui.makeRoom();
  }
  go(i) {
    const { app, was } = this, st = app.state;
    this.hide(); this.last = i;
    app.story.start(this.list[i].id, { was: { planets: st.planets.map((p) => [...p]), look: st.look, cut: { ...st.cut }, place: was.place, view: was.view, follow: was.follow } });
    $('#caption .next').focus({ preventScroll: true });
  }

  // (whether the list stands beside the disk, not under it: style.css, a low wide stage)
  get beside() { return this.on && !this.ring && this.el.offsetLeft > $('#app').clientWidth * 0.3; }
  whole() { const { app } = this; return placeView(placeById('whole'), app.engine.aspect, app.planetAt(), false, app.diskK()); }
  // The eye for this screen: from the side it has, not so low that the disk is a line nor so high that it fills the middle; far enough for the
  // disk to stand clear of the names round it
  view() {
    const { app, ring } = this, now = app.engine.view, el = Math.min(50, Math.max(28, now.el)), to = { ...this.whole(), az: now.az, el, roll: 0 };
    if (!ring) return this.beside ? { ...to, d: 1.5 * to.d } : to;
    const R = 32 * app.diskK(), px = Math.min((ring.a - ring.s / 2 - 148) / R, (ring.b - ring.s / 2 - 52) / (R * Math.sin(el * Math.PI / 180)));
    return { ...to, tx: 0, ty: 0, tz: 0, d: $('#app').clientHeight / 2 / (Math.tan(FOV * Math.PI / 360) * px) };
  }

  text() {
    const { w } = this, { ui, film } = this.app, el = this.el, make = (tag, cls, text, on) => { const b = document.createElement(tag); if (tag === 'button') b.type = 'button'; b.className = cls; b.textContent = text; if (on) b.addEventListener('click', on); return b; };
    $('.tracks', el).setAttribute('aria-label', w.tracks.label);
    $('.tracks', el).replaceChildren(...Object.keys(TRACKS).map((k) => { const b = make('button', '', w.tracks[k], () => this.turn(k)); b.dataset.track = k; b.setAttribute('aria-pressed', String(k === this.track)); return b; }));
    $('.list', el).replaceChildren(...ui.stageList((i) => this.go(i), this.last, this.list, w));
    ui.stagePics($('.list', el), this.list);
    const m = w.film.min(Math.round(wholeOf(this.list) / 30) / 2);
    $('.row', el).replaceChildren(make('button', 'chip primary film', w.film.watch(m), () => { const { was } = this; film.play(0, this.track); this.app.story.was = { ...this.app.story.was, view: was.view, follow: was.follow, place: was.place }; }),
      make('button', 'chip', this.last ? w.menu.on(this.last + 1, this.list.length) : w.read, () => this.go(this.last || 0)), make('button', 'chip ghost', w.menu.back, () => this.leave()));
    this.tell(null);
  }
  // the words in the middle: of the stage at the pointer, or of the whole
  tell(i) {
    const { w } = this, { ui } = this.app, said = i == null ? null : w.stages[this.list[i].id];
    $('.base h2', this.el).textContent = said ? `${i + 1}. ${said.title}` : w.start; $('.base p', this.el).textContent = said ? ui.leadOf(said) : w.about(this.list.length);
  }
  pick(i) {
    if (!this.on || i === this.at) return;
    this.at = i; clearTimeout(this.soon);
    // (from one to the next without the whole's words between)
    this.soon = setTimeout(() => {
      this.tell(i);
      if (!this.ring) return;
      const { engine: e } = this.app, R = i == null ? null : WHERE[this.list[i].id], n = R && this.ring.nodes.find((x) => x.i === i), was = e.solids.stage === 'course';
      if (n) { e.solids.lens = { x: n.x, y: n.y, r: this.ring.s / 2 }; e.setSolids('course', { R, to: [n.x, n.y], az: e.view.az, d: e.view.d, come: 420 }); }
      else if (was) { e.solids.lens = null; e.setSolids(null); }
    }, i == null ? 160 : 60);
  }

  // Where each stands, and the line between them, clear of the pictures and of the chapters' names
  lay() {
    const app = $('#app'), { el } = this, bottom = $('#dock').offsetTop, set = { top: Math.max(44, $('#top').offsetTop + 34), list: this.list }, make = () => ringOf(app.clientWidth, app.clientHeight, set);
    let ring = make();
    el.dataset.as = ring ? 'ring' : 'list';
    if (!ring) { this.ring = null; $('.way', el).replaceChildren(); this.app.ui.makeRoom(); return; }
    // (a chapter's name takes more of the line where that runs level, as wide as it is, than where it runs up or down)
    const heads = el.querySelectorAll('h3'), half = (n) => Math.abs(n.n[1]) * heads[n.chapter].offsetWidth / 2 + Math.abs(n.n[0]) * heads[n.chapter].offsetHeight / 2;
    for (let k = 0; k < 2; k++) { set.heads = []; for (const n of ring.nodes) if (n.chapter != null) set.heads[n.chapter] = Math.max(0.5, 2 * (half(n) + ring.s / 2 + 17) / ring.step - 1); ring = make(); }
    this.ring = ring;
    const named = nodesOf(ring).map((n) => ({ x: n.x, y: n.y, w: heads[n.chapter].offsetWidth / 2 + 6, h: heads[n.chapter].offsetHeight / 2 + 3 }));
    const { s, step, nodes } = ring, items = el.querySelectorAll('[data-i]'), put = (x, o) => { for (const [k, v] of Object.entries(o)) x.style.setProperty(`--${k}`, `${v.toFixed(1)}px`); };
    put(el, { s, foot: app.clientHeight - bottom + 14 });
    for (const n of nodes) {
      if (n.chapter != null) { const h = heads[n.chapter]; put(h, { x: n.x, y: n.y }); n.r = half(n) + 8; continue; }
      const b = items[n.i], t = $('span', b), side = Math.abs(n.n[0]); n.r = s / 2 + 7;
      put(b, { x: n.x, y: n.y, lw: side * side * 136 + (1 - side * side) * (step - 8) }); t.style.textAlign = side < 0.62 ? 'center' : n.n[0] > 0 ? 'left' : 'right';
      // (its title on the disk's side of it, as near as the picture's rim lets it be,
      // and clear of the chapters' names)
      let off = s / 2; const [w, h] = [t.offsetWidth / 2, t.offsetHeight / 2], near = () => Math.hypot(Math.max(0, off * side - w), Math.max(0, off * Math.abs(n.n[1]) - h)) < s / 2 + 7 || named.some((c) => Math.abs(n.x + n.n[0] * off - c.x) < w + c.w && Math.abs(n.y + n.n[1] * off - c.y) < h + c.h);
      while (near() && off < 200) off += 1;
      put(b, { lx: n.n[0] * off, ly: n.n[1] * off });
    }
    $('.way', el).replaceChildren(...nodes.slice(1).map((n, j) => { const a = nodes[j].at + nodes[j].r, z = n.at - n.r, p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); if (z - a > 3) p.setAttribute('d', 'M' + Array.from({ length: 9 }, (_, k) => ring.find(a + (z - a) * k / 8).map((v) => v.toFixed(1)).join()).join('L')); return p; }));
    this.app.ui.makeRoom();
  }
}
