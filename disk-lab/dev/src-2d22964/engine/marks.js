// What ionizes the disk, on its way (the owner, 2026-12-24, of the ionization's colours: "how about adding arrows, or something like
// rain"): over the picture of model/ionize.js's sources, on the canvas of the field lines,
//   cosmic rays   short streaks from all over the sky, each fading as the gas it has crossed stops it, e^-(S / 96 g cm^-2) along its own
//                 way: over all the ways in from a side that is the source's law (ionize.js cosmicRays; within 5 %, a test). Those that
//                 come in aslant are gone first; where the disk is thick none gets to the midplane, farther out they fly through.
//                 (Until 2026-12-25 an upright rain; the owner: "the cosmic rays had better feel more isotropic".)
//   X-rays, FUV   small waves with an arrow's head, from the star along straight rays to where the gas scatters them: the X-rays behind
//                 1.7 g cm^-2, the FUV half a scale height over the depth it reaches (a guide: the model does not compute it).
//   scattered     smaller ones that each such arrow sets off where it arrives, fanning out into the disk (the owner, 2026-12-24: "I
//                 wanted the part that goes on into the disk"; the next day, of some that began between the rays, out of nothing: "the
//                 direct light should come first, and they arise from it"). X-rays, scattered by electrons, thin by the rates' own law.
//                 Under their broken line (0.95 g cm^-2 from above) the X-rays that ionize are these; over it the direct ones lead.
//                 FUV, by dust and, for Ly alpha, by the atomic hydrogen over the disk (Bethell & Bergin
//                 2011), as far as 0.1 g cm^-2, the most that Perez-Becker & Chiang (2011) give it. What goes back out is not drawn.
//   their depths  a thin broken line for each of the three, in its colour: 96 g cm^-2 of gas from above for the cosmic rays (ionize.js
//                 S_CR; 15 % of them are left), about 1 for the X-rays (REACH below), the FUV at its edge in the map (fuvDepth). Guides, not walls: the marks fade through them (the owner, 2026-12-25, of the first, the
//                 cosmic rays' alone, strong, with drops that splashed on it: "too clear a border; let them just die away about there").
//   26Al          small sparks where they lead or nearly: decays in the gas itself. Few, faint and near the map's own amber: the weakest
//                 of the sources (the owner, 2026-12-24, of the first ones, large and white: "they stand out too much, perhaps").
//   heat          the hot gas itself, seething where it is hot enough (ionize.js heatT): dark and light patches that well up and go,
//                 and flashes, an atom of an alkali metal hit hard enough: its electron flies off, the ion is left. (The owner, of
//                 grains that shook in place and turned into rings: "perhaps not this animation". Of eight ways tried, short waves
//                 that rise looked like the arrows, a swarm in flight like the rain; glowing patches were hot at once.)
// On a cut painted by the sources they lie in its face; without a cut, in the ionization's look, over the disk's surface all around.
// The places and the ends are the model's; the numbers, the sizes and the speeds are not: they are set in pixels, to be read (a mark
// for each some 25 to 100 pixels at any scale).
//
// They move with the wall clock, not the model's, for nothing here goes at the pace of the orbits (engine.js marksStep).

import { M, tempAt } from '../model/disk.js';
import { columns, cosmicRays, ionization, fuvDepth, leading, PER_TAU, ION } from '../model/ionize.js';

