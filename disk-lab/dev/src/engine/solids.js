// What becomes of the disk's dust, over the picture, for the stages of "how planets form" (story.js): grains that settle, pebbles that
// drift and clump, protoplanets that grow, planets that take gas on, move and collide. On the canvas of the field lines, as the
// ionization's marks are (marks.js), and like them moving by the wall clock while the finished picture rests under it.
//
// The places, the sizes that count and the model's time beside it come from model/form.js. What is drawn for the eye, and said in the
// stages' words: a body is a dot of some pixels, never its true size; the few hundred drawn stand for countless ones; the orbits are far
// quicker, and so far fewer, than in the time that goes by meanwhile (turnRate); planetesimals form out of clumps set beforehand, and the
// giant impacts follow a history drawn beforehand (form.js impacts).
//
// Every stage is a function of its own time t (s) alone, so that a picture, a video or a test at a time is always the same.

import { M, MODEL, planetPosOf, hillOf } from '../model/disk.js';
import * as F from '../model/form.js';
import { rnd } from './marks.js';

const { Hof, ss } = M, TAU = 2 * Math.PI;
export const INK = { rock: '#ffc08a', ice: '#d3eaff', dust: '#f0e4cd', body: '#fff3df', orbit: '#c9d6ec', glow: '255,214,160' };

// The stages' times (s): `run`, over which the model's time goes from years[0] to years[1] (evenly in its logarithm), `hold`, how long
// the end stands before it begins again (none: once, story.js again). still: the time shown with reduced motion
export const TIMES = {
  matter: { still: 0 }, snow: { still: 9 }, drift: { still: 9 },
  settle: { run: 11, hold: 4, years: [30, 1e4], still: 7 },
  clump: { run: 11, hold: 6, still: 12 },
  oligarch: { run: 13, hold: 5, years: [1e4, 1e8], still: 10 },
  gas: { wait: 2.5, run: 7, still: 99 }, migrate: { wait: 2, run: 9, still: 99 },
  impact: { wait: 3, run: 18, hold: 6, years: [1e6, 2e8], still: 24 }
};
// where a stage is at t: u, the share of its run done; years, the model's time; fade, how much of it is seen as it ends and begins again
export function clockOf(id, t) {
  const c = TIMES[id];
  if (!c || !c.run) return { s: t, u: 0, turn: 0, years: null, fade: 1 };
  const { wait = 0, hold = 0 } = c, loop = c.run + hold, on = t - wait, turn = hold && on > 0 ? Math.floor(on / loop) : 0, s = on - turn * loop, u = Math.min(1, Math.max(0, s / c.run));
  // (its first beginning is there at once: the layer itself comes in)
  return { s, u, turn, years: c.years ? c.years[0] * Math.pow(c.years[1] / c.years[0], u) : null, fade: hold ? (turn ? ss(0, 0.6, s) : 1) * (1 - ss(loop - 0.7, loop, s)) : 1 };
}

// how fast a body at R goes round (rad s^-1): once in P seconds at R0, as Kepler has it, but not much faster close to the star, where
// the eye could not follow
const turnRate = (R, R0, P) => TAU / P / (Math.pow(R / R0, 1.5) + 0.12);
// The way in from a to b in T seconds, at a speed that goes with v(R): [its radius, how far round it has gone (rad)] at a share of the time
function wayIn(a, b, T, v, spin, n = 400) {
  const R = [a], t = [0], k = Math.pow(b / a, 1 / n);
  for (let i = 0; i < n; i++) { const r = R[i] * k; t.push(t[i] + (R[i] - r) / v(Math.sqrt(R[i] * r))); R.push(r); }
  const at = [];
  for (let j = 0, i = 0, ph = 0; j <= n; j++) {
    const s = j / n * t[n];
    while (i < n - 1 && t[i + 1] < s) i++;
    const r = R[i] + (R[i + 1] - R[i]) * Math.min(1, (s - t[i]) / (t[i + 1] - t[i]));
    at.push([r, ph]); ph += spin(r) * T / n;
  }
  return (u) => { const x = Math.min(1, Math.max(0, u)) * n, i = Math.min(n - 1, Math.floor(x)), f = x - i; return [at[i][0] + (at[i + 1][0] - at[i][0]) * f, at[i][1] + (at[i + 1][1] - at[i][1]) * f]; };
}
const wrap = (a) => a - TAU * Math.round(a / TAU), mix = (a, b, f) => a + (b - a) * f;
// a radius for each of many bodies, as many to an area as the solids weigh there
const spread = (lo, hi, w = () => 1, n = 200) => {
  const c = [0];
  for (let i = 0; i < n; i++) { const R = lo + (hi - lo) * (i + 0.5) / n; c.push(c[i] + w(R) * R); }
  return (q) => { let i = 0, j = n; while (j - i > 1) { const m = (i + j) >> 1; if (c[m] / c[n] <= q) i = m; else j = m; } return lo + (hi - lo) * (i + (q * c[n] - c[i]) / (c[i + 1] - c[i])) / n; };
};
export const bodyPx = (m) => 1.1 + 2.1 * Math.cbrt(m);   // (a protoplanet's dot, by its mass in Earth masses)

