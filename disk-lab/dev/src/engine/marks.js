// What ionizes the disk, on its way (the owner, 2026-12-24, of the ionization's colours: "how about adding arrows, or something like
// rain"): over the picture of model/ionize.js's sources, on the canvas of the field lines,
//   cosmic rays   a rain of short streaks from above and from below, each fading as the gas it has crossed stops it (the source's own
//                 law: a third left behind some 45 g cm^-2). Over the inner disk it dies on the way in; the outer disk it crosses.
//   X-rays, FUV   small waves with an arrow's head, from the star along straight rays to where the gas stops them: the FUV where it
//                 ends in the map (ionize.js fuvDepth), the X-rays behind 1.7 g cm^-2, the column that scatters them.
//   scattered     smaller waves of the same colours (the owner, 2026-12-24: "X-rays and the UV have a scattered part, don't they?").
//                 X-rays, by electrons: into the disk, thinning by the rates' own law, as far down as the X-rays lead. But for its
//                 upper edge the X-rays' band is theirs (half way down it the direct ones give under a thousandth of the rate,
//                 from 0.4 to 12 au). FUV, by dust and, for Ly alpha, by the atomic hydrogen over the disk (Bethell & Bergin 2011): down onto the
//                 surface, to where the map's FUV ends; the model has no such layer, so that the height they come from is for the
//                 eye. And of both, some go back out.
//   26Al          small sparks where they lead or nearly: decays in the gas itself. Few, faint and near the map's own amber: the weakest
//                 of the sources (the owner, 2026-12-24, of the first ones, large and white: "they stand out too much, perhaps").
//   heat          the hot gas itself, seething where it is hot enough (ionize.js heatT): dark and light patches that well up and go,
//                 and flashes, an atom of an alkali metal hit hard enough: its electron flies off, the ion is left. (The owner, of
//                 grains that shook in place and turned into rings: "perhaps not this animation". Of eight ways tried, short waves
//                 that rise looked like the arrows, a swarm in flight like the rain; glowing patches were hot at once.)
// On a cut painted by the sources they lie in its face; without a cut, in the ionization's look, over the disk's surface all around.
// The places and the ends are the model's; the numbers, the sizes and the speeds are not: they are set in pixels, to be read (a mark
// for each some 25 to 100 pixels at any scale). Cosmic rays come from every side: the rain is upright because that way in is the shortest.
//
// They move with the wall clock, not the model's, for nothing here goes at the pace of the orbits (engine.js marksStep).

import { M, tempAt } from '../model/disk.js';
import { columns, cosmicRays, ionization, fuvDepth, leading, PER_TAU, ION } from '../model/ionize.js';

const { MODEL, Hof, zBase } = M;
const ss = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
// lighter than the map's own colours (ionize.js ION_COLORS), to stand out on them
export const MARK_COLORS = { fuv: '#e6d3ff', x: '#c9f0ff', cr: '#d4ffdd', slr: '#f8d08e' };
export const X_STOP = 1.7;    // (g cm^-2 along the ray: the scattered X-rays' column in Bai 2017's fit)
const RAIN = { gap: 24, pitch: 62, len: 18, v: 95, tilt: 0.22 }, RAY = { gap: 190, pitch: 185, v: 70 }, SPARK = { gap: 60, size: 3.4, a: 0.6, beat: 2.6 };
// (the heat's patches: one for each cell x cell pixels, as many as `max`, larger if that is too few, so that they grow as one comes
// near; r, their half-height over the cell's side, flat, how much longer they are; the flashes the same, `fly` pixels the electron's way)
const HEAT = { cell: 10, max: 420, r: 1.1, flat: 1.75, life: 1.9, dark: 0.55, light: 0.6 }, FLASH = { cell: 38, max: 90, r: 9, fly: 34, beat: 1.5, electron: '#d9f1ff', ion: '#ffd08a' };
const PATCH = { dark: ['120,28,18', 1, 0.5, 0.5], light: ['255,176,84', 1, 0.45, 0.5], flash: ['255,232,180', 1, 0.3, 0.62] };
const WAVE = { fuv: { len: 27.5, lam: 11, a: 3.8 }, x: { len: 21.6, lam: 5.4, a: 3 } };
// (a wave's form: how far behind the arrow's tip, how far to its side. Its last stretch, under the head, is a straight shaft: a wave up to
// the tip would make the head look bent; the owner, 2026-12-24)
const SHAFT = 13;
const FORM = Object.fromEntries(Object.entries(WAVE).map(([c, { len, lam, a }]) => [c, Array.from({ length: Math.round(len / 1.2) + 1 }, (_, i, n = Math.round(len / 1.2)) => {
  const s = len * i / n;
  return [len + SHAFT - s, a * Math.sin(2 * Math.PI * s / lam) * ss(0, lam / 2, s) * ss(0, lam / 2, len - s)];
})]));
// (the scattered light's: a smaller wave and head; gap, how far apart they are; v, slower, to be followed; out, how far those that leave
// are seen, over, how far above the surface the FUV's begin, all in pixels)
const SMALL = Object.fromEntries(Object.entries({ fuv: { lam: 8, a: 2.7, n: 2 }, x: { lam: 4.4, a: 2.2, n: 3.5 } }).map(([c, { lam, a, n }]) => [c, Array.from({ length: 21 }, (_, i) => {
  const len = lam * n, s = len * i / 20;
  return [len + 8 - s, a * Math.sin(2 * Math.PI * s / lam) * ss(0, lam / 2, s) * ss(0, lam / 2, len - s)];
})]));
const SCAT = { gap: { x: 48, fuv: 100 }, v: 42, out: 85, over: 46 };
const FREE = [[24, 'x'], [38, 'fuv'], [56, 'x'], [74, 'fuv']];   // (light that leaves over the disk, through the wind: its angle from the midplane, degrees)
const NB = 8;                 // (levels of opacity a colour is drawn in)