const { MODEL, Hof, zBase } = M;
const ss = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
// lighter than the map's own colours (ionize.js ION_COLORS), to stand out on them
export const MARK_COLORS = { fuv: '#e6d3ff', x: '#c9f0ff', cr: '#d4ffdd', slr: '#f8d08e' };
export const X_STOP = 1.7;    // (g cm^-2 along the ray: the scattered X-rays' column in Bai 2017's fit)
const RAIN = { gap: 24, pitch: 76, len: 18, v: 95, ways: 3, most: 68 }, RAY = { gap: 150, pitch: 185, v: 70, near: [45, 130], all: [22, 70] }, SPARK = { gap: 60, size: 3.4, a: 0.6, beat: 2.6 };
// (the cosmic rays' ways: so many through a place, at angles from the vertical spread evenly up to `most` degrees)
// (the heat's patches: one for each cell x cell pixels, as many as `max`, larger if that is too few, so that they grow as one comes
// near; r, their half-height over the cell's side, flat, how much longer they are; the flashes the same, `fly` pixels the electron's way)
const HEAT = { cell: 10, max: 420, r: 1.1, flat: 1.75, life: 1.9, dark: 0.55, light: 0.6 }, FLASH = { cell: 38, max: 90, r: 9, fly: 34, beat: 1.5, electron: '#d9f1ff', ion: '#ffd08a' };
const PATCH = { x: ['190,232,255', 0.9, 0.3, 0.4], fuv: ['226,204,255', 0.9, 0.3, 0.4], dark: ['120,28,18', 1, 0.5, 0.5], light: ['255,176,84', 1, 0.45, 0.5], flash: ['255,232,180', 1, 0.3, 0.62] };
const WAVE = { fuv: { len: 27.5, lam: 11, a: 2.6 }, x: { len: 21.6, lam: 5.4, a: 2 } };
// (a wave's form: how far behind the arrow's tip, how far to its side. Its last stretch, under the head, is a straight shaft: a wave up to
// the tip would make the head look bent; the owner, 2026-12-24, and the next day: half as long, and lower waves)
const SHAFT = 6.5;
const FORM = Object.fromEntries(Object.entries(WAVE).map(([c, { len, lam, a }]) => [c, Array.from({ length: Math.round(len / 1.2) + 1 }, (_, i, n = Math.round(len / 1.2)) => {
  const s = len * i / n;
  return [len + SHAFT - s, a * Math.sin(2 * Math.PI * s / lam) * ss(0, lam / 2, s) * ss(0, lam / 2, len - s)];
})]));
// (the scattered light's: gap, pitch, as RAY's, of the rays on a face, more of them and fewer arrows on each; ways, those an arrow sets
// off: how far out for each length down, from and to; v, their speed; over, how far over its depth, in scale heights, the FUV is scattered;
// ends, how far down they go, g cm^-2 over it: the X-rays to X_END, within which Bai & Goodman 2009 find them to count, where 4 % of them
// are left)
const SCAT = { gap: { x: 110, fuv: 135 }, pitch: 230, ways: { x: [[1.1, 1.9], [0.1, 0.6], [-0.9, -0.3]], fuv: [[1, 1.8], [-0.5, 0.3]] }, v: 36, over: 0.5, X_END: 10, FUV_END: 0.1 };
const FADE = { cr: 0.45, x: 0.4, fuv: 0.3 };   // (a mark's strength by the share q of its source that is left: q^FADE, or the last of it would not be seen)
const GLOW = { r: 11, a: 0.75, life: 0.8 };   // (where the light is scattered: its size in pixels, its strength, how long it lasts, s)
const DEPTH = { dash: [5, 6], width: 1.1, a: { fuv: 0.5, x: 0.5, cr: 0.5 } };   // (the lines of the depths)
const FREE = [[24, 'x'], [38, 'fuv'], [56, 'x'], [74, 'fuv']];   // (light that leaves over the disk, through the wind: its angle from the midplane, degrees)
const NB = 8;                 // (levels of opacity a colour is drawn in)