// What each stage draws at t: at(P) a place (au) to the screen. They fill `pic`: dots [x, y, r] by colour and opacity (dot), lines
// (line), glows and words
const DRAW = {
  // the Solar System's orbits over the disk, its dust turning with the gas
  matter(pic, t, o) {
    const from = pic.memo('from', () => spread(0.5, MODEL.R_OUT, F.solid));
    for (let i = 0; i < 420; i++) { const R = from(rnd(i, 1, 1)); pic.dot(pic.round(R, TAU * rnd(i, 2, 1) + turnRate(R, 10, 26) * t, (rnd(i, 3, 1) - 0.5) * Hof(R)), 0.8, 'dust', 0.28 + 0.3 * rnd(i, 4, 1)); }
    Object.entries(F.SOLAR).forEach(([id, [a]], i) => {
      const P = pic.round(a, 0.7 + 2.39996 * i + turnRate(a, 10, 26) * t);
      pic.ring(a, 'orbit', 0.62, 1.1);
      if (pic.scale * a > 9) pic.dot(P, a > 4 ? 3.2 : 2, 'body', 1);
      if (pic.scale * a > 34) pic.word(P, o.names[id], 8);
    });
  },
  // on the cut's face: grains that grow and sink to the midplane, from the inside out
  settle(pic, t, o) {
    const { years, fade } = clockOf('settle', t), alpha = pic.memo('alpha', () => M.parDerived().alphaDead);
    const all = pic.memo('grains', () => Array.from({ length: 900 }, (_, i) => {
      const R = 0.5 + 12.5 * Math.pow(rnd(i, 1, 2), 0.8), g = Math.sqrt(-2 * Math.log(1 - 0.94 * rnd(i, 2, 2))) * Math.cos(TAU * rnd(i, 3, 2));
      return { R, g, side: i & 1 ? 1 : -1, H: Hof(R), St: F.stokes(1, R), ice: F.icy(R) > 0.5, keep: rnd(i, 4, 2), w: 0.5 + rnd(i, 5, 2) };
    }));
    for (const [i, b] of all.entries()) {
      const a = F.grown(years, b.R, 1e-4, 3), big = Math.log10(a / 1e-4) / 4.48, h = F.settled(b.St * a, alpha) * b.H;
      // (as they stick together they are fewer)
      const k = 1 - ss(0, 0.15, 0.62 * big - b.keep);
      if (!(k > 0)) continue;
      const wob = 0.22 * h * Math.sin(b.w * t + i), R = b.side * (b.R + 0.4 * wob);
      pic.dot([o.across[0] * R, o.across[1] * R, h * b.g + wob], 0.7 + 1.7 * big, b.ice ? 'ice' : 'rock', k * fade * (0.45 + 0.5 * big));
    }
  },
  // pebbles on their way in: ice and rock outside the snow line; there the ice goes, half of what they are, and rock goes on
  snow(pic, t, o) {
    const T = 30, s = o.snow, way = pic.memo('way', () => wayIn(4.2, 0.3, T, (R) => 1 / (F.gas(R) * R), (R) => turnRate(R, s, 9)));
    const cross = pic.memo('cross', () => { let a = 0, b = 1; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (way(m)[0] > s) a = m; else b = m; } return a; });
    for (let i = 0; i < 560; i++) {
      const go = rnd(i, 1, 3) + t / T, turn = Math.floor(go), u = go - turn, [R, ph] = way(u), a0 = TAU * rnd(i, turn, 4), end = ss(0, 0.03, u) * (1 - ss(0.96, 1, u)), z = 0.1 * Hof(R) * (2 * rnd(i, 2, 3) - 1);
      if (u < cross) { pic.dot(pic.round(R, a0 + ph, z), 1.9, 'ice', 0.95 * end); continue; }
      if (i & 1) pic.dot(pic.round(R, a0 + ph, z), 1.5, 'rock', 0.95 * end);
      const e = (u - cross) * T;   // (s since it crossed: the vapour)
      if (e < 1.3) pic.circle(pic.round(R, a0 + ph, z), 2 + 6 * e / 1.3, 'ice', 0.55 * (1 - e / 1.3));
    }
  },
  // three sizes at once: dust that goes with the gas, metre-sized bodies that fall in, planetesimals the gas does not hold up
  drift(pic, t) {
    const spin = (R) => turnRate(R, 8, 9), T = 11, way = pic.memo('way', () => wayIn(20, 0.4, T, (R) => Math.max(F.fall(F.stokes(100, R), R), 0.5), spin));
    const from = pic.memo('from', () => spread(1, 20));
    for (let i = 0; i < 330; i++) { const R = from(rnd(i, 1, 5)); pic.dot(pic.round(R, TAU * rnd(i, 2, 5) + spin(R) * t), 0.9, 'dust', 0.6); }
    for (let i = 0; i < 24; i++) {
      const go = (i + 0.5 * rnd(i, 1, 6)) / 24 + t / T, turn = Math.floor(go), u = go - turn, a0 = TAU * rnd(i, turn, 7), end = ss(0, 0.05, u) * (1 - ss(0.97, 1, u)), tail = [];
      for (let j = 0; j <= 20; j++) { const v = u - 0.0042 * j; if (v < 0) break; const [R, ph] = way(v); tail.push(pic.round(R, a0 + ph)); }
      pic.tail(tail, 'rock', 0.95 * end, 2.2);
      pic.dot(tail[0], 3, 'rock', end);
    }
    for (let i = 0; i < 22; i++) { const R = 2 + 17 * (i + 0.5) / 22; pic.dot(pic.round(R, TAU * rnd(i, 1, 8) + spin(R) * t), 3.6, 'body', 1); }
  },
  // pebbles outside the snow line gather into filaments, these into clumps, and the clumps fall together under their own gravity
  clump(pic, t, o) {
    const { s, fade } = clockOf('clump', t), rows = [[1.3, 5], [1.7, 6], [2.18, 7]].map(([k, n]) => ({ R: k * o.snow, n })), spin = (R) => turnRate(R, 1.6 * o.snow, 14);
    const thin = ss(2.6, 6.6, s), in1 = ss(6.2, 9.2, s), gone = ss(8.6, 9.8, s);
    // (how long the orbits' own rates go on pulling the pebbles apart: till a filament holds them)
    const sheared = (x) => { let q = 0; for (let i = 0; i < 40; i++) q += (1 - ss(2.6, 6.6, x * (i + 0.5) / 40)) * x / 40; return q; }, S = sheared(s), S1 = pic.memo('S1', () => sheared(20));
    for (let i = 0; i < 1000 && gone < 1; i++) {
      const R0 = o.snow * (1.06 + 1.44 * rnd(i, 1, 9)), j = R0 < 1.5 * o.snow ? 0 : R0 < 1.94 * o.snow ? 1 : 2, F0 = rows[j], dw = spin(R0) - spin(F0.R), all = TAU * rnd(i, 2, 9) + dw * S1;
      const k = Math.round(all / TAU * F0.n), off = all - k * TAU / F0.n, R = mix(R0, F0.R + 0.05 * o.snow * (rnd(i, 3, 9) - 0.5) * (1 - 0.3 * in1), thin);
      const ph = k * TAU / F0.n + (off - dw * (S1 - S)) * (1 - 0.975 * in1) + spin(F0.R) * s;
      pic.dot(pic.round(R, ph), 1.5, 'ice', 0.85 * fade * (1 - gone));
    }
    if (gone > 0) for (const [j, f] of rows.entries()) for (let k = 0; k < f.n; k++) {
      const P = pic.round(f.R, k * TAU / f.n + spin(f.R) * s), d = 0.7 * rnd(j, k, 10), e = s - 8.6 - d;
      if (e < 0) continue;
      pic.glow(P, 6 + 26 * ss(0, 1.4, e), 0.8 * (1 - ss(0.2, 1.6, e)) * fade);
      pic.dot(P, 4 * ss(0, 0.8, e), 'body', fade);
    }
  },
  // planetesimals eaten by the largest among them, the inner ones first, until each has emptied its reach
  oligarch(pic, t) {
    const { years, fade } = clockOf('oligarch', t), spin = (R) => turnRate(R, 4, 9), big = pic.memo('big', () => F.embryos(0.5, 24));
    const small = pic.memo('small', () => { const from = spread(0.45, 22, F.solid); return Array.from({ length: 850 }, (_, i) => { const R = from(rnd(i, 1, 11)); let k = 0; big.forEach((b, j) => { if (Math.abs(Math.log(b.a / R)) < Math.abs(Math.log(big[k].a / R))) k = j; }); return { R, k, ph: TAU * rnd(i, 2, 11), q: rnd(i, 3, 11) }; }); });
    const full = big.map((b) => { const m = F.embryo(years, b.a); return { m, f: m / F.isolation(b.a) }; });
    for (const b of small) { const a = 1 - ss(0, 0.2, full[b.k].f * 1.15 - b.q); if (a > 0) pic.dot(pic.round(b.R, b.ph + spin(b.R) * t), 0.9, F.icy(b.R) > 0.5 ? 'ice' : 'rock', 0.75 * a * fade); }
    big.forEach((b, i) => {
      const { m, f } = full[i];
      if (m < 1e-3) return;
      pic.ring(b.a, 'orbit', 0.34 * ss(0.05, 0.6, f) * fade, 0.8);
      pic.dot(pic.round(b.a, 2.39996 * i + spin(b.a) * t), bodyPx(m), 'body', ss(1e-3, 0.02, m) * fade);
    });
  },
  // gas onto a planet, the more the heavier it is
  gas(pic, t, o) {
    const p = o.planet;
    if (!p) return;
    const P = planetPosOf(p, o.clock), rh = hillOf(p), k = 0.4 + 0.6 * ss(0.03, 0.12, p.m), core = 1 - ss(0.1, 0.4, p.m);
    // (its orbit, and its core till the planet's own disk shines)
    pic.ring(p.a, 'orbit', 0.5, 1);
    pic.glow([P[0], P[1], 0], 16, 0.7 * core);
    pic.dot([P[0], P[1], 0], 4.2, 'body', core);
    for (let i = 0; i < 110; i++) {
      const T = 3.2 + 1.6 * rnd(i, 1, 12), go = rnd(i, 2, 12) + t / T, turn = Math.floor(go), u = go - turn, r = 1.9 * rh * Math.pow(1 - u, 0.75), a = TAU * rnd(i, turn, 13) + 2.6 * Math.pow(u, 1.6), up = 0.5 * rh * (2 * rnd(i, turn, 14) - 1) * Math.pow(1 - u, 1.3);
      const at = (s, w) => [P[0] + s * Math.cos(w), P[1] + s * Math.sin(w), up];
      pic.tail([at(r, a), at(r + 0.09 * rh, a - 0.09), at(r + 0.18 * rh, a - 0.18)], 'ice', 0.75 * k * ss(0, 0.2, u) * (1 - ss(0.86, 1, u)), 1.5);
    }
  },
  // the orbit it had, the one it has, and which way it goes
  migrate(pic, t, o) {
    const p = o.planet;
    if (!p) return;
    const [x, y] = planetPosOf(p, o.clock), turned = Math.atan2(y, x);
    pic.ring(o.from, 'orbit', 0.75, 1.2, [6, 6]);
    pic.ring(p.a, 'body', 0.85, 1.4);
    const gap = o.from - p.a;
    if (gap * pic.scale > 26) for (let i = 0; i < 6; i++) { const w = turned + TAU * (i + 0.5) / 6; pic.arrow(pic.round(o.from - 0.12 * gap, w), pic.round(p.a + 0.14 * gap, w), 'body', 0.9); }
  },
  // the gas gone: orbits that cross, bodies that meet
  impact(pic, t) {
    const { s, u, fade } = clockOf('impact', t), run = TIMES.impact.run, spin = (a) => turnRate(a, 1, 5.5), all = pic.memo('all', () => F.impacts({ turn: (a) => spin(a) * run }));
    const place = (b, e, ph) => pic.round(b.a * (1 - e * Math.cos(ph - b.w)), ph);
    for (const b of all) {
      if ((b.into >= 0 && s >= b.t1 * run) || (b.t0 > 0 && s < b.t0 * run)) continue;
      const e = b.e * Math.pow(Math.min(1, Math.max(0, (u - b.t0) / (b.t1 - b.t0))), 1.2), ph = b.ph + spin(b.a) * (s - b.t1 * run);
      pic.loop((w) => place(b, e, w), 'orbit', 0.4 * fade, 0.9);
      pic.dot(place(b, e, ph), 1.6 + 5 * Math.cbrt(b.m), b.m > 0.3 ? 'body' : 'rock', fade);
    }
    // (the flash where two met, and what flies off)
    for (let i = 0; i < all.length; i++) {
      const b = all[i];
      if (!(b.t0 > 0)) continue;
      const e = s - b.t0 * run;
      if (e < 0 || e > 1.3) continue;
      const ph = b.ph + spin(b.a) * (b.t0 - b.t1) * run, P = pic.round(b.a, ph + spin(b.a) * e);
      pic.glow(P, 10 + 34 * ss(0, 0.5, e), 0.95 * (1 - ss(0.1, 1.3, e)) * fade);
      for (let j = 0; j < 9; j++) { const w = TAU * rnd(i, j, 15), v = (0.05 + 0.13 * rnd(i, j, 16)) * Math.sqrt(b.a) * e; pic.dot([P[0] + v * Math.cos(w), P[1] + v * Math.sin(w), 0.5 * v * (2 * rnd(i, j, 17) - 1)], 1.2, 'rock', 0.95 * (1 - ss(0.3, 1.3, e)) * fade); }
    }
  }
};

