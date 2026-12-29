// The magnifier on the page (index.html #lens): the close-up of the stage of "how planets form" that is told (engine/closeups.js, drawn
// by engine/lens.js), as round as a glass, with a soft beam to it from the place on the disk that it shows (engine/solids.js lead), lit
// from the side that the star is on there, and turned with the disk. From stage to stage it is one glass, which stays where it is, over another
// place: what was in it goes out of focus and away, what lies behind goes over into what lies behind the next, and that comes into focus. Two
// that have nothing to do with each other are never seen at once. Where both have the same body in their middle (SAME), that stays, as large
// as it was, and what is about it changes. Under it, after the same white ring, the name of what is ringed in the picture and in the graph,
// and what is seen of it from near. (In the two stages that it shows from farther off, closeups.js WIDE: after a frame, the page's own picture.) A click makes it large and small again, for a room. It moves with the stage's own clock, and rests as that
// does. The same drawing makes the small balls that stand for the bodies in the picture and on the ladder of sizes. Where a second WebGL
// 2 context is not to be had, the stages are told without it, and the bodies are dots.

import { Lens, Shot } from './engine/lens.js';
import { BODIES, CLOSEUPS, WIDE } from './engine/closeups.js';
import { FOLLOWED } from './engine/solids.js';
import { trackOf } from './places.js';
import { tied } from './words.js';

// (the moment of each close-up that its small picture in the list of stages shows, s; 6 where none is given)
const MOMENTS = { birth: 8, matter: 3, life: 3, drift: 3, clump: 8.5, gas: 9, unstable: 10, impact: 16.4, moon: 6.5, ages: 16, worlds: 3, mri: 11.4, spin: 4, eddy: 9, sling: 6, brake: 9, tied: 14, ohm: 16, hall: 24, ambi: 8, zones: 14 };
// (one of them from elsewhere: from lower down, and along the orbit, whence the lines are seen to bend)
const FROM = { brake: [[0.598, 0.452, -0.661], [-0.801, 0.338, -0.494], [0, 0.825, 0.565]] };
// (how wide what each shows is, m, a power of ten: whether the next is nearer or farther off)
const WIDTH = { birth: 15, matter: -5, unstable: 12, settle: -2, snow: -1, drift: 0.5, clump: 5, oligarch: 7.5, pebble: 10, gas: 10.5, trap: 11.5, migrate: 11.7, life: 17, scatter: 8.3, impact: 7.5, moon: 8.2, ages: 1, worlds: 8.3,
  spin: 11.5, mri: 10, eddy: 10.2, sling: 11.4, brake: 11.2, tied: -1, ohm: -1, hall: -1, ambi: -1, zones: -0.5 };