// a number from 0 to 1 that belongs to three others
export const rnd = (a, b, c) => { let t = Math.imul(a * 73856093 ^ b * 19349663 ^ c * 83492791, 0x9e3779b1) >>> 0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// The share left of the cosmic rays that cross the midplane at R, going outward by `tan` for each length across the disk, at n + 1 places on
// their way, from the height top over it to as far on its other side
export function rainLeft(R, tan, top, n = 48) {
  const ds = 2 * top * Math.hypot(1, tan) / n, out = [];
  for (let i = 0, S = 0, was = 0; i <= n; i++) {
    const z = top * (1 - 2 * i / n), r = Math.abs(R - tan * z), h = Hof(Math.max(r, MODEL.R_IN)), { up, down } = columns(Math.max(r, MODEL.R_IN), z);
    const rho = r < MODEL.R_IN ? 0 : (up + down) / (Math.sqrt(2 * Math.PI) * h) * Math.exp(-0.5 * (z / h) ** 2);
    if (i) S += (rho + was) / 2 * ds;
    was = rho; out.push(Math.exp(-S / ION.S_CR));
  }
  return out;
}
// Where the star's light of the kind c ends at the radius R: the height (au) where a ray from the star is stopped, 0 where it reaches the
// midplane (tauAt: the starlight's optical depth from the star to a point, renderer.js). Down from 9 scale heights, then by halves
export function stopAt(c, R, tauAt) {
  const H = Hof(R), top = 9 * H, along = (z) => tauAt([R, 0, z]) * PER_TAU, gone = c === 'x' ? (z) => along(z) > X_STOP : (z) => fuvDepth(columns(R, z).up, along(z)) > 0;
  let hi = top, lo = null;
  for (let z = top - 0.15 * H; z > -0.01 * H; z -= 0.15 * H) { if (gone(Math.max(z, 0))) { lo = Math.max(z, 0); break; } hi = z; }
  if (lo === null) return 0;
  for (let i = 0; i < 7; i++) { const m = (lo + hi) / 2; if (gone(m)) lo = m; else hi = m; }
  return (lo + hi) / 2;
}

// The share of the scattered X-rays, and of the FUV, left behind S g cm^-2 from above
const xLeft = (S) => Math.exp(-Math.pow(S / ION.X[4], ION.X[5])), fuvLeft = (S) => Math.exp(-S / ION.FUV[0]);
// The column (g cm^-2 from above) each reaches: the cosmic rays' own; for the X-rays the one where, in Bai & Goodman's (2009) fit by the
// vertical column (their equation 21, 3 keV: 6e-12 e^-(N / 1.5e21)^0.4 straight from the star, 1e-15 e^-(N / 7e23)^0.65 scattered), the
// direct ones have come down to the scattered: over it the rate falls by four orders, under it only the weak scattered rest goes on.
// (At 5 keV 0.44. The rate here is this fit. The owner, 2026-12-25, of 4.7, where 15 % of the scattered are left: "see Bai & Goodman, was it not 0.1 to 1? 5 may be too deep".)
export const REACH = { cr: ION.S_CR, x: 0.95 };

const heightOf = (gone, hi) => { let lo = 0; if (!gone(0)) return 0; for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (gone(m)) lo = m; else hi = m; } return (lo + hi) / 2; };
// How far down the scattered light is drawn at R, from the height z where it is scattered: SCAT's ends, or the hot gas
export const scatterEnd = (c, R, z, tauAt) => (c === 'fuv' ? heightOf((h) => columns(R, h).up > SCAT.FUV_END, z)
  : heightOf((h) => { const t = tauAt([R, 0, h]); return columns(R, h).up > SCAT.X_END || leading(ionization(R, h, t, 0), tempAt(R, h / Hof(R), Math.log(Math.max(t, 1e-30)))) === 'heat'; }, z));