const NB = 6;   // (levels of opacity)
class Picture {
  constructor(g, cam, W, H, amp, memo) {
    Object.assign(this, { g, W, H, amp, kept: memo });
    const e = cam.pos, f = cam.fwd, r = cam.right, u = cam.up;
    this.at = (P) => {
      const x = P[0] - e[0], y = P[1] - e[1], z = P[2] - e[2], d = x * f[0] + y * f[1] + z * f[2];
      if (d < 0.02 * cam.d) return null;
      const X = ((x * r[0] + y * r[1] + z * r[2]) / (d * cam.tanX) + cam.at[0] + 1) / 2 * W, Y = (1 - cam.at[1] - (x * u[0] + y * u[1] + z * u[2]) / (d * cam.tanY)) / 2 * H;
      return X > -W && X < 2 * W && Y > -H && Y < 2 * H ? [X, Y] : null;
    };
    this.scale = H / (2 * cam.tanY * cam.d);   // (pixels to an au at the point looked at)
    this.dots = new Map(); this.lines = []; this.glows = []; this.words = [];
  }
  memo(k, make) { let v = this.kept.get(k); if (v === undefined) this.kept.set(k, v = make()); return v; }
  round(R, a, z = 0) { return [R * Math.cos(a), R * Math.sin(a), z]; }
  dot(P, r, ink, a) {
    if (!(a > 0.03) || !(r > 0.2)) return;
    const q = this.at(P);
    if (!q || q[0] < -9 || q[0] > this.W + 9 || q[1] < -9 || q[1] > this.H + 9) return;
    const b = Math.min(NB, Math.ceil(a * NB)), k = `${ink},${b}`;
    let list = this.dots.get(k);
    if (!list) this.dots.set(k, list = []);
    list.push(q[0], q[1], r);
  }
  path(Ps, ink, a, w, o = {}) { if (a > 0.02) this.lines.push({ pts: Ps.map((P) => this.at(P)), ink, a, w, ...o }); }
  loop(place, ink, a, w, dash = null) { if (a > 0.02) this.path(Array.from({ length: 97 }, (_, i) => place(TAU * i / 96)), ink, a, w, { dash }); }
  ring(R, ink, a, w, dash = null) { this.loop((f) => this.round(R, f), ink, a, w, dash); }
  tail(Ps, ink, a, w) { this.path(Ps, ink, a, w, { fades: true }); }
  arrow(A, B, ink, a) {
    const p = this.at(A), q = this.at(B);
    if (!p || !q) return;
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (L < 8) return;
    const x = (q[0] - p[0]) / L, y = (q[1] - p[1]) / L, h = Math.min(7, 0.5 * L);
    this.lines.push({ pts: [p, q], ink, a, w: 1.7 }, { pts: [[q[0] - h * x - 0.6 * h * y, q[1] - h * y + 0.6 * h * x], q, [q[0] - h * x + 0.6 * h * y, q[1] - h * y - 0.6 * h * x]], ink, a, w: 1.7 });
  }
  circle(P, r, ink, a) { const q = a > 0.03 && this.at(P); if (q) this.lines.push({ round: [q[0], q[1], r], ink, a, w: 1 }); }
  glow(P, r, a) { const q = a > 0.03 && this.at(P); if (q) this.glows.push([q[0], q[1], r, a]); }
  word(P, text, off) { const q = text && this.at(P); if (q) this.words.push([q[0] + off, q[1] - off, text]); }
  // (each with a dark edge, for the light parts of the picture)
  paint() {
    const { g, amp } = this;
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const [x, y, r, a] of this.glows) {
      const f = g.createRadialGradient(x, y, 0, x, y, r);
      f.addColorStop(0, `rgba(${INK.glow},${a.toFixed(3)})`); f.addColorStop(1, `rgba(${INK.glow},0)`);
      g.globalAlpha = amp; g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    }
    for (const dark of [true, false]) for (const l of this.lines) {
      if (dark && l.w < 1) continue;
      g.strokeStyle = dark ? '#0b1020' : INK[l.ink]; g.lineWidth = l.w + (dark ? 1.8 : 0);
      if (l.dash) g.setLineDash(l.dash);
      const n = l.fades ? l.pts.length - 1 : 1;
      if (l.fades) for (let i = 0; i < n; i++) {
        const p = l.pts[i], q = l.pts[i + 1];
        if (!p || !q) continue;
        g.globalAlpha = l.a * amp * (1 - i / n) * (dark ? 0.3 : 1); g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke();
      } else {
        g.globalAlpha = l.a * amp * (dark ? 0.3 : 1); g.beginPath();
        if (l.round) g.arc(l.round[0], l.round[1], l.round[2], 0, TAU);
        else { let on = false; for (const p of l.pts) { if (!p) { on = false; continue; } if (on) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); on = true; } }
        g.stroke();
      }
      if (l.dash) g.setLineDash([]);
    }
    for (const dark of [true, false]) for (const [k, list] of this.dots) {
      const [ink, b] = k.split(',');
      g.fillStyle = dark ? '#0b1020' : INK[ink]; g.globalAlpha = b / NB * amp * (dark ? 0.32 : 1); g.beginPath();
      for (let i = 0; i < list.length; i += 3) { const r = list[i + 2] + (dark ? 0.9 : 0); g.moveTo(list[i] + r, list[i + 1]); g.arc(list[i], list[i + 1], r, 0, TAU); }
      g.fill();
    }
    if (this.words.length) {
      g.globalAlpha = amp; g.font = "500 12px Inter,'Hiragino Kaku Gothic ProN','Hiragino Sans','Yu Gothic','Noto Sans JP',system-ui,sans-serif"; g.textBaseline = 'middle';
      g.strokeStyle = 'rgba(6,9,17,.75)'; g.lineWidth = 3; g.fillStyle = 'rgba(245,248,254,.96)';
      for (const [x, y, text] of this.words) { g.strokeText(text, x, y); g.fillText(text, x, y); }
    }
    g.globalAlpha = 1;
  }
}

export class Solids {
  constructor() { this.stage = null; this.data = {}; this.t = 0; this.amp = 0; this.kept = new Map(); this.key = ''; }
  // a stage from its beginning (null: none)
  set(stage, data = {}) { this.stage = DRAW[stage] ? stage : null; this.data = data; this.t = 0; this.amp = 0; this.kept.clear(); }
  // o: model, a word that changes with the model; across, along the face of a cut; snow, the snow line; planet, the first that is on
  draw(g, cam, W, H, dpr, o) {
    if (this.key !== o.model) { this.key = o.model; this.kept.clear(); }
    const pic = new Picture(g, cam, W, H, this.amp, this.kept);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    DRAW[this.stage](pic, this.t, { ...this.data, ...o });
    pic.paint();
    return pic;
  }
}
