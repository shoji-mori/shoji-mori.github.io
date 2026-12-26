// What becomes of the disk's dust, over the picture, for the stages of "how planets form" (story.js): grains that settle, pebbles that
// drift and clump, protoplanets that grow, planets that take gas on, move and collide. On the canvas of the field lines, as the
// ionization's marks are (marks.js), and like them moving by the wall clock while the finished picture rests under it.
//
// The places, the sizes that count and the model's time beside it come from model/form.js. What is drawn for the eye, and said in the
// stages' words: a body is a dot or a small ball of some pixels (closeups.js BODIES, lit from the star's side), never its true size; the few hundred drawn stand for countless ones; the orbits are far
// quicker, and so far fewer, than in the time that goes by meanwhile (turnRate); planetesimals form out of clumps set beforehand, and the
// giant impacts follow a history drawn beforehand (form.js impacts).
//
// Every stage is a function of its own time t (s) alone, so that a picture, a video or a test at a time is always the same.

import { M, MODEL, planetPosOf, hillOf } from '../model/disk.js';
import * as F from '../model/form.js';
import { rnd } from './marks.js';

const { Hof, ss } = M, TAU = 2 * Math.PI;
export const INK = { rock: '#ffb878', ice: '#cfe8ff', dust: '#f0e4cd', body: '#fff3df', orbit: '#c9d6ec', gas: '#a9c6ff', ore: '#9fb0c4', snow: '#8fdcff', glow: '255,206,146', star: '255,240,214' };
const RGB = Object.fromEntries(Object.entries(INK).map(([k, v]) => [k, v[0] === '#' ? [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16)).join() : v]));
// the bodies whose axis stays as it is while the starlight comes from another side as they go round (their bands, their rings); a rock is turned whole
const FIXED = new Set(['venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune']);
export const SIDES = 12;

