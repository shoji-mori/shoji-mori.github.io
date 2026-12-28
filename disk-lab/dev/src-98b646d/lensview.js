// The magnifier on the page (index.html #lens): the close-up of the stage of "how planets form" that is told (engine/closeups.js, drawn
// by engine/lens.js), as round as a glass, with a soft beam to it from the place on the disk that it shows (engine/solids.js lead), lit
// from the side that the star is on there, and turned with the disk. From stage to stage the one close-up goes over into the next as the disk's
// picture does: nearer and nearer to where what is smaller comes up, or away from it. Under it, after the same white ring, the name of what is ringed in the picture and in the graph,
// and what is seen of it from near. (In the two stages that it shows from farther off, closeups.js WIDE: after a frame, the page's own picture.) A click makes it large and small again, for a room. It moves with the stage's own clock, and rests as that
// does. The same drawing makes the small balls that stand for the bodies in the picture and on the ladder of sizes. Where a second WebGL
// 2 context is not to be had, the stages are told without it, and the bodies are dots.

import { Lens } from './engine/lens.js';
import { BODIES, CLOSEUPS, WIDE } from './engine/closeups.js';
import { FOLLOWED } from './engine/solids.js';
import { tied } from './words.js';

// (the moment of each close-up that its small picture in the list of stages shows, s; 6 where none is given)
const MOMENTS = { birth: 8, matter: 3, life: 3, drift: 3, clump: 8.5, gas: 9, unstable: 10, impact: 5, moon: 6.5, ages: 16, worlds: 3 };
// (how wide what each shows is, m, a power of ten: whether the next is nearer or farther off)
const WIDTH = { birth: 15, matter: -5, unstable: 12, settle: -2, snow: -1, drift: 0.5, clump: 5, oligarch: 7.5, pebble: 10, gas: 10.5, trap: 11.5, migrate: 11.7, life: 17, scatter: 8.3, impact: 7.5, moon: 8.2, ages: 1, worlds: 8.3 };
const NAMED = new Set(['air', 'stone', 'face', 'cai', 'chondrule']);
const ss = (a, b, x) => { const f = Math.min(1, Math.max(0, (x - a) / (b - a))); return f * f * (3 - 2 * f); };
const RUNGS = ['grain', 'ice', 'rock', 'body', 'earth'];   // (the ladder's: dust, pebbles, planetesimals, protoplanets, planets)

