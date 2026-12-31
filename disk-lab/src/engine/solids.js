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

import { M, MODEL, Omega, pebbleAll, planetPosOf, hillOf } from '../model/disk.js';
import * as F from '../model/form.js';
import { ball, LOOKS, shadow } from './balls.js';
import { rnd } from './marks.js';
import { Motes, WAYS, lightAt } from './motes.js';
import { clockOf, TIMES, turnRate, wayIn } from './stagetime.js';
import { BEDS, PROCESSES } from './processes.js';

export { clockOf, TIMES };

const { Hof, ss } = M, TAU = 2 * Math.PI;
export const INK = { rock: '#ffb878', ice: '#cfe8ff', dust: '#f0e4cd', body: '#fff3df', orbit: '#c9d6ec', gas: '#a9c6ff', ore: '#9fb0c4', snow: '#8fdcff', plain: '#f5f8fe', glow: '255,206,146', star: '255,240,214', stone: '#d8ae86', ember: '#ff9450',
  // (the physics of the disk, processes.js: the magnetic field, angular momentum, gas that flows, and the three kinds of particle)
  field: '#cfe3ff', turn: '#8fd6a8', flow: '#ffc27a', elec: '#6fc3ff', ion: '#ffa25c', neut: '#b9c2d0' };
const RGB = Object.fromEntries(Object.entries(INK).map(([k, v]) => [k, v[0] === '#' ? [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16)).join() : v]));
// the bodies whose axis stays as it is while the starlight comes from another side as they go round (their bands, their rings); a rock is turned whole
const FIXED = new Set(['venus', 'earth', 'mars', 'jupiter', 'young', 'saturn', 'uranus', 'neptune']);
export const SIDES = 12;
// the ring about what a stage follows: the same in the picture, about its point in the graph (plot.js), as the magnifier's rim, and before its name (style.css)
export const FOLLOWED = 'rgba(245,248,254,.94)';

// The great impact that the Moon came from: when it is (s), and the years since then that stand for each moment after it: from hours to
// a hundred
export const MOON = { hit: 2.4, years: (t) => { const s = t % (TIMES.moon.run + TIMES.moon.hold) - MOON.hit; return s > 0 ? 3e-4 * Math.pow(100 / 3e-4, Math.min(1, s / 11.5)) : null; } };

// What a stage asks of the disk's own picture (diskmap.js): the pattern of its turbulence calmer (calm), so that it does not vie with what
// the stage is about; the planet's spiral waves at their physical height from afar too (full: elsewhere they are drawn weaker from there,
// disk.js wakeFor); and a heavy disk's own arms.
// (ARMS: a gravitationally unstable disk has about as many arms as its star is times heavier than it (Cossins et al. 2009; Dong et al.
// 2015), 4 to 5 for form.js HEAVY, 0.24 of the star, whose 100 au are drawn here on this model's 30: SHRUNK; 10 to 15 degrees steep, and bright by about 3 in starlight (Dong et
// al. 2015). The arms go round with the gas at rate(R): the first set as at 19 au, the second a little slower.)
// (what goes round over it, too, was read as gathered into those stripes: calmer wherever the disk is seen from above while its solids move)
// (and, seen closely, it lay over the whole disk like the grain of wood: a trace of it is left)
const CALM = { settle: 0.05, birth: 0.18, matter: 0.24, life: 0.18, snow: 0.15, drift: 0.16, trap: 0.3, clump: 0.14, oligarch: 0.15, pebble: 0.16, gas: 0.35, unstable: 0.2, migrate: 0.28, spin: 0.14, mri: 0.08, eddy: 1 }, FULL = new Set(['trap', 'gas', 'migrate']);
export const SHRUNK = 0.3;   // (so its clumps, at 16 to 29 au here, stand for 53 to 97 au, where such arms cool fast enough to break: Kratter & Lodato 2016)
export const ARMS = { m: 5, m2: 4, wind: 1 / Math.tan(13 * Math.PI / 180), rate: (R) => turnRate(R, 14, 15) };
const armPhase = (s) => [ARMS.m * ARMS.rate(19) * s, ARMS.m2 * ARMS.rate(22) * s + 1.3];
// (as diskmap.js armsOf has it, how they waver and split too, without the ends of the disk: else the clumps began beside the arms that are seen.
// hash, noise: disk3d-model.js hash12, vnoiseP)
const fr = (x) => x - Math.floor(x), hash = (x, y) => { let a = fr(0.1031 * x), b = fr(0.1031 * y), c = a; const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33); a += d; b += d; c += d; return fr((a + b) * c); };
const noise = (x, y, n) => { const i = Math.floor(x), j = Math.floor(y), f = (v) => v * v * (3 - 2 * v), u = f(x - i), v = f(y - j), i0 = ((i % n) + n) % n, i1 = (((i + 1) % n) + n) % n; return (hash(i0, j) * (1 - u) + hash(i1, j) * u) * (1 - v) + (hash(i0, j + 1) * (1 - u) + hash(i1, j + 1) * u) * v - 0.5; };
export const armsAt = (R, w, s) => {
  const [a, b] = armPhase(s), l = Math.log(R), e = (x, k) => Math.exp(k * (Math.cos(x) - 1)), x = 12 / TAU * (w + ARMS.wind * l - a / ARMS.m), y = 5 * l, w1 = noise(x, y, 12), w2 = noise(2 * x, 1.7 * y + 31, 24), w3 = noise(4 * x, 3.1 * y + 57, 48);
  return 1.7 * (1 + 1.5 * w2) * e(ARMS.m * (w + ARMS.wind * l) - a + 2.6 * w1 + 1.3 * w2, 3) + 1.5 * (1 - 1.6 * w1) * e(ARMS.m2 * (w + 1.12 * ARMS.wind * l) - b - 2.2 * w1 + 1.6 * w3, 3) + 0.55 * (1 + 2 * w3) * e(2.6 * ARMS.m * (w + 0.86 * ARMS.wind * l) - 2.6 * a + 3.4 * w2, 2);
};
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
  // (as the gas goes, a hole opens in it from the star outward: by steps of 2 per cent)
  if (id === 'life') { const R = F.holeAt(clockOf(id, t).years), hole = R && Math.exp(0.02 * Math.round(Math.log(R) / 0.02)); return { calm: CALM[id], full, hole, key: id + (hole ? hole.toFixed(2) : '') }; }
  // (the MRI's turbulence comes up out of the calm disk of the stage before)
  if (id === 'eddy') { const k = Math.round(50 * ss(0.2, 4, t)) / 50; return { calm: CALM.mri + (1 - CALM.mri) * k, full, key: id + k }; }
  if (id !== 'unstable') return { calm: CALM[id], full, key: id };
  const c = TIMES.unstable, s = Math.min(Math.max(0, t - c.wait), c.run), [a, b] = armPhase(s), on = 0.75 * ss(0.2, 5, s) * (1 - 0.62 * ss(8.5, c.run, s)), g = new Float32Array(16);
  // (what gathers in a clump is seen in the gas until the planet has it)
  clumpsAt(s).forEach((k, j) => g.set([k.R, k.w % TAU, 2.6 * k.on * (1 - ss(k.born + 2.4, k.born + 5, s)), 1.3 + 0.03 * k.R], 4 * j));
  return { calm: 1 - (1 - CALM[id]) * ss(0, 1.5, s), full, arms: { a: [on, ARMS.m, a, ARMS.wind], b: [b % TAU, ARMS.m2], clumps: g }, key: id + s.toFixed(3) };
}
// (whether that moves at its time t: then the picture is drawn anew all the while)
export const stirGoes = (id, t) => (id === 'eddy' && t < 4.2) || (id === 'unstable' && t < TIMES.unstable.wait + TIMES.unstable.run) || (id === 'life' && Math.abs(2 * clockOf(id, t).years - F.HOLE[0] - F.HOLE[1]) < F.HOLE[1] - F.HOLE[0]);

// The planetesimal that the magnifier follows as it comes to be: which filament, which of its clumps (DRAW.clump, closeups.js clump)
const HERO = [7, 1];
// The giant impacts' largest planet and what it came from: at each impact the heavier of the two (all: form.js impacts)
export const heirs = (all) => { const out = [all.filter((b) => b.into < 0).reduce((p, q) => (q.m > p.m ? q : p))]; for (;;) { const i = all.indexOf(out.at(-1)), from = all.filter((b) => b.into === i); if (!from.length) return out; out.push(from.reduce((p, q) => (q.m > p.m ? q : p))); } };
// when the magnifier shows an impact: those on that planet's way (s of the stage's run), the last first, that leave it 4 s from one to the next
let hits = null;
export const hitsSeen = () => (hits ||= heirs(F.impacts()).map((b) => b.t0 * TIMES.impact.run).filter((x) => x > 0).reduce((l, x) => (l.length && l[0] - x < 4 ? l : [x, ...l]), []));

// When the protoplanet that eats pebbles is heavy enough to hold them off, s of its stage's run: in the disk and in the magnifier
export function pebblesStop(a = 5.2) { const full = F.hold(a), { run } = TIMES.pebble; let lo = 0, hi = run; for (let i = 0; i < 30; i++) { const x = (lo + hi) / 2; if (F.onPebbles(clockOf('pebble', x).years, a) < 0.999 * full) lo = x; else hi = x; } return lo; }

const wrap = (a) => a - TAU * Math.round(a / TAU), mix = (a, b, f) => a + (b - a) * f;
// a radius for each of many bodies, as many to an area as the solids weigh there
const spread = (lo, hi, w = () => 1, n = 200) => {
  const c = [0];
  for (let i = 0; i < n; i++) { const R = lo + (hi - lo) * (i + 0.5) / n; c.push(c[i] + w(R) * R); }
  return (q) => { let i = 0, j = n; while (j - i > 1) { const m = (i + j) >> 1; if (c[m] / c[n] <= q) i = m; else j = m; } return lo + (hi - lo) * (i + (q * c[n] - c[i]) / (c[i + 1] - c[i])) / n; };
};
export const bodyPx = (m) => 1.1 + 2.1 * Math.cbrt(m);   // (a protoplanet's dot, by its mass in Earth masses)

// What falls in from the cloud: n of it, k as bright. In the first two stages it is the same gas, on its way from the one into the other
// (how far it has come is handed on): there is only less of it in the second
const FALLS = { Rc: 30, far: 640, T: 9 };
function falling(pic, t, n, k) {
  const { Rc, far, T } = FALLS, on = pic.left.fall = (pic.came.fall || 0) + t;
  // (whole ways, faint; what runs along others)
  const ways = pic.memo('ways', () => Array.from({ length: 34 }, (_, i) => { const c = [0.1, 0.24, 0.38, 0.52][i % 4], th = Math.acos(i & 4 ? c : -c), ph = 2.39996 * i; return { ph, at: Array.from({ length: 26 }, (_, j) => F.infall(th, ph, far * Math.pow(1 - j / 25, 2.6), Rc)).reverse() }; }));
  // (fainter before the cavity and behind it: there they seemed to fall within it)
  const aside = (ph) => 0.2 + 0.8 * ss(0.35, 0.85, Math.abs(Math.sin(ph - pic.az)));
  for (const w of ways) pic.rise(w.at, 9, 'gas', 0.34 * k * aside(w.ph), 1);   // (gone before they reach the bright disk)
  for (let i = 0; i < n; i++) {
    const go = rnd(i, 1, 18) + on / T, turn = Math.floor(go), u = go - turn, c = 0.05 + 0.47 * rnd(i, turn, 19), th = Math.acos(i & 1 ? c : -c), ph = TAU * rnd(i, turn, 20), left = far * Math.pow(1 - u, 1.35), end = k * ss(0, 0.18, u) * (1 - ss(0.985, 1, u)) * aside(ph);
    const at = (l) => F.infall(th, ph, l, Rc), P = at(left), v = 5 + 0.022 * left, ink = 'gas';
    pic.tail([P, at(left + 0.5 * v), at(left + v), at(left + 1.7 * v)], ink, 0.6 * end, 1.1, true);
    pic.dot(P, 0.7 + 0.8 * rnd(i, 4, 18), ink, 0.95 * end);
  }
}