// The stages' times (s): `run`, over which the model's time goes from years[0] to years[1] (evenly in its logarithm), `hold`, how long
// the end stands before it begins again (none: once, story.js again). still: the time shown with reduced motion
export const TIMES = {
  birth: { still: 8 }, matter: { still: 0 }, drift: { still: 9 }, trap: { still: 9 }, unstable: { wait: 0.6, run: 13, still: 9 }, worlds: { still: 4 },
  life: { run: 13, hold: 3, years: [3e5, 1.2e7], still: 8 },
  snow: { run: 17, hold: 4, years: [1e5, 1e7], still: 9 },
  pebble: { run: 13, hold: 5, years: [3e4, 2e6], still: 9 },
  moon: { run: 16.2, hold: 0.8, still: 9 },
  scatter: { run: 14, hold: 4, years: [1e5, 1e8], still: 11 },
  ages: { run: 17, hold: 4, years: [4e4, 3e8], still: 7 },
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

// The great impact that the Moon came from: when it is (s), and the years since then that stand for each moment after it: from hours to
// a hundred
export const MOON = { hit: 2.4, years: (t) => { const s = t % (TIMES.moon.run + TIMES.moon.hold) - MOON.hit; return s > 0 ? 3e-4 * Math.pow(100 / 3e-4, Math.min(1, s / 11.5)) : null; } };

// What a stage asks of the disk's own picture (diskmap.js): the pattern of its turbulence calmer (calm), so that it does not vie with what
// the stage is about; the planet's spiral waves at their physical height from afar too (full: elsewhere they are drawn weaker from there,
// disk.js wakeFor); and a heavy disk's own arms.
// (ARMS: a gravitationally unstable disk has about as many arms as its star is times heavier than it (Cossins et al. 2009; Dong et al.
// 2015), 5 for one 6 times as heavy as this model's, 0.19 of the star; 10 to 15 degrees steep, and bright by about 3 in starlight (Dong et
// al. 2015). The arms go round with the gas at rate(R): the first set as at 19 au, the second a little slower.)
// (what goes round over it, too, was read as gathered into those stripes: calmer wherever the disk is seen from above while its solids move)
const CALM = { birth: 0.3, matter: 0.6, life: 0.3, snow: 0.4, drift: 0.4, trap: 0.5, clump: 0.35, oligarch: 0.4, pebble: 0.4, gas: 0.6, unstable: 0.3, migrate: 0.45 }, FULL = new Set(['trap', 'gas', 'migrate']);
export const ARMS = { m: 5, m2: 4, wind: 1 / Math.tan(13 * Math.PI / 180), rate: (R) => turnRate(R, 14, 15) };
const armPhase = (s) => [ARMS.m * ARMS.rate(19) * s, ARMS.m2 * ARMS.rate(22) * s + 1.3];
// (as diskmap.js armsOf has it, without the ends of the disk)
export const armsAt = (R, w, s) => { const [a, b] = armPhase(s), l = Math.log(R), e = (x) => Math.exp(3 * (Math.cos(x) - 1)); return 1.7 * e(ARMS.m * (w + ARMS.wind * l) - a) + 1.5 * e(ARMS.m2 * (w + 1.12 * ARMS.wind * l) - b); };
// the clumps, each where the arms are strongest at its radius when it begins to gather (from), then round with the gas
let clumps = null;
export function clumpsAt(s) {
  clumps ||= [[16, 5.6], [20.5, 6.3], [25.5, 6.9], [29, 7.4]].map(([R, from], j) => {
    let best = 0, w0 = 0;
    for (let i = 0; i < 720; i++) { const w = TAU * i / 720, v = armsAt(R, w, from) * (0.7 + 0.3 * Math.cos(w - 2.1 * j - 0.5)); if (v > best) { best = v; w0 = w; } }
    return { R, from, w0 };
  });
  // (the third is torn apart again by the disk's shear)
  return clumps.map((c, j) => ({ R: c.R, w: c.w0 + ARMS.rate(c.R) * (s - c.from), on: ss(c.from, c.from + 2.6, s) * (j === 2 ? 1 - ss(9.6, 11.6, s) : 1), born: c.from }));
}
export function stirOf(id, t) {
  if (!CALM[id]) return null;
  const full = FULL.has(id);
  if (id !== 'unstable') return { calm: CALM[id], full, key: id };
  const c = TIMES.unstable, s = Math.min(Math.max(0, t - c.wait), c.run), [a, b] = armPhase(s), on = 0.75 * ss(0.2, 5, s) * (1 - 0.62 * ss(8.5, c.run, s)), g = new Float32Array(16);
  // (what gathers in a clump is seen in the gas until the planet has it)
  clumpsAt(s).forEach((k, j) => g.set([k.R, k.w % TAU, 2.6 * k.on * (1 - ss(k.born + 2.4, k.born + 5, s)), 1.3 + 0.03 * k.R], 4 * j));
  return { calm: 1 - (1 - CALM[id]) * ss(0, 1.5, s), full, arms: { a: [on, ARMS.m, a % TAU, ARMS.wind], b: [b % TAU, ARMS.m2], clumps: g }, key: id + s.toFixed(3) };
}
// (whether that moves at its time t: then the picture is drawn anew all the while)
export const stirGoes = (id, t) => id === 'unstable' && t < TIMES.unstable.wait + TIMES.unstable.run;

// The planetesimal that the magnifier follows as it comes to be: which filament, which of its clumps (DRAW.clump, closeups.js clump)
const HERO = [7, 1];
// The giant impacts' largest planet and what it came from: at each impact the heavier of the two (all: form.js impacts)
export const heirs = (all) => { const out = [all.filter((b) => b.into < 0).reduce((p, q) => (q.m > p.m ? q : p))]; for (;;) { const i = all.indexOf(out.at(-1)), from = all.filter((b) => b.into === i); if (!from.length) return out; out.push(from.reduce((p, q) => (q.m > p.m ? q : p))); } };
// when the magnifier shows an impact: those on that planet's way (s of the stage's run), the last first, that leave it 4 s from one to the next
let hits = null;
export const hitsSeen = () => (hits ||= heirs(F.impacts()).map((b) => b.t0 * TIMES.impact.run).filter((x) => x > 0).reduce((l, x) => (l.length && l[0] - x < 4 ? l : [x, ...l]), []));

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
      pic.ring(a, 'orbit', 0.55, 1);
      if (pic.scale * a > 9) { if (a > 4) pic.wake(a, 0.7 + 2.39996 * i + turnRate(a, 10, 26) * t, 0.5, 'body', 0.8, 1.6); pic.body(P, a > 4 ? 6 + 1.6 * Math.log10(F.SOLAR[id][1]) : 3, id); }
      if (pic.scale * a > 34) pic.word(P, o.names[id], 11);
    });
  },
  // on the cut's face: grains that grow and sink to the midplane, from the inside out
  settle(pic, t, o) {
    const { years, fade } = clockOf('settle', t), alpha = pic.memo('alpha', () => M.parDerived().alphaDead);
    // (their places, and which of them are left as they grow fewer, are evenly spread: a sequence of low discrepancy, not chance, which
    // leaves holes and heaps in a layer so thin)
    const all = pic.memo('grains', () => Array.from({ length: 2600 }, (_, i) => {
      const n = i >> 1, right = i & 1, R = 0.35 + 12.65 * Math.pow((0.5 + 0.31 * right + 0.7548776662 * n) % 1, 0.8), g = Math.sqrt(-2 * Math.log(1 - 0.94 * rnd(i, 2, 2))) * Math.cos(TAU * rnd(i, 3, 2));
      return { R, g, side: right ? 1 : -1, H: Hof(R), St: F.stokes(1, R), ice: F.icy(R) > 0.5, keep: (0.5 + 0.43 * right + 0.5698402910 * n) % 1, w: 0.5 + rnd(i, 5, 2) };
    }));
    pic.spot = [o.across[0] * 4.2, o.across[1] * 4.2, 0];
    for (const [i, b] of all.entries()) {
      const a = F.grown(years, b.R, 1e-4, 3), big = Math.log10(a / 1e-4) / 4.48, h = F.settled(b.St * a, alpha) * b.H;
      // (as they stick together they are fewer)
      const k = 1 - ss(0, 0.15, 0.62 * big - b.keep);
      if (!(k > 0)) continue;
      const wob = 0.22 * h * Math.sin(b.w * t + i), R = b.side * (b.R + 0.4 * wob);
      pic.dot([o.across[0] * R, o.across[1] * R, h * b.g + wob], 0.5 + 0.55 * big, b.ice ? 'ice' : 'rock', k * fade * (0.45 + 0.5 * big) * (1 - ss(10.5, 13, b.R)));
    }
    pic.glow([0, 0, 0], 13, 1, 'star'); pic.glow([0, 0, 0], 4.5, 1, 'star');   // (the star itself: far less than a pixel across here)
  },
  // pebbles on their way in: ice and rock outside the snow line; there the ice goes, half of what they are, and rock goes on. The line
  // itself comes nearer to the star as the disk ages (F.snowAt), over the orbits of the Earth and Mars
  snow(pic, t, o) {
    const T = 30, { years, fade } = clockOf('snow', t), s = F.snowAt(years), way = pic.memo('way', () => wayIn(4.2, 0.3, T, (R) => 1 / (F.gas(R) * R), (R) => turnRate(R, 1.6, 9)));
    let lo = 0, hi = 1; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (way(m)[0] > s) lo = m; else hi = m; }
    const cross = lo;
    for (const [id, a] of [['earth', 1], ['mars', F.SOLAR.mars[0]]]) { const ph = (id === 'earth' ? 0.6 : 2.7) + turnRate(a, 1.6, 9) * t; pic.ring(a, 'orbit', 0.45, 1, [2, 5]); pic.body(pic.round(a, ph), id === 'earth' ? 6 : 4.4, id); pic.word(pic.round(a, ph), o.names[id], 9); }
    pic.ring(s, 'snow', 0.95 * fade, 2, [9, 6]); pic.beside(s, -1.25, o.words.line, 'snow');
    pic.spot = pic.round(s, -0.35);
    for (let i = 0; i < 620; i++) {
      const go = rnd(i, 1, 3) + t / T, turn = Math.floor(go), u = go - turn, [R, ph] = way(u), a0 = TAU * rnd(i, turn, 4), end = ss(0, 0.03, u) * (1 - ss(0.96, 1, u)), z = 0.1 * Hof(R) * (2 * rnd(i, 2, 3) - 1);
      const P = pic.round(R, a0 + ph, z), A = pic.round(R, a0 + ph - 0.16 * turnRate(R, 1.6, 9), z), size = 0.9 + 1.2 * rnd(i, 3, 3);
      if (u < cross) { pic.grain(P, A, size + 0.2, 'ice', (0.55 + 0.45 * rnd(i, 4, 3)) * end); continue; }
      if (i & 1) pic.grain(P, A, 0.85 * size, 'rock', 0.95 * end);
      const e = (u - cross) * T;   // (s since it crossed: the vapour)
      if (e < 1.8) pic.glow(pic.round(R, a0 + ph, z), 3 + 9 * Math.sqrt(e / 1.8), 0.5 * ss(0, 0.15, e) * (1 - e / 1.8) ** 1.5 * end, 'ice');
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
      pic.tail(tail, 'rock', 0.95 * end, 2.4);
      pic.body(tail[0], 4.4, 'rock', end, 0.5);
      if (i === 3 && u > 0.05 && u < 0.7) pic.spot = tail[0];
    }
    for (let i = 0; i < 22; i++) { const R = 2 + 17 * (i + 0.5) / 22; pic.body(pic.round(R, TAU * rnd(i, 1, 8) + spin(R) * t), 5.2, 'mercury'); }
  },
  // pebbles outside the snow line gather into filaments, these into clumps, and the clumps fall together under their own gravity. The
  // filaments are many, narrow and unevenly spaced, as in simulations of the streaming instability (there some 0.2 of the gas's scale
  // height apart, Yang & Johansen 2014: far closer than can be drawn); each makes a few planetesimals, many small ones and few large (as
  // many of the mass M as M^-1.6, Simon et al. 2017: more than r across, as r^-1.8), and some of the pebbles are left over (0.38 of
  // them, chosen for the eye)
  clump(pic, t, o) {
    const { s, fade } = clockOf('clump', t), spin = (R) => turnRate(R, 1.6 * o.snow, 14), lo = 1.06 * o.snow, hi = 2.5 * o.snow;
    // (each filament: its radius, how far its pebbles come from, when it gathers (late), its planetesimals: where, how large (px), when)
    const rows = pic.memo('rows', () => {
      const n = 11, R = Array.from({ length: n }, (_, j) => lo * Math.pow(hi / lo, (j + 0.5 + 0.75 * (rnd(j, 1, 42) - 0.5)) / n));
      return R.map((r, j) => {
        const late = j === HERO[0] ? 0.2 : 1.1 * rnd(j, 2, 42), many = 3 + Math.floor(3 * rnd(j, 3, 42));
        return { R: r, to: j < n - 1 ? Math.sqrt(r * R[j + 1]) : hi, late, at: Array.from({ length: many }, (_, k) => { const top = j === HERO[0] && k === HERO[1]; return { w: TAU * (k + 0.75 * rnd(k, j, 43)) / many, r: top ? 5.6 : Math.min(4.6, 1.5 * Math.pow(rnd(k, j, 44), -1 / 1.8)), born: 8.4 + late + (top ? 0 : 0.7 * rnd(k, j, 45)) }; }) };
      });
    });
    const hero = rows[HERO[0]]; pic.spot = pic.round(hero.R, hero.at[HERO[1]].w + spin(hero.R) * s);
    // (how long the orbits' own rates go on pulling the pebbles apart: till a filament holds them)
    const sheared = (x) => { let q = 0; for (let i = 0; i < 40; i++) q += (1 - ss(2.6, 6.6, x * (i + 0.5) / 40)) * x / 40; return q; }, S = sheared(s), S1 = pic.memo('S1', () => sheared(20));
    const all = pic.memo('pebbles', () => Array.from({ length: 1500 }, (_, i) => {
      const R0 = Math.sqrt(lo * lo + (hi * hi - lo * lo) * rnd(i, 1, 9)), f = rows.find((q) => R0 <= q.to) || rows.at(-1), dw = spin(R0) - spin(f.R), w = TAU * rnd(i, 2, 9);
      const b = f.at.reduce((x, y) => (Math.abs(wrap(w - y.w)) < Math.abs(wrap(w - x.w)) ? y : x));
      return { R0, f, b, dw, off: wrap(w - b.w), side: rnd(i, 3, 9) + rnd(i, 6, 9) - 1, left: rnd(i, 7, 9) < 0.38, r: 0.7 + 0.8 * rnd(i, 4, 9), a: 0.5 + 0.45 * rnd(i, 5, 9) };
    }));
    for (const p of all) {
      const { f, b } = p, thin = ss(2.2 + f.late, 6.2 + f.late, s), in1 = ss(6 + f.late, 8.9 + f.late, s) * (p.left ? 0.3 : 0.98), gone = p.left ? 0.45 * ss(8.6, 11, s) : ss(b.born - 0.1, b.born + 1, s);
      if (gone >= 1) continue;
      const off = (p.off - p.dw * (S1 - S)) * (1 - in1), R = mix(p.R0, f.R * (1 + 0.007 * p.side * (1 - 0.4 * in1) + 0.006 * Math.sin(3 * (b.w + off) + f.R * 9)), thin), ph = b.w + off + spin(f.R) * s;
      pic.grain(pic.round(R, ph), pic.round(R, ph - 0.1 * spin(R)), p.r, 'ice', p.a * fade * (1 - gone));
    }
    for (const f of rows) for (const b of f.at) {
      const e = s - b.born, w = b.w + spin(f.R) * s, P = pic.round(f.R, w);
      if (e < 0) continue;
      pic.glow(P, 4 + 4 * b.r * ss(0, 1.2, e), 0.6 * (1 - ss(0.2, 1.6, e)) * fade);
      if (b.r > 3) pic.wake(f.R, w, 0.3 * ss(0, 2, e), 'ice', 0.6 * fade, 1.3);
      pic.body(P, b.r * ss(0, 0.8, e), 'rock', fade);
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
      // (where each begins: chosen, of 400 ways, so that no more than two at a time come side by side; at even angles nine did, in a row)
      const ph = TAU * rnd(i, 357, 13) + spin(b.a) * t, P = pic.round(b.a, ph), on = ss(1e-3, 0.02, m) * fade;
      pic.ring(b.a, 'orbit', 0.3 * ss(0.05, 0.6, f) * fade, 0.8);
      pic.wake(b.a, ph, 0.45, 'body', 0.6 * on, 1.3);
      pic.body(P, 1.6 * bodyPx(m), 'body', on, 0.5 * (1 - ss(0.9, 1, f)));
      if (b.a > 2.2 && !pic.spot) pic.spot = P;
    });
  },
  // gas onto a planet, the more the heavier it is
  gas(pic, t, o) {
    const p = o.planet;
    if (!p) return;
    const P = planetPosOf(p, o.clock), rh = hillOf(p), k = 0.4 + 0.6 * ss(0.03, 0.12, p.m), core = 1 - ss(0.1, 0.4, p.m);
    // (its orbit, and its core till the planet's own disk shines)
    pic.ring(p.a, 'orbit', 0.5, 1);
    pic.spot = [P[0], P[1], 0];
    pic.glow([P[0], P[1], 0], 18, 0.8 * core);
    pic.body([P[0], P[1], 0], 6.5, 'body', core);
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
    pic.spot = [0, 0, 0];
    pic.ring(o.from, 'orbit', 0.75, 1.2, [6, 6]);
    pic.ring(p.a, 'body', 0.85, 1.4);
    // (which way its orbit goes, at the orbit itself: arrows that came in from outside read as gas flowing in)
    for (let i = 0; i < 4; i++) { const w = turned + TAU * (i + 0.5) / 4; pic.arrow(pic.round(0.97 * p.a, w), pic.round(0.97 * p.a - Math.max(0.2 * p.a, 13 / pic.scale), w), 'body', 0.95); }
  },
  // the gas gone: orbits that cross, bodies that meet
  impact(pic, t) {
    const { s, u, fade } = clockOf('impact', t), run = TIMES.impact.run, spin = (a) => turnRate(a, 1, 5.5), all = pic.memo('all', () => F.impacts({ turn: (a) => spin(a) * run })), line = pic.memo('line', () => new Set(heirs(all)));
    const place = (b, e, ph) => pic.round(b.a * (1 - e * Math.cos(ph - b.w)), ph);
    for (const b of all) {
      if ((b.into >= 0 && s >= b.t1 * run) || (b.t0 > 0 && s < b.t0 * run)) continue;
      const e = b.e * Math.pow(Math.min(1, Math.max(0, (u - b.t0) / (b.t1 - b.t0))), 1.2), ph = b.ph + spin(b.a) * (s - b.t1 * run);
      pic.loop((w) => place(b, e, w), 'orbit', 0.4 * fade, 0.9);
      if (b.m > 0.3) { const at = []; for (let j = 0; j <= 12; j++) at.push(place(b, e, ph - 0.055 * j)); pic.tail(at, 'body', 0.7 * fade, 1.5); }
      const P = place(b, e, ph); pic.body(P, 2.4 + 7.4 * Math.cbrt(b.m), b.m > 0.3 ? 'body' : 'mercury', fade);
      if (line.has(b)) pic.spot = P;
    }
    // (the flash where two met, and what flies off)
    for (let i = 0; i < all.length; i++) {
      const b = all[i];
      if (!(b.t0 > 0)) continue;
      const e = s - b.t0 * run;
      if (e < 0 || e > 1.3) continue;
      const ph = b.ph + spin(b.a) * (b.t0 - b.t1) * run, P = pic.round(b.a, ph + spin(b.a) * e);
      pic.glow(P, 10 + 46 * Math.cbrt(b.m) * ss(0, 0.5, e), (1 - ss(0.1, 1.3, e)) * fade);
      for (let j = 0; j < 9; j++) { const w = TAU * rnd(i, j, 15), v = (0.05 + 0.13 * rnd(i, j, 16)) * Math.sqrt(b.a) * e; pic.dot([P[0] + v * Math.cos(w), P[1] + v * Math.sin(w), 0.5 * v * (2 * rnd(i, j, 17) - 1)], 1.2, 'rock', 0.95 * (1 - ss(0.3, 1.3, e)) * fade); }
    }
  },

  // gas and dust that fall in from the cloud, each on its own parabola, and meet in the plane (F.infall)
  birth(pic, t) {
    const Rc = 30, far = 640, T = 9;
    // (whole ways, faint; what runs along others)
    const ways = pic.memo('ways', () => Array.from({ length: 34 }, (_, i) => { const c = [0.16, 0.42, 0.7, 0.9][i % 4], th = Math.acos(i & 4 ? c : -c), ph = 2.39996 * i; return Array.from({ length: 26 }, (_, j) => F.infall(th, ph, far * Math.pow(1 - j / 25, 2.6), Rc)).reverse(); }));
    for (const w of ways) pic.tail(w, 'gas', 0.34, 1);
    for (let i = 0; i < 420; i++) {
      const go = rnd(i, 1, 18) + t / T, turn = Math.floor(go), u = go - turn, c = 0.06 + 0.9 * rnd(i, turn, 19), th = Math.acos(i & 1 ? c : -c), ph = TAU * rnd(i, turn, 20), left = far * Math.pow(1 - u, 1.35), end = ss(0, 0.18, u) * (1 - ss(0.985, 1, u));
      const at = (l) => F.infall(th, ph, l, Rc), P = at(left), v = 5 + 0.022 * left, ink = Math.hypot(...P) < 75 ? 'rock' : 'gas';
      pic.tail([P, at(left + 0.5 * v), at(left + v), at(left + 1.7 * v)], ink, 0.6 * end, 1.1);
      pic.dot(P, 0.7 + 0.8 * rnd(i, 4, 18), ink, 0.95 * end);
    }
  },
  // the gas on its way out: off both faces of the disk, up and outward along lines that lean from the axis and turn with the disk where
  // they begin, ever less as they widen (it keeps the spin it has). Whole ways, faint, and gas that runs along them; less as less is left
  life(pic, t) {
    const { years, fade } = clockOf('life', t), left = (1 - ss(Math.log(2e6), Math.log(8e6), Math.log(years))) * fade;
    if (!(left > 0.02)) return;
    // (x: how far along, 0 to 1. The angle it goes round by: the spin it left with times the time spent, both falling as 1 / R^2 and with
    // its speed; so nearly all of it close to the disk)
    const at = (R0, a0, up, x) => { const rise = R0 * (0.25 * x + 1.5 * x * x), R = R0 * (1 + 0.95 * x + 0.35 * x * x); return pic.round(R, a0 + 0.9 * (1 - (R0 / R) ** 2), up * (3 * Hof(R0) + rise)); };
    const ways = [[5, 6], [10, 8], [17, 9], [25, 10]], round = (R0) => turnRate(R0, 10, 40) * t;
    for (const [k, [R0, n]] of ways.entries()) for (let i = 0; i < n; i++) for (const up of [1, -1]) {
      const a0 = TAU * (i + 0.37 * k) / n + round(R0);
      pic.rise(Array.from({ length: 33 }, (_, j) => at(R0, a0, up, Math.pow(j / 32, 1.8))), 6, 'gas', 0.42 * left, 1.1);   // (most of its points near the foot, where it turns most)
      for (let q = 0; q < 3; q++) {
        const go = rnd(8 * i + k, q, 24) + q / 3 + t / (3.4 + 0.12 * R0), u = go % 1, v = Math.pow(u, 1.25);
        pic.tail([0, 1, 2, 3, 4].map((j) => at(R0, a0, up, Math.max(0, v - 0.022 * j * (0.4 + v)))), 'gas', 0.95 * left * ss(0, 0.08, u) * (1 - ss(0.7, 1, u)), 1.9);
        pic.dot(at(R0, a0, up, v), 1.1, 'gas', left * ss(0, 0.08, u) * (1 - ss(0.7, 1, u)));
      }
    }
  },
  // pebbles come in to the planet's outer gap edge, where the pressure is the highest, and stay; those inside have gone on to the star
  trap(pic, t, o) {
    const p = o.planet, a = p ? p.a : 7, Rt = p && p.trap && p.trap.R > a ? p.trap.R : 1.36 * a, T = 26, spin = (R) => turnRate(R, 9, 11), kept = pic.memo('way', () => ({}));
    // (the way in ends where this planet's pressure peak is: worked out again when the planet is another or has moved)
    if (kept.to !== Rt) Object.assign(kept, { to: Rt, way: wayIn(26, Rt, T * 0.6, (R) => Math.max(0.25, Math.min(1, (R - Rt) / 1.5 + 0.12)) * R, spin) });
    const { way } = kept;
    pic.ring(Rt, 'body', 0.55, 1.3, [3, 5]);
    for (let i = 0; i < 640; i++) {
      const go = rnd(i, 1, 26) + t / T, turn = Math.floor(go), u = go - turn, [R, ph] = way(u / 0.6), stay = Math.max(0, u - 0.6) * T, end = ss(0, 0.05, u) * (1 - ss(0.95, 1, u)), off = 0.05 * a * (rnd(i, 2, 26) + rnd(i, 3, 26) - 1) * ss(0.4, 0.6, u);
      const w = TAU * rnd(i, turn, 27) + ph + spin(Rt) * stay;
      pic.grain(pic.round(R + off, w), pic.round(R + off, w - 0.16 * spin(R)), 0.8 + 1.3 * rnd(i, 4, 26), F.icy(R) > 0.5 ? 'ice' : 'rock', (0.55 + 0.45 * rnd(i, 5, 26)) * end);
    }
    pic.beside(1.04 * Rt, -2.95, o.words.peak);
  },
  // a protoplanet that eats the pebbles going by; once heavy enough it holds them off, and none come to the inner disk
  pebble(pic, t, o) {
    const { years, s, fade } = clockOf('pebble', t), a = 5.2, spin = (R) => turnRate(R, 5.2, 8), T = 15, way = pic.memo('way', () => wayIn(17, 0.5, T, (R) => Math.pow(R, 0.35), spin)), ph0 = 0.9 + spin(a) * t, m = F.onPebbles(years, a), full = F.hold(a);
    const at = pic.memo('at', () => { let lo = 0, hi = 1; for (let i = 0; i < 24; i++) { const x = (lo + hi) / 2; if (way(x)[0] > a) lo = x; else hi = x; } return lo; });
    // (when it holds them off, s of the stage's time)
    const stop = pic.memo('stop', () => { let lo = 0, hi = 13; for (let i = 0; i < 30; i++) { const x = (lo + hi) / 2; if (F.onPebbles(clockOf('pebble', x).years, a) < 0.999 * full) lo = x; else hi = x; } return lo; }), since = s - stop, edge = 1.2 * a;
    const P = pic.round(a, ph0);
    for (let i = 0; i < 640; i++) {
      const go = rnd(i, 1, 28) + t / T, turn = Math.floor(go), u = go - turn, eaten = rnd(i, turn, 29) < 0.34, when = (u - at) * T, end = ss(0, 0.04, u) * (1 - ss(0.96, 1, u)) * fade;
      // (one that is caught comes to the planet's own place: its way round is set by when it does)
      const start = eaten ? ph0 - spin(a) * when - way(at)[1] : TAU * rnd(i, turn, 30);
      let [R, ph] = way(u), ang = start + ph, k = 1;
      if (since > 0 && when < since) {   // (come since then, or still to come: at the edge)
        const free = way(u)[0];
        if (when > 0 || free < edge) { const w = pic.memo('edge', () => { let lo = 0, hi = 1; for (let j = 0; j < 24; j++) { const x = (lo + hi) / 2; if (way(x)[0] > edge) lo = x; else hi = x; } return lo; }); if (u > w) { R = edge * (1 + 0.035 * (rnd(i, 2, 28) + rnd(i, 3, 28) - 1)); ang = start + way(w)[1] + spin(edge) * (u - w) * T; } }
      } else if (eaten) { if (when > 0) continue; k = 1 - ss(-0.25, 0, when) * 0.6; }
      pic.grain(pic.round(R, ang), pic.round(R, ang - 0.16 * spin(R)), 0.8 + 1.2 * rnd(i, 5, 28), F.icy(R) > 0.5 ? 'ice' : 'rock', (0.55 + 0.45 * rnd(i, 6, 28)) * end * k);
    }
    pic.ring(a, 'orbit', 0.45 * fade, 1);
    pic.body(P, 1.75 * bodyPx(m), 'body', fade, 0.8 * (1 - ss(-0.5, 0.5, since)) + 0.25);
    pic.spot = P;
  },
  // a heavy disk's own gravity: arms gather in the gas itself (stirOf, diskmap.js), and in them clumps, some of which hold together. Over
  // the picture: some of the gas on its way through the arms, slower where they are, and what the clumps become
  // (at the height of the surface that the starlight shows, where the arms are seen, LIFT scale heights up)
  unstable(pic, t) {
    const LIFT = 3.2;
    const c = TIMES.unstable, s = Math.max(0, t - c.wait), at = clumpsAt(s), from = pic.memo('from', () => spread(6, 33)), on = ss(1, 4, s);
    for (let i = 0; i < 420; i++) {
      const R0 = from(rnd(i, 1, 33)), w0 = TAU * rnd(i, 2, 33) + ARMS.rate(R0) * s, z = (LIFT + rnd(i, 3, 33) - 0.5) * Hof(R0);
      let P = pic.round(R0, w0, z), near = 0;
      for (const k of at) if (k.on > 0) { const Q = pic.round(k.R, k.w, LIFT * Hof(k.R)), d = Math.hypot(P[0] - Q[0], P[1] - Q[1]); if (d < 4.2) { const f = k.on * (1 - ss(1.4, 4.2, d)); near = Math.max(near, f); P = P.map((v, n) => mix(v, Q[n] || 0, 0.85 * f)); } }
      pic.dot(P, 1, near > 0.4 ? 'rock' : 'gas', on * (0.12 + 0.3 * Math.min(1, armsAt(R0, w0, Math.min(s, c.run)) / 1.7) + 0.35 * near) * (1 - 0.7 * ss(9, c.run, s)));
    }
    at.forEach((k, j) => { const P = pic.round(k.R, k.w, LIFT * Hof(k.R)), own = ss(k.born + 1.8, k.born + 4.4, s) * (j === 2 ? k.on : 1); pic.glow(P, 24, 0.7 * k.on); pic.tail(Array.from({ length: 13 }, (_, n) => pic.round(k.R, k.w - 0.025 * own * n, LIFT * Hof(k.R))), 'body', 0.6 * own, 1.4); pic.body(P, 7 * own, 'jupiter', own); if (j === 1 && s > k.born) pic.spot = P; });
  },
  // the Earth to be, and the last that crosses its way
  moon(pic, t, o) {
    const s = t % (TIMES.moon.run + TIMES.moon.hold), fade = ss(0, 0.5, s) * (1 - ss(TIMES.moon.run, TIMES.moon.run + 0.7, s)), w = turnRate(1, 1, 9), hit = 0.95 + w * MOON.hit, e = s - MOON.hit, ph = 0.95 + w * s, P = pic.round(1, ph);
    for (const [id, i] of [['mercury', 0], ['venus', 1], ['mars', 2]]) { const a = F.SOLAR[id][0]; pic.ring(a, 'orbit', 0.36, 0.9); pic.body(pic.round(a, 2 + 2.1 * i + turnRate(a, 1, 9) * t), [3, 5.8, 4.2][i], id); }
    pic.ring(1, 'orbit', 0.6 * fade, 1.1);
    if (e < 0) {
      const b = (x) => 1.12 * (1 - 0.107 * Math.cos(x - hit)), q = hit + 0.82 * w * e;
      pic.loop((x) => pic.round(b(x), x), 'rock', 0.55 * fade, 1, [5, 5]); pic.body(pic.round(b(q), q), 5, 'mars', fade);
    } else {
      pic.glow(pic.round(1, ph), 16 + 60 * ss(0, 0.6, e), (1 - ss(0.1, 1.6, e)) * fade);
      const q = pic.at(P), a = 2 + 0.95 * e * 0.6;
      if (q) for (const near of [false, true]) {   // (what is behind it, itself, what is before it)
        if (near) pic.body(P, 7, e > 9 ? 'earth' : 'body', fade);
        pic.oval(q, 13, 6, 'rock', 0.7 * fade * ss(0, 0.8, e) * (1 - ss(6.5, 11.5, e)), near);
        if (Math.sin(a) < 0 === near) pic.bodyAt([q[0] + 15 * Math.cos(a), q[1] - 7 * Math.sin(a)], 2.7 * Math.cbrt(F.moonAt(MOON.years(t))), 'mercury', fade);
      }
    }
    if (e < 0) pic.body(P, 7, 'earth', fade);
    pic.word(P, o.names.earth, 12);
    pic.spot = P;
  },
  // the giant planets and the small icy bodies outside them: these are thrown about, and the planets' orbits widen (Jupiter's shrinks)
  scatter(pic, t, o) {
    const { years, fade, s } = clockOf('scatter', t), run = TIMES.scatter.run;
    const all = pic.memo('icy', () => Array.from({ length: 760 }, (_, i) => {
      const R = Math.sqrt(20.5 ** 2 + (30.5 ** 2 - 20.5 ** 2) * rnd(i, 1, 34)), cold = i % 9 === 0;
      // (thrown when Neptune's reach comes to it)
      let lo = 0, hi = run; for (let k = 0; k < 24; k++) { const x = (lo + hi) / 2; if (F.giantAt('neptune', clockOf('scatter', x).years) + 1.4 < R - 1.2 * rnd(i, 2, 34)) lo = x; else hi = x; }
      return { R: cold ? 39 + 8 * rnd(i, 3, 34) : R, when: cold ? 1e9 : hi + 0.9 * rnd(i, 4, 34), ph: TAU * rnd(i, 5, 34), w: rnd(i, 6, 34), out: rnd(i, 7, 34), inc: 0.24 * (rnd(i, 8, 34) - 0.5) };
    }));
    const spin = (R) => turnRate(R, 12, 11);
    // (the belt outside the planets, thinned as they throw its bodies out; what is left lies beyond Neptune)
    pic.haze(26, 9, '150,190,255', 0.17 * fade * (1 - ss(0.35, 0.85, s / run))); pic.haze(43, 9, '150,190,255', 0.1 * fade);
    for (const b of all) {
      const e = s - b.when;
      let R = b.R, z = 0.02 * b.R * b.inc * 4, k = 0.85, ph = b.ph + spin(b.R) * Math.min(s, b.when);
      if (e > 0) {   // (on ever longer orbits: in as far as the other giants, or out; then gone)
        const g = ss(0, 1.2, e), w = 1.6 * e + TAU * b.w; ph += spin(b.R) * e;
        R = b.out < 0.5 ? mix(b.R, b.R * (0.62 + 0.42 * Math.cos(w)), g) : b.R + g * 14 * b.w * e; z = b.R * b.inc * g; k *= 1 - ss(1.8, 4.6, e);
      }
      pic.dot(pic.round(R, ph, z), 1.35, 'ice', k * fade);
    }
    Object.keys(F.GIANTS).forEach((id, i) => {
      const a = F.giantAt(id, years), ph = [0.4, 2.6, 4.3, 5.75][i] + spin(a) * t, P = pic.round(a, ph), now = F.SOLAR[id][0];
      pic.ring(now, 'orbit', 0.32, 1, [3, 6]); pic.ring(a, 'body', 0.6 * fade, 1.2); pic.wake(a, ph, 0.5, 'body', 0.8 * fade, 1.7);
      pic.body(P, [11, 10, 7, 7][i], id, fade); pic.word(P, o.names[id], 13);
      if (id === 'neptune') pic.spot = P;
    });
  },
  // the asteroid belt within Jupiter's orbit, stony bodies more inside and dark ones outside, and pieces of them that fall to the Earth
  ages(pic, t, o) {
    const spin = (R) => turnRate(R, 2.5, 12), J = F.SOLAR.jupiter[0], home = (at) => 0.4 + spin(1) * at;
    const all = pic.memo('belt', () => Array.from({ length: 820 }, (_, i) => {
      // (thinner where a body's period and Jupiter's are as small whole numbers)
      let a = 2.7; for (let k = 0; k < 20; k++) { a = 2.08 + 1.36 * rnd(i, k, 41); if (![[2.5, 0.05], [2.82, 0.035], [2.96, 0.03], [3.28, 0.06]].some(([g, w]) => Math.abs(a - g) < w)) break; }
      return { a, e: 0.05 * rnd(i, 30, 41), ph: TAU * rnd(i, 31, 41), w: TAU * rnd(i, 32, 41), z: 0.22 * (rnd(i, 33, 41) - 0.5), stony: rnd(i, 34, 41) > (a - 2.05) / 1.2, r: 0.7 + 0.9 * Math.pow(rnd(i, 35, 41), 3) };
    }));
    pic.haze(2.5, 0.75, '255,178,112', 0.2); pic.haze(3.1, 0.75, '140,170,214', 0.15);
    for (const id of ['earth', 'mars', 'jupiter']) { const a = F.SOLAR[id][0]; pic.ring(a, 'orbit', 0.45, 1); }
    for (const b of all) { const ph = b.ph + spin(b.a) * t, R = b.a * (1 - b.e * Math.cos(ph - b.w)); pic.dot(pic.round(R, ph, b.z * Math.sin(ph + b.w)), b.r + 0.35, b.stony ? 'rock' : 'ore', 0.5 + 0.3 * b.r); }
    const mars = 2.4 + spin(F.SOLAR.mars[0]) * t, jup = 5.1 + spin(J) * t;
    pic.body(pic.round(F.SOLAR.mars[0], mars), 4.4, 'mars'); pic.wake(J, jup, 0.4, 'body', 0.8, 1.7); pic.body(pic.round(J, jup), 11, 'jupiter'); pic.word(pic.round(J, jup), o.names.jupiter, 13);
    // (half an ellipse from the belt to where the Earth will be)
    const T = 6.6, a = 1.82, e = 0.45;
    for (let i = 0; i < 3; i++) {
      const go = t / T + i / 3, turn = Math.floor(go), u = go - turn, end = (turn + 1 - i / 3) * T, way = (x) => { let E = Math.PI * (1 + x); const m = E; for (let k = 0; k < 6; k++) E = m + e * Math.sin(E); return pic.round(a * (1 - e * Math.cos(E)), home(end) + 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(E / 2), Math.sqrt(1 - e) * Math.cos(E / 2)) - TAU); };
      pic.tail(Array.from({ length: 22 }, (_, j) => way(Math.max(0, u - 0.018 * j))), 'rock', 0.95 * ss(0, 0.1, u), 2);
      pic.body(way(u), 4, 'rock', ss(0, 0.1, u), 0.6);
      if (go > 1 && u < 0.12) pic.glow(pic.round(1, home(t)), 9 + 160 * u, 0.9 * (1 - u / 0.12));
    }
    pic.body(pic.round(1, home(t)), 6.4, 'earth'); pic.word(pic.round(1, home(t)), o.names.earth, 10);
    pic.beside(3.45, 0.2, o.words.belt);
    const ph = 0.15 + spin(2.75) * t; pic.spot = pic.round(2.75, ph); pic.body(pic.spot, 5.4, 'rock', 1, 0.4);
  },
  // another star's planets beside our own, to one scale: the six of Kepler-11 within the orbit of Venus
  worlds(pic, t, o) {
    for (const id of ['mercury', 'venus', 'earth']) { const a = F.SOLAR[id][0]; pic.ring(a, 'orbit', 0.5, 1, [4, 6]); pic.beside(a, -0.95, o.names[id]); }
    F.KEPLER11.forEach(([a, r, name], i) => {
      const ph = 0.8 + 2.39996 * i + turnRate(a, 0.2, 7) * t, P = pic.round(a, ph);
      pic.ring(a, 'rock', 0.6, 1.1); pic.wake(a, ph, 0.8, 'rock', 0.8, 1.6); pic.body(P, 2.6 * r, ['venus', 'uranus', 'neptune', 'uranus', 'venus', 'neptune'][i]);
      if (pic.scale * a > 60) pic.word(P, name, 10);
    });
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
    this.dots = new Map(); this.traces = new Map(); this.lines = []; this.glows = []; this.hazes = []; this.words = []; this.bodies = []; this.spot = null;
    this.sun = this.at([0, 0, 0]);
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
  // a pebble: a dot with a short trace of the way it came (from A to P), all of one colour and opacity painted at once
  grain(P, A, r, ink, a) {
    if (!(a > 0.03)) return;
    const p = this.at(P), q = p && this.at(A);
    if (!q || p[0] < -9 || p[0] > this.W + 9 || p[1] < -9 || p[1] > this.H + 9) return;
    const b = Math.min(NB, Math.ceil(a * NB)), k = `${ink},${b},${r < 1.2 ? 1 : r < 1.7 ? 1.5 : 2.1}`;
    let list = this.traces.get(k);
    if (!list) this.traces.set(k, list = []);
    list.push(p[0], p[1], q[0], q[1]);
  }
  path(Ps, ink, a, w, o = {}) { if (a > 0.02) this.lines.push({ pts: Ps.map((P) => this.at(P)), ink, a, w, ...o }); }
  loop(place, ink, a, w, dash = null, n = 128) { if (a > 0.02) this.path(Array.from({ length: n + 1 }, (_, i) => place(TAU * i / n)), ink, a, w, { dash }); }
  // (in so many straight pieces that none leaves the circle by more than a sixth of a pixel)
  ring(R, ink, a, w, dash = null) { this.loop((f) => this.round(R, f), ink, a, w, dash, Math.min(720, Math.max(96, Math.ceil(5.5 * Math.sqrt(R * this.scale))))); }
  tail(Ps, ink, a, w) { this.path(Ps, ink, a, w, { fades: true }); }
  // a tail that comes up out of nothing over its first m pieces (as m lines, each from a little farther on, over one another: no joints)
  rise(Ps, m, ink, a, w) { const k = 1 - Math.pow(1 - a, 1 / m); for (let i = 0; i < m; i++) this.path(Ps.slice(i, m + 1), ink, k, w, { butt: true }); this.path(Ps.slice(m), ink, a, w, { fades: true, butt: true }); }
  arrow(A, B, ink, a) {
    const p = this.at(A), q = this.at(B);
    if (!p || !q) return;
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (L < 8) return;
    const x = (q[0] - p[0]) / L, y = (q[1] - p[1]) / L, h = Math.min(7, 0.5 * L);
    this.lines.push({ pts: [p, q], ink, a, w: 1.7 }, { pts: [[q[0] - h * x - 0.6 * h * y, q[1] - h * y + 0.6 * h * x], q, [q[0] - h * x + 0.6 * h * y, q[1] - h * y - 0.6 * h * x]], ink, a, w: 1.7 });
  }
  // a small ball of r pixels, lit from the star's side; halo: how much it glows
  body(P, r, name, a = 1, halo = 0) { const q = a > 0.03 && r > 0.4 && this.at(P); if (q) this.bodyAt(q, r, name, a, halo); }
  bodyAt(q, r, name, a = 1, halo = 0) { if (r > 0.4) this.bodies.push([q[0], q[1], r, name, a, halo]); }
  // the way it has come along its orbit, `long` rad of it, fading
  wake(R, ph, long, ink, a, w) { if (long > 0.02) this.tail(Array.from({ length: 15 }, (_, i) => this.round(R, ph - long * i / 14)), ink, a, w); }
  // a small ring about a body: its half behind it, or before it (near), over the body then
  oval([x, y], a, b, ink, k, near) { if (k > 0.02) this.lines.push({ pts: Array.from({ length: 17 }, (_, i) => [x + a * Math.cos(Math.PI * i / 16), y + (near ? b : -b) * Math.sin(Math.PI * i / 16)]), ink, a: k, w: 1.6, over: near }); }
  // a faint band of dust in the disk's plane, brightest at R (au) and gone at R - w and R + w: a round gradient laid onto the plane (as if
  // from far off: the eye's perspective is left out of it)
  haze(R, w, rgb, a) {
    const c = this.sun, far = R + w, p = c && this.at([far, 0, 0]), q = c && this.at([-far, 0, 0]), r = c && this.at([0, far, 0]), s = c && this.at([0, -far, 0]);
    if (p && q && r && s && a > 0.01) this.hazes.push({ m: [(p[0] - q[0]) / 2, (p[1] - q[1]) / 2, (r[0] - s[0]) / 2, (r[1] - s[1]) / 2, (p[0] + q[0] + r[0] + s[0]) / 4, (p[1] + q[1] + r[1] + s[1]) / 4], from: Math.max(0, (R - w) / far), mid: R / far, rgb, a });
  }
  glow(P, r, a, ink = 'glow') { const q = a > 0.03 && this.at(P); if (q) this.glows.push([q[0], q[1], r, a, RGB[ink]]); }
  word(P, text, off, ink = null) { const q = text && this.at(P); if (q) this.words.push([q[0] + off, q[1] - off, text, ink, null, q[0] - off]); }
  // words outside the ring of the radius R at the angle w, clear of its line (their middle, and the way out from it)
  beside(R, w, text, ink = null) {
    const q = this.at(this.round(R, w)), a = q && this.at(this.round(R, w - 0.02)), b = q && this.at(this.round(R, w + 0.02));
    if (!a || !b) return;
    let x = b[1] - a[1], y = a[0] - b[0]; const l = Math.hypot(x, y) || 1, out = this.sun && x * (q[0] - this.sun[0]) + y * (q[1] - this.sun[1]) < 0 ? -1 : 1;
    this.words.push([q[0], q[1], text, ink, [out * x / l, out * y / l]]);
  }
  // the lines, those over the bodies or the rest, each on a darker one. What fades does so along the straight way from its head to its end,
  // in one stroke: in pieces, each a little fainter, their round ends would show like beads
  strokes(over) {
    const { g, amp } = this;
    for (const dark of [true, false]) for (const l of this.lines) {
      if (!!l.over !== over || (dark && l.w < 1)) continue;
      const pts = l.fades ? l.pts.slice(0, (l.pts.indexOf(null) + 1 || l.pts.length + 1) - 1) : l.pts;
      if (l.fades && pts.length < 2) continue;
      let ink = dark ? '#0b1020' : INK[l.ink];
      if (l.fades) {
        const n = pts.length - 1, [p, q] = [pts[0], pts[n]], X = q[0] - p[0], Y = q[1] - p[1], D = X * X + Y * Y;
        if (D < 0.25) continue;
        const f = g.createLinearGradient(p[0], p[1], q[0], q[1]), rgb = dark ? '11,16,32' : RGB[l.ink];
        let far = 0; for (let i = 0; i <= n; i++) { far = Math.min(1, Math.max(far, ((pts[i][0] - p[0]) * X + (pts[i][1] - p[1]) * Y) / D)); f.addColorStop(far, `rgba(${rgb},${(1 - i / n).toFixed(3)})`); }
        ink = f;
      }
      g.strokeStyle = ink; g.lineWidth = l.w + (dark ? 1.8 : 0); g.globalAlpha = l.a * amp * (dark ? 0.3 : 1);
      if (l.dash) g.setLineDash(l.dash);
      g.lineCap = l.butt ? 'butt' : 'round';
      g.beginPath();
      let on = false; for (const p of pts) { if (!p) { on = false; continue; } if (on) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); on = true; }
      g.stroke();
      if (l.dash) g.setLineDash([]);
      g.lineCap = 'round';
    }
  }
  // (each with a dark edge, for the light parts of the picture. art(name, side): the ball's picture, { canvas, fill }, fill its radius over
  // half the canvas's; none: a dot. side: which of SIDES its light comes from, -1: from the left, to be turned)
  paint(art = null) {
    const { g, amp } = this;
    g.lineCap = 'round'; g.lineJoin = 'round'; g.imageSmoothingQuality = 'high';   // (the balls' pictures are several times the size they are painted at)
    for (const { m, from, mid, rgb, a } of this.hazes) {
      const f = g.createRadialGradient(0, 0, 0, 0, 0, 1), on = (k) => `rgba(${rgb},${(k * a).toFixed(3)})`;
      f.addColorStop(from, on(0)); f.addColorStop((from + mid) / 2, on(0.45)); f.addColorStop(mid, on(1)); f.addColorStop((1 + mid) / 2, on(0.4)); f.addColorStop(1, on(0));
      g.save(); g.transform(...m); g.globalAlpha = amp; g.fillStyle = f; g.beginPath(); g.arc(0, 0, 1, 0, TAU); g.fill(); g.restore();
    }
    for (const [x, y, r, a, rgb] of this.glows) {
      const f = g.createRadialGradient(x, y, 0, x, y, r);
      f.addColorStop(0, `rgba(${rgb},${a.toFixed(3)})`); f.addColorStop(0.5, `rgba(${rgb},${(0.3 * a).toFixed(3)})`); f.addColorStop(1, `rgba(${rgb},0)`);
      g.globalAlpha = amp; g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    }
    this.strokes(false);
    // (pebbles: the way each came as a wedge that ends in a point; the dots as lines of no length with round ends, quicker than circles)
    for (const [k, list] of this.traces) {
      const [ink, b, r] = k.split(',');
      g.fillStyle = INK[ink]; g.globalAlpha = 0.42 * b / NB * amp; g.beginPath();
      for (let i = 0; i < list.length; i += 4) { const x = list[i], y = list[i + 1], X = list[i + 2], Y = list[i + 3], l = Math.hypot(X - x, Y - y); if (l < 1) continue; const h = 0.85 * r / l, u = -(Y - y) * h, v = (X - x) * h; g.moveTo(x + u, y + v); g.lineTo(X, Y); g.lineTo(x - u, y - v); }
      g.fill();
    }
    for (const dark of [true, false]) for (const [k, list] of this.traces) {
      const [ink, b, r] = k.split(',');
      g.strokeStyle = dark ? '#0b1020' : INK[ink]; g.lineWidth = 2 * r + (dark ? 1.4 : 0); g.globalAlpha = b / NB * amp * (dark ? 0.26 : 1); g.beginPath();
      for (let i = 0; i < list.length; i += 4) { g.moveTo(list[i], list[i + 1]); g.lineTo(list[i] + 0.01, list[i + 1]); }
      g.stroke();
    }
    for (const dark of [true, false]) for (const [k, list] of this.dots) {
      const [ink, b] = k.split(',');
      g.fillStyle = dark ? '#0b1020' : INK[ink]; g.globalAlpha = b / NB * amp * (dark ? 0.32 : 1); g.beginPath();
      for (let i = 0; i < list.length; i += 3) { const r = list[i + 2] + (dark ? Math.min(0.9, 0.55 * list[i + 2] + 0.15) : 0); g.moveTo(list[i] + r, list[i + 1]); g.arc(list[i], list[i + 1], r, 0, TAU); }
      g.fill();
    }
    for (const [x, y, r, name, a, halo] of this.bodies) {
      const w = this.sun ? Math.atan2(y - this.sun[1], x - this.sun[0]) : 0, still = FIXED.has(name), at = ((w / TAU + 1) % 1) * SIDES, side = Math.floor(at), pic = art && art(name, still ? side : -1);
      if (halo > 0.03) { const R = 3.4 * r, f = g.createRadialGradient(x, y, 0.6 * r, x, y, R); f.addColorStop(0, `rgba(${INK.glow},${(0.55 * halo).toFixed(3)})`); f.addColorStop(1, `rgba(${INK.glow},0)`); g.globalAlpha = amp * a; g.fillStyle = f; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill(); }
      g.globalAlpha = 0.5 * amp * a; g.fillStyle = '#060912'; g.beginPath(); g.arc(x, y, r + 1, 0, TAU); g.fill(); g.globalAlpha = amp * a;
      if (!pic) { g.fillStyle = INK.body; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); continue; }
      const R = r / pic.fill;
      // (lit from between two sides that there are pictures for: the one, and over it the next, as near as it is)
      if (still) { g.drawImage(pic.canvas, x - R, y - R, 2 * R, 2 * R); const next = art(name, (side + 1) % SIDES); if (next) { g.globalAlpha = amp * a * (at - side); g.drawImage(next.canvas, x - R, y - R, 2 * R, 2 * R); } continue; }
      g.save(); g.translate(x, y); g.rotate(w); g.drawImage(pic.canvas, -R, -R, 2 * R, 2 * R); g.restore();
    }
    this.strokes(true);
    if (this.words.length) {
      g.globalAlpha = amp; g.font = "500 12px Inter,'Hiragino Kaku Gothic ProN','Hiragino Sans','Yu Gothic','Noto Sans JP',system-ui,sans-serif"; g.textBaseline = 'middle';
      g.strokeStyle = 'rgba(6,9,17,.75)'; g.lineWidth = 3;
      // (those in colour say what the stage is about; a name that would run into one written before it waits till it has gone by)
      const put = [];
      for (let [x, y, text, ink, out, left] of this.words.sort((a, b) => !!b[3] - !!a[3])) {
        const w = g.measureText?.(text)?.width || 0;
        if (out) { const d = Math.abs(out[0]) * w / 2 + Math.abs(out[1]) * 7 + 6; x += out[0] * d - w / 2; y += out[1] * d; }
        // (one that would go under the magnifier: on the other side of what it names, or not at all)
        const L = this.over, under = () => L && Math.hypot(Math.max(x - L.x, L.x - x - w, 0), Math.max(Math.abs(y - L.y) - 7, 0)) < L.r + 8;
        if (under()) { if (left == null) continue; x = left - w; if (under()) continue; }
        if (put.some(([X, Y, W]) => Math.abs(y - Y) < 14 && x < X + W + 5 && X < x + w + 5)) continue;
        put.push([x, y, w]); g.fillStyle = ink ? INK[ink] : 'rgba(245,248,254,.96)'; g.strokeText(text, x, y); g.fillText(text, x, y);
      }
    }
    g.globalAlpha = 1;
  }
}