export class LensView {
  constructor(app) {
    this.app = app; this.el = document.getElementById('lens'); this.face = this.el.querySelector('canvas'); this.g = this.face.getContext('2d');
    this.lens = null; this.id = null; this.kept = new Map(); this.old = null;
    this.el.addEventListener('click', () => { this.el.setAttribute('aria-pressed', String(!this.big)); this.say(); this.place(); this.draw(); });
    new ResizeObserver(() => { this.place(); this.draw(); }).observe(this.face);
  }
  get big() { return this.el.getAttribute('aria-pressed') === 'true'; }
  get ok() { return !!this.lens?.ok; }
  // made at the first stage told, not with the page
  ready() {
    if (!this.lens) { this.lens = new Lens(document.createElement('canvas')); this.app.engine.solids.art = (...a) => this.art(...a); }
    return this.ok;
  }
  // the close-up of a stage (null: none)
  show(id) {
    const on = !!id && this.ready() && !!CLOSEUPS[id];
    if (on && id !== this.id) {
      this.lens.shot.kept.clear();
      // (one close-up gives way to the next: the one as it stands now; whether what comes is smaller; and where in it that is, where a frame says so: draw)
      this.old = this.id && this.face.width > 8 ? { pic: this.copy(this.face), nearer: Math.max(-1, Math.min(1, (WIDTH[this.id] - WIDTH[id]) / 3)), at: this.lens.shot.frame?.slice(0, 2) || [0, 0] } : null;
    }
    this.id = on ? id : null; this.el.hidden = !on;
    if (!on) { this.old = null; this.app.engine.solids.lens = null; this.el.setAttribute('aria-pressed', 'false'); return; }
    this.say(); this.place(); this.draw();
  }
  copy(from) { const c = document.createElement('canvas'); c.width = c.height = from.width; c.getContext('2d').drawImage(from, 0, 0); return c; }
  say() {
    if (!this.id) return;
    const all = this.app.words.story, w = all.lens, wide = WIDE.has(this.id), name = tied(wide ? w.here : all.mark[this.id]), b = document.createElement('b');
    b.textContent = name; this.el.querySelector('span').replaceChildren(b, tied(w[this.id])); this.el.querySelector('small').textContent = tied(all.tag[this.id]);
    this.el.toggleAttribute('data-wide', wide); this.el.setAttribute('aria-label', `${wide ? w.wide : w.title}: ${name}. ${w[this.id]}`); this.el.title = this.big ? w.smaller : w.larger;
  }
  // where it is over the picture, for the beam to its rim; and where the picture's scale stands (engine/solids.js measure): beside the card
  // at its foot, over it where it fills the width (a phone), over the presenter's sentence
  place() {
    const s = this.app.engine.solids;
    if (!this.id) { s.lens = s.rule = s.told = null; return; }
    const a = this.face.getBoundingClientRect(), b = document.getElementById('stage').getBoundingClientRect();
    const [card, told] = ['caption', 'told'].map((id) => document.getElementById(id)?.getBoundingClientRect()), near = card?.width ? card : told?.width ? told : null, rule = s.rule;
    // (the names in the picture keep clear of the words at its foot: its title's line and its sentence)
    const line = document.querySelector('#told span')?.getBoundingClientRect(); s.told = told?.width && line?.width ? { left: line.left - b.left, right: line.right - b.left, top: line.top - b.top - 30, bottom: line.bottom - b.top } : null;
    s.rule = this.app.film?.on ? { x: 26, y: b.height - 34 } : !near ? { x: 24, y: b.height - 104 } : near === card && card.right < 0.6 * b.width ? { x: card.right - b.left + 22, y: card.bottom - b.top - 8 } : { x: near.left - b.left + (near === card ? 6 : 1), y: near.top - b.top - 14 };
    if (!rule || Math.abs(rule.x - s.rule.x) + Math.abs(rule.y - s.rule.y) > 0.5) { this.app.engine.linesKey = ''; this.app.engine.request(); }
    const to = a.width > 8 ? { x: a.left + a.width / 2 - b.left, y: a.top + a.height / 2 - b.top, r: a.width / 2 } : null, was = s.lens;
    s.lens = to;
    if (!was !== !to || (to && Math.abs(to.x - was.x) + Math.abs(to.y - was.y) + Math.abs(to.r - was.r) > 0.5)) { this.app.engine.linesKey = ''; this.app.engine.request(); }
  }
  // (at most 640 pixels across: a phone's three to a CSS pixel show no more in it)
  draw() {
    if (!this.id || !this.ok || !(this.face.clientWidth > 8)) return;
    const { solids } = this.app.engine, set = this.app.story.set, px = Math.min(640, Math.round(this.face.clientWidth * Math.min(2, devicePixelRatio || 1)));
    // (day and night on a body as in the picture; but never less than half of it lit, for it is what is to be seen here)
    const sun = solids.sunward, { w, tilt, rel, world } = solids.place, z = w == null ? 0.62 : Math.min(0.62, Math.max(0.16, -Math.cos(tilt) * Math.cos(w)));
    if (!this.lens.draw((b) => { b.rel = rel || null; b.world = world || null; if (sun) b.light = [0.75 * sun[0], 0.75 * sun[1], z]; CLOSEUPS[this.id](b, solids.t, { m: set?.length ? set[0][2] * 317.83 : 0, ...solids.place }); }, solids.t, px)) return;
    // (as far as the picture is on its way from the stage before)
    const u = this.old && solids.prev ? solids.amp : 1, { g } = this;
    if (this.face.width !== px) this.face.width = this.face.height = px;
    if (u >= 1) { this.old = null; g.drawImage(this.lens.canvas, 0, 0); this.write(g, px); return; }
    // (nearer, or away: the two grow, or shrink, as one, the smaller of them within the larger and without a hard edge)
    const { pic, nearer, at } = this.old, k = Math.pow(0.32, nearer), e = ss(0, 1, u), pen = (this.pen ||= document.createElement('canvas').getContext('2d')), lay = (from, scale, a) => {
      if (!(a > 0.004)) return;
      const c = pen.canvas; if (c.width !== px) c.width = c.height = px;
      pen.globalCompositeOperation = 'copy'; pen.drawImage(from, 0, 0, px, px);
      if (from !== pic) { pen.globalCompositeOperation = 'source-over'; this.write(pen, px); }
      if (scale < 0.999) { const m = pen.createRadialGradient(px / 2, px / 2, 0.3 * px, px / 2, px / 2, 0.5 * px); m.addColorStop(0, '#000'); m.addColorStop(1, 'rgba(0,0,0,0)'); pen.globalCompositeOperation = 'destination-in'; pen.fillStyle = m; pen.fillRect(0, 0, px, px); }
      const off = from === pic && nearer > 0 ? 0.5 * px * scale * e : 0;
      g.globalAlpha = a; g.drawImage(c, px * (1 - scale) / 2 - off * at[0], px * (1 - scale) / 2 + off * at[1], px * scale, px * scale); g.globalAlpha = 1;
    };
    g.fillStyle = '#05070d'; g.fillRect(0, 0, px, px);
    const was = () => lay(pic, Math.pow(k, -e), 1 - ss(0.45, 0.95, u)), now = () => lay(this.lens.canvas, Math.pow(k, 1 - e), ss(0.05, 0.6, u));
    if (nearer >= 0) { was(); now(); } else { now(); was(); }
  }
  // over it, where it asks for them (lens.js Shot): the frame of the page's own picture, and a few words (on a phone's small one only the names
  // without which what is ringed in it could not be told: NAMED)
  write(g, px) {
    const { says, frame } = this.lens.shot, k = px / this.face.clientWidth, h = px / 2, w = this.app.words.story.inside;
    g.save(); g.shadowColor = 'rgba(6,9,17,.95)';
    if (frame) {
      const [x, y, a, b] = [h * (1 + frame[0]), h * (1 - frame[1]), Math.max(h * frame[2], 3.5 * k), Math.max(h * frame[3], 2.4 * k)];
      g.strokeStyle = FOLLOWED; g.lineWidth = 1.4 * k; g.shadowBlur = 4 * k; g.beginPath(); g.roundRect(x - a, y - b, 2 * a, 2 * b, 1.5 * k); g.stroke();
    }
    const small = this.face.clientWidth <= 170, told = small ? says.filter((x) => NAMED.has(x[2])) : says;
    if (told.length) {
      g.font = `600 ${11 * k * Math.min(1.35, Math.max(0.82, this.face.clientWidth / 236))}px Inter,'Hiragino Kaku Gothic ProN','Hiragino Sans','Yu Gothic','Noto Sans JP',system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(245,248,254,.96)';
      for (const [x, y, key, v, a] of told) {
        const text = key === 'own' ? v : typeof w[key] === 'function' ? w[key](v) : w[key], wide = g.measureText(text).width / 2, Y = h * (1 - y), far = Math.sqrt(Math.max(0, (0.94 * h) ** 2 - (Y - h) ** 2)) - wide, X = h + Math.max(-far, Math.min(far, h * x));   // (within the rim)
        g.globalAlpha = a; for (const blur of [6, 3, 1.5]) { g.shadowBlur = blur * k; g.fillText(text, X, Y); }
      }
    }
    g.restore();
  }
  // a small ball: { canvases, fill } (null: not to be had), each canvas half as large as the one before; lit from the left, or by `light`,
  // the way to the star (key: that light's name); within: in the disk, where its night side is lit too
  art(name, key = '', light = null, within = false) {
    const id = `${name}/${key}/${within}`;
    let v = this.kept.get(id);
    if (v === undefined) {
      const canvas = this.ok && BODIES[name] ? this.lens.sprite((b) => BODIES[name](b, light, within), 112) : null, canvases = [canvas];
      if (canvas) for (let n = 56; n > 12; n /= 2) { const c = document.createElement('canvas'), g = (c.width = c.height = n, c.getContext('2d')); g.imageSmoothingEnabled = true; g.drawImage(canvases.at(-1), 0, 0, n, n); canvases.push(c); }
      v = canvas && { canvases, fill: BODIES[name].fill }; if (v || this.ok) this.kept.set(id, v);
    }
    return v;
  }
  // the ladder's rungs, as pictures' addresses
  rungs() { return this.ready() ? RUNGS.map((n) => this.art(n)?.canvases[0].toDataURL()) : []; }
  // the small pictures of the close-ups of these stages, one after another as the page has the time, so that a list opens at once:
  // put(id, canvas) places each; it stops when put says so (false)
  thumbs(ids, put) {
    if (!this.ready()) return;
    const [id, ...rest] = ids, { lens } = this;
    if (!id) return;
    let v = this.kept.get(`#${id}`);
    if (!v) {
      const { kept } = lens.shot;
      lens.shot.kept = new Map(); v = lens.sprite((b) => CLOSEUPS[id](b, MOMENTS[id] ?? 6, { m: 120 }), 104, false); lens.shot.kept = kept;
      if (v) this.kept.set(`#${id}`, v);
    }
    if (v && put(id, v) === false) return;
    requestAnimationFrame(() => this.thumbs(rest, put));
  }
  // onto a picture saved of the page (main.js picture), k its pixels to a CSS pixel
  paint(g, k) {
    const at = this.id && this.app.engine.solids.lens;
    if (!at || !this.face.width) return;
    const x = at.x * k, y = at.y * k, r = at.r * k;
    g.save(); g.beginPath(); g.arc(x, y, r, 0, 2 * Math.PI); g.clip(); g.drawImage(this.face, x - r, y - r, 2 * r, 2 * r); g.restore();
    g.lineWidth = 1.6 * k; g.strokeStyle = WIDE.has(this.id) ? 'rgba(245,248,254,.36)' : FOLLOWED; g.beginPath(); g.arc(x, y, r, 0, 2 * Math.PI); g.stroke();
  }
}