// What each stage draws at t: at(P) a place (au) to the screen. They fill `pic`: dots [x, y, r] by colour and opacity (dot), lines
// (line), glows and words
const DRAW = {
  // a disk just born: its dust turning with the gas, and the last of the cloud still coming down on its outer part, thinner than at the stage
  // before. No planet and no orbit in it yet
  matter(pic, t, o) {
    const from = pic.memo('from', () => spread(0.5, MODEL.R_OUT, F.solid));
    for (let i = 0; i < 420; i++) { const R = from(rnd(i, 1, 1)); pic.dot(pic.round(R, TAU * rnd(i, 2, 1) + turnRate(R, 10, 26) * t, (rnd(i, 3, 1) - 0.5) * Hof(R)), 0.45 + 0.6 * rnd(i, 5, 1) ** 2, 'dust', 0.1 + 0.24 * rnd(i, 4, 1)); }
    falling(pic, t, 170, 0.42);
    // (a place in it, for the magnifier and the graph: any would do; on the magnifier's side of the star)
    pic.spot = pic.round(14, pic.az + (o.left ? -1.9 : 1.25)); pic.tell = { r: 14 };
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
    pic.spot = [o.across[0] * 3, o.across[1] * 3, 0];   // (one of the graph's three)
    for (const [text, R, z] of [[o.words.gas, 9, 1.9 * Hof(9)], [o.words.laid, 1.55, -0.62]]) pic.middle([o.across[0] * R, o.across[1] * R, z], text);   // (dust that has sunk: where it has at every time but the first)
    // (the wind and its empty middle, over the disk on the cut's face: not what this stage is about. From far over it the face is hardly seen)
    const low = 1 - ss(0.95, 1.3, Math.abs(pic.tilt)); if (low > 0.01) pic.dusk = [[1.8, 0], [4, 0.5], [6.5, 0.84], [10, 0.96]].map(([z, a]) => [z, a * low]);
    // (the empty middle itself, above the star and below: through it the far half of the disk would show, an orange pillar when seen from higher
    // up. Its shape on the face: the model's, 0.8 au to either side from some 2 au up; from clear of the star, whose light lies under this)
    const wide = (z) => (z < 0.4 ? 0 : 0.8 * Math.sqrt(Math.min(1, z / 1.8))), up = [0.32, 0.45, 0.7, 1.05, 1.8, 4, 12];
    if (low > 0.01) for (const s of [-1, 1]) for (const [k, a] of [[1.16, 0.3], [1.06, 0.5], [0.96, 0.8]]) { const q = [...up.map((z) => [k * wide(z), z]), ...up.map((z) => [-k * wide(z), z]).reverse()].map(([x, z]) => pic.at([o.across[0] * x, o.across[1] * x, s * z])); if (q.every(Boolean)) pic.hollow.push({ q, a: a * low }); }
    for (const [i, b] of all.entries()) {
      const a = F.grown(years, b.R, 1e-4, 3), big = Math.log10(a / 1e-4) / 4.48, h = F.sunk(years, b.R, b.St, alpha, 3) * b.H;
      // (as they stick together they are fewer)
      const k = 1 - ss(0, 0.15, 0.62 * big - b.keep);
      if (!(k > 0)) continue;
      const wob = 0.22 * h * Math.sin(b.w * t + i), R = b.side * (b.R + 0.4 * wob);
      pic.dot([o.across[0] * R, o.across[1] * R, h * b.g + wob], (0.42 + 0.34 * big) * (0.75 + 0.5 * rnd(i, 6, 2)), b.ice ? 'ice' : 'rock', k * fade * (0.4 + 0.45 * big) * (1 - ss(10.5, 13, b.R)));
    }
    pic.glow([0, 0, 0], 13, 1, 'star'); pic.glow([0, 0, 0], 4.5, 1, 'star');   // (the star itself: far less than a pixel across here)
  },
  // pebbles on their way in: ice and rock outside the snow line; there the ice goes, half of what they are, and rock goes on. The line
  // itself comes nearer to the star as the disk ages (F.snowAt), over where the Earth and Mars go round
  // today (their orbits alone: neither was there yet)
  snow(pic, t, o) {
    const T = 30, { years, fade } = clockOf('snow', t), s = F.snowAt(years), way = pic.memo('way', () => wayIn(4.2, 0.3, T, (R) => 1 / (F.gas(R) * R), (R) => turnRate(R, 1.6, 9)));
    let lo = 0, hi = 1; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (way(m)[0] > s) lo = m; else hi = m; }
    const cross = lo;
    for (const [id, a] of [['earth', 1], ['mars', F.SOLAR.mars[0]]]) { pic.ring(a, 'orbit', 0.6, 1, [2, 5]); pic.beside(a, id === 'earth' ? 2.2 : 1.2, o.words.nowOrbit(o.names[id])); }
    pic.ring(s, 'snow', 0.95 * fade, 2, [9, 6]); pic.beside(s, -1.25, o.words.line, 'plain');
    pic.spot = pic.round(s, o.left ? 2.6 : -0.35);   // (on the magnifier's side of the star)
    if (s * pic.scale > 84) pic.middle(pic.round(0.7 * s, pic.az), o.words.rocky, 'plain'); pic.middle(pic.round(1.85 * s, pic.az + 0.4), o.words.icy, 'plain');
    for (let i = 0; i < 620; i++) {
      const go = rnd(i, 1, 3) + t / T, turn = Math.floor(go), u = go - turn, [R, ph] = way(u), a0 = TAU * rnd(i, turn, 4), end = ss(0, 0.03, u) * (1 - ss(0.96, 1, u)), z = 0.1 * Hof(R) * (2 * rnd(i, 2, 3) - 1);
      const P = pic.round(R, a0 + ph, z), A = pic.round(R, a0 + ph - 0.16 * turnRate(R, 1.6, 9), z), size = 0.75 + 1.35 * rnd(i, 3, 3) ** 2;
      if (u < cross) { pic.grain(P, A, size + 0.2, 'ice', (0.55 + 0.45 * rnd(i, 4, 3)) * end); continue; }
      if (i & 1) pic.grain(P, A, 0.8 * size, 'rock', 0.95 * end);
      const e = (u - cross) * T;   // (s since it crossed: the vapour)
      if (e < 1.8) pic.glow(pic.round(R, a0 + ph, z), 3 + 9 * Math.sqrt(e / 1.8), 0.5 * ss(0, 0.15, e) * (1 - e / 1.8) ** 1.5 * end, 'ice');
    }
  },
  // three sizes at once: dust that goes with the gas, metre-sized bodies that fall in, planetesimals the gas does not hold up
  drift(pic, t, o) {
    const { s } = clockOf('drift', t), { run } = TIMES.drift, spin = (R) => turnRate(R, 8, 9), pace = (R) => Math.max(F.fall(F.stokes(F.BOULDER, R, F.ROCK), R), 0.5);
    // (one rock is followed all the way in from 12 au, inside of the card and the magnifier, during the stage's run; when it is lost in the
    // star, its way is shown again. The others fall as fast)
    const out = pic.memo('out', () => { const way = wayIn(20, 0.4, 1, pace, () => 0); let lo = 0, hi = 1; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (way(m)[0] > 12) lo = m; else hi = m; } return lo; }), T = run / (1 - out), way = pic.memo('way', () => wayIn(20, 0.4, T, pace, spin));
    const one = (u, a0, size, on, r) => { const tail = []; for (let j = 0; j <= 16; j++) { const v = u - (0.0385 + 0.0385 * size) / T * j; if (v < 0) break; const [R, ph] = way(v); tail.push(pic.round(R, a0 + ph)); } pic.tail(tail, 'rock', (0.25 + 0.6 * size) * on, 1.1 + 1.3 * size); pic.body(tail[0], r, 'rock', on); return tail[0]; };
    if (s < run) { const P = one(out + (1 - out) * s / run, 2.1 - way(out)[1], 1, ss(0, 0.6, s) * (1 - ss(run - 0.5, run, s)), pic.dust ? 2.6 : 4.4); if (s > 0.15 && s < run - 0.2) { pic.spot = P; pic.word(P, o.words.metre, 11); } }
    const from = pic.memo('from', () => spread(1, 20));
    if (pic.dust) {
      // (many rocks on their way in, each with the way it came; those of 10 km, which stay, as sharp points)
      for (let i = 0; i < 130; i++) { const go = (i + 0.9 * rnd(i, 1, 6)) / 130 + t / T, turn = Math.floor(go), u = go - turn, size = 0.3 + 0.55 * rnd(i, 3, 6) ** 2.5; one(u, TAU * rnd(i, turn, 7), size, ss(0, 0.05, u) * (1 - ss(0.97, 1, u)), 0.9 + 1.5 * size); }
      for (let i = 0; i < 70; i++) { const R = 1.5 + 22 * Math.pow((i + 0.5) / 70, 0.8), s = rnd(i, 4, 8) ** 3, P = pic.round(R, TAU * rnd(i, 1, 8) + spin(R) * t); pic.body(P, 1.1 + 1.6 * s, 'mercury', 0.75 + 0.25 * s); if (i === 43) pic.word(P, o.words.large, 7); }
      return;
    }
    for (let i = 0; i < 330; i++) { const R = from(rnd(i, 1, 5)); pic.dot(pic.round(R, TAU * rnd(i, 2, 5) + spin(R) * t), 0.5 + 0.6 * rnd(i, 3, 5) ** 2, 'dust', 0.35 + 0.35 * rnd(i, 4, 5)); }
    for (let i = 0; i < 24; i++) { const go = (i + 0.5 * rnd(i, 1, 6)) / 24 + t / T, turn = Math.floor(go), u = go - turn; one(u, TAU * rnd(i, turn, 7), 0.6, ss(0, 0.05, u) * (1 - ss(0.97, 1, u)), 3.4); }
    for (let i = 0; i < 22; i++) { const R = 2 + 17 * (i + 0.5) / 22; pic.body(pic.round(R, TAU * rnd(i, 1, 8) + spin(R) * t), 5.2, 'mercury'); }
  },
  // pebbles outside the snow line gather into filaments, these into clumps, and the clumps fall together under their own gravity. The
  // filaments are many, narrow and unevenly spaced, as in simulations of the streaming instability (there some 0.2 of the gas's scale
  // height apart, Yang & Johansen 2014: far closer than can be drawn); each makes a few planetesimals, many small ones and few large (as
  // many of the mass M as M^-1.6, Simon et al. 2017: more than r across, as r^-1.8), and some of the pebbles are left over (0.38 of
  // them, chosen for the eye). None is an even ring: each is dense here and thin there, in pieces that lie a little across the orbit,
  // as wide as chance has it
  clump(pic, t, o) {
    const { s, fade } = clockOf('clump', t), spin = (R) => turnRate(R, 1.6 * o.snow, 14), lo = 1.06 * o.snow, hi = 2.5 * o.snow;
    pic.ring(o.snow, 'snow', 0.8, 2, [9, 6]); pic.beside(o.snow, -1.25, o.words.line, 'plain');
    // (each filament: its radius, how far its pebbles come from, when it gathers (late), its planetesimals: where, how large (px), when)
    const rows = pic.memo('rows', () => {
      const n = 11, R = Array.from({ length: n }, (_, j) => lo * Math.pow(hi / lo, (j + 0.5 + 0.75 * (rnd(j, 1, 42) - 0.5)) / n));
      return R.map((r, j) => {
        const late = j === HERO[0] ? 0.2 : 1.1 * rnd(j, 2, 42), many = 3 + Math.floor(3 * rnd(j, 3, 42));
        const at = Array.from({ length: many }, (_, k) => { const top = j === HERO[0] && k === HERO[1]; return { w: TAU * (k + 0.75 * rnd(k, j, 43)) / many, r: top ? 5.6 : Math.min(4.6, 1.5 * Math.pow(rnd(k, j, 44), -1 / 1.8)), born: 8.4 + late + (top ? 0 : 0.7 * rnd(k, j, 45)) }; });
        // (two and five dense parts to the turn; the one that the magnifier follows is where both of them fall)
        const w = at[HERO[1]].w, heaps = j === HERO[0] ? [Math.PI - 2 * w, Math.PI - 5 * w] : [9 * r, 18 * r];
        return { R: r, to: j < n - 1 ? Math.sqrt(r * R[j + 1]) : hi, late, wide: j === HERO[0] ? 0.009 : 0.006 + 0.012 * rnd(j, 5, 42), at, heaps };
      });
    });
    pic.tell = { u: ss(6.4, 9.2, s) };   // (how far the one in the magnifier has come from pebbles to a planetesimal)
    const hero = rows[HERO[0]], hw = hero.at[HERO[1]].w; pic.spot = pic.round(hero.R * (1 + 0.011 * Math.sin(2 * hw + 20.7 * hero.R) + 0.006 * Math.sin(5 * hw + 9 * hero.R)), hw + spin(hero.R) * s);
    // (how long the orbits' own rates go on pulling the pebbles apart: till a filament holds them)
    const sheared = (x) => { let q = 0; for (let i = 0; i < 40; i++) q += (1 - ss(2.6, 6.6, x * (i + 0.5) / 40)) * x / 40; return q; }, S = sheared(s), S1 = pic.memo('S1', () => sheared(20));
    const all = pic.memo('pebbles', () => Array.from({ length: 1500 }, (_, i) => {
      const R0 = Math.sqrt(lo * lo + (hi * hi - lo * lo) * rnd(i, 1, 9)), f = rows.find((q) => R0 <= q.to) || rows.at(-1), dw = spin(R0) - spin(f.R), w = TAU * rnd(i, 2, 9);
      const b = f.at.reduce((x, y) => (Math.abs(wrap(w - y.w)) < Math.abs(wrap(w - x.w)) ? y : x));
      return { R0, f, b, dw, off: wrap(w - b.w), side: rnd(i, 3, 9) + rnd(i, 6, 9) - 1, left: rnd(i, 7, 9) < 0.38, r: 0.55 + 1.05 * rnd(i, 4, 9) ** 2, a: 0.5 + 0.45 * rnd(i, 5, 9) };
    }));
    for (const p of all) {
      const { f, b } = p, thin = ss(2.2 + f.late, 6.2 + f.late, s), in1 = ss(6 + f.late, 8.9 + f.late, s) * (p.left ? 0.3 : 0.98), gone = p.left ? 0.45 * ss(8.6, 11, s) : ss(b.born - 0.1, b.born + 1, s);
      if (gone >= 1) continue;
      // (its place along the filament: drawn toward the filament's own dense parts, two and five to the turn)
      const x = p.off - p.dw * (S1 - S), v = b.w + x, seed = 9 * f.R, heap = 0.36 * Math.sin(2 * v + f.heaps[0]) + 0.13 * Math.sin(5 * v + f.heaps[1]), off = (x + heap * thin) * (1 - in1), dense = 0.5 - 0.5 * Math.cos(2 * v + f.heaps[0]);
      const R = mix(p.R0, f.R * (1 + f.wide * p.side * (1.25 - 0.6 * dense) * (1 - 0.5 * in1) + 0.011 * Math.sin(2 * (b.w + off) + 2.3 * seed) + 0.006 * Math.sin(5 * (b.w + off) + seed)), thin), ph = b.w + off + spin(f.R) * s;
      pic.grain(pic.round(R, ph), pic.round(R, ph - 0.1 * spin(R)), p.r, 'ice', p.a * fade * (1 - gone));
    }
    for (const f of rows) for (const b of f.at) {
      const e = s - b.born, w = b.w + spin(f.R) * s, r = f.R * (1 + 0.011 * Math.sin(2 * b.w + 20.7 * f.R) + 0.006 * Math.sin(5 * b.w + 9 * f.R)), P = pic.round(r, w);
      if (e < 0) continue;
      pic.glow(P, 4 + 4 * b.r * ss(0, 1.2, e), 0.6 * (1 - ss(0.2, 1.6, e)) * fade);
      if (b.r > 3) pic.wake(f.R, w, 0.3 * ss(0, 2, e), 'ice', 0.6 * fade, 1.3);
      pic.body(P, b.r * ss(0, 0.8, e), 'rock', fade);
    }
  },
  // planetesimals eaten by the largest among them, the inner ones first, until each has emptied its reach
  oligarch(pic, t) {
    const { years, fade } = clockOf('oligarch', t), spin = (R) => turnRate(R, 4, 16), big = pic.memo('big', () => F.embryos(0.5, 24)), next = pic.memo('next', () => big.reduce((p, q) => (Math.abs(q.a - 5.2) < Math.abs(p.a - 5.2) ? q : p)));   // (next: the one that the next stage goes on with)
    const small = pic.memo('small', () => { const from = spread(0.45, 22, F.solid); return Array.from({ length: 850 }, (_, i) => { const R = from(rnd(i, 1, 11)); let k = 0; big.forEach((b, j) => { if (Math.abs(Math.log(b.a / R)) < Math.abs(Math.log(big[k].a / R))) k = j; }); return { R, k, ph: TAU * rnd(i, 2, 11), q: rnd(i, 3, 11), s: rnd(i, 4, 11) }; }); });
    const full = big.map((b) => { const m = F.embryo(years, b.a); return { m, f: m / F.isolation(b.a) }; });
    for (const b of small) { const a = 1 - ss(0, 0.2, full[b.k].f * 1.15 - b.q); if (a > 0) pic.grain(pic.round(b.R, b.ph + spin(b.R) * t), pic.round(b.R, b.ph + spin(b.R) * (t - 0.2)), 0.55 + 1.1 * b.s ** 4, F.icy(b.R) > 0.5 ? 'ice' : 'stone', (0.5 + 0.4 * b.s) * a * fade); }
    big.forEach((b, i) => {
      const { m, f } = full[i], ph = TAU * rnd(i, 357, 13) + spin(b.a) * t, P = pic.round(b.a, ph); if (b === next) pic.hand('jupiter', P);
      // (the one in the magnifier: its place is marked from the beginning, while it is still too small to be seen in the disk)
      const seen = b.a > 2.6 && !pic.spot; if (seen) { pic.spot = P; pic.tell = { r: b.a }; }
      if (m < 1e-3) return;
      // (where each begins: chosen, of 400 ways, so that no more than two at a time come side by side; at even angles nine did, in a row)
      const on = ss(1e-3, 0.02, m) * fade;
      pic.ring(b.a, 'orbit', 0.3 * ss(0.05, 0.6, f) * fade, 0.8);
      pic.wake(b.a, ph, 0.45, 'body', 0.6 * on, 1.3);
      // (in the dust layer points of light, the larger the heavier, but for the one in the magnifier: small balls with their night side to the
      // eye lay dark on the bright disk near the star)
      const r = 1.6 * bodyPx(m);
      if (pic.dust && !seen) { const q = pic.at(P); if (q) { pic.shine(q, 0.62 * r, [1, 0.93, 0.8], on, 2.6); pic.shine(q, 2.4 * r, [1, 0.72, 0.42], on, 0.16); } } else pic.body(P, r, 'body', on, 0.5 * (1 - ss(0.9, 1, f)));
    });
  },
  // gas onto a planet, the more the heavier it is
  gas(pic, t, o) {
    const p = o.planet;
    if (!p) return;
    const P = planetPosOf(p, o.clock), rh = hillOf(p), k = 0.4 + 0.6 * ss(0.03, 0.12, p.m), core = 1 - ss(0.1, 0.4, p.m);
    // (its orbit, and its core till the planet's own disk shines)
    pic.ring(p.a, 'orbit', 0.5, 1); pic.hand('jupiter', P);
    pic.spot = [P[0], P[1], 0];
    // (it grows with what it has taken, for the eye: a ball of 5 to 15 px)
    const r = 5 + 10 * ss(0.03, 1, Math.sqrt(p.m));
    pic.glow([P[0], P[1], 0], 26, 0.8 * core); pic.glow([P[0], P[1], 0], 90, 0.22 * k);
    pic.body([P[0], P[1], 0], r, 'body', core > 0 ? 1 : 0); pic.body([P[0], P[1], 0], r, 'young', 1 - core);
    // (the disk about it, the brighter the more gas comes)
    const q = pic.at([P[0], P[1], 0]); if (q) pic.belt(q, r + 2, Math.max(r + 8, 0.4 * rh * pic.scale), Math.sin(pic.tilt), '255,214,170', '214,160,124', 0.75 * ss(0.05, 0.25, p.m));
    // (streams of it: down from high over the disk's plane and under it onto the planet's own disk, then round with that and in. Near the
    // plane the gas mostly passes by, or leaves: Tanigawa et al. 2012, sect. 3)
    for (let i = 0; i < 150; i++) {
      const T = 3.2 + 1.6 * rnd(i, 1, 12), go = rnd(i, 2, 12) + t / T, turn = Math.floor(go), u = go - turn, a0 = TAU * rnd(i, turn, 13), lift = (0.6 + 0.6 * rnd(i, turn, 14)) * rh * (i & 1 ? 1 : -1);
      const at = (v) => { const x = Math.max(v, 0), s = rh * (0.08 + 1.1 * Math.pow(1 - x, 1.7)), w = a0 + 0.8 * x + 4.4 * x ** 3, h = lift * (1 - ss(-0.25, 0.7, x)); return [P[0] + s * Math.cos(w), P[1] + s * Math.sin(w), h]; };
      pic.tail(Array.from({ length: 13 }, (_, j) => at(u - Math.min(0.026, u / 12) * j)), 'gas', 0.7 * k * ss(0, 0.3, u) * (1 - ss(0.86, 1, u)), 1.1, true);
    }
  },
  // the orbit it had, the one it has, and which way it goes
  migrate(pic, t, o) {
    const p = o.planet;
    if (!p) return;
    const [x, y] = planetPosOf(p, o.clock), turned = Math.atan2(y, x);
    pic.spot = [x, y, 0]; pic.hand('jupiter', pic.spot);
    pic.ring(o.from, 'orbit', 0.75, 1.2, [6, 6]); pic.beside(o.from, 0.35, o.words.first); if (p.a > 2.6 * o.snow) pic.beside(o.snow, 0.5, o.words.line, 'plain');
    pic.ring(p.a, 'body', 0.4, 1.1);
    // (the way it came: round and round, and in, fading: its last turns from where it was, far fewer than they are)
    const turns = 2.6 * ss(0, 0.6, Math.log(o.from / p.a)), way = Math.log(o.from / p.a);
    if (turns > 0.02) pic.tail(Array.from({ length: 150 }, (_, i) => { const f = i / 149; return pic.round(p.a * Math.exp(way * Math.pow(f, 1.3)), turned - TAU * turns * f); }), 'body', 0.95, 2.2); else pic.wake(p.a, turned, 1.1, 'body', 0.9, 2);
    pic.body([x, y, 0], 9, 'jupiter', 1, 0.4);
  },
  // the gas gone: orbits that cross, bodies that meet
  impact(pic, t) {
    const { s, u, fade } = clockOf('impact', t), run = TIMES.impact.run, spin = (a) => turnRate(a, 1, 5.5), all = pic.memo('all', () => F.impacts({ turn: (a) => spin(a) * run })), line = pic.memo('line', () => new Set(heirs(all)));
    // (the four that are left, from the star out, stand where the next stage has Mercury, Venus, the Earth and Mars)
    const names = pic.memo('names', () => new Map(all.filter((b) => b.into < 0).sort((p, q) => p.a - q.a).map((b, i) => [b, ['mercury', 'venus', 'earth', 'mars'][i]])));
    const place = (b, e, ph) => pic.round(b.a * (1 - e * Math.cos(ph - b.w)), ph);
    for (const b of all) {
      if ((b.into >= 0 && s >= b.t1 * run) || (b.t0 > 0 && s < b.t0 * run)) continue;
      const e = b.e * Math.pow(Math.min(1, Math.max(0, (u - b.t0) / (b.t1 - b.t0))), 1.2), id = names.get(b), own = b.ph + spin(b.a) * (s - b.t1 * run), ph = id && id !== 'earth' ? pic.stands(id, own) : own;
      // (the orbits of the two that meet next stand out, till they are one; the others are faint)
      const soon = b.into >= 0 ? ss(2.6, 0.6, b.t1 * run - s) : 0, lit = 0.16 + 0.16 * ss(0.1, 0.8, b.m) + 0.6 * soon;
      pic.loop((w) => place(b, e, w), soon > 0.02 ? 'rock' : 'orbit', lit * fade, 0.9);
      { const at = [], n = b.m > 0.3 ? 14 : 8; for (let j = 0; j <= n; j++) at.push(place(b, e, ph - 0.055 * j)); pic.tail(at, 'body', (b.m > 0.3 ? 0.75 : 0.45) * fade, b.m > 0.3 ? 1.7 : 1); }
      // (as this stage goes, to how far from the star the next one has it: by the time that one's is all there they are one)
      let P = place(b, e, ph); if (id && pic.stand[id] != null) { const k = mix(1, F.SOLAR[id][0] / Math.hypot(P[0], P[1]), ss(0, 1, 2 * (1 - pic.amp))); P = P.map((v) => k * v); }
      pic.body(P, 2.4 + 8.4 * Math.cbrt(b.m), b.m > 0.3 ? 'body' : 'mercury', fade);
      // (where two have met it glows, molten, as in the magnifier, and cools)
      const e0 = s - b.t0 * run; if (b.t0 > 0) pic.body(P, 2.4 + 8.4 * Math.cbrt(b.m), 'hot', ss(0, 0.2, e0) * Math.exp(-e0 / 2) * fade);
      if (id) pic.hand(id, P);
      if (line.has(b)) { pic.spot = P; pic.tell = { a: b.a }; pic.hand('earth', P); }
    }
    // (the flash where two met, and what flies off)
    for (let i = 0; i < all.length; i++) {
      const b = all[i];
      if (!(b.t0 > 0)) continue;
      const e = s - b.t0 * run;
      if (e < 0 || e > 1.3) continue;
      const ph = b.ph + spin(b.a) * (b.t0 - b.t1) * run, P = pic.round(b.a, ph + spin(b.a) * e);
      pic.glow(P, 10 + 46 * Math.cbrt(b.m) * ss(0, 0.5, e), (1 - ss(0.1, 1.3, e)) * fade);
      // (many small, a few larger, no two as fast: as even strokes round it they looked like the legs of an insect)
      for (let j = 0; j < 34; j++) { const w = TAU * rnd(i, j, 15), v = (0.03 + 0.2 * rnd(i, j, 16) ** 1.6) * Math.sqrt(b.a) * (1 - Math.exp(-1.6 * e)), at = (k) => [P[0] + k * v * Math.cos(w), P[1] + k * v * Math.sin(w), 0.6 * k * v * (2 * rnd(i, j, 17) - 1)]; pic.grain(at(1), at(0.8), 0.45 + 0.9 * rnd(i, j, 18) ** 3, 'ember', (0.5 + 0.5 * rnd(i, j, 19)) * (1 - ss(0.5, 1.5, e)) * fade); }
    }
  },

  // gas and dust that fall in from the cloud, each on its own parabola, and meet in the plane (F.infall)
  // (from outside the cavity that the wind keeps open: its wall is 30 degrees from the axis at the model's edge but the wider the nearer to
  // the star, 50 to 55 degrees over what is drawn here, so only what sets out within some 35 degrees of the plane falls beside it)
  birth(pic, t, o) {
    const { Rc, far, T } = FALLS, right = pic.az + Math.PI / 2;
    pic.middle([0, 0, 92], o.words.cavity); pic.middle(F.infall(1.02, right - 0.5, 330, Rc), o.words.falls);
    falling(pic, t, 420, 1);
    // (one of them followed, in the graph too: near the plane, where the gas has the spin that the graph's line is for)
    const u = (t / T) % 1, left = far * Math.pow(1 - u, 1.35), on = ss(0, 0.06, u) * (1 - ss(0.97, 1, u)), way = (l) => F.infall(Math.acos(0.16), right - 0.62, l, Rc), P = way(left);
    pic.tail(Array.from({ length: 12 }, (_, j) => way(left + 0.16 * j * (6 + 0.05 * left))), 'gas', on, 2, true); pic.dot(P, 2.4, 'gas', on); if (on > 0.3) pic.mark = P; pic.tell = { r: Math.hypot(...P) };
  },
  // the gas on its way out: off both faces of the disk, up and outward along lines that lean from the axis and turn with the disk where
  // they begin, ever less as they widen (it keeps the spin it has). Whole ways, faint, and gas that runs along them; less as less is left
  life(pic, t, o) {
    const { years, fade } = clockOf('life', t), left = (1 - 0.5 * ss(Math.log(F.T_DISK), Math.log(F.HOLE[0]), Math.log(years))) * fade, hole = F.holeAt(years);
    // (the giants, which stay as the gas goes: where they stand when the next stage begins)
    Object.keys(F.GIANTS).forEach((id, i) => {
      const p = o.planets?.[i], a = p ? p.a : F.giantAt(id, 1e5), own = pic.from0(id, [0.4, 2.6, 4.3, 5.75][i]) + turnRate(a, 12, 7) * t, [x, y] = p ? planetPosOf(p, o.clock) : pic.round(a, own), P = pic.round(a, pic.stands(id, Math.atan2(y, x) - pic.turn));
      pic.hand(id, P);
      pic.body(P, [6, 5.4, 4.2, 4.2][i], id, 1, 0.3); if (id === 'jupiter' || id === 'neptune') pic.word(P, o.names[id], 9);
    });
    if (!(left > 0.02) || hole > 26) return;
    // (x: how far along, 0 to 1. The angle it goes round by: the spin it left with times the time spent, both falling as 1 / R^2 and with
    // its speed; so nearly all of it close to the disk)
    const at = (R0, a0, up, x) => { const rise = R0 * (0.25 * x + 1.5 * x * x), R = R0 * (1 + 0.95 * x + 0.35 * x * x); return pic.round(R, a0 + 0.9 * (1 - (R0 / R) ** 2), up * (3 * Hof(R0) + rise)); };
    if (hole < 16) pic.middle([28 * Math.cos(pic.az + 1.2), 28 * Math.sin(pic.az + 1.2), 25], o.words.leaves);
    const ways = [[5, 6], [10, 8], [17, 9], [25, 10]], round = (R0) => turnRate(R0, 10, 40) * t;
    // (none from within the hole)
    for (const [k, [R0, n]] of ways.entries()) for (let i = 0; i < n; i++) for (const up of [1, -1]) {
      const a0 = TAU * (i + 0.37 * k) / n + round(R0), from = left * (1 - ss(0.75 * R0, 1.05 * R0, hole)); if (!(from > 0.02)) continue;
      pic.rise(Array.from({ length: 33 }, (_, j) => at(R0, a0, up, Math.pow(j / 32, 1.8))), 6, 'gas', 0.42 * from, 1.1);   // (most of its points near the foot, where it turns most)
      for (let q = 0; q < 3; q++) {
        const go = rnd(8 * i + k, q, 24) + q / 3 + t / (3.4 + 0.12 * R0), u = go % 1, v = Math.pow(u, 1.25);
        pic.tail([0, 1, 2, 3, 4].map((j) => at(R0, a0, up, Math.max(0, v - 0.022 * j * (0.4 + v)))), 'gas', 0.95 * from * ss(0, 0.08, u) * (1 - ss(0.7, 1, u)), 1.9, true);
        pic.dot(at(R0, a0, up, v), 1.1, 'gas', from * ss(0, 0.08, u) * (1 - ss(0.7, 1, u)));
      }
    }
  },
  // pebbles come in to the planet's outer gap edge, where the pressure is the highest, and stay; those inside have gone on to the star
  trap(pic, t, o) {
    // (without a planet, for the visitor has taken it away: where a Jupiter's would be; and so for a planet too light to have a pressure maximum, trap.s 0, whose
    // trap.R is its wall's end: the picture's planet is a Jupiter, and pebbles gathered where the pressure only falls)
    const p = o.planet, a = p ? p.a : 5.2, q = M.qOfM(1), Rt = p && p.trap && p.trap.s > 0 && p.trap.R > a ? p.trap.R : M.trapOf(M.gapDepth({ a, q, amp: 1 }), a, [], q).R, T = 26, spin = (R) => turnRate(R, 9, 11), kept = pic.memo('way', () => ({}));
    // (the way in ends where this planet's pressure peak is: worked out again when the planet is another or has moved)
    if (kept.to !== Rt) Object.assign(kept, { to: Rt, way: wayIn(3.7 * a, Rt, T * 0.6, (R) => Math.max(0.25, Math.min(1, (R - Rt) / 1.5 + 0.12)) * R, spin) });
    const { way } = kept;
    if (p) { const P = [...planetPosOf(p, o.clock).slice(0, 2), 0]; pic.body(P, 6.5, 'jupiter', 1, 0.3); pic.hand('jupiter', P); }
    for (let i = 0; i < 640; i++) {
      const go = rnd(i, 1, 26) + t / T, turn = Math.floor(go), u = go - turn, [R, ph] = way(u / 0.6), stay = Math.max(0, u - 0.6) * T, end = ss(0, 0.05, u) * (1 - ss(0.95, 1, u)), off = 0.05 * a * (rnd(i, 2, 26) + rnd(i, 3, 26) - 1) * ss(0.4, 0.6, u);
      const w = TAU * rnd(i, turn, 27) + ph + spin(Rt) * stay;
      pic.grain(pic.round(R + off, w), pic.round(R + off, w - 0.16 * spin(R)), 0.65 + 1.45 * rnd(i, 4, 26) ** 2, F.icy(R) > 0.5 ? 'ice' : 'rock', (0.55 + 0.45 * rnd(i, 5, 26)) * end);
    }
    // (where the ring of them is on the magnifier's side of the star)
    const side = pic.az + (o.left ? -TAU / 4 : TAU / 4); pic.beside(1.04 * Rt, side, o.words.peak); pic.spot = pic.round(Rt, side); pic.beside(o.snow, 0.5, o.words.line, 'plain');
  },
  // a protoplanet that eats the pebbles going by; once heavy enough it holds them off, and none come to the inner disk
  pebble(pic, t, o) {
    const { years, s, fade } = clockOf('pebble', t), a = 5.2, spin = (R) => turnRate(R, 5.2, 13), T = 15, way = pic.memo('way', () => wayIn(17, 0.5, T, (R) => Math.pow(R, 0.35), spin)), ph0 = pic.from0('jupiter', 0.9) + spin(a) * t, m = F.onPebbles(years, a);
    const at = pic.memo('at', () => { let lo = 0, hi = 1; for (let i = 0; i < 24; i++) { const x = (lo + hi) / 2; if (way(x)[0] > a) lo = x; else hi = x; } return lo; });
    // (when it holds them off, s of the stage's time)
    const stop = pic.memo('stop', () => pebblesStop(a)), since = s - stop, edge = 1.2 * a;
    const gate = pic.memo('edge', () => { let lo = 0, hi = 1; for (let j = 0; j < 24; j++) { const x = (lo + hi) / 2; if (way(x)[0] > edge) lo = x; else hi = x; } return lo; });
    const P = pic.round(a, ph0);
    for (let i = 0; i < 640; i++) {
      const go = rnd(i, 1, 28) + t / T, turn = Math.floor(go), u = go - turn, when = (u - at) * T, end = ss(0, 0.04, u) * (1 - ss(0.96, 1, u)) * fade;
      // (they come in from all round, as they are. Of those that cross its orbit, the ones that happen to pass near the planet are drawn to it
      // and caught: d, how far ahead of it one would cross. No stream is laid towards it: that looked contrived, a spiral that ended on it)
      const start = TAU * rnd(i, turn, 30), d = wrap(start + way(at)[1] - (ph0 - spin(a) * when)), eaten = Math.abs(d) < 0.16;
      let [R, ph] = way(u), ang = start + ph, k = 1;
      // (come to the edge since then: it stays there, and spreads a little about it. One that was within it already goes on as before)
      const over = (u - gate) * T;
      if (over > 0 && over < since) { R = edge * (1 + 0.035 * (rnd(i, 2, 28) + rnd(i, 3, 28) - 1) * ss(0, 1.5, over)); ang = start + way(gate)[1] + spin(edge) * over; }
      else if (eaten) { if (when > 0) continue; ang -= d * ss(-1.7, 0, when); k = 1 - ss(-0.25, 0, when) * 0.6; }
      pic.grain(pic.round(R, ang), pic.round(R, ang - 0.16 * spin(R)), 0.65 + 1.45 * rnd(i, 5, 28) ** 2, F.icy(R) > 0.5 ? 'ice' : 'rock', (0.55 + 0.45 * rnd(i, 6, 28)) * end * k);
    }
    pic.ring(a, 'orbit', 0.45 * fade, 1);
    pic.body(P, 1.75 * bodyPx(m), 'body', fade, 0.8 * (1 - ss(-0.5, 0.5, since)) + 0.25);
    pic.spot = P; pic.hand('jupiter', P);
  },
  // a heavy disk's own gravity: arms gather in the gas itself (stirOf, diskmap.js), and in them clumps, some of which hold together. Over
  // the picture: some of the gas on its way through the arms, slower where they are, and what the clumps become
  // (at the height of the surface that the starlight shows, where the arms are seen, LIFT scale heights up; seen from the side, where that
  // height shows for what it is, in the disk's middle plane: there they had hung in the air over the disk)
  unstable(pic, t) {
    const LIFT = 3.2 * Math.sign(pic.tilt) * overOf(pic.tilt);
    const c = TIMES.unstable, s = Math.max(0, t - c.wait), at = clumpsAt(s), from = pic.memo('from', () => spread(6, 33)), on = ss(1, 4, s);
    for (let i = 0; i < 420; i++) {
      const R0 = from(rnd(i, 1, 33)), w0 = TAU * rnd(i, 2, 33) + ARMS.rate(R0) * s, z = (LIFT + rnd(i, 3, 33) - 0.5) * Hof(R0);
      let P = pic.round(R0, w0, z), A = pic.round(R0, w0 - 0.2 * ARMS.rate(R0), z), near = 0;
      for (const k of at) if (k.on > 0) { const Q = pic.round(k.R, k.w, LIFT * Hof(k.R)), d = Math.hypot(P[0] - Q[0], P[1] - Q[1]); if (d < 4.2) { const f = k.on * (1 - ss(1.4, 4.2, d)); near = Math.max(near, f); const go = (V) => V.map((v, n) => mix(v, Q[n] || 0, 0.85 * f)); P = go(P); A = go(A); } }
      pic.grain(P, A, 0.5 + 0.5 * rnd(i, 4, 33), 'gas', on * (0.12 + 0.3 * Math.min(1, armsAt(R0, w0, Math.min(s, c.run)) / 1.7) + 0.35 * near) * (1 - 0.7 * ss(9, c.run, s)));
    }
    at.forEach((k, j) => { const P = pic.round(k.R, k.w, LIFT * Hof(k.R)), own = ss(k.born + 1.8, k.born + 4.4, s) * (j === 2 ? k.on : 1); pic.pool(P, 2.9, RGB.glow, 0.5 * k.on); pic.band(Array.from({ length: 33 }, (_, n) => { const d = 0.017 * (n - 16); return pic.round(k.R * Math.exp(-d / ARMS.wind), k.w + d, LIFT * Hof(k.R)); }), 5, LIT.star, 0.55 * k.on * (1 - 0.6 * own)); pic.glow(P, 9, 1.6 * k.on, 'star'); pic.tail(Array.from({ length: 13 }, (_, n) => pic.round(k.R, k.w - 0.025 * own * n, LIFT * Hof(k.R))), 'body', 0.6 * own, 1.4); pic.body(P, 7 * own, 'warm', own); if (j === 1) { pic.near = P; if (s > k.born) { pic.spot = P; pic.tell = { r: k.R / SHRUNK }; } } });
  },
  // the Earth to be, and the last that crosses its way
  moon(pic, t, o) {
    const s = t % (TIMES.moon.run + TIMES.moon.hold), fade = ss(0, 0.5, s) * (1 - ss(TIMES.moon.run, TIMES.moon.run + 0.7, s)), w = turnRate(1, 1, 9), ph0 = pic.from0('earth', 0.95), hit = ph0 + w * MOON.hit, e = s - MOON.hit, ph = ph0 + w * s, P = pic.round(1, ph);
    for (const [id, i] of [['mercury', 0], ['venus', 1], ['mars', 2]]) { const a = F.SOLAR[id][0], Q = pic.round(a, pic.stands(id, pic.from0(id, 2 + 2.1 * i) + turnRate(a, 1, 9) * t)); pic.ring(a, 'orbit', 0.36, 0.9); pic.body(Q, [3, 5.8, 4.2][i], id); pic.hand(id, Q); }
    pic.ring(1, 'orbit', 0.6 * fade, 1.1);
    if (e < 0) {
      // (its orbit's nearest place to the star is on the Earth's: there it goes faster than the Earth, by e / 2, and comes from behind)
      const b = (x) => 1.12 * (1 - 0.107 * Math.cos(x - hit)), q = hit + 1.05 * w * e;
      pic.loop((x) => pic.round(b(x), x), 'rock', 0.55 * fade, 1, [5, 5]); pic.body(pic.round(b(q), q), 5, 'mars', fade);
    } else {
      pic.glow(pic.round(1, ph), 16 + 60 * ss(0, 0.6, e), (1 - ss(0.1, 1.6, e)) * fade);
      const q = pic.at(P), a = 2 + 0.95 * e * 0.6, cool = Math.exp(-e / 4), moon = () => pic.bodyAt([q[0] + 24 * Math.cos(a), q[1] - 10 * Math.sin(a)], 2.7 * Math.cbrt(F.moonAt(MOON.years(t))), 'mercury', fade, 0, P);
      if (q) {   // (the Moon before it or behind it; at 3.4 of its radii, outside the debris and the distance within which the Earth would tear it apart, 2.9)
        if (Math.sin(a) >= 0) moon();
        // (molten all over, and dimmer; the hundred years shown are far too few for a crust, let alone for the Earth that we know: Zahnle et
        // al. 2007 have clouds of rock for a thousand years, and a sea of magma for a few million)
        pic.body(P, 7, 'body', fade); pic.body(P, 7, 'hot', (0.55 + 0.45 * Math.exp(-((e / 5) ** 2))) * fade);
        if (Math.sin(a) < 0) moon();
        pic.belt(q, 8.6, 17, 0.42, [180 + 75 * cool, 140 + 40 * cool, 112].map(Math.round).join(), [150 + 70 * cool, 104 + 10 * cool, 84 - 20 * cool].map(Math.round).join(), 0.9 * fade * ss(0, 0.8, e) * (1 - ss(6.5, 11.5, e)));
      }
    }
    if (e < 0) pic.body(P, 7, 'body', fade);
    pic.word(P, o.names.earth, 12);
    pic.spot = P; pic.hand('earth', P);
  },
  // the giant planets and the small icy bodies outside them: these are thrown about, and the planets' orbits widen (Jupiter's shrinks)
  scatter(pic, t, o) {
    const { years, fade, s, turn } = clockOf('scatter', t), run = TIMES.scatter.run;
    const spin = (R) => turnRate(R, 12, 7), loop = run + TIMES.scatter.hold, own = (id) => pic.from0(id, [0.4, 2.6, 4.3, 5.75][Object.keys(F.GIANTS).indexOf(id)]);
    // (how far round each planet has gone by s: its rate added up as its orbit widens, and on from turn to turn. The rate times the time, as until build 36, took
    // Uranus and Neptune backward from the second turn on)
    const ways = pic.memo('ways', () => Object.fromEntries(Object.keys(F.GIANTS).map((id) => { const n = Math.round(20 * loop), at = [0]; for (let k = 0; k < n; k++) at.push(at[k] + spin(F.giantAt(id, clockOf('scatter', (k + 0.5) * loop / n).years)) * loop / n); return [id, at]; })));
    const gone = (id, s) => { const at = ways[id], x = Math.min(1, Math.max(0, s / loop)) * (at.length - 1), i = Math.min(at.length - 2, Math.floor(x)); return at[i] + (at[i + 1] - at[i]) * (x - i); };
    const all = pic.memo('icy', () => Array.from({ length: 760 }, (_, i) => {
      const R = Math.sqrt(20.5 ** 2 + (30.5 ** 2 - 20.5 ** 2) * rnd(i, 1, 34)), cold = i % 9 === 0;
      // (thrown when Neptune's reach comes to it)
      let lo = 0, hi = run; for (let k = 0; k < 24; k++) { const x = (lo + hi) / 2; if (F.giantAt('neptune', clockOf('scatter', x).years) + 1.4 < R - 1.2 * rnd(i, 2, 34)) lo = x; else hi = x; }
      // (then on a long ellipse: most inward, to the next planets' reach, so farthest from the star where they were thrown; the others
      // outward, nearest to it there. Neptune moves out for the first)
      // (of those thrown outward some stay beyond Neptune, as its reach moves on and their orbits grow rounder: the Kuiper belt's hot
      // population, Nesvorny 2018. More of them than there were, for the eye: one in a thousand did)
      const inn = rnd(i, 7, 34) < 0.68, kept = !cold && !inn && rnd(i, 12, 34) < 0.3, to = inn ? mix(8, 0.72 * R, rnd(i, 6, 34)) : kept ? 2 * (39.5 + 8 * rnd(i, 6, 34)) - R : R * (1.5 + 1.6 * rnd(i, 6, 34));
      // (near: one in four is flung on its new orbit at once, by Neptune as it goes by, within some hill radii of it; the orbits of the others, for each of which such
      // meetings are left out, are drawn out little by little)
      const near = !cold && i % 4 === 1, when = hi + 0.9 * rnd(i, 4, 34);
      // (went: how far round its orbit's mean anomaly has gone by each twelfth of a second, while that orbit is drawn out)
      const a = (R + to) / 2, went = [0]; if (!near && !cold) for (let k = 0; k < 53; k++) went.push(went[k] + spin(mix(R, a, ss(-0.4, 4.4, (k + 0.5) / 12))) / 12);
      return { near, went, R: cold ? 39 + 8 * rnd(i, 3, 34) : R, when: cold ? 1e9 : when, ph: near ? own('neptune') + gone('neptune', when) - spin(R) * when + 0.12 * (rnd(i, 5, 34) - 0.5) : TAU * rnd(i, 5, 34), a, inn, kept, last: 4.5 + 4 * rnd(i, 10, 34), size: rnd(i, 9, 34), inc: 0.3 * (rnd(i, 8, 34) - 0.5), node: TAU * rnd(i, 11, 34) };
    }));
    // (the belt outside the planets, thinned as they throw its bodies out; what is left lies beyond Neptune)
    pic.haze(26, 9, '150,190,255', 0.17 * fade * (1 - ss(0.35, 0.85, s / run))); pic.haze(43, 9, '150,190,255', 0.1 * fade);
    const place = (b, s) => {
      const past = s - b.when; let R = b.R, th = b.ph + spin(b.R) * Math.min(s, b.when) + (b.near ? turn * gone('neptune', loop) : 0), tip = 0.25;
      if (past > 0) {   // (Kepler's equation, from the ellipse's far end or its near one)
        const full = b.near ? 1 : ss(-0.4, 4.4, past), a = mix(b.R, b.a, full), e = b.inn ? b.R / a - 1 : 1 - b.R / a, ec = b.kept ? mix(e, 0.06 + 0.12 * b.size, ss(1, 5, past)) : e, M0 = b.inn ? Math.PI : 0, k0 = Math.min(b.went.length - 1, Math.floor(12 * past)), m = M0 + b.went[k0] + spin(a) * (past - k0 / 12); let E = m; for (let k = 0; k < 6; k++) E -= (E - ec * Math.sin(E) - m) / (1 - ec * Math.cos(E));
        R = a * (1 - ec * Math.cos(E)); tip = mix(0.25, 1, ss(0, 1.5, past));
        const n = Math.round((E - M0) / TAU), x = E - TAU * n; th += 2 * Math.atan2(Math.sqrt(1 + ec) * Math.sin(x / 2), Math.sqrt(1 - ec) * Math.cos(x / 2)) + TAU * n - M0;
      }
      return pic.round(R, th, R * tip * b.inc * Math.sin(th - b.node));
    };
    // (each with a little of the way it came: it goes round, and is not one of the stars behind)
    for (const b of all) {
      const a = (0.45 + 0.45 * b.size) * (b.kept ? 1 : 1 - ss(b.last - 2, b.last, s - b.when)) * fade, r = 0.6 + 1.3 * b.size ** 3;
      if (s > b.when && s < b.when + b.last) { pic.tail(Array.from({ length: 9 }, (_, j) => place(b, s - 0.13 * j)), 'ice', (b.near ? 0.85 : 0.42) * a, 0.9 + 0.5 * r); pic.dot(place(b, s), r, 'ice', a); } else pic.grain(place(b, s), place(b, s - 0.24), r, 'ice', a);
    }
    pic.middle(pic.round(43, pic.az - 2.8), o.words.kuiper, 'ice');
    Object.keys(F.GIANTS).forEach((id, i) => {
      const a = F.giantAt(id, years), ph = pic.stands(id, own(id) + turn * gone(id, loop) + gone(id, s)), P = pic.round(a, ph), now = F.SOLAR[id][0];
      pic.ring(now, 'orbit', 0.32, 1, [3, 6]); if (id === 'neptune') pic.beside(now, pic.az + 2.8, o.words.today); pic.ring(a, 'body', 0.6 * fade, 1.2); pic.wake(a, ph, 0.5, 'body', 0.8 * fade, 1.7);
      pic.body(P, [10.5, 8, 7, 7][i], id, fade); pic.word(P, o.names[id], 13);
      if (id === 'neptune') pic.spot = P;
      pic.hand(id, P);
    });
  },
  // the asteroid belt within Jupiter's orbit, stony bodies more inside and dark ones outside, and a piece of one of them that is followed to the
  // Earth, where the magnifier cuts it open: a dark one of the outer belt, such as the meteorites with many white inclusions are pieces of
  ages(pic, t, o) {
    const { s, turn, fade } = clockOf('ages', t), spin = (R) => turnRate(R, 2.5, 12), J = F.SOLAR.jupiter[0], home0 = pic.from0('earth', 0.4), home = (at) => home0 + spin(1) * at;
    const all = pic.memo('belt', () => Array.from({ length: 820 }, (_, i) => {
      // (thinner where a body's period and Jupiter's are as small whole numbers)
      let a = 2.7; for (let k = 0; k < 20; k++) { a = 2.08 + 1.36 * rnd(i, k, 41); if (![[2.5, 0.05], [2.82, 0.035], [2.96, 0.03], [3.28, 0.06]].some(([g, w]) => Math.abs(a - g) < w)) break; }
      return { a, e: 0.05 * rnd(i, 30, 41), ph: TAU * rnd(i, 31, 41), w: TAU * rnd(i, 32, 41), z: 0.22 * (rnd(i, 33, 41) - 0.5), stony: rnd(i, 34, 41) > (a - 2.05) / 1.2, r: 0.6 + 1.25 * Math.pow(rnd(i, 35, 41), 4) };
    }));
    pic.haze(2.5, 0.75, '255,178,112', 0.2); pic.haze(3.1, 0.75, '140,170,214', 0.15);
    for (const id of ['earth', 'mars', 'jupiter']) { const a = F.SOLAR[id][0]; pic.ring(a, 'orbit', 0.45, 1); }
    for (const b of all) { const ph = b.ph + spin(b.a) * t, R = b.a * (1 - b.e * Math.cos(ph - b.w)); pic.dot(pic.round(R, ph, b.z * Math.sin(ph + b.w)), b.r, b.stony ? 'stone' : 'ore', 0.5 + 0.3 * b.r); }
    const mars = pic.stands('mars', pic.from0('mars', 2.4) + spin(F.SOLAR.mars[0]) * t), jup = pic.from0('jupiter', 5.1) + spin(J) * t;
    pic.body(pic.round(F.SOLAR.mars[0], mars), 4.4, 'mars'); pic.wake(J, jup, 0.4, 'body', 0.8, 1.7); pic.body(pic.round(J, jup), 11, 'jupiter'); pic.word(pic.round(J, jup), o.names.jupiter, 13);
    // (half an ellipse from where it was to where the Earth will be, `end`: its place at a share x of the way, by Kepler's equation)
    const fall = (a0, end) => { const a = (1 + a0) / 2, e = (a0 - 1) / (a0 + 1); return (x) => { let E = Math.PI * (1 + x); const m = E; for (let k = 0; k < 8; k++) E = m + e * Math.sin(E); return pic.round(a * (1 - e * Math.cos(E)), home(end) + 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(E / 2), Math.sqrt(1 - e) * Math.cos(E / 2)) - TAU); }; };
    // (others, faint: it is not the only one)
    for (let i = 0; i < 2; i++) { const T = 7.7, go = t / T + 0.3 + i / 2, n = Math.floor(go), u = go - n, way = fall(2.5, (n + 0.7 - i / 2) * T), on = ss(0, 0.1, u); pic.tail(Array.from({ length: 16 }, (_, j) => way(Math.max(0, u - 0.018 * j))), 'rock', 0.4 * on, 1.1); pic.body(way(u), 2.2, 'rock', 0.8 * on); }
    // (the one: off its parent, which goes on round the star, and down)
    const { off, hit } = PIECE, loop = TIMES.ages.run + TIMES.ages.hold, from = turn * loop, parent = (n, at) => pic.round(3.1, home(n * loop + hit) - Math.PI + spin(3.1) * (at - off)), earth = pic.round(1, home(t)), u = (s - off) / (hit - off), way = fall(3.1, from + hit);
    pic.body(parent(turn, s), 5.4, 'dark', fade, 0.4);
    if (s < PIECE.lies) { const v = Math.min(0.96, Math.max(0, u)), P = way(v), E = pic.round(1, home(from + off + v * (hit - off))); pic.aim = E.map((x, i) => x - P[i]); }   // (which way the Earth is from it, for the magnifier)
    if (u > 0 && u < 1) { pic.tail(Array.from({ length: 30 }, (_, j) => way(Math.max(0, u - 0.016 * j))), 'rock', ss(0, 0.06, u), 2.4); pic.body(way(u), 4, 'dark', 1, 0.7); pic.word(way(u), o.words.piece, 12); }
    pic.body(earth, 6.4, 'earth'); pic.word(earth, o.names.earth, 10); pic.hand('earth', earth); pic.hand('jupiter', pic.round(J, jup)); pic.hand('mars', pic.round(F.SOLAR.mars[0], mars));
    if (s > hit && s < hit + 1.2) pic.glow(earth, 9 + 26 * (s - hit), 0.9 * (1 - (s - hit) / 1.2));
    pic.beside(3.45, 0.2, o.words.belt);
    // (followed from its parent to the Earth, and there from then on; at the end back to the next one's parent)
    pic.spot = u <= 0 ? parent(turn, s) : u < 1 ? way(u) : along(earth, parent(turn + 1, s - loop), ss(loop - 1.3, loop, s));
  },
  // another star's planets beside our own, about one star and to one scale: the Earth, Venus and Mercury, whose orbits were there at the stages
  // before, and the six of Kepler-11, all within the orbit of Venus. How far from the star each is, is what this stage is about: it stands on two
  // measures from the star out, ours to the left and theirs to the right, which stay across the picture however it is turned
  worlds(pic, t, o) {
    pic.marks = [];   // (the six in the magnifier; the graph has five of them, the mass of g is not known: form.js KEPLER11)
    const K = F.KEPLER11, out = K.at(-1)[0], own = ['mercury', 'venus', 'earth'], there = (i) => ss(0, 0.8, t - WORLDS.from - WORLDS.each * i), all = there(K.length - 0.5), px = (r) => Math.max(3.6, 2.1 * r);
    own.forEach((id, i) => {
      const a = F.SOLAR[id][0], ph = pic.from0(id, 2.2 + 2.1 * (2 - i)) + turnRate(a, 0.2, 7) * t, P = pic.round(a, ph);
      pic.ring(a, 'gas', 0.85, 1.2); pic.wake(a, ph, 0.35, 'gas', 0.7, 1.5); pic.body(P, px(F.SOLAR_R[id]), id); if (id === 'earth') pic.hand('earth', P);
    });
    pic.measure(pic.az - TAU / 4, own.map((id, i) => [F.SOLAR[id][0], o.words.at(o.names[id], F.SOLAR[id][0]), i === 1 ? -1 : 1]), 'gas', 0.9);
    // (the zone that they fill)
    pic.pool([0, 0, 0], 1.06 * out, '255,150,72', 0.2 * all, [[0, 0], [0.13, 0], [0.19, 1], [0.9, 1], [0.96, 0.5], [1, 0]]);
    K.forEach(([a, r, name], i) => {
      const on = there(i), ph = 0.8 + 2.39996 * i + turnRate(a, 0.2, 7) * t, P = pic.round(a, ph); if (!(on > 0)) return;
      if (on > 0.5) pic.marks.push(P);
      pic.ring(a, 'rock', 0.75 * on, 1.1); pic.wake(a, ph, 0.8 * on, 'rock', 0.8 * on, 1.6); pic.body(P, px(r), ['venus', 'uranus', 'neptune', 'uranus', 'venus', 'neptune'][i], on);
      if (pic.scale * a > 44) pic.word(P, name, 12, 'rock');
    });
    if (all > 0) pic.measure(pic.az + TAU / 4, [...K.slice(0, -1).map(([a]) => [a, '', 1]), [out, o.words.kepler(K[0][0], out), 1]], 'rock', 0.95 * all);
  },
  // on the main screen of Learn (course.js): R au from the star, where the stage at the pointer looks, on the side of its picture (to, px)
  course(pic, t, { R, to }) {
    if (!pic.sun) return;
    const way = (q) => Math.atan2(q[1] - pic.sun[1], q[0] - pic.sun[0]), w = way(to), off = (a) => { const q = pic.at(pic.round(R, a)); return q ? Math.abs(wrap(way(q) - w)) : 9; };
    pic.loop((a) => pic.round(R, a), 'plain', 0.75, 1.1);
    pic.spot = pic.round(R, Array.from({ length: 120 }, (_, i) => TAU * i / 120).reduce((a, b) => (off(b) < off(a) ? b : a)));
  },
  // after the last stage (story.js close): the eye goes back from the one star, far beyond where the disk's own picture can take it, until that is
  // one of many, each with orbits or a disk of its own. Schematic: orbits so far off could not be seen, so none is drawn smaller than SEEN px
  end(pic, t) {
    const dir = (u, v) => { const z = 2 * u - 1, s = Math.sqrt(1 - z * z), a = TAU * v; return [s * Math.cos(a), s * Math.sin(a), z]; };
    const cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], unit = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
    const { eye: c, W, H } = pic, SEEN = 17, D = c.d * Math.exp(Math.log(300) * ss(0.8, 8.5, t)), dot = (P, v) => P[0] * v[0] + P[1] * v[1] + P[2] * v[2];
    const at = pic.at = (P) => { const z = dot(P, c.fwd) + D; return z > 0.02 * D ? [((dot(P, c.right) / (z * c.tanX)) + c.at[0] + 1) / 2 * W, (1 - c.at[1] - dot(P, c.up) / (z * c.tanY)) / 2 * H, z] : null; };
    const all = pic.memo('stars', () => [{ P: [0, 0, 0], u: [1, 0, 0], v: [0, 1, 0], rings: [0.39, 0.72, 1], size: 1, own: true, ph: 1 }, ...Array.from({ length: 300 }, (_, i) => {
      const n = dir(rnd(i, 1, 61), rnd(i, 2, 61)), u = unit(cross(n, Math.abs(n[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])), R = i < 130 ? 1.55e5 * Math.cbrt(0.012 + 0.988 * rnd(i, 3, 61)) : 4.2e5 * Math.cbrt(0.06 + 0.94 * rnd(i, 3, 61)), disk = i % 5 === 0;
      return { P: dir(rnd(i, 4, 61), rnd(i, 5, 61)).map((x) => R * x), u, v: cross(n, u), disk, rings: disk ? [0.16, 0.28, 0.4, 0.52, 0.64, 0.76, 0.88, 1] : Array.from({ length: 1 + Math.floor(4 * rnd(i, 6, 61)) }, (_, k, a = 0.34 + 0.2 * rnd(i, 7, 61)) => a * Math.pow(1.42, k)), size: 0.6 + 0.8 * rnd(i, 8, 61) ** 2, ph: TAU * rnd(i, 9, 61), tint: [[1, 0.7, 0.46], [1, 0.86, 0.68], [0.82, 0.9, 1]][Math.floor(3 * rnd(i, 10, 61))] };
    })]);
    for (const s of all) {
      const q = at(s.P), on = s.own ? 1 : ss(1.5, 6, t); if (!pic.seen(q)) continue;
      if (!pic.dust) { pic.dot(s.P, 1.7 * s.size, 'star', on); continue; }
      const near = Math.min(2, D / q[2]), R = s.own ? Math.hypot(H / (2 * c.tanY * D), SEEN) : SEEN * s.size * near, k = s.own ? mix(1, 0.32, ss(0, 5, t)) : 0.24 * s.size * near;
      pic.shine(q, 5 * k, LIT.star, on, 5); pic.shine(q, 17 * k, s.tint || [1, 0.8, 0.55], on, 0.4); if (s.own) pic.shine(q, 170 * k, [1, 0.72, 0.45], on * k, 0.055);
      if (!s.own && near < 0.55) continue;
      const x = [dot(s.u, c.right), -dot(s.u, c.up)], y = [dot(s.v, c.right), -dot(s.v, c.up)], to = (r, a) => [q[0] + r * (Math.cos(a) * x[0] + Math.sin(a) * y[0]), q[1] + r * (Math.cos(a) * x[1] + Math.sin(a) * y[1])];
      const a = on * ss(0.55, 0.8, near), flat = Math.max(0.16, Math.abs(x[0] * y[1] - x[1] * y[0]));   // (flat: a disk seen from the side is as bright as one seen from above, not brighter)
      s.rings.forEach((f, j) => {
        pic.orbit(Array.from({ length: 41 }, (_, i) => to(f * R, TAU * i / 40)), s.disk ? [1, 0.56, 0.26] : LIT.gas, s.disk ? [[0.95 * near * s.size, 0.34 * flat * Math.pow(1 - 0.86 * f, 1.3) * a]] : [[0.5, (s.own ? mix(0.42, 0.3, ss(0, 5, t)) : 0.3) * a]], false, 1);
        if (!s.disk) pic.shine(to(f * R, s.ph + 2.4 * j + 0.5 * t * Math.pow(f, -1.5)), 1.25, LIT.body, a, 2.2);
      });
    }
  },
  ...PROCESSES
};