// a number from 0 to 1 that belongs to three others
const rnd = (a, b, c) => { let t = Math.imul(a * 73856093 ^ b * 19349663 ^ c * 83492791, 0x9e3779b1) >>> 0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// The share of the cosmic rays from above (side 1) or below (-1) that is left at R and the signed height z
export function rainLeft(R, z, side = 1) {
  const { up, down } = columns(R, z), S = z * side >= 0 ? up : down;
  return 2 * cosmicRays(S, 1e9) / ION.CR;
}
// Where the star's light ends at the radius R: { fuv, x } the heights (au) where a ray from the star is stopped, and in, how far down the
// X-rays lead (tauAt: the starlight's optical depth from the star to a point, renderer.js). Down from 9 scale heights, then by halves
export function stops(R, tauAt) {
  const H = Hof(R), along = (z) => tauAt([R, 0, z]) * PER_TAU;
  const down = (gone, top) => {
    let hi = top, lo = null;
    for (let z = top - 0.15 * H; z > -0.01 * H; z -= 0.15 * H) { if (gone(Math.max(z, 0))) { lo = Math.max(z, 0); break; } hi = z; }
    if (lo === null) return 0;
    for (let i = 0; i < 7; i++) { const m = (lo + hi) / 2; if (gone(m)) lo = m; else hi = m; }
    return (lo + hi) / 2;
  };
  const x = down((z) => along(z) > X_STOP, 9 * H), fuv = down((z) => fuvDepth(columns(R, z).up, along(z)) > 0, 9 * H);
  const inner = down((z) => { const t = tauAt([R, 0, z]); return leading(ionization(R, z, t, 0), tempAt(R, z / H, Math.log(Math.max(t, 1e-30)))) !== 'x'; }, x);
  return { x, fuv, in: inner };
}

// How high over the midplane the heat leads at the radius R (au; 0: nowhere)
export function heatTop(R, tauAt) {
  const H = Hof(R), hot = (z) => { const t = tauAt([R, 0, z]); return leading(ionization(R, z, t, 0), tempAt(R, z / H, Math.log(Math.max(t, 1e-30)))) === 'heat'; };
  if (!hot(0)) return 0;
  let z = 0, hi;
  while (z < 5 * H && hot(z + 0.2 * H)) z += 0.2 * H;
  hi = z + 0.2 * H;
  for (let i = 0; i < 5; i++) { const m = (z + hi) / 2; if (hot(m)) z = m; else hi = m; }
  return z;
}

// the radii of the marks, even in ln R at a base step halved again and again: those of a step come in (their weight) as they stand `gap`
// pixels apart, so that a picture at any scale has as many, and none jumps as it is zoomed. at: called with R, the weight, and the
// radius's own two numbers
function radii(lo, hi, gap, pxPer, at) {
  for (let n = 0; n < 9; n++) {
    const step = 0.5 / 2 ** n;
    let any = false;
    for (let k = Math.ceil(Math.log(lo) / step); k * step <= Math.log(hi); k++) {
      if (n && !(k & 1)) continue;
      const R = Math.exp(k * step), w = ss(0.8 * gap, 1.25 * gap, step * R * pxPer(R));
      if (w > 0) { any = true; at(R, w, n, k); }
    }
    if (n > 1 && !any) break;   // (the next step's stand half as far apart: none of them either)
  }
}

export class IonMarks {
  constructor() { this.t = 0; this.amp = 0; this.mode = null; this.memo = new Map(); this.key = null; this.laid = null; this.ways = []; this.sparks = []; this.hot = []; this.ink = {}; this.dabs = {}; this.sight = new Map(); this.turn = 0; }

  // the strokes of a colour at an opacity, gathered by its levels
  pen(c, a) { const b = Math.min(NB - 1, Math.floor(a * NB)), s = this.ink[c] || (this.ink[c] = []); return s[b] || (s[b] = new Path2D()); }

  // o: mode, 'face' or 'all'; planes, the faces: { u: the way out along it, w: its share painted }; tauAt; seen (P => how much of a
  // place's light reaches the eye); reach, how far the picture goes from the star (au); model: a word that changes with the model;
  // view: one that changes with the eye and with what hides a place from it; quick, while the picture moves under the visitor's hand
  draw(g, cam, W, H, dpr, o) {
    // (where they go on the screen is laid once for a view; while it stands, 30 times a second, they only move on along it)
    const laid = [o.view, ...cam.fwd, ...cam.up, ...cam.at, W, H, o.quick, ...o.planes.map((p) => p.w)].join();
    if (this.laid !== laid) { this.laid = laid; this.lay(cam, W, H, o); }
    this.ink = {};
    for (const w of this.ways) {
      const go = w.start + this.t * w.rate, f = go - Math.floor(go), { L, pitch, a, ux, uy, za, zb } = w;
      for (let i = Math.ceil(w.lo * L / pitch - f); (i + f) * pitch <= w.hi * L; i++) {
        const l = (i + f) * pitch, s = l / L;
        w.put(a[0] + ux * l, a[1] + uy * l, ux, uy, s * za / (zb + s * (za - zb)));
      }
    }
    for (const spark of this.sparks) spark(this.t);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (const h of this.hot) this.seethe(g, h, this.t, W, H);   // (under the other marks)
    g.lineCap = 'round'; g.lineJoin = 'round';
    // (a dark edge under each, for the light parts of the picture)
    for (const [dark, width] of [[true, 3.2], [false, 1.4]]) for (const c of Object.keys(this.ink)) {
      g.strokeStyle = dark ? '#0b1020' : MARK_COLORS[c]; g.lineWidth = width;
      this.ink[c].forEach((p, b) => { g.globalAlpha = (b + 0.7) / NB * this.amp * (dark ? 0.28 : 1); g.stroke(p); });
    }
    g.globalAlpha = 1;
  }

  // a soft round patch, drawn once: PATCH's colour and how it falls off
  dab(k) {
    if (this.dabs[k]) return this.dabs[k];
    const c = document.createElement('canvas'), n = c.width = c.height = 64, g = c.getContext('2d'), f = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2), [rgb, a, at, b] = PATCH[k];
    f.addColorStop(0, `rgba(${rgb},${a})`); f.addColorStop(at, `rgba(${rgb},${b})`); f.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = f; g.fillRect(0, 0, n, n);
    return this.dabs[k] = c;
  }

  // the hot gas of a face at the time t: h, its outline on the screen (hotOf)
  seethe(g, h, t, W, H) {
    const num = (i, a, b) => rnd(i + 1024 * h.id, a, b);   // (each face its own: the two would flash as in a mirror)
    const amp = this.amp * h.s, off = (x, y, r) => x < -r || x > W + r || y < -r || y > H + r;
    // (as many as its area asks for, the last of them faint: none comes or goes at once as the picture is zoomed)
    const count = (o) => { const n = Math.min(o.max, h.area / o.cell ** 2); return [Math.ceil(n), (i) => Math.min(1, (n - i) / Math.max(1, 0.15 * n)), Math.max(o.cell, Math.sqrt(h.area / o.max))]; };
    const [n, part, cell] = count(HEAT), dabs = [this.dab('dark'), this.dab('light')];
    for (let i = 0; i < n; i++) {
      // (each patch wells up in its turn, a new place each time, and drifts a little)
      const beat = t / (HEAT.life * (0.7 + 0.7 * num(i, 3, 31))) + num(i, 1, 31), turn = Math.floor(beat), e = beat - turn, b = 2 * num(i, turn, 35) - 1, p = h.at(num(i, turn, 34), b);
      const w = 2 * Math.PI * num(i, turn, 33), q = 0.5 * cell * (e - 0.5), x = p.x + q * Math.cos(w), y = p.y + 0.6 * q * Math.sin(w);
      const r = Math.min(HEAT.r * cell * (0.6 + 0.8 * num(i, 5, 31)), (0.25 + 0.75 * (1 - Math.abs(b))) * 0.5 * p.th + 1.5) * (0.6 + 0.6 * e), lit = i & 1;
      if (off(x, y, HEAT.flat * r)) continue;
      g.globalAlpha = (lit ? HEAT.light : HEAT.dark) * Math.sin(Math.PI * e) ** 2 * p.in * part(i) * amp;
      g.drawImage(dabs[lit], x - HEAT.flat * r, y - r, 2 * HEAT.flat * r, 2 * r);
    }
    // the flashes: the electron along the disk, as far off it as the hot layer is thick there, to stay in it; the ion slowly back
    const [m, share] = count(FLASH), light = this.dab('flash');
    g.lineCap = 'round';
    for (let i = 0; i < m; i++) {
      const beat = t / (FLASH.beat * (1 + 0.7 * num(i, 1, 21))) + num(i, 2, 21), turn = Math.floor(beat), e = beat - turn, p = h.at(num(i, turn, 22), 0.7 * (2 * num(i, turn, 23) - 1)), a = p.in * share(i) * amp;
      if (off(p.x, p.y, FLASH.fly) || a < 0.03) continue;
      const u = (e - 0.05) / 0.55, r = Math.min(FLASH.r, 0.35 * p.th + 2);
      g.globalAlpha = a * ss(0, 0.05, e) * (1 - ss(0.05, 0.3, e));
      g.drawImage(light, p.x - r, p.y - r, 2 * r, 2 * r);
      if (!(u > 0 && u < 1)) continue;
      const way = h.out + (num(i, turn, 24) < 0.5 ? 0 : Math.PI) + Math.min(1.5, 0.018 * p.th) * (2 * num(i, turn, 25) - 1), c = Math.cos(way), s = Math.sin(way), l = FLASH.fly * u * (2 - u), l0 = Math.max(0, l - 14 * (1 - u) - 2);
      g.globalAlpha = a * (1 - ss(0.55, 1, u));
      g.strokeStyle = FLASH.electron; g.lineWidth = 1.7; g.beginPath(); g.moveTo(p.x + c * l0, p.y + s * l0); g.lineTo(p.x + c * l, p.y + s * l); g.stroke();
      g.fillStyle = FLASH.ion; g.beginPath(); g.arc(p.x - 5 * c * u, p.y - 5 * s * u, 1.8, 0, 2 * Math.PI); g.fill();
    }
    g.globalAlpha = 1;
  }

  // the ways of the marks and the places of the sparks on a screen, and the hot gas's outline of W x H CSS pixels
  lay(cam, W, H, o) {
    this.ways = []; this.sparks = []; this.hot = []; this.turn++;
    if (this.sight.size > 6000) this.sight.clear();
    const eye = cam.pos, zN = Math.min(0.05, 0.02 * cam.d);
    if (this.key !== o.model) { this.key = o.model; this.memo.clear(); }
    const kept = (m, key, make) => { let v = m.get(key); if (v === undefined) m.set(key, v = make()); return v; };
    const project = (P) => {
      const v = [P[0] - eye[0], P[1] - eye[1], P[2] - eye[2]], dot = (u) => v[0] * u[0] + v[1] * u[1] + v[2] * u[2], z = dot(cam.fwd);
      return [(dot(cam.right) / (z * cam.tanX) + cam.at[0] + 1) / 2 * W, (1 - cam.at[1] - dot(cam.up) / (z * cam.tanY)) / 2 * H, z];
    };
    const pen = (c, a) => this.pen(c, a);
    // the marks on the way from P to Q (places in space), `pitch` pixels apart and moving on, `rate` of them passing a place in a
    // second: put(x, y, the way on the screen, the share of the way done in space), those in the picture alone
    const along = (P, Q, pitch, start, rate, put) => {
      const a = project(P), b = project(Q);
      if (!(a[2] > zN && b[2] > zN)) return;
      const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy);
      if (!(L > 6)) return;
      let lo = 0, hi = 1;
      for (const [p, d, m] of [[a[0], dx, W], [a[1], dy, H]]) {
        if (Math.abs(d) < 1e-6) { if (p < -30 || p > m + 30) return; continue; }
        const u = (-30 - p) / d, v = (m + 30 - p) / d; lo = Math.max(lo, Math.min(u, v)); hi = Math.min(hi, Math.max(u, v));
      }
      if (lo < hi) this.ways.push({ a, ux: dx / L, uy: dy / L, za: a[2], zb: b[2], L, lo, hi, pitch, start, rate, put });
    };
    // how far the way from a (on the screen) to b goes past the picture's edge: 1 at the edge, 2 for twice as far
    const beyond = (a, b) => Math.max(...[[a[0], b[0], W], [a[1], b[1], H]].map(([p, q, m]) => (q > m ? (q - p) / Math.max(m - p, 1) : q < 0 ? (p - q) / Math.max(p, 1) : 0)));
    // a small wave with an arrow's head, its tip at x, y
    const wave = (c, x, y, ux, uy, k, small = false) => {
      if (k < 0.06) return;
      const p = pen(c, k), form = (small ? SMALL : FORM)[c], h = small ? 5 : 7, b = small ? 3 : 4;
      for (let i = 0; i < form.length; i++) {
        const [s, q] = form[i], X = x - ux * s - uy * q, Y = y - uy * s + ux * q;
        if (i) p.lineTo(X, Y); else p.moveTo(X, Y);
      }
      p.lineTo(x, y);
      p.moveTo(x - ux * h - uy * b, y - uy * h + ux * b); p.lineTo(x, y); p.lineTo(x - ux * h + uy * b, y - uy * h - ux * b);
    };
    const S0 = [0, 0, 0];
    const Rin = 1.3 * MODEL.R_IN, Rout = 1.15 * MODEL.R_OUT;
    // where the heat leads: its outer end, and its outline on the screen from there in, as places by the share a of its area inward of
    // them and by the height b in it (-1 to 1)
    const hotEnd = kept(this.memo, 'hot', () => {
      let lo = MODEL.R_IN, hi = Rout;
      if (!(heatTop(1.05 * lo, o.tauAt) > 0)) return 0;
      for (let i = 0; i < 14; i++) { const m = Math.sqrt(lo * hi); if (heatTop(m, o.tauAt) > 0) lo = m; else hi = m; }
      return lo;
    });
    const hotOf = (at) => {
      const cols = [];
      let area = 0, whole = false;   // (whole: the outer end is among them)
      for (let i = 0; i <= 32; i++) {
        const f = i / 32, R = 1.05 * MODEL.R_IN + (hotEnd - 1.05 * MODEL.R_IN) * f * (1.6 - 0.6 * f), top = kept(this.memo, `h${i}`, () => heatTop(R, o.tauAt));
        const [m, u, d] = [0, top, -top].map((z) => project(at(R, z))), l = cols.at(-1);
        if (!(m[2] > zN && u[2] > zN && d[2] > zN)) continue;
        // (what is in the picture alone: close to the star the near side's is a hundred times as large)
        const th = Math.hypot(u[0] - d[0], u[1] - d[1]);
        if (th > 2 * H || Math.max(m[0], u[0], d[0]) < -0.15 * W || Math.min(m[0], u[0], d[0]) > 1.15 * W || Math.max(m[1], u[1], d[1]) < -0.15 * H || Math.min(m[1], u[1], d[1]) > 1.15 * H) continue;
        whole = i === 32;
        if (l) area += Math.hypot(m[0] - l.m[0], m[1] - l.m[1]) * (th + l.th) / 2;
        cols.push({ m, u, d, th, area });
      }
      if (cols.length < 4 || !(area > 60)) return null;
      const a0 = cols[0].m, a1 = cols.at(-1).m, mid = (p, q, f) => p + (q - p) * f;
      return { area, out: Math.atan2(a1[1] - a0[1], a1[0] - a0[0]), at: (a, b) => {
        let i = 1;
        while (i < cols.length - 1 && cols[i].area < a * area) i++;
        const p = cols[i - 1], q = cols[i], f = Math.min(1, (a * area - p.area) / Math.max(q.area - p.area, 1e-6)), k = b > 0 ? 'u' : 'd', c = Math.abs(b);
        // (in: they fade out toward its outer end)
        return { x: mid(mid(p.m[0], q.m[0], f), mid(p[k][0], q[k][0], f), c), y: mid(mid(p.m[1], q.m[1], f), mid(p[k][1], q[k][1], f), c), th: mid(p.th, q.th, f), in: whole ? ss(0, 0.07, 1 - a) : 1 };
      } };
    };
    // the marks of a half-plane that holds the axis, outward along u: w, its share; fine, how far apart its rain falls (1: as on a
    // face); light, the kinds of the star's light it shows
    const plane = (u, w, id, sides, fine, light) => {
      const at = (R, z) => [u[0] * R, u[1] * R, z];
      const scale = (R) => { const a = project(at(R, 0)), b = project(at(1.02 * R, 0)); return a[2] > zN && b[2] > zN ? Math.hypot(b[0] - a[0], b[1] - a[1]) / (0.02 * R) : 0; };
      const near = (R, z) => { const q = project(at(R, z)); return q[2] > zN && q[0] > -0.3 * W && q[0] < 1.3 * W && q[1] > -0.5 * H && q[1] < 1.5 * H; };
      // (how much of it the eye sees through the gas, most of the work: in a moving picture a quarter of them anew at a time)
      const sight = (R, z, side, k) => {
        const e = kept(this.sight, `${id},${side},${k}`, () => ({ i: this.sight.size }));
        if (e.view !== o.view && !(o.quick && e.view && (e.i + this.turn) % 4)) { e.view = o.view; e.s = o.seen(at(R, z)); }
        return e.s;
      };
      // (the radii in the picture, from places a tenth apart, with one more at either end: past the eye the plane is larger than any
      // step, and thousands of radii would be gone through there for nothing)
      let Ra = Infinity, Rb = 0;
      for (let R = Rin; R < 1.1 * Rout; R *= 1.1) {
        const zs = zBase(R);
        if (near(R, 0) || near(R, zs) || near(R, -zs) || near(R, 2.7 * zs) || near(R, -2.7 * zs)) { Ra = Math.min(Ra, R / 1.1); Rb = R * 1.1; }
      }
      Ra = Math.max(Ra, Rin); Rb = Math.min(Rb, Rout);
      // the rain
      for (const side of sides) radii(Ra, Rb, RAIN.gap * fine, scale, (R0, lod, n, k) => {
        // (over the whole disk each way out has its radii between those of the next ones, or the drops stand in rings)
        const j = o.mode === 'all' ? id * 3 % 7 : 3, R = R0 * Math.exp(0.5 / 2 ** n * (j - 3) / 7), zs = zBase(R), top = 2.7 * zs;
        if (!near(R, side * zs) && !near(R, 0) && !near(R, side * top)) return;
        const h = side > 0 ? 1 : 2, lean = (2 * rnd(n + 16 * id, k, h) - 1) * RAIN.tilt, s = sight(R, side * zs, side, `r${n},${k}`) * w * lod;
        if (s < 0.03) return;
        // (what is left of it at places down its way, over the way's length)
        const left = kept(this.memo, `r${side},${n},${k},${j}`, () => Array.from({ length: 33 }, (_, i) => rainLeft(R, side * (top - 2 * top * i / 32), side)));
        const end = o.mode === 'all' ? zs : -top;
        along(at(R + lean * top, side * top), at(R + lean * end, side * end), RAIN.pitch, rnd(n + 16 * id, k, h + 2), RAIN.v * (0.85 + 0.3 * rnd(n + 16 * id, k, h + 4)) / RAIN.pitch, (x, y, ux, uy, f) => {
          const i = 32 * f * (top - end) / (2 * top), m = Math.min(Math.floor(i), 31), q = left[m] + (left[m + 1] - left[m]) * (i - m);
          const a = 0.75 * s * Math.pow(q, 0.8) * ss(0, 0.12, f) * (1 - ss(0.9, 1, f));
          if (a < 0.05) return;
          // (a drop: its tail half as bright as its head)
          const p = pen('cr', a), q0 = pen('cr', 0.45 * a), xm = x - ux * 0.4 * RAIN.len, ym = y - uy * 0.4 * RAIN.len;
          p.moveTo(xm, ym); p.lineTo(x, y); q0.moveTo(x - ux * RAIN.len, y - uy * RAIN.len); q0.lineTo(xm, ym);
        });
      });
      // the star's light: each kind along rays to its end at radii of its own
      const s0 = project(S0);
      for (const side of sides) for (const c of light) radii(Rin, Rout, RAY.gap, scale, (R0, lod, n, k) => {
        const R = R0 * (c === 'fuv' ? 1 : 1.25);   // (between the other's)
        if (R > Rout) return;
        const z = kept(this.memo, `s${c},${n},${k}`, () => stops(R, o.tauAt)), P = at(R, side * z[c]);
        if (!(z[c] > 0) || !(s0[2] > zN)) return;
        // (a ray is there for its end: those that end far out of the picture would only pile up along the surface, over one another)
        const e = project(P), s = sight(R, side * z[c], side, `${c},${n},${k}`) * w * lod * (1 - ss(1.15, 1.9, e[2] > zN ? beyond(s0, e) : 9));
        if (s < 0.03) return;
        along(S0, P, RAY.pitch, rnd(n + 16 * id, k, c === 'x' ? 7 : 8), RAY.v / RAY.pitch, (x, y, ux, uy) => {
          // (faint where the rays crowd at the star)
          wave(c, x, y, ux, uy, 0.95 * s * ss(45, 130, Math.hypot(x - s0[0], y - s0[1])));
        });
      });
      // scattered: into the disk on a face, and back out
      for (const side of sides) for (const c of light) radii(Ra, Rb, SCAT.gap[c] * (o.mode === 'all' ? 2 : 1), scale, (R0, lod, n, k) => {
        const h = side + (c === 'x' ? 3 : 6), R = R0 * (c === 'x' ? 1.04 : 0.95), z = kept(this.memo, `s${c},${n},${k},s`, () => stops(R, o.tauAt)), px = scale(R);
        if (!(z[c] > 0) || !(px > 0) || !near(R, side * z[c])) return;
        const s = sight(R, side * z[c], side, `t${c},${n},${k}`) * w * lod, lean = 2 * rnd(n + 16 * id, k, h) - 1, P = at(R, side * z[c]);
        if (s < 0.03) return;
        if (o.mode !== 'all') {
          // (the FUV's way ends at its map's edge, the X-rays' begins at their first stop)
          const up = SCAT.over / px, [A, B] = c === 'x' ? [P, at(R + 0.6 * lean * (z.x - z.in), side * z.in)] : [at(R - 0.7 * lean * up, side * (z.fuv + up)), P], a = project(A), b = project(B), L = Math.hypot(b[0] - a[0], b[1] - a[1]), fit = ss(14, 30, L);
          // (what is left of the scattered X-rays, by the rates' law, against the first stop's)
          const gone = c === 'x' ? kept(this.memo, `g${n},${k}`, () => Array.from({ length: 17 }, (_, i) => Math.exp(-Math.pow(columns(R, z.x + (z.in - z.x) * i / 16).up / ION.X[4], ION.X[5])))) : null;
          if (fit > 0) along(A, B, Math.max(L, 75), rnd(n + 16 * id, k, h + 10), SCAT.v / Math.max(L, 75), (x, y, ux, uy, f) => {
            const left = gone ? Math.pow(gone[Math.round(16 * f)] / gone[0], 0.15) : 1;
            wave(c, x, y, ux, uy, 0.9 * s * fit * left * ss(0, 0.3, f) * (1 - ss(0.88, 1, f)), true);
          });
        }
        // (outward at 25 to 80 degrees from the disk, either way along it; of every other place)
        if (k & 1) return;
        const t = 0.45 + 0.95 * rnd(n + 16 * id, k, h + 20), far = SCAT.out / px, dir = rnd(n + 16 * id, k, h + 30) < 0.7 ? 1 : -1;
        along(P, at(R + dir * far * Math.cos(t), side * (z[c] + far * Math.sin(t))), 1.6 * SCAT.out, rnd(n + 16 * id, k, h + 40), SCAT.v / (1.6 * SCAT.out), (x, y, ux, uy, f) => wave(c, x, y, ux, uy, 0.75 * s * ss(0, 0.25, f) * (1 - ss(0.5, 1, f)), true));
      });
      if (o.mode !== 'all' && s0[2] > zN) for (const side of sides) for (const [deg, c] of FREE) {
        const a = deg * Math.PI / 180, r = o.reach, P = [u[0] * r * Math.cos(a), u[1] * r * Math.cos(a), side * r * Math.sin(a)], s = sight(0.4 * r * Math.cos(a), side * 0.4 * r * Math.sin(a), side, `f${deg}`) * w;
        if (s > 0.03) along(S0, P, RAY.pitch, rnd(deg, side + 1, id), RAY.v / RAY.pitch, (x, y, ux, uy, f) => wave(c, x, y, ux, uy, 0.8 * s * ss(45, 130, Math.hypot(x - s0[0], y - s0[1])) * (1 - ss(0.5, 1, f))));
      }
      // the sparks
      if (o.mode !== 'all') radii(Ra, Rb, SPARK.gap, scale, (R, lod, n, k) => {
        if (!near(R, 0)) return;
        const share = kept(this.memo, `a${n},${k}`, () => {
          // (how high the radionuclides give a third of the rate)
          const Hh = Hof(R);
          let z = 0;
          for (; z < 3 * Hh; z += 0.1 * Hh) { const q = ionization(R, z, o.tauAt([R, 0, z]), 0); if (q.slr < 0.33 * q.sum || leading(q, tempAt(R, z / Hh, 20)) === 'heat') break; }
          return z;
        });
        if (!(share > 0)) return;
        const a = project(at(R, share)), b = project(at(R, -share)), many = Math.max(1, Math.min(12, Math.round(Math.hypot(a[0] - b[0], a[1] - b[1]) / SPARK.gap)));
        const s = sight(R, 0, 0, `a${n},${k}`) * w * lod;
        const px = scale(R);
        for (let j = 0; j < many && s > 0.03; j++) this.sparks.push((t) => {
          // (each lights up in its turn, a new place each time)
          const beat = t / SPARK.beat + rnd(n, k, 20 + j), turn = Math.floor(beat), e = beat - turn, up = (j + rnd(n, k * 31 + j, turn)) / many * 2 - 1;
          const q = project(at(R * (1 + 0.5 * SPARK.gap / Math.max(R * px, 1) * (2 * rnd(k, turn, 40 + j) - 1)), up * share)), l = SPARK.size * (0.5 + 0.9 * ss(0, 0.35, e)), v = SPARK.a * s * ss(0, 0.08, e) * (1 - ss(0.2, 0.7, e)), turnBy = Math.PI * rnd(n, k, 60 + j);
          if (v < 0.06 || !(q[2] > zN)) return;
          const p = pen('slr', v);
          for (let m = 0; m < 6; m++) { const f = turnBy + m * Math.PI / 3, cs = Math.cos(f), sn = Math.sin(f); p.moveTo(q[0] + cs * l * 0.4, q[1] + sn * l * 0.4); p.lineTo(q[0] + cs * l * (m & 1 ? 1 : 1.6), q[1] + sn * l * (m & 1 ? 1 : 1.6)); }
        });
      });
      // the hot gas
      if (o.mode !== 'all' && hotEnd > 0) {
        const s = sight(0.6 * hotEnd, 0, 0, 'hot') * w, h = s > 0.03 && hotOf(at);
        if (h) this.hot.push({ ...h, s, id });
      }
    };
    if (o.mode === 'face') o.planes.forEach((p, i) => { if (p.w > 0.02) plane(p.u, p.w, i, [1, -1], 1, ['fuv', 'x']); });
    else {
      // (the rain all around; the light along every third of the ways out, its kinds by turns)
      const N = 42, sides = Math.abs(eye[2]) < 0.35 * Math.hypot(...eye) ? [1, -1] : [Math.sign(eye[2])];
      for (let i = 0; i < N; i++) { const f = 2 * Math.PI * (i + (i % 3 ? 0.6 * rnd(i, 1, 2) : 0)) / N; plane([Math.cos(f), Math.sin(f)], 1, i, sides, 2.8, i % 3 ? [] : [i % 2 ? 'x' : 'fuv']); }
    }
  }
}