// The height at R where the source c has its depth (null: it gets through the whole disk)
export function depthAt(c, R, tauAt) {
  const gone = c === 'fuv' ? (h) => fuvDepth(columns(R, h).up, tauAt([R, 0, h]) * PER_TAU) > 0 : (h) => columns(R, h).up > REACH[c];
  return gone(0) ? heightOf(gone, 9 * Hof(R)) : null;
}
// the upper half of its line: its pieces outward, as places [R, z], each closed on the midplane where the disk grows too thin
export function depthLine(c, tauAt) {
  const lo = 1.3 * MODEL.R_IN, n = 180, at = (R) => depthAt(c, R, tauAt), Rs = Array.from({ length: n + 1 }, (_, i) => lo * Math.pow(1.15 * MODEL.R_OUT / lo, i / n)), z = Rs.map(at), runs = [];
  const tip = (a, b) => { for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (at(m) === null) b = m; else a = m; } return a; };   // (a: where it is thick enough)
  // (it comes down to the midplane steeply: from R, the last place found, to its end)
  const steep = (R, end) => [0.5, 0.8, 0.95].map((f) => [R + (end - R) * f, at(R + (end - R) * f) || 0]).concat([[end, 0]]);
  for (let i = 0; i <= n; i++) {
    if (z[i] === null) continue;
    if (!i || z[i - 1] === null) runs.push(i ? steep(Rs[i], tip(Rs[i], Rs[i - 1])).reverse() : []);
    runs.at(-1).push([Rs[i], z[i]]);
    if (i < n && z[i + 1] === null) runs.at(-1).push(...steep(Rs[i], tip(Rs[i], Rs[i + 1])));
  }
  return runs;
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
  constructor() { this.t = 0; this.amp = 0; this.mode = null; this.memo = new Map(); this.key = null; this.laid = null; this.ways = []; this.bends = []; this.lines = []; this.sparks = []; this.hot = []; this.glows = []; this.ink = {}; this.dabs = {}; this.sight = new Map(); this.phases = new Map(); this.turn = 0; }

  // the strokes of a colour at an opacity, gathered by its levels
  pen(c, a) { const b = Math.min(NB - 1, Math.floor(a * NB)), s = this.ink[c] || (this.ink[c] = []); return s[b] || (s[b] = new Path2D()); }

  // o: mode, 'face' or 'all'; planes, the faces: { u: the way out along it, w: its share painted }; tauAt; seen (P => how much of a
  // place's light reaches the eye); reach, how far the picture goes from the star (au); model: a word that changes with the model;
  // view: one that changes with the eye and with what hides a place from it; quick, while the picture moves under the visitor's hand
  draw(g, cam, W, H, dpr, o) {
    // (where they go on the screen is laid once for a view; while it stands, 30 times a second, they only move on along it)
    const laid = [o.view, ...cam.fwd, ...cam.up, ...cam.at, W, H, o.quick, ...o.planes.map((p) => p.w)].join();
    if (this.laid !== laid) { this.laid = laid; this.lay(cam, W, H, o); }
    this.ink = {}; this.glows = [];
    for (const w of this.ways) {
      const go = w.start + this.t * w.rate, f = go - Math.floor(go), { L, pitch, a, ux, uy, za, zb } = w;
      for (let i = Math.ceil(w.lo * L / pitch - f); (i + f) * pitch <= w.hi * L; i++) {
        const l = (i + f) * pitch, s = l / L;
        w.put(a[0] + ux * l, a[1] + uy * l, ux, uy, s * za / (zb + s * (za - zb)), l);
      }
    }
    for (const b of this.bends) this.bend(b, this.t);
    for (const spark of this.sparks) spark(this.t);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (const h of this.hot) this.seethe(g, h, this.t, W, H);   // (under the other marks)
    g.lineCap = 'round'; g.lineJoin = 'round';
    // how deep they come
    if (this.lines.length) {
      g.setLineDash(DEPTH.dash); g.lineWidth = DEPTH.width;
      for (const l of this.lines) {
        g.strokeStyle = MARK_COLORS[l.c]; g.globalAlpha = DEPTH.a[l.c] * l.s * this.amp; g.beginPath();
        for (const p of l.parts) p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
        g.stroke();
      }
      g.setLineDash([]);
    }
    // (a soft light where the star's is scattered)
    for (const [c, x, y, r, a] of this.glows) { g.globalAlpha = a * this.amp; g.drawImage(this.dab(c), x - r, y - r, 2 * r, 2 * r); }
    // (a dark edge under each, for the light parts of the picture)
    for (const [dark, width] of [[true, 3.2], [false, 1.4]]) for (const c of Object.keys(this.ink)) {
      g.strokeStyle = dark ? '#0b1020' : MARK_COLORS[c]; g.lineWidth = width;
      this.ink[c].forEach((p, b) => { g.globalAlpha = (b + 0.7) / NB * this.amp * (dark ? 0.28 : 1); g.stroke(p); });
    }
    g.globalAlpha = 1;
  }

  // the star's light along a ray and what it sets off: b, the ray (from a along u, L long on the screen), the arrows on it `pitch` apart;
  // as each arrives it is taken in at the ray's end, a soft light shows there, and from it come the smaller ones, one along each of the
  // ways on (ways: along u, L long, v their speed, z their size, k their light at places down it)
  bend(b, t) {
    const go = b.start + t * b.rate, f = go - Math.floor(go), form = FORM[b.c], len = form[0][0], V = b.pitch * b.rate, X = b.a[0] + b.ux * b.L, Y = b.a[1] + b.uy * b.L;
    // (an arrow from x, y along u whose tip has come the way l, as much of it as lies on the way, `end` long; z: its size)
    const piece = (x, y, ux, uy, l, end, a, z = 1) => {
      if (a < 0.06) return;
      const p = this.pen(b.c, a), foot = l - form.at(-1)[0] * z, tip = Math.min(l, end);
      let on = false;
      for (const [d, q] of form) {
        const w = l - d * z;
        if (w < 0 || w > end) continue;
        const px = x + ux * w - uy * q * z, py = y + uy * w + ux * q * z;
        if (on) p.lineTo(px, py); else { p.moveTo(px, py); on = true; }
      }
      if (foot < end) { const w = Math.max(0, foot); if (!on) p.moveTo(x + ux * w, y + uy * w); p.lineTo(x + ux * tip, y + uy * tip); }
      if (l <= end) { const h = Math.min(7 * z, l), n = 4 * h / 7, px = x + ux * l, py = y + uy * l; p.moveTo(px - ux * h - uy * n, py - uy * h + ux * n); p.lineTo(px, py); p.lineTo(px - ux * h + uy * n, py - uy * h - ux * n); }
    };
    const last = Math.max(len / V, GLOW.life, ...b.ways.map((w) => w.L / w.v));   // (how long after an arrow's arrival there is still something of it)
    for (let i = Math.max(0, Math.ceil(b.lo / b.pitch - f)); (i + f) * b.pitch <= b.L + last * V; i++) {
      const l = (i + f) * b.pitch, e = (l - b.L) / V;
      // (faint where the rays crowd at the star)
      if (l < b.L + len) piece(b.a[0], b.a[1], b.ux, b.uy, l, b.L, 0.95 * b.s * b.on(l / b.L * b.za / (b.zb + l / b.L * (b.za - b.zb))) * ss(...b.near, l));
      if (e <= 0) continue;
      if (e < GLOW.life) this.glows.push([b.c, X, Y, GLOW.r * (0.6 + 0.4 * e / GLOW.life), GLOW.a * b.s * ss(0, 0.12, e) * (1 - ss(0.2, 1, e / GLOW.life))]);
      for (const w of b.ways) {
        const x = w.v * e;
        if (x < w.L) piece(X, Y, w.ux, w.uy, x, w.L, 0.95 * b.s * w.fit * ss(3, 24 * w.z, x) * w.k[Math.round(8 * x / w.L)] * (1 - ss(0.75, 1, x / w.L)), w.z);
      }
    }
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
    this.ways = []; this.bends = []; this.lines = []; this.sparks = []; this.hot = []; this.turn++;
    for (const lane of this.phases.values()) for (const [key, v] of lane) if (v.turn < this.turn - 1) lane.delete(key);   // (rays gone from the picture)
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
    const wave = (c, x, y, ux, uy, k) => {
      if (k < 0.06) return;
      const p = pen(c, k), form = FORM[c], h = 7, b = 4;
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
    // face); light, the kinds of the star's light it shows on their way to the disk, free, over it
    const through = o.planes.length > 1 && o.planes[0].u[0] * o.planes[1].u[0] + o.planes[0].u[1] * o.planes[1].u[1] < -0.99;   // (the two faces are one plane)
    const plane = (u, w, id, sides, fine, light, free) => {
      const at = (R, z, t = 0) => [u[0] * R - u[1] * t, u[1] * R + u[0] * t, z];   // (t: to the side of the plane)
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
      // the cosmic rays (those that cross the midplane beside the picture come into it aslant)
      for (const side of sides) radii(Math.max(Ra / 1.5, Rin), Math.min(1.5 * Rb, Rout), RAIN.gap * fine, scale, (R0, lod, n, k) => {
        // (over the whole disk each way out has its radii between those of the next ones, or they stand in rings)
        const all = o.mode === 'all', j = all ? id * 3 % 7 : 3, R = R0 * Math.exp(0.5 / 2 ** n * (j - 3) / 7), zs = zBase(R), top = 2.7 * zs, h = side > 0 ? 1 : 2, N = all ? 1 : RAIN.ways;
        for (let m = 0; m < N; m++) {
          const num = (i) => rnd(n + 16 * id, k, h + 2 * i + 10 * m), lean = Math.PI / 180 * RAIN.most * (2 * (m + 0.05 + 0.9 * num(0)) / N - 1), turn = all ? 2 * Math.PI * num(1) : 0;
          // (outward and to the side for each length down; over the whole disk they come from all around)
          const tan = Math.tan(lean) * Math.cos(turn), aside = Math.tan(lean) * Math.sin(turn), end = all ? zs : -top;
          if (![1, 0.5, 0, -0.5, -1].some((f) => near(R - tan * f * top, side * f * top))) continue;
          const s = sight(R, side * zs, side, `r${n},${k}`) * w * lod;
          if (s < 0.03) return;
          const left = kept(this.memo, `r${side},${n},${k},${j},${m}`, () => rainLeft(R, tan, top)), last = left.length - 1;
          // (from every side alike: as many to a length, so farther apart in time the more aslant)
          const pitch = (all ? 1.5 : N) * RAIN.pitch / Math.cos(lean), from = all ? R - tan * (top - zs) : R - tan * top;
          along(at(from, side * top, -aside * (top - zs)), at(all ? R : R + tan * top, side * end), pitch, num(2), RAIN.v * (0.85 + 0.3 * num(3)) / pitch, (x, y, ux, uy, f) => {
            const i = last * f * (top - end) / (2 * top), m0 = Math.min(Math.floor(i), last - 1), q = Math.pow(left[m0] + (left[m0 + 1] - left[m0]) * (i - m0), FADE.cr);
            // (of a quarter's faces neither goes on beyond the axis)
            const a = 0.8 * s * q * ss(0, 0.12, f) * (1 - ss(0.9, 1, f)) * (all || through ? 1 : ss(0, 0.3 * R, R - tan * top * (1 - 2 * f)));
            if (a < 0.05) return;
            // (its tail half as bright as its head; it grows shorter as it fades)
            const p = pen('cr', a), q0 = pen('cr', 0.45 * a), l = RAIN.len * (0.45 + 0.55 * q), xm = x - ux * 0.4 * l, ym = y - uy * 0.4 * l;
            p.moveTo(xm, ym); p.lineTo(x, y); q0.moveTo(x - ux * l, y - uy * l); q0.lineTo(xm, ym);
          });
        }
      });
      // how much of the star's light is seen on its way to the place R, z of a side, by the share of the way done: over a whole disk seen
      // from low down its near half hides the star and what is about it (on a face the way's end stands for it)
      const seenOn = (R, z, side, k) => {
        if (o.mode === 'face') return () => 1;
        const at5 = [0.06, 0.2, 0.4, 0.7].map((f, i) => sight(f * R, side * f * z, side, `${k},${i}`)).concat(1), F = [0.06, 0.2, 0.4, 0.7, 1];
        return (f) => { let i = 1; while (i < 4 && F[i] < f) i++; return at5[i - 1] + (at5[i] - at5[i - 1]) * Math.min(1, Math.max(0, (f - F[i - 1]) / (F[i] - F[i - 1]))); };
      };
      // the ways into the disk of the light scattered at R and the height z0: each with its light at nine places down it
      const waysIn = (c, R, side, z0, key, i, k) => SCAT.ways[c].map(([t0, t1], m) => {
        const w = kept(this.memo, `w${c},${key},${side},${id},${m}`, () => {
          const t = t0 + (t1 - t0) * rnd(i, k, 50 + m + side), R1 = Math.min(Rout, Math.max(Rin, R + t * (z0 - scatterEnd(c, R, z0, o.tauAt)))), z1 = Math.min(scatterEnd(c, R1, z0 * R1 / R, o.tauAt), z0);
          const left = (f) => (c === 'x' ? xLeft : fuvLeft)(columns(R + (R1 - R) * f, z0 + (z1 - z0) * f).up);
          return { R1, z1, k: Array.from({ length: 9 }, (_, j) => Math.pow(left(j / 8), FADE[c])) };
        });
        const a = project(at(R, side * z0)), b = project(at(w.R1, side * w.z1)), L = Math.hypot(b[0] - a[0], b[1] - a[1]), size = Math.min(0.9, Math.max(0.6, L / 60));
        // (on a short way they are smaller and slower)
        return a[2] > zN && b[2] > zN && L > 12 && L < 3 * W ? { ux: (b[0] - a[0]) / L, uy: (b[1] - a[1]) / L, L, k: w.k, fit: ss(12, 20, L), z: size, v: SCAT.v * size * (0.85 + 0.3 * rnd(i, k, 60 + m)) } : null;
      }).filter(Boolean);
      // the star's light: each kind along rays to its end at radii of its own
      const s0 = project(S0), face = o.mode !== 'all';
      // (near the star the rays of a side lie on one another: each new one takes the widest free stretch between the others' arrows)
      const phase = (side, key) => {
        const lane = kept(this.phases, `${id},${side},${face}`, () => new Map()), was = lane.get(key);
        if (was) { was.turn = this.turn; return was.f; }
        const at = [...lane.values()].map((v) => v.f).sort((a, b) => a - b);
        let f = rnd(id, side + 1, 7), room = 0;
        at.forEach((a, i) => { const d = (i + 1 < at.length ? at[i + 1] : at[0] + 1) - a; if (d > room + 1e-9) { room = d; f = (a + d / 2) % 1; } });
        lane.set(key, { f, turn: this.turn });
        return f;
      };
      if (s0[2] > zN) for (const side of sides) for (const c of light) radii(Rin, Rout, face ? SCAT.gap[c] : RAY.gap, scale, (R0, lod, n, k) => {
        const R = R0 * (c === 'fuv' ? 1 : 1.25);   // (between the other's)
        if (R > Rout) return;
        const z = kept(this.memo, `s${c},${n},${k}`, () => stopAt(c, R, o.tauAt)), zs = z + (face && c === 'fuv' ? SCAT.over * Hof(R) : 0);
        if (!(z > 0)) return;
        // (a ray is there for its end: those that end far out of the picture would only pile up along the surface, over one another)
        const e = project(at(R, side * zs)), out = w * lod * (1 - ss(1.15, 1.9, e[2] > zN ? beyond(s0, e) : 9));
        if (out < 0.03) return;
        const s = out * sight(R, side * z, side, `${c},${n},${k}`), L = Math.hypot(e[0] - s0[0], e[1] - s0[1]), pitch = face ? SCAT.pitch : RAY.pitch;
        if (s < 0.03 || !(L > 6)) return;
        this.bends.push({ c, a: s0, za: s0[2], zb: e[2], on: seenOn(R, zs, side, `o${c},${n},${k}`), ux: (e[0] - s0[0]) / L, uy: (e[1] - s0[1]) / L, L, lo: 0, s, pitch, rate: RAY.v / pitch, near: face ? RAY.near : RAY.all, start: phase(side, `${c},${n},${k}`), ways: face ? waysIn(c, R, side, zs, `${n},${k}`, n + 16 * id, k) : [] });
      });
      // how deep each comes
      if (face) for (const c of ['fuv', 'x', 'cr']) for (const run of kept(this.memo, `d${c}`, () => depthLine(c, o.tauAt))) {
        if (run.length < 3) continue;
        const s = sight(run[run.length >> 1][0], 0, 0, `d${c}${run.length}`) * w, closed = run.at(-1)[1] === 0, up = run, down = run.map(([R, z]) => [R, -z]);
        if (s < 0.03) continue;
        const parts = [[]];
        for (const half of closed ? [[...up, ...down.slice(0, -1).reverse()]] : [up, down]) {
          for (const [x, y, d] of half.map(([R, z]) => project(at(R, z)))) { if (!(d > zN) || Math.abs(x) > 20 * W || Math.abs(y) > 20 * H) parts.push([]); else parts.at(-1).push([x, y]); }
          parts.push([]);
        }
        const xs = parts.flat().map((p) => p[0]);
        if (xs.length && Math.max(...xs) - Math.min(...xs) > 24) this.lines.push({ c, parts: parts.filter((p) => p.length > 1), s });
      }
      if (free && s0[2] > zN) for (const side of sides) for (const [deg, c] of free) {
        const a = deg * Math.PI / 180, r = o.reach, P = [u[0] * r * Math.cos(a), u[1] * r * Math.cos(a), side * r * Math.sin(a)], s = (face ? sight(0.4 * r * Math.cos(a), side * 0.4 * r * Math.sin(a), side, `f${deg}`) : 1) * w, on = s > 0.03 && seenOn(r * Math.cos(a), r * Math.sin(a), side, `g${deg}`);
        if (s > 0.03) along(S0, P, RAY.pitch, rnd(deg, side + 1, id), RAY.v / RAY.pitch, (x, y, ux, uy, f) => wave(c, x, y, ux, uy, 0.8 * s * on(f) * ss(...(face ? RAY.near : RAY.all), Math.hypot(x - s0[0], y - s0[1])) * (1 - ss(0.5, 1, f))));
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
    if (o.mode === 'face') o.planes.forEach((p, i) => { if (p.w > 0.02) plane(p.u, p.w, i, [1, -1], 1, ['fuv', 'x'], FREE); });
    else {
      // (the cosmic rays all around; the light along every other of the ways out, its kinds by turns, and off over the disk on all sides, at one
      // of its kind's angles by turns: the owner, 2026-12-25, "the FUV and so on should shoot out in the whole picture without a cut too")
      const N = 42, sides = Math.abs(eye[2]) < 0.35 * Math.hypot(...eye) ? [1, -1] : [Math.sign(eye[2])];
      for (let i = 0; i < N; i++) { const f = 2 * Math.PI * (i + (i % 2 ? 0.6 * rnd(i, 1, 2) : 0)) / N; plane([Math.cos(f), Math.sin(f)], 1, i, sides, 2.8, i % 2 ? [] : [i % 4 ? 'x' : 'fuv'], i % 2 ? null : [FREE.filter((v) => v[1] === (i % 4 ? 'x' : 'fuv'))[(i >> 2) % 2]]); }
    }
  }
}