// The stages in which the model's own light for a planet from afar (engine.js planetsNow) lies about the body drawn there; in the others the bodies
// are the stage's own and go round faster, and that light would stay behind, in the picture kept from before, as a second planet
export const LIGHTS = new Set(['gas', 'trap', 'migrate', 'course']);
// The piece of an asteroid that falls to the Earth, s of its stage: when it leaves its parent and when it is there; and when the magnifier has it
// lie on the ground, cut open, and near enough for what is in it (closeups.js ages)
export const PIECE = { off: 0.7, hit: 5.6, lies: 7.1, cut: 8.3, near: 9.4 };
// When the first of the planets of the other star comes in, and how long after each other they do (s)
export const WORLDS = { from: 1.4, each: 0.7 };

const NB = 6;   // (levels of opacity)
// how a glow falls off from its middle: evenly, with no edge to it
const FALL = [0, 0.14, 0.28, 0.42, 0.56, 0.7, 0.85, 1].map((x) => [x, Math.exp(-4.4 * x * x) * (1 - x * x)]);
// the stages in dark space: nothing bright under the lines there that they would have to be told from
const SPACE = new Set(['impact', 'moon', 'scatter', 'ages', 'worlds', 'end']);
// the inks as light in the dust layer, and the bodies that are points of light there
const LIT = Object.fromEntries(Object.entries(RGB).map(([k, v]) => [k, v.split(',').map((x) => +x / 255)]));
Object.assign(LIT, { field: [0.7, 0.83, 1], turn: [0.45, 0.95, 0.62], flow: [1, 0.7, 0.36], rock: [1, 0.6, 0.28], ice: [0.62, 0.82, 1], dust: [1, 0.85, 0.66], gas: [0.5, 0.68, 1] });
const GLINT = { rock: [1, 0.8, 0.58], mercury: [1, 0.96, 0.9], ice: [0.7, 0.87, 1] };
// what the dust layer shows under a stage: its motes (from lo to hi au, their turn once in P seconds at R0) and how much it dims the disk
// (sig: how much dust there is at R against the smooth disk, the model's own: gone in a planet's gap, heaped at its pressure peak)
// (over: how far the eye is over the disk's plane or under it, 0 seen from the side to 1 from above: tilt, rad)
const overOf = (tilt) => ss(0.08, 0.32, Math.abs(tilt));
const NONE = [0, 0, 0, 1], gapped = (o) => ({ tint: [1.4 * o.snow, 1.9 * o.snow], sig: (R) => Math.min(2.5, pebbleAll(R)), key: o.planet ? `${o.planet.a.toFixed(2)},${o.planet.m.toFixed(3)}` : '' });
// (veil: outside a radius, from-to au, the disk's own colours give way to the slate of icy dust: all of it in the star's orange, rock and
// ice were told apart nowhere. Where the disk's own shape tells, a gap and its walls, it is not covered but takes that colour: iceOf)
// (in the stages after the gas, the faint dust that bodies grinding on each other leave, as round the Sun and in debris disks: far less
// than is drawn, for the eye: without it the orbits were a diagram)
const SLATE = [0.056, 0.082, 0.126], icy = (s, a = 0.9) => ({ tint: [0.9 * s, 1.2 * s], veil: { rgb: SLATE, a, from: 0.92 * s, to: 1.45 * s } });
export const iceOf = (stage) => ({ trap: 0.9, gas: 0.9, migrate: 0.9 })[stage] || 0;
const BED = {
  birth: { n: 0, shade: [0, 0.1, 0.5, 0.5] },
  matter: { lo: 0.6, hi: 60, R0: 10, P: 26, flux: 0.13, shade: [0, 0.1, 0.5, 0.5] },   // (a smooth disk of gas, its dust fine in it: as bright as in the later stages the motes looked like the stars of a galaxy)
  life: { n: 0, shade: [0, 0.15, 0.5, 0.5] },
  settle: { n: 0, shade: [0.2, 0.42, 0.6, 0.5] },
  snow: (o, t) => ({ lo: 0.15, hi: 9, R0: 1.6, P: 9, flux: 0.5, shade: [0.1, 0.34, 0.88, 0.4], ...icy(F.snowAt(clockOf('snow', t).years)) }),
  drift: { lo: 0.6, hi: 50, R0: 8, P: 9, flux: 0.58, shade: [0.1, 0.32, 0.84, 0.4] },
  trap: (o) => ({ lo: 0.8, hi: 50, R0: 9, P: 11, flux: 0.5, shade: [0, 0.3, 0.8, 0.4], ...gapped(o) }),
  clump: (o) => ({ lo: 0.15, hi: 9, R0: 1.6 * o.snow, P: 14, flux: 0.42, shade: [0.1, 0.34, 0.88, 0.4], ...icy(o.snow) }),
  oligarch: (o) => ({ lo: 0.3, hi: 30, R0: 4, P: 16, flux: 0.5, shade: [0.1, 0.42, 0.86, 0.4], ...icy(1.6 * o.snow, 0.78) }),
  pebble: (o) => ({ lo: 0.4, hi: 30, R0: 5.2, P: 13, flux: 0.5, shade: [0.1, 0.42, 0.86, 0.4], ...icy(1.6 * o.snow, 0.78) }),
  gas: (o) => ({ lo: 0.6 * (o.planet?.a || 5), hi: 1.6 * (o.planet?.a || 5), R0: 5, P: 60, flux: 0.3, shade: [0.35, 0.4, 0.8, 0.4], ...gapped(o) }),
  // (the settled dust of so thick a disk is not seen from the side)
  unstable: (o) => ({ lo: 5, hi: 40, R0: 14, P: 15, flux: 0.2 * o.over, shade: [0, 0.2, 0.75, 0.4] }),
  migrate: (o) => ({ lo: 0.6, hi: 40, R0: 8, P: 12, flux: 0.45, shade: [0.1, 0.42, 0.86, 0.4], ...gapped(o) }),
  impact: { lo: 0.2, hi: 3.2, R0: 1, P: 5.5, flux: 0.16, shade: NONE, tint: [1.2, 3.5] },
  moon: { lo: 0.2, hi: 3, R0: 1, P: 9, flux: 0.1, shade: NONE, tint: [1.2, 3.5] },
  scatter: { lo: 3, hi: 62, R0: 12, P: 7, flux: 0.12, shade: NONE, tint: [4, 16] },
  ages: { lo: 0.4, hi: 7, R0: 2.5, P: 12, flux: 0.15, shade: NONE, tint: [2.6, 6] },
  worlds: { lo: 0.05, hi: 1.6, R0: 0.2, P: 7, flux: 0.1, shade: NONE, tint: [0.6, 2] },
  ...BEDS,
  course: { n: 0, shade: NONE },
  end: (o, t) => ({ n: 0, shade: [0.94 * ss(0.6, 4, t), 0, 0, 0.09] })   // (the model's star, as bright from any distance, gives way to one among the others)
};
const inkOf = (ink) => RGB[ink] || ink;
const TURNED = new Set(['snow', 'clump', 'impact', 'moon', 'worlds']), TURN = 65.61 * Math.PI / 180;
// (and most are laid out for the side that the eye comes to them from (data.az, degrees), FACE as they were drawn first: the view is the
// visitor's, and goes with them from stage to stage; CAME, how high the eye stands as the story begins, places.js FROM. Not those whose bodies are the model's own, or its gas)
const FACE = 0.61, CAME = 36 * Math.PI / 180, FACING = new Set(['spin', 'mri', 'eddy', 'snow', 'drift', 'clump', 'oligarch', 'pebble', 'scatter', 'impact', 'moon', 'ages', 'worlds']);
class Picture {
  // (amp: how much of it there is; ball, said: of its bodies, of its words. came: where the bodies that it has in common with the stage before
  // stood there, rad about the star; left: where they stand now, for the next)
  constructor(g, cam, W, H, amp, memo, dpr = 1, motes = null, stage = '', data = {}) {
    Object.assign(this, { g, W, H, amp, ball: amp, said: amp, kept: memo, dpr, motes, dark: SPACE.has(stage), came: data.came || {}, stand: data.stand || {}, left: {} });
    const e = cam.pos, f = cam.fwd, r = cam.right, u = cam.up;
    this.at = (P) => {
      const x = P[0] - e[0], y = P[1] - e[1], z = P[2] - e[2], d = x * f[0] + y * f[1] + z * f[2];
      if (d < 0.02 * cam.d) return null;
      const X = ((x * r[0] + y * r[1] + z * r[2]) / (d * cam.tanX) + cam.at[0] + 1) / 2 * W, Y = (1 - cam.at[1] - (x * u[0] + y * u[1] + z * u[2]) / (d * cam.tanY)) / 2 * H;
      return X > -W && X < 2 * W && Y > -H && Y < 2 * H ? [X, Y] : null;
    };
    this.scale = H / (2 * cam.tanY * cam.d);   // (pixels to an au at the point looked at)
    // (where the eye is: round the star, and how high over the disk's plane: from these, how the star lights a thing for it, motes.js lightAt)
    // (turn: the angles of a stage's own drawing are from there: some were composed for an eye at another side)
    this.turn = (data.on || 0) + (TURNED.has(stage) ? TURN : 0) + (FACING.has(stage) && data.az != null ? (data.az - FACE) * Math.PI / 180 : 0); this.az = Math.atan2(e[1], e[0]) - this.turn; this.tilt = Math.atan2(e[2], Math.hypot(e[0], e[1]));
    this.eye = cam; this.balls = []; this.shades = []; this.hollow = []; this.dots = new Map(); this.traces = new Map(); this.lines = []; this.glows = []; this.pools = []; this.belts = []; this.words = []; this.bodies = []; this.spot = this.near = this.mark = this.tell = this.aim = null;   // (spot: what the magnifier shows; mark: what is followed where that is not a place; tell: what the graph is to know of it)
    this.sun = this.at([0, 0, 0]);
  }
  // light in the dust layer (dust.js): a mote of r px, and the way that something came, brightest where it is now
  shine(q, r, rgb, a, k = 1.5) { const d = this.dd, s = Math.max(0.5, 0.46 * r) * d; this.dust.add(q[0] * d, q[1] * d, q[0] * d, q[1] * d, rgb, k * a * 6.283 * s * s, s); }
  trace(pts, w, rgb, a) {
    const d = this.dd, n = pts.length - 1, s = Math.max(0.45, w) * d;
    for (let i = 0; i < n; i++) { const p = pts[i], q = pts[i + 1]; if (!p || !q) return; this.dust.add(p[0] * d, p[1] * d, q[0] * d, q[1] * d, rgb, a, s * (1 - 0.5 * i / n), Math.pow(1 - i / n, 1.7), Math.pow(1 - (i + 1) / n, 1.7)); }
  }
  // a body's angle as this stage begins: where the one before had it, or `ph`; and it is handed on from its place P
  from0(id, ph) { return this.memo('from ' + id, () => (this.came[id] == null ? ph : this.came[id] - this.turn)); }
  // (one of several that go round each at its own rate: as this stage goes, each is where the next one has it, `ph` where it has none)
  stands(id, ph) { return this.stand[id] == null ? ph : this.stand[id] - this.turn; }
  hand(id, P) { this.left[id] = Math.atan2(P[1], P[0]); }
  memo(k, make) { let v = this.kept.get(k); if (v === undefined) this.kept.set(k, v = make()); return v; }
  round(R, a, z = 0) { return [R * Math.cos(a + this.turn), R * Math.sin(a + this.turn), z]; }
  seen(q) { return q && q[0] > -9 && q[0] < this.W + 9 && q[1] > -9 && q[1] < this.H + 9; }
  // (how far round the star a place is from the eye's side)
  from(P) { return Math.atan2(P[1], P[0]) - this.turn - this.az; }
  dot(P, r, ink, a) {
    if (!(a > 0.03) || !(r > 0.2)) return;
    const q = this.at(P);
    if (!this.seen(q)) return;
    if (this.dust) { this.shine(q, r, LIT[ink], a); return; }
    const k = `${ink},${Math.min(NB, Math.ceil(a * NB))}`;
    let list = this.dots.get(k);
    if (!list) this.dots.set(k, list = []);
    list.push(q[0], q[1], r, this.from(P));
  }
  // a grain with the way it came, from A to P: round the star, as it goes, not straight across
  // (in the dust layer only the largest have a bright head: with one on each, they were a swarm of tadpoles)
  grain(P, A, r, ink, a) {
    if (!(a > 0.03)) return;
    this.dot(P, r, ink, this.dust ? a * (0.22 + 0.7 * ss(1.15, 1.75, r)) : a);
    const x = P[0] + A[0], y = P[1] + A[1], l = Math.hypot(x, y), R = (Math.hypot(P[0], P[1]) + Math.hypot(A[0], A[1])) / 2;
    const p = this.at(P), q = p && this.at(A), m = q && this.seen(p) && this.at(l > R ? [x / l * R, y / l * R, (P[2] + A[2]) / 2] : [x / 2, y / 2, (P[2] + A[2]) / 2]);
    if (!m) return;
    if (this.dust) { this.trace([p, m, q], 0.5 * r, LIT[ink], 0.42 * a); return; }
    const k = `${ink},${Math.min(NB, Math.ceil(a * NB))},${r < 1.3 ? 1 : ''}`;   // (last: a small one)
    let list = this.traces.get(k);
    if (!list) this.traces.set(k, list = []);
    // (the curve through m by its handle; of a fast body only the first part of it, so that its way stays a tail and does not become a line)
    const hx = 2 * m[0] - (p[0] + q[0]) / 2, hy = 2 * m[1] - (p[1] + q[1]) / 2, f = Math.min(1, (12 + 8 * r) / (Math.hypot(q[0] - p[0], q[1] - p[1]) + 0.01)), g = 1 - f;
    list.push(p[0], p[1], g * p[0] + f * hx, g * p[1] + f * hy, g * g * p[0] + 2 * f * g * hx + f * f * q[0], g * g * p[1] + 2 * f * g * hy + f * f * q[1], r);
  }
  path(Ps, ink, a, w, o = {}) { if (a > 0.02) this.lines.push({ pts: Ps.map((P) => this.at(P)), ink, a, w, ...o }); }
  // a field line: a thin line of light with a soft light about it (bright: how much of that)
  thread(Ps, a, w = 1, bright = 1) {
    if (!this.dust) { this.path(Ps, 'field', a, w); return; }
    if (!(a > 0.02)) return;
    const d = this.dd, at = Ps.map((P) => this.at(P));
    for (let i = 1; i < at.length; i++) { const p = at[i - 1], q = at[i]; if (p && q && (this.seen(p) || this.seen(q))) for (const [s, k] of [[0.55 * w, 0.62], [3.4 * w, 0.075 * bright]]) this.dust.add(p[0] * d, p[1] * d, q[0] * d, q[1] * d, LIT.field, k * a, s * d, 1, 1); }
  }
  loop(place, ink, a, w, dash = null, n = 128) {
    if (this.dust) { if (a > 0.02) this.orbit(Array.from({ length: n + 1 }, (_, i) => this.at(place(TAU * i / n))), LIT[ink], [[0.5, 0.5 * a]], !!dash); return; }
    if (a > 0.02) this.path(Array.from({ length: n + 1 }, (_, i) => place(TAU * i / n)), ink, a, w, { dash });
  }
  // a line of light round the star: its half behind the star fainter, so that it lies in a plane that goes away from the eye. lines: [width, light]...
  orbit(at, rgb, lines, dash, far = 0.34) {
    const n = at.length - 1, d = this.dd, k = (i) => far + (1 - far) * (0.5 + 0.5 * Math.cos(TAU * i / n - this.az));
    for (let i = 0; i < n; i++) { const p = at[i], q = at[i + 1]; if (p && q && !(dash && i & 1)) for (const [s, a] of lines) this.dust.add(p[0] * d, p[1] * d, q[0] * d, q[1] * d, rgb, a, s * d, k(i), k(i + 1)); }
  }
  // light along the places Ps, most in the middle, none at the ends: a glow w px wide at each, nearer to the next than that (in straight pieces
  // a row of ticks showed where two of them met)
  band(Ps, w, rgb, a) {
    if (!this.dust || !(a > 0.02)) return;
    const n = Ps.length - 1, at = Ps.map((P) => this.at(P));
    for (let i = 1; i <= n; i++) if (at[i] && at[i - 1]) {
      const [p, q] = [at[i - 1], at[i]], far = Math.hypot(q[0] - p[0], q[1] - p[1]), m = Math.min(40, Math.max(1, Math.ceil(far / w)));   // (seen from the side they stand far apart: then more of them between)
      for (let j = 1; j <= m; j++) this.shine([p[0] + (q[0] - p[0]) * j / m, p[1] + (q[1] - p[1]) * j / m], w / 0.46, rgb, a * Math.sin(Math.PI * (i - 1 + j / m) / n) ** 2, Math.min(1, far / m / (2.5 * w)));
    }
  }
  // (in so many straight pieces that none leaves the circle by more than a sixth of a pixel; and fainter where the ring is so small that
  // several of them would run together about the star)
  ring(R, ink, a, w, dash = null) {
    if (this.dust) {   // (a line of light; the snow line's in a soft band of its own)
      const snow = ink === 'snow';
      this.orbit(Array.from({ length: 201 }, (_, i) => this.at(this.round(R, TAU * i / 200))), LIT[ink], snow ? [[0.6, 0.6 * a], [4, 0.1 * a]] : [[0.5, 0.55 * a]], dash && !snow, snow ? 0.6 : 0.34);
      return;
    }
    this.loop((f) => this.round(R, f), ink, a * (0.12 + 0.88 * ss(7, 38, R * this.scale)), w, dash, Math.min(720, Math.max(96, Math.ceil(5.5 * Math.sqrt(R * this.scale)))));
  }
  // what came along the places Ps, its head at the first: narrower and fainter to its end. (bare: without a darker line under it)
  tail(Ps, ink, a, w, bare = false) { if (this.dust) { if (a > 0.02) this.trace(Ps.map((P) => this.at(P)), 0.36 * w, LIT[ink], 0.8 * a); return; } this.path(Ps, ink, a, w, { fades: true, bare }); }
  // a tail that comes up out of nothing over its first m pieces (as m lines, each from a little farther on, over one another: no joints)
  rise(Ps, m, ink, a, w) {
    if (this.dust) {
      const n = Ps.length - 1, d = this.dd, at = Ps.map((P) => this.at(P)), k = (i) => Math.min(1, i / m) * (1 - i / n);
      for (let i = 0; i < n; i++) { const p = at[i], q = at[i + 1]; if (p && q) this.dust.add(p[0] * d, p[1] * d, q[0] * d, q[1] * d, LIT[ink], 0.6 * a, 0.5 * d * w, k(i), k(i + 1)); }
      return;
    }
    const k = 1 - Math.pow(1 - a, 1 / m); for (let i = 0; i < m; i++) this.path(Ps.slice(i, m + 1), ink, k, w, { butt: true, bare: true }); this.path(Ps.slice(m), ink, a, w, { fades: true, butt: true, bare: true });
  }
  // an arrow from A to B: a shaft that comes up out of nothing, a slender head
  arrow(A, B, ink, a) { const p = this.at(A), q = this.at(B); if (p && q && Math.hypot(q[0] - p[0], q[1] - p[1]) > 8) this.lines.push({ pts: [p, q], ink, a, w: 1.5, arrow: true }); }
  // a small ball of r pixels, lit from the star's side; halo: how much it glows
  body(P, r, name, a = 1, halo = 0) { const q = a > 0.03 && r > 0.4 && this.at(P); if (q) this.bodyAt(q, r, name, a, halo, P); }
  bodyAt(q, r, name, a, halo, P) { if (this.dust && r <= 3 && GLINT[name]) { this.shine(q, r, GLINT[name], a, 2); return; } if (r > 0.4 && a > 0.03) { this.bodies.push([q[0], q[1], r, name, a, halo, this.from(P)]); if (this.dust) this.lit(q, r, name, a, halo, P); } }
  // in the dust layer: a ball in the star's light, the shadow it throws on the disk, and the glow of what falls onto it (halo)
  lit(q, r, name, a, halo, P) {
    const d = this.dd, R = Math.hypot(P[0], P[1]), k = 1 + 7 * r / this.scale / (R || 1), end = R && this.at([P[0] * k, P[1] * k, P[2]]), f = this.eye, away = (P[0] - f.pos[0]) * f.fwd[0] + (P[1] - f.pos[1]) * f.fwd[1] + (P[2] - f.pos[2]) * f.fwd[2];
    if (halo > 0.03) this.shine(q, 2.6 * r, [1, 0.62, 0.34], a, 0.16 * halo);
    if (end) shadow(this.shades, q[0] * d, q[1] * d, r * d, (end[0] - q[0]) * d, (end[1] - q[1]) * d, 0.6 * a * this.ball);
    // (its light weakens outwards, less than it does, as the dust's: an exposure that shows all of them)
    const one = []; ball(one, name, q[0] * d, q[1] * d, r * d, lightAt(this.from(P), this.tilt, -1), 1.15 * Math.min(1.35, Math.max(0.75, Math.pow(0.25 * this.H / this.scale / (R || 1), 0.35))), a * this.ball);
    this.balls.push([away, one]);
  }
  // the way it has come along its orbit, `long` rad of it, fading
  wake(R, ph, long, ink, a, w) { if (long > 0.02) this.tail(Array.from({ length: 21 }, (_, i) => this.round(R, ph - long * i / 20)), ink, a, w); }
  // a disk of debris about a body on the screen, its half behind it and its half before it: from its hole to its edge (px), how flat it
  // looks, its colour inside and at the edge
  // (in the dust layer: motes that go round it, the inner ones the quicker, over a faint sheet)
  belt([x, y], hole, edge, flat, rgb, far, a) {
    if (a > 0.02 && this.dust) {
      const d = this.dd, [c0, c1] = [rgb, far].map((s) => s.split(',').map((v) => v / 255)), put = (R, w, dw, s, light, one) => { const X = (v) => (x + R * Math.cos(v)) * d, Y = (v) => (y + R * flat * Math.sin(v)) * d, f = (R - hole) / (edge - hole); this.dust.add(X(w), Y(w), X(w - dw), Y(w - dw), c0.map((v, i) => v + (c1[i] - v) * f), light * a, s * d, ...(one ? [1, 1] : [1, -1]), Math.sin(w) > 0); };
      for (let j = 0; j < 5; j++) { const R = hole + (edge - hole) * (0.08 + 0.2 * j), n = 28; for (let i = 0; i < n; i++) put(R, TAU * (i + 1) / n, TAU / n, 0.09 * (edge - hole), 0.3 * (1 - 0.18 * j), true); }
      for (let i = 0; i < 170; i++) { const f = rnd(i, 1, 61) ** 1.4, R = hole + (edge - hole) * f, spin = 1.9 * Math.pow(R / hole, -1.5), w = TAU * rnd(i, 2, 61) - spin * this.t; put(R, w % TAU, -0.45 * Math.pow(R / hole, -0.5), 0.45, (3 + 7 * rnd(i, 3, 61) ** 4) * d * d * (1 - 0.6 * f), false); }
      return;
    }
    if (a > 0.02) this.belts.push({ x, y, hole: hole / edge, edge, flat, rgb, far, a });
  }
  // light in the disk's plane, round about P: laid onto the plane as if from far off, the eye's perspective left out of it. stops: how
  // strong at each share of its radius R (au)
  pool(P, R, rgb, a, stops = FALL) {
    const at = (x, y) => this.at([P[0] + x, P[1] + y, P[2]]), p = a > 0.01 && at(R, 0), q = p && at(-R, 0), r = q && at(0, R), s = r && at(0, -R);
    if (s) this.pools.push({ m: [(p[0] - q[0]) / 2, (p[1] - q[1]) / 2, (r[0] - s[0]) / 2, (r[1] - s[1]) / 2, (p[0] + q[0] + r[0] + s[0]) / 4, (p[1] + q[1] + r[1] + s[1]) / 4], stops, rgb, a });
  }
  // a faint band of dust in the disk's plane, brightest at R (au) and gone at R - w and R + w
  haze(R, w, rgb, a) { const far = R + w, lo = Math.max(0, (R - w) / far), k = R / far; this.pool([0, 0, 0], far, rgb, a, [[lo, 0], [(3 * lo + k) / 4, 0.12], [(lo + k) / 2, 0.5], [k, 1], [(1 + k) / 2, 0.5], [(3 + k) / 4, 0.12], [1, 0]]); }
  glow(P, r, a, ink = 'glow') { const q = a > 0.03 && this.at(P); if (q && this.dust) { this.shine(q, r, LIT[ink], a, 0.35); return; } if (q) this.glows.push([q[0], q[1], r, a, RGB[ink]]); }
  word(P, text, off, ink = null) { const q = text && this.at(P); if (q) this.words.push([q[0] + off, q[1] - off, text, ink, null, q[0] - off]); }
  // a measure from the star out at the angle w: a line to the last of `at`, [radius (au), words, over the line (1) or under it (-1)], a tick at each
  measure(w, at, ink, a) {
    const o = this.sun, end = this.at(this.round(at.at(-1)[0], w));
    if (!o || !end || !(a > 0.02)) return;
    const l = Math.hypot(end[0] - o[0], end[1] - o[1]) || 1, u = [(end[0] - o[0]) / l, (end[1] - o[1]) / l], n = Math.abs(u[0]) < 0.2 ? [1, 0] : [0, 1], from = Math.min(0.5 * l, 12), line = (p, q, w) => this.lines.push({ pts: [p, q], ink, a, w });
    line([o[0] + from * u[0], o[1] + from * u[1]], end, 1.5);
    for (const [R, text, up] of at) { const q = this.at(this.round(R, w)); if (!q) continue; line([q[0] - 5 * n[0], q[1] - 5 * n[1]], [q[0] + 5 * n[0], q[1] + 5 * n[1]], 1.5); if (text) this.words.push([q[0], q[1] - 17 * up, text, ink, [0, 0]]); }
  }
  // words over a place, their middle on it
  middle(P, text, ink = null) { const q = text && this.at(P); if (q) this.words.push([q[0], q[1] - 6, text, ink, [0, 0]]); }
  // words outside the ring of the radius R at the angle w, clear of its line (their middle, and the way out from it)
  beside(R, w, text, ink = null) {
    const q = this.at(this.round(R, w)), a = q && this.at(this.round(R, w - 0.02)), b = q && this.at(this.round(R, w + 0.02));
    if (!a || !b) return;
    let x = b[1] - a[1], y = a[0] - b[0]; const l = Math.hypot(x, y) || 1, out = this.sun && x * (q[0] - this.sun[0]) + y * (q[1] - this.sun[1]) < 0 ? -1 : 1;
    this.words.push([q[0], q[1], text, ink, [out * x / l, out * y / l]]);
  }
  // The lines, each on a soft darker one where the picture under them is bright. What fades does so along the straight way from its head to
  // its end, in one piece: in several, each a little fainter, their round ends would show like beads
  strokes() {
    const { g, amp } = this;
    for (const under of this.dark ? [false] : [true, false]) for (const l of this.lines) {
      if (under && (l.w < 1 || l.bare)) continue;
      if (l.arrow) { this.point(l, under); continue; }
      const pts = l.fades ? l.pts.slice(0, (l.pts.indexOf(null) + 1 || l.pts.length + 1) - 1) : l.pts;
      if (l.fades && pts.length < 2) continue;
      let ink = under ? '#0b1020' : INK[l.ink];
      if (l.fades) {
        const n = pts.length - 1, [p, q] = [pts[0], pts[n]], X = q[0] - p[0], Y = q[1] - p[1], D = X * X + Y * Y;
        if (D < 0.25) continue;
        const f = g.createLinearGradient(p[0], p[1], q[0], q[1]), rgb = under ? '11,16,32' : RGB[l.ink];
        let far = 0; for (let i = 0; i <= n; i++) { far = Math.min(1, Math.max(far, ((pts[i][0] - p[0]) * X + (pts[i][1] - p[1]) * Y) / D)); f.addColorStop(far, `rgba(${rgb},${(1 - i / n).toFixed(3)})`); }
        ink = f;
        if (!l.butt) {   // (a ribbon that narrows to a point)
          g.fillStyle = ink;
          for (const [more, k] of !under ? [[0, 1]] : l.w > 1.4 ? [[2.2, 0.1], [0.9, 0.16]] : [[1.3, 0.2]]) { g.globalAlpha = l.a * amp * k; g.beginPath(); this.ribbon(pts, l.w / 2, more / 2, l.bare); g.fill(); }
          continue;
        }
      }
      if (l.dash) g.setLineDash(l.dash);
      g.lineCap = l.butt ? 'butt' : 'round'; g.strokeStyle = ink; g.beginPath();
      let on = false; for (const p of pts) { if (!p) { on = false; continue; } if (on) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); on = true; }
      for (const [more, k] of under ? [[2.8, 0.09], [1, 0.16]] : [[0, 1]]) { g.lineWidth = l.w + more; g.globalAlpha = l.a * amp * k; g.stroke(); }
      if (l.dash) g.setLineDash([]);
      g.lineCap = 'round';
    }
  }
  // the outline of a line through pts, h wide to either side at its round head and nothing at its end (more: wider all along; slim: its head
  // runs to a point too, as gas has no head)
  ribbon(pts, h, more, slim) {
    const { g } = this, n = pts.length - 1, L = [], R = [];
    for (let i = 0; i <= n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)], x = a[0] - b[0], y = a[1] - b[1], l = Math.hypot(x, y) || 1, k = (h * Math.pow(1 - i / n, 0.7) + more * (1 - i / n)) * (slim && i < 3 ? [0.12, 0.6, 0.92][i] : 1) / l, [X, Y] = pts[i];
      if (!i) { const c = 0.71 * k; L.push([X + x * k, Y + y * k], [X + c * (x - y), Y + c * (y + x)]); R.push([X + c * (x + y), Y + c * (y - x)]); }
      L.push([X - y * k, Y + x * k]); R.push([X + y * k, Y - x * k]);
    }
    g.moveTo(...L[0]); for (const p of L.slice(1)) g.lineTo(...p); for (const p of R.reverse()) g.lineTo(...p); g.closePath();
  }
  point({ pts: [p, q], ink, a, w }, under) {
    const { g, amp } = this, X = q[0] - p[0], Y = q[1] - p[1], l = Math.hypot(X, Y), x = X / l, y = Y / l, h = Math.min(8, 0.55 * l), b = 0.36 * h, s = w / 2, o = under ? 0.9 : 0, f = g.createLinearGradient(p[0], p[1], q[0], q[1]), rgb = under ? '11,16,32' : RGB[ink];
    f.addColorStop(0, `rgba(${rgb},0)`); f.addColorStop(0.55, `rgba(${rgb},.85)`); f.addColorStop(1, `rgba(${rgb},1)`);
    const at = (u, v) => [p[0] + u * x - v * y, p[1] + u * y + v * x], out = [[l + 1.6 * o, 0], [l - h - o, b + o], [l - 0.78 * h, s + o], [0, 0.3 * s + o], [0, -0.3 * s - o], [l - 0.78 * h, -s - o], [l - h - o, -b - o]];
    g.fillStyle = f; g.globalAlpha = a * amp * (under ? 0.22 : 1); g.beginPath(); out.forEach(([u, v], i) => g[i ? 'lineTo' : 'moveTo'](...at(u, v))); g.closePath(); g.fill();
  }
  // the ways the grains came: from each a wedge along its curve that ends in a point, three over one another, ever shorter, so that it is
  // the stronger the nearer to the grain (one alone for a small grain: a pixel wide, no more of it is seen)
  wedges() {
    const { g, amp } = this;
    for (const [k, list] of this.traces) {
      const [ink, b, small] = k.split(',');
      g.fillStyle = INK[ink]; g.globalAlpha = (small ? 0.32 : 0.17) * b / NB * amp;
      for (const f of small ? [0.85] : [1, 0.6, 0.3]) {
        g.beginPath();
        for (let i = 0; i < list.length; i += 7) {
          const x = list[i], y = list[i + 1], cx = list[i + 2], cy = list[i + 3], X = list[i + 4], Y = list[i + 5], l = Math.hypot(cx - x, cy - y);
          if (l < 0.5) continue;
          // (the part f of the curve from its head)
          const ax = x + (cx - x) * f, ay = y + (cy - y) * f, ex = (1 - f) * (1 - f) * x + 2 * f * (1 - f) * cx + f * f * X, ey = (1 - f) * (1 - f) * y + 2 * f * (1 - f) * cy + f * f * Y, h = 0.72 * list[i + 6] / l, u = -(cy - y) * h, v = (cx - x) * h;
          if (small) { g.moveTo(x + u, y + v); g.lineTo(ax + 0.45 * u, ay + 0.45 * v); g.lineTo(ex, ey); g.lineTo(x - u, y - v); continue; }   // (so short that its bend is one corner)
          g.moveTo(x + u, y + v); g.quadraticCurveTo(ax + 0.6 * u, ay + 0.6 * v, ex, ey); g.quadraticCurveTo(ax - 0.6 * u, ay - 0.6 * v, x - u, y - v); g.closePath();
        }
        g.fill();
      }
    }
  }
  // the grains: balls in the star's light, each in a soft shadow (motes.js); the smallest, and the motes of gas, plain
  grains() {
    const { g, amp, dpr, motes } = this;
    g.imageSmoothingQuality = 'low';   // (their pictures are of about the size they are painted at)
    for (const [k, list] of this.dots) {
      const [ink, b] = k.split(','), small = [];
      g.globalAlpha = b / NB * amp;
      for (let i = 0; i < list.length; i += 4) {
        const x = list[i], y = list[i + 1], r = list[i + 2], s = ink !== 'gas' && r * dpr > 2.8 && motes?.get(RGB[ink], r * dpr, this.tilt, dpr, this.dark ? 0.26 : 0.62);   // (within the disk its light is all round them)
        if (!s) { small.push(x, y, r); continue; }
        const h = s.n / 2 * r / s.R, way = ((Math.round(list[i + 3] / TAU * WAYS) % WAYS) + WAYS) % WAYS;
        g.drawImage(s.canvas, way * s.n, 0, s.n, s.n, x - h, y - h, 2 * h, 2 * h);
      }
      for (const under of this.dark ? [false] : [true, false]) {
        if (!small.length) break;
        g.fillStyle = under ? '#0b1020' : INK[ink]; g.globalAlpha = b / NB * amp * (under ? 0.2 : 1); g.beginPath();
        for (let i = 0; i < small.length; i += 3) { const r = small[i + 2] + (under ? 0.55 : 0); g.moveTo(small[i] + r, small[i + 1]); g.arc(small[i], small[i + 1], r, 0, TAU); }
        g.fill();
      }
    }
    g.imageSmoothingQuality = 'high';
  }
  round1(x, y, r, stops, rgb) { const f = this.g.createRadialGradient(x, y, 0, x, y, r); for (const [t, k] of stops) f.addColorStop(t, `rgba(${rgb},${k.toFixed(3)})`); this.g.fillStyle = f; this.g.beginPath(); this.g.arc(x, y, r, 0, TAU); this.g.fill(); }
  // (near: its half before the body, else that behind it)
  half({ x, y, hole, edge, flat, rgb, far, a }, near) {
    const { g } = this, f = g.createRadialGradient(0, 0, 0, 0, 0, 1), mid = hole + 0.3 * (1 - hole);
    f.addColorStop(hole, `rgba(${rgb},0)`); f.addColorStop(hole + 0.12 * (1 - hole), `rgba(${rgb},.9)`); f.addColorStop(mid, `rgba(${rgb},.75)`); f.addColorStop(0.62 + 0.38 * mid, `rgba(${far},.5)`); f.addColorStop(1, `rgba(${far},0)`);
    g.save(); g.translate(x, y); g.scale(edge, edge * flat); g.globalAlpha = a * this.amp; g.fillStyle = f; g.beginPath(); g.arc(0, 0, 1, near ? 0 : Math.PI, near ? Math.PI : TAU); g.fill(); g.restore();
  }
  // (art(name, key, light, within): the ball's picture, { canvases, fill }: from the largest down, each half as large as the one before; fill, its
  // radius over half the canvas's; none: a dot. key: which light, light: the way to it; lit from the left, to be turned, for a body of rock)
  paint(art = null) {
    const { g, amp, dpr } = this;
    g.lineCap = 'round'; g.lineJoin = 'round'; g.imageSmoothingQuality = 'high';
    // (dark above and below the disk seen from its side: how far from its midplane (au), how dark)
    if (this.dusk && this.sun) {
      const y = this.sun[1], far = this.dusk.at(-1)[0], h = far * this.scale * Math.cos(this.tilt), f = g.createLinearGradient(0, y - h, 0, y + h);
      for (const [z, a] of this.dusk) for (const s of [-1, 1]) f.addColorStop(0.5 + 0.5 * s * z / far, `rgba(5,7,14,${a})`);
      g.globalAlpha = amp; g.fillStyle = f; g.fillRect(0, 0, this.W, this.H);
    }
    for (const { q, a } of this.hollow) { g.globalAlpha = amp * a; g.fillStyle = 'rgb(5,7,14)'; g.beginPath(); q.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); }
    for (const { m, stops, rgb, a } of this.pools) {
      const f = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      for (const [t, k] of stops) f.addColorStop(t, `rgba(${rgb},${(k * a).toFixed(3)})`);
      g.save(); g.transform(...m); g.globalAlpha = amp; g.fillStyle = f; g.beginPath(); g.arc(0, 0, 1, 0, TAU); g.fill(); g.restore();
    }
    for (const [x, y, r, a, rgb] of this.glows) { g.globalAlpha = amp * a; this.round1(x, y, 1.15 * r, FALL, rgb); }
    this.strokes(); this.wedges(); this.grains();
    for (const b of this.belts) this.half(b, false);
    if (!this.dust) for (const [x, y, r, name, a, halo, rho] of this.bodies) {
      if (halo > 0.03) { g.globalAlpha = amp * a * 0.7 * halo; this.round1(x, y, 4 * r, FALL, INK.glow); }
      g.globalAlpha = amp * a; this.round1(x, y, r + 3.4, [[0, 0.5], [r / (r + 3.4), 0.42], [(r + 1.3) / (r + 3.4), 0.16], [1, 0]], '6,9,18');
      const still = FIXED.has(name), at = ((rho / TAU % 1) + 1) % 1 * SIDES, side = Math.floor(at), up = Math.round(this.tilt * 8) / 8, L = lightAt(rho, this.tilt), k = Math.round(L[2] * 6) / 6;
      const pick = (i) => art && art(name, still ? `${i}/${up}` : k.toFixed(2), still ? lightAt(TAU * i / SIDES, up) : [-Math.sqrt(1 - k * k), 0, k], !this.dark), pic = pick(side % SIDES);
      if (!pic) { g.globalAlpha = amp * a; g.fillStyle = INK.body; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); continue; }
      // (from the one that is large enough: a much larger one, made small in one step, comes out speckled)
      const R = r / pic.fill, size = (p) => p.canvases.findLast((c) => c.width >= 1.9 * R * dpr) || p.canvases[0];
      g.globalAlpha = amp * a;
      // (lit from between two sides that there are pictures for: the one, and over it the next, as near as it is)
      if (still) { g.drawImage(size(pic), x - R, y - R, 2 * R, 2 * R); const next = pick((side + 1) % SIDES); if (next) { g.globalAlpha = amp * a * (at - side); g.drawImage(size(next), x - R, y - R, 2 * R, 2 * R); } continue; }
      g.save(); g.translate(x, y); g.rotate(Math.atan2(-L[1], L[0]) - Math.PI); g.drawImage(size(pic), -R, -R, 2 * R, 2 * R); g.restore();
    }
    for (const b of this.belts) this.half(b, true);
    if (this.words.length) this.write();
  }
  write() {
    const { g, said, dpr } = this;
    if (!(said > 0.01)) return;
    g.globalAlpha = said; g.font = "500 12px Inter,'Hiragino Kaku Gothic ProN','Hiragino Sans','Yu Gothic','Noto Sans JP',system-ui,sans-serif"; g.textBaseline = 'middle';
    // (those in colour say what the stage is about; a name that would run into one written before it waits till it has gone by)
    const put = [];
    for (let [x, y, text, ink, out, left] of this.words.sort((a, b) => !!b[3] - !!a[3])) {
      const w = g.measureText?.(text)?.width || 0;
      // (a name begins clear of the ring about what is followed)
      const O = !out && this.ringed, in1 = O ? O[2] + 6 - Math.abs(y - O[1]) : 0;
      if (in1 > 0 && x > O[0] - O[2] && x < O[0] + O[2] + 6) { const k = O[0] + Math.sqrt((O[2] + 6) ** 2 - (y - O[1]) ** 2); if (left != null) left -= k - x; x = k; }
      if (out) { const d = Math.abs(out[0]) * w / 2 + Math.abs(out[1]) * 7 + 6; x += out[0] * d - w / 2; y += out[1] * d; }
      // (one that would go under the magnifier, or out of the picture: on the other side of what it names, or not at all)
      const L = this.over, T = this.told, off = () => x < 4 || x + w > this.W - 4 || y < 9, under = () => off() || L && Math.hypot(Math.max(x - L.x, L.x - x - w, 0), Math.max(Math.abs(y - L.y) - 7, 0)) < L.r + 8 || T && x < T.right + 8 && x + w > T.left - 8 && y > T.top - 10 && y < T.bottom + 10 || O && Math.hypot(Math.max(x - O[0], O[0] - x - w, 0), Math.max(Math.abs(y - O[1]) - 6, 0)) < O[2] + 2;
      if (under()) { if (left == null) continue; x = left - w; if (under()) continue; }
      if (put.some(([X, Y, W]) => Math.abs(y - Y) < 14 && x < X + W + 5 && X < x + w + 5)) continue;
      put.push([x, y, w]); g.fillStyle = ink ? INK[ink] : 'rgba(245,248,254,.96)';
      // (in a soft shadow, as the page's own names on the picture, not in a dark outline)
      g.shadowColor = 'rgba(6,9,17,.95)'; for (const blur of [10, 6, 6, 3.5, 2]) { g.shadowBlur = blur * dpr; g.fillText(text, x, y); }
      g.shadowBlur = 0; g.shadowColor = 'rgba(0,0,0,0)';
    }
    g.globalAlpha = 1;
  }
}