export class Solids {
  // art: the small balls' pictures (ui.js lensOf); lens: the magnifier over the picture, { x, y, r } in CSS px, or null
  constructor() { this.art = null; this.lens = null; this.stage = null; this.data = {}; this.t = 0; this.amp = 0; this.kept = new Map(); this.key = ''; }
  // a stage from its beginning (null: none)
  set(stage, data = {}) { this.stage = DRAW[stage] ? stage : null; this.data = data; this.t = 0; this.amp = 0; this.kept.clear(); }
  // o: model, a word that changes with the model; across, along the face of a cut; snow, the snow line; planet, the first that is on
  draw(g, cam, W, H, dpr, o) {
    if (this.key !== o.model) { this.key = o.model; this.kept.clear(); }
    const pic = new Picture(g, cam, W, H, this.amp, this.kept);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    DRAW[this.stage](pic, this.t, { ...this.data, words: this.data.words || {}, ...o });
    this.lead(g, pic);
    pic.over = this.lens;
    pic.paint(this.art);
    return pic;
  }
  // from the place that the magnifier shows to its rim
  lead(g, pic) {
    const L = this.lens, q = L && pic.spot && pic.at(pic.spot);
    if (!q) return;
    const dx = L.x - q[0], dy = L.y - q[1], d = Math.hypot(dx, dy), r = 9;
    if (d < L.r + r + 6) return;
    const a = Math.atan2(dy, dx), b = Math.acos((r - L.r) / d);   // (the two lines that touch both circles)
    const p = [1, -1].map((s) => { const w = a + s * b; return [[q[0] + r * Math.cos(w), q[1] + r * Math.sin(w)], [L.x + L.r * Math.cos(w), L.y + L.r * Math.sin(w)]]; });
    const f = g.createLinearGradient(q[0], q[1], L.x, L.y);
    f.addColorStop(0, 'rgba(190,215,255,.2)'); f.addColorStop(1, 'rgba(190,215,255,.04)');
    g.globalAlpha = this.amp; g.fillStyle = f; g.beginPath(); g.moveTo(...p[0][0]); g.lineTo(...p[0][1]); g.lineTo(...p[1][1]); g.lineTo(...p[1][0]); g.fill();
    g.strokeStyle = 'rgba(222,234,255,.62)'; g.lineWidth = 1; g.beginPath(); for (const [A, B] of p) { g.moveTo(...A); g.lineTo(...B); } g.moveTo(q[0] + r, q[1]); g.arc(q[0], q[1], r, 0, TAU); g.stroke();
    g.globalAlpha = 1;
  }
}