// (the stages whose close-ups have one and the same body in the middle: the protoplanet, the core that it becomes, and the planet; the planet
// that the giant impacts leave, and the Earth)
const SAME = new Set(['oligarch>pebble', 'pebble>gas', 'impact>moon'].flatMap((s) => [s, s.split('>').reverse().join('>')]));
// (at which share of the way what was in it is gone, and what comes begins to show; and by when that is all there)
const MID = 0.36, DONE = 0.8;
const NAMED = new Set(['air', 'stone', 'face', 'cai', 'chondrule', 'elec', 'ion', 'neut', 'lean']);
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
      // (one close-up gives way to the next, and goes on moving meanwhile: draw. k: how much of it there was; of two that were on their way
      // themselves, the one of which there was more)
      const { old, seen = 1 } = this, was = this.id && this.face.width > 8;
      this.old = !was ? null : old && old.left > seen ? { ...old, k: old.left } : { id: this.id, shot: this.lens.shot, t: this.t, at: this.at, k: seen };
      this.lens.shot = new Shot();
    }
    this.id = on ? id : null;
    if (!on) {
      this.old = this.told = null; this.place(); this.el.setAttribute('aria-pressed', 'false');
      // (it goes as softly as it came)
      const gone = !this.el.hidden && !this.app.reduce && this.el.animate?.([{ opacity: 1 }, { opacity: 0 }], { duration: 450, easing: 'ease' });
      if (gone) gone.onfinish = () => { if (!this.id) this.el.hidden = true; }; else this.el.hidden = true;
      return;
    }
    this.el.hidden = false; this.el.dataset.track = trackOf(id);   // (larger where single particles are followed: style.css)
    if (!this.old) this.say();
    this.place(); this.draw();
  }
  say() {
    if (!this.id) return;
    this.told = this.id;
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
    const { solids } = this.app.engine, set = this.app.story.set, px = Math.min(640, Math.round(this.face.clientWidth * Math.min(2, devicePixelRatio || 1))), { lens, g, old } = this, { shot } = lens;
    // (as far as the picture is on its way from the stage before)
    const u = old && solids.prev ? solids.amp : 1, t = this.t = solids.t;
    this.at = { place: solids.place, sun: solids.sunward, m: set?.length ? set[0][2] * 317.83 : 0 };
    this.fill(shot, this.id, t, this.at);
    if (this.face.width !== px) this.face.width = this.face.height = px;
    if (u >= 1) {
      if (!lens.paint(shot, t, px)) return;
      this.old = null; this.seen = 1; if (this.told !== this.id) this.say(); this.el.style.removeProperty('--said');
      g.drawImage(lens.canvas, 0, 0); this.write(g, px, shot);
      return;
    }
    const s = solids.prev.stage === old.id ? solids.prev.t : old.t + t, a = old.left = old.k * (1 - ss(0, MID, u)), b = this.seen = ss(MID, DONE, u);
    this.fill(old.shot, old.id, s, old.at);
    // (its words with it, and gone with it)
    if (u >= MID && this.told !== this.id) this.say();
    this.el.style.setProperty('--said', (u < MID ? a : b).toFixed(3));
    // (a shot, a share of it; soft: how far out of focus; scale: about its middle, where it is smaller than the glass without a hard edge)
    const lay = (which, time, share, { bare = false, soft = 0, scale = 1 } = {}) => {
      if (!(share > 0.004) || !lens.paint(which, time, px, { bare })) return;
      let from = lens.canvas, n = px;
      if (soft > 0.02 || scale < 0.999) {
        const pen = (this.pen ||= document.createElement('canvas').getContext('2d')), c = pen.canvas; if (c.width !== px) c.width = c.height = px;
        n = Math.round(px / (1 + 9 * soft)); pen.imageSmoothingQuality = 'high'; pen.globalCompositeOperation = 'copy'; pen.drawImage(from, 0, 0, n, n); from = c;
        if (scale < 0.999) { const m = pen.createRadialGradient(n / 2, n / 2, 0.34 * n, n / 2, n / 2, 0.5 * n); m.addColorStop(0, '#000'); m.addColorStop(1, 'rgba(0,0,0,0)'); pen.globalCompositeOperation = 'destination-in'; pen.fillStyle = m; pen.fillRect(0, 0, n, n); }
      }
      const w = px * scale; g.globalAlpha = share; g.drawImage(from, 0, 0, n, n, (px - w) / 2, (px - w) / 2, w, w); g.globalAlpha = 1;
    };
    const one = SAME.has(`${old.id}>${this.id}`) && old.shot.middle(), two = one && shot.middle();
    if (two) {
      const r = one.r * Math.pow(two.r / one.r, ss(0, 1, u)), on = ss(0.2, 0.8, u);
      this.seen = 1; old.left = 0; old.shot.dim(a, one.n); shot.dim(b, two.n);
      lay(shot, t, 1, { bare: true }); lay(old.shot, s, 1, { scale: r / one.r }); lay(shot, t, on, { scale: r / two.r });
      this.write(g, px, old.shot); this.write(g, px, shot);
      return;
    }
    // (what is nearer, or larger, a little so on its way too)
    const nearer = Math.max(-1, Math.min(1, (WIDTH[old.id] - WIDTH[this.id]) / 3));
    lay(old.shot, s, 1, { bare: true }); lay(shot, t, ss(0.1, 0.7, u), { bare: true });
    lay(old.shot, s, a, { soft: 1 - a / old.k, scale: 1 + 0.16 * Math.max(0, nearer) * (1 - a / old.k) }); this.write(g, px, old.shot, a * a);
    lay(shot, t, b, { soft: 1 - b, scale: 1 + 0.16 * Math.max(0, -nearer) * (1 - b) }); this.write(g, px, shot, b * b);
  }
  // what a stage shows at its time t, as its place lies (at)
  fill(shot, id, t, { place, sun, m }) {
    // (day and night on a body as in the picture; but never less than half of it lit, for it is what is to be seen here)
    const { w, tilt, rel, world } = place, z = w == null ? 0.62 : Math.min(0.62, Math.max(0.16, -Math.cos(tilt) * Math.cos(w)));
    shot.clear(); shot.rel = rel || null; shot.world = world || null; if (sun) shot.light = [0.75 * sun[0], 0.75 * sun[1], z];
    CLOSEUPS[id](shot, t, { m, ...place }); shot.laid();
  }
  // over it, where it asks for them (lens.js Shot): the frame of the page's own picture, and a few words (on a phone's small one only the names
  // without which what is ringed in it could not be told: NAMED)
  write(g, px, { says, frame, darts }, share = 1) {
    if (!(share > 0.02)) return;
    const k = px / this.face.clientWidth, h = px / 2, w = this.app.words.story.inside;
    g.save(); g.shadowColor = 'rgba(6,9,17,.95)';
    if (frame) {
      const [x, y, a, b] = [h * (1 + frame[0]), h * (1 - frame[1]), Math.max(h * frame[2], 3.5 * k), Math.max(h * frame[3], 2.4 * k)];
      g.globalAlpha = share; g.strokeStyle = FOLLOWED; g.lineWidth = 1.4 * k; g.shadowBlur = 4 * k; g.beginPath(); g.roundRect(x - a, y - b, 2 * a, 2 * b, 1.5 * k); g.stroke();
    }
    const tint = (c, o) => `rgba(${c.map((v) => Math.round(255 * Math.min(1, v) ** 0.6)).join()},${o})`;
    for (const [x0, y0, x1, y1, a, c] of darts) {   // (a shaft that comes up out of nothing, a slender head: as the arrows in the page's picture are, solids.js point)
      const X = h * (x1 - x0), Y = -h * (y1 - y0), l = Math.hypot(X, Y); if (l < 6 * k) continue;
      const u = X / l, v = Y / l, H = Math.min(0.5 * l, h * 0.085), b = 0.36 * H, s = Math.max(0.55 * k, h * 0.0075), at = (p, q) => [h * (1 + x0) + p * u - q * v, h * (1 - y0) + p * v + q * u], f = g.createLinearGradient(...at(0, 0), ...at(l, 0));
      f.addColorStop(0, tint(c, 0)); f.addColorStop(0.5, tint(c, 0.85)); f.addColorStop(1, tint(c, 1));
      g.globalAlpha = a * share; g.shadowBlur = 4 * k; g.fillStyle = f; g.beginPath(); [[l, 0], [l - H, b], [l - 0.8 * H, s], [0, 0.4 * s], [0, -0.4 * s], [l - 0.8 * H, -s], [l - H, -b]].forEach(([p, q], i) => g[i ? 'lineTo' : 'moveTo'](...at(p, q))); g.closePath(); g.fill();
    }
    const small = this.face.clientWidth <= 170, told = small ? says.filter((x) => NAMED.has(x[2])) : says;
    if (told.length) {
      g.font = `600 ${11 * k * Math.min(1.35, Math.max(0.82, this.face.clientWidth / 236))}px Inter,'Hiragino Kaku Gothic ProN','Hiragino Sans','Yu Gothic','Noto Sans JP',system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(245,248,254,.96)';
      for (const [x, y, key, v, a, col] of told) {
        const text = key === 'own' ? v : typeof w[key] === 'function' ? w[key](v) : w[key], wide = g.measureText(text).width / 2, Y = h * (1 - y), far = Math.sqrt(Math.max(0, (0.94 * h) ** 2 - (Y - h) ** 2)) - wide, X = h + Math.max(-far, Math.min(far, h * x));   // (within the rim)
        g.globalAlpha = a * share; for (const blur of [6, 3, 1.5]) { g.shadowBlur = blur * k; g.fillText(text, X, Y); }
        if (col) { g.fillStyle = tint(col, 1); g.beginPath(); g.arc(X - wide - 6 * k, Y, 3.4 * k, 0, 2 * Math.PI); g.fill(); g.fillStyle = 'rgba(245,248,254,.96)'; }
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
      lens.shot.kept = new Map(); v = lens.sprite((b) => CLOSEUPS[id](b, MOMENTS[id] ?? 6, { m: 120, small: true, ...(FROM[id] && { on: FROM[id] }) }), 144, false); lens.shot.kept = kept;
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