// One stage gives way to the next while the eye is on its way: both are drawn for it, each going on by its own time, in `come` ms (story.js: as
// long as the way takes; FIRST where there was none before). The light passes evenly from the one to the other; a ball is always whole in one of
// them; the words of the one that goes are away first, and those of the next come last. (Each as it was drawn on one page and blended with the
// next, a frozen picture over a moving one, they were two places; so it is one.)
const COME = 1400, FIRST = 500;
const goes = (u) => ({ amp: 1 - ss(0, 1, u), ball: 1 - ss(0.5, 0.95, u), said: 1 - ss(0, 0.3, u) }), comes = (u) => ({ amp: ss(0, 1, u), ball: ss(0.05, 0.5, u), said: ss(0.6, 1, u) });
// (what it was composed for is `d` au off: seen from farther its light would run together into a white heap, so it is the fainter)
const nearer = (d, cam) => Math.min(1, (d || cam.d) / cam.d);
const mean = (list, at) => { const s = list.reduce((a, x) => a + x.k, 0); return s > 0 ? list.reduce((a, x) => a + x.k * at(x), 0) / s : 0; };
// (from the place P of one stage to the place Q of the next, by the share f: round the star, not across it)
const along = (P, Q, f) => {
  const [r, s] = [P, Q].map((v) => Math.max(1e-3, Math.hypot(v[0], v[1]))), a = Math.atan2(P[1], P[0]), b = a + wrap(Math.atan2(Q[1], Q[0]) - a) * f, R = r * Math.pow(s / r, f);
  return [R * Math.cos(b), R * Math.sin(b), mix(P[2] || 0, Q[2] || 0, f)];
};

export class Solids {
  // told: where the words stand at the picture's foot (CSS px, or null); art: the small balls' pictures (lensview.js art); lens: the magnifier over the picture, { x, y, r } in CSS px, or null
  constructor() { this.art = null; this.lens = null; this.told = null; this.rule = null; this.sunward = null; this.place = {}; this.stage = null; this.data = {}; this.t = 0; this.amp = 0; this.kept = new Map(); this.key = ''; this.motes = new Motes(); this.prev = null; this.left = {}; }
  // a stage from its beginning (null: none), and the one before it on its way out. data: names, words; d, az: where the eye comes to (au,
  // degrees); come: in how many ms
  set(stage, data = {}) {
    const on = DRAW[stage] ? stage : null, was = on && this.o && this.stage && this.amp > 0.05;
    this.prev = was ? { stage: this.stage, data: this.data, t: this.t, kept: this.kept, o: this.o, k: comes(this.amp), till: this.till(), left: this.left } : null;
    this.stage = on; this.data = { ...data, came: was ? this.left : {} }; this.t = 0; this.amp = 0; this.kept = new Map(); this.o = null; if (!on) this.left = {};
  }
  // (a stage that is on its way out does not begin again)
  till() { const { wait = 0, run, hold } = TIMES[this.stage] || {}; if (!run || !hold) return Infinity; const loop = run + hold, end = wait + (Math.floor(Math.max(0, this.t - wait) / loop) + 1) * loop - 0.72; return Math.max(end, this.t); }
  // `dt` ms on. run: whether its time goes on too; still: one picture of each stage
  step(dt, { run = true, still = false } = {}) {
    this.amp = still ? 1 : Math.min(1, this.amp + dt / (this.prev ? this.data.come || COME : FIRST));
    if (still) this.t = TIMES[this.stage].still; else if (run) { this.t += dt / 1000; const p = this.prev; if (p) p.t = Math.min(p.t + dt / 1000, p.till); }
    if (this.amp >= 1) this.prev = null;
  }
  get coming() { return !!this.stage && this.amp < 1; }
  // o: model, a word that changes with the model; across, along the face of a cut; snow, the snow line; planet, the first that is on
  draw(g, cam, W, H, dpr, o) {
    if (this.key !== o.model) { this.key = o.model; this.kept.clear(); }
    if (this.amp >= 1) this.prev = null;
    // (its planets as they stand now, for when it is the one that goes: the model's are another stage's by then)
    this.o = { ...o, planet: o.planet && { ...o.planet }, planets: o.planets?.map((p) => ({ ...p })) };
    const was = this.prev, k = was ? comes(this.amp) : { amp: this.amp, ball: this.amp, said: this.amp }, out = was && goes(this.amp), dust = this.dust?.ok ? this.dust : null, dd = dust ? dust.px(W, H, dpr) : dpr;   // (dd: its pixels to a CSS pixel)
    if (!dust) this.dust?.clear?.();
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const lay = (L, k) => {
      const B = dust ? BED[L.stage] : null, bed = typeof B === 'function' ? B({ ...L.data, ...L.o, over: overOf(Math.atan2(cam.pos[2], Math.hypot(cam.pos[0], cam.pos[1]))) }, L.t) : B, pic = new Picture(g, cam, W, H, k.amp, L.kept, dpr, this.motes, L.stage, L.data), near = nearer(L.data.d, cam);
      Object.assign(pic, k, { t: L.t, dd, bed, stage: L.stage, dust: bed ? dust : null, k: k.amp });
      if (bed) dust.k = k.amp * Math.pow(near, 1.2);
      DRAW[L.stage](pic, L.t, { ...L.data, words: L.data.words || {}, left: !!this.lens && this.lens.x < W / 2, ...L.o });
      // (the star, the brightest thing there is: the disk's own picture has it dimmed by what lies over it)
      // (at every stage alike: a white core, a warm glow, and its light, faint, far out)
      if (bed) dust.k = k.amp;
      if (bed && bed.n !== 0 && pic.sun) { pic.shine(pic.sun, 5, LIT.star, 1, 5); pic.shine(pic.sun, 17, [1, 0.8, 0.55], 1, 0.4); pic.shine(pic.sun, 170, [1, 0.72, 0.45], 1, 0.055); }
      if (bed) { dust.k = 1; pic.motes1 = bed.n === 0 || !(k.amp > 0.004) ? null : { ...bed, t: L.t, flux: bed.flux * k.amp * near * near, key: L.stage + (bed.key || '') }; }
      return pic;
    };
    const pic = lay({ stage: this.stage, data: this.data, t: this.t, kept: this.kept, o }, k);
    // (a body that both have is at one place: the stage that goes is turned about the star as a whole to where the next one has it, for the
    // two go round at their own rates. on: how far, rad; a planet of the model's goes there by its clock. own: where it would be
    // by itself, and how fast it goes, for where it will be now)
    let id = null;
    if (was) {
      id = ['jupiter', 'earth'].find((id) => pic.left[id] != null && was.left?.[id] != null);
      const p = was.o.planet, own = was.own;
      if (id && p && id === 'jupiter') { was.o.clock += wrap(pic.left[id] - was.left[id]) / Omega(p.a); id = null; }
      if (id) was.data = { ...was.data, on: pic.left[id] - (own ? own.a + own.w * (was.t - own.t) : was.left[id] - (was.data.on || 0)) };
    }
    if (was) was.data = { ...was.data, stand: pic.left };
    const old = was && lay(was, { amp: out.amp * was.k.amp, ball: out.ball * was.k.ball, said: out.said * was.k.said }), pics = old ? [old, pic] : [pic], { bed } = pic;
    if (was) was.left = { ...old.left };
    if (id) { const a = old.left[id] - was.data.on, o1 = was.own, dt = o1 ? was.t - o1.t : 0; was.own = { a, t: was.t, w: dt > 0 ? wrap(a - o1.a) / dt : o1?.w || 0 }; }
    // (the close-up is laid as the place lies that it shows, not as the ring does that is on its way there)
    this.lead(g, pic, old); const spot = pic.spot || pic.near; this.tell = pic.tell; this.left = { ...pic.left };
    // (which way the star is on the screen from what the magnifier shows: its light comes from there in the magnifier too, lensview.js)
    const at = spot && pic.sun && pic.at(spot), sx = at ? pic.sun[0] - at[0] : 0, sy = at ? at[1] - pic.sun[1] : 0, far = Math.hypot(sx, sy);
    this.sunward = far > 20 ? [sx / far, sy / far] : null;
    // (and for a close-up that is laid as its place lies here: how far round the star that is from the eye's side, how high the eye is; and how
    // much the picture shows, au to either side and up and down)
    // (on: the directions there, out from the star, on along the orbit and up from the disk, in the eye's frame, right, up and back to it; aim: the way
    // to what it goes to, as it is seen. rel, world: how that frame lies now to the one it came to the stage with, and to the disk's own, y, z and x:
    // what is in the magnifier is turned as the disk is, lens.js Shot)
    const now = [cam.right, cam.up, cam.fwd.map((v) => -v)], A = (this.data.az ?? FACE) * Math.PI / 180, [ca, sa, ce, se] = [Math.cos(A), Math.sin(A), Math.cos(CAME), Math.sin(CAME)], came = [[-sa, ca, 0], [-se * ca, -se * sa, ce], [ce * ca, ce * sa, se]], dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
    const B = at ? Math.atan2(spot[1], spot[0]) : pic.az + pic.turn + Math.PI / 2, to = pic.aim && now.map((u) => dot(u, pic.aim)), L = to && Math.hypot(to[0], to[1]);
    this.place = { on: [[Math.cos(B), Math.sin(B), 0], [-Math.sin(B), Math.cos(B), 0], [0, 0, 1]].map((v) => now.map((u) => dot(u, v))), aim: L ? [to[0] / L, to[1] / L] : null, ...(at ? { w: pic.from(spot), tilt: pic.tilt, R: Math.hypot(spot[0], spot[1]) } : {}), az: pic.az + pic.turn, high: pic.tilt, view: [W / 2 / pic.scale, H / 2 / pic.scale], rel: now.map((u) => came.map((v) => dot(u, v))), world: now.flatMap((u) => [u[1], u[2], u[0]]) };
    if (bed) {
      // (the shadows first, then the bodies, the nearer over the farther)
      for (const p of pics) dust.balls.push(...p.shades);
      dust.balls.push(...pics.flatMap((p) => p.balls).sort((a, b) => b[0] - a[0]).flatMap((b) => b[1]));
      // (how the two dim and tint the disk under them, each by its share; and with none before, from no shade at all)
      const veils = pics.filter((p) => p.bed.veil).map((p) => ({ k: p.k * p.bed.veil.a, own: p.k, v: p.bed.veil })), A = veils.reduce((a, x) => a + x.k, 0);
      const veil = A > 0.004 ? { rgb: [0, 1, 2].map((i) => veils.reduce((a, x) => a + x.own * x.v.rgb[i], 0)), a: A, from: Math.exp(mean(veils, (x) => Math.log(x.v.from))), to: Math.exp(mean(veils, (x) => Math.log(x.v.to))) } : null;
      dust.draw(cam, W, H, dd, { tilt: pic.tilt, round: [0, 1, 2].map((i) => mean(pics, (p) => (p.dark ? [0.004, 0.004, 0.005] : [0.1, 0.09, 0.084])[i])), quiet: o.quiet && !old, amp: 1, sun: pic.sun, motes: pics.map((p) => p.motes1).filter(Boolean), shade: [...[0, 1, 2].map((i) => pics.reduce((a, p) => a + p.k * p.bed.shade[i], 0)), mean(pics, (p) => p.bed.shade[3]) || 1], veil });
    }
    for (const p of pics) { p.over = this.lens; p.told = this.told; p.ringed = this.ringed; p.paint(this.art); }
    this.measure(g, pic, old ? 1 : this.amp);
    g.globalAlpha = 1;
    return pic;
  }
  // how long some au are, at the point looked at and across the picture (rule: where, CSS px from the top left, lensview.js; none: null)
  measure(g, pic, amp = this.amp) {
    if (!this.rule) return;
    const k = pic.scale * (this.stage === 'unstable' ? SHRUNK : 1), most = 130 / k, ten = Math.pow(10, Math.floor(Math.log10(most))), au = ten * [5, 2, 1].find((v) => v * ten <= most), w = au * k, { x, y } = this.rule;
    g.globalAlpha = amp; g.strokeStyle = 'rgba(222,234,255,.6)'; g.lineWidth = 1.2; g.lineCap = 'butt'; g.beginPath(); g.moveTo(x, y - 4); g.lineTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w, y - 4); g.stroke();
    g.font = "500 11px Inter,system-ui,sans-serif"; g.textBaseline = 'middle'; g.fillStyle = 'rgba(232,240,255,.82)'; g.shadowColor = 'rgba(6,9,17,.95)'; g.shadowBlur = 5 * pic.dpr; g.fillText(`${+au.toPrecision(1)} au`, x + w + 7, y - 2); g.shadowBlur = 0; g.shadowColor = 'rgba(0,0,0,0)';
  }
  // from the place that the magnifier shows to its rim: about the body there, clear of it. From stage to stage it is one ring, which goes on from
  // what was followed to what is (old: the stage before, while there is one). It gives back the place that the magnifier shows
  lead(g, pic, old = null) {
    const { lens: L } = this, u = this.amp, size = (p, q) => p.bodies.filter((b) => Math.hypot(b[0] - q[0], b[1] - q[1]) < 1.5).reduce((r, b) => Math.max(r, b[2]), 0);
    const end = (p) => { const P = p && (p.spot || p.mark), q = P && p.at(P); return q ? { P, r: Math.max(10, 1.35 * size(p, q) + 7), beam: p.spot ? 1 : 0 } : null; };
    const a = end(old), b = end(pic), f = ss(0.04, 0.92, u), one = a && b ? { P: along(a.P, b.P, f), r: mix(a.r, b.r, f), beam: mix(a.beam, b.beam, f), a: 1 } : b ? { ...b, a: old ? ss(0.4, 1, u) : u } : a ? { ...a, a: 1 - ss(0, 0.5, u) } : null, q = one && pic.at(one.P), spot = one?.beam ? one.P : null;
    this.ringed = null;
    // (thin, and well clear of the body: a heavy one close about it made a button of it)
    const ring = (q, r, a = 1) => { g.globalAlpha = a; for (const [w, ink] of [[2.6, 'rgba(6,9,17,.3)'], [1.1, FOLLOWED]]) { g.strokeStyle = ink; g.lineWidth = w; g.beginPath(); g.arc(q[0], q[1], r, 0, TAU); g.stroke(); } };
    for (const p of [old, pic]) for (const P of p?.marks || []) { const q = p.at(P); if (q) ring(q, size(p, q) + 6, 0.4 * p.k); }
    if (!q) return spot;
    const { r } = one, dx = L ? L.x - q[0] : 0, dy = L ? L.y - q[1] : 0, d = Math.hypot(dx, dy);
    if (L && d < L.r + r + 6) return spot;
    ring(q, r, one.a); this.ringed = [...q, r];
    if (!L || !spot || d < L.r + r + 16) return spot;
    const w0 = Math.atan2(dy, dx), w1 = Math.acos((r - L.r) / d);   // (the two lines that touch both circles)
    const p = [1, -1].map((s) => { const w = w0 + s * w1; return [[q[0] + r * Math.cos(w), q[1] + r * Math.sin(w)], [L.x + L.r * Math.cos(w), L.y + L.r * Math.sin(w)]]; });
    // (a soft beam, with no lines at its sides: they were scratches on the disk)
    const fall = g.createLinearGradient(q[0], q[1], L.x, L.y); fall.addColorStop(0, 'rgba(205,222,255,.13)'); fall.addColorStop(0.7, 'rgba(205,222,255,.045)'); fall.addColorStop(1, 'rgba(205,222,255,.03)');
    g.globalAlpha = one.a * one.beam; g.fillStyle = fall; g.beginPath(); g.moveTo(...p[0][0]); g.lineTo(...p[0][1]); g.lineTo(...p[1][1]); g.lineTo(...p[1][0]); g.arc(q[0], q[1], r, w0 - w1, w0 + w1); g.fill();   // (from the ring on, not within it)
    g.globalAlpha = 1;
    return spot;
  }
}
