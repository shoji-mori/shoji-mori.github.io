// What the magnifier shows at each stage of "how planets form" (lens.js draws it; story.js): one close-up to a stage, each a function of
// the stage's own time t (s) alone, as what moves over the disk is (solids.js).
//
// It has one task: what the white ring in the page's picture is about, seen from near, at the same moment. The picture says where and what
// comes of it, the close-up how. In two stages, whose subject is the disk as a whole, it is the other way round (WIDE): the view from
// farther off, with a frame in it where the page's picture is.
//
// The frame is the lens's: its rim at 1 from the middle, the star's light from the side the star is on in the picture (solids.js sunward;
// else from the upper left). What is in it lies as it does at that place of the page's disk, and turns as the disk is turned: some lay
// their parts by the directions there (lie), others are composed as a whole and turned as one (lens.js Shot rigid). They are pictures of what the stage's words tell, not to one scale. What is worked out and not only drawn: how grains stick (each flies in straight and stays where it
// touches), pebbles passing a protoplanet through the gas (Hill's equations with the gas's drag) and planetesimals passing one without
// (two bodies), the shape of a planet's waves (Rafikov 2002, as in the disk's own picture) and of the gap they cross, the planets' sizes beside each other.

import { JUPITER, LOOKS, NEPTUNE, URANUS, VENUS } from './balls.js';
import { M } from '../model/disk.js';
import * as F from '../model/form.js';
import { rnd } from './marks.js';
import { PLASMA } from './plasma.js';
import { clumpsAt, hitsSeen, MOON, pebblesStop, PIECE } from './solids.js';
import { clockOf, TIMES } from './stagetime.js';

const { ss } = M, TAU = 2 * Math.PI, mix = (a, b, f) => a + (b - a) * f, clamp = (x) => Math.min(1, Math.max(0, x));
const ROCK = [0.4, 0.27, 0.18], DARK = [0.26, 0.2, 0.16], ICE = [0.42, 0.62, 0.8], DUST = [0.66, 0.4, 0.21], GAS = [0.32, 0.55, 0.95], WARM = [1, 0.56, 0.24], PALE = [0.85, 0.7, 0.52];
// (away from the disk nothing lights a night side but the stars)
const NIGHT = [0.06, 0.065, 0.085];
const SPACE = { a: [0.012, 0.016, 0.03], b: [0.03, 0.028, 0.03], haze: 0.15, stars: 1, glow: 0.3, flow: [0, 0] };
// (what is seen through the magnifier has the colours of its place in the disk: beyond the snow line a cold blue, with
// little of the star's warmth left)
const COLD = { a: [0.026, 0.04, 0.072], b: [0.09, 0.12, 0.17], haze: 0.75, stars: 0, glow: 0.14, flow: [0.04, 0.02] };
// a direction from two chances
const dir = (u, v) => { const z = 2 * u - 1, s = Math.sqrt(1 - z * z), a = TAU * v; return [s * Math.cos(a), s * Math.sin(a), z]; };
// The directions at the place on the disk that is shown, as they lie in the page's picture (solids.js place on): out from the star, on along the
// orbit and up from the disk, each [right, up, to the eye]. Where none is told (the list's small pictures): the star to the left, seen from 36
// degrees over the disk. lie: [out, on, up] to the frame, how deep it goes less by `deep`; way: a direction as it is seen, [right, up, how long]
const HERE = [[1, 0, 0], [0, 0.588, -0.809], [0, 0.809, 0.588]];
const lie = ({ on = HERE } = {}, deep = 1) => ([x, y, z = 0]) => [0, 1, 2].map((i) => (x * on[0][i] + y * on[1][i] + z * on[2][i]) * (i < 2 ? 1 : deep));
const way = (v) => { const l = Math.hypot(v[0], v[1]); return l > 1e-3 ? [v[0] / l, v[1] / l, l] : [0, 1, 0]; };
// a flat body that lies in the disk's plane (lens.js: the kind `disk`)
const flat = ({ on = HERE } = {}) => { const [x, y, z] = on[2], k = z < 0 ? -1 : 1; return { tilt: Math.atan2(-k * x, k * y), spin: Math.abs(z) }; };
// the word for where the star is, at the rim on its side (not where it is before or behind)
const starward = (b, o) => { const [x, y, l] = way(lie(o)([-1, 0, 0])); b.say(0.78 * x, 0.78 * y, 'star', null, ss(0.15, 0.4, l)); return [x, y]; };
// a turn about an axis that leans by `tilt` toward the eye: a place in a flat disk (x, y) and over it (z) to the frame
const lay = (tilt, turn = 0) => { const c = Math.cos(tilt), s = Math.sin(tilt), e = Math.cos(turn), f = Math.sin(turn); return ([x, y, z]) => { const Y = y * s + z * c, Z = z * s - y * c; return [x * e - Y * f, x * f + Y * e, Z]; }; };

// A stretch of the disk about a place on it, laid as it lies in the page's picture: (R, a, z), its distance from the star over that place's
// own, how far round from there (rad) and its height, to the frame, whose rim is W of that distance away
const patch = (o, W) => { const to = lie(o, 0.5); return (R, a, z = 0) => to([(R * Math.cos(a) - 1) / W, R * Math.sin(a) / W, z / W]); };

// Grains that stick where they touch: each comes from a side of its own, straight, and stays [x, y, z] in its own radii, with where it
// came from. (Ballistic aggregation; that of single grains, so denser than when clusters meet)
export function aggregate(n, seed = 1) {
  const at = [[0, 0, 0, 0, 0, 1]];
  let far = 1;
  for (let i = 1; i < n; i++) for (let k = 0; ; k++) {
    const d = dir(rnd(i, k, seed), rnd(i, k, seed + 1)), e = Math.abs(d[2]) < 0.9 ? [-d[1], d[0], 0] : [0, -d[2], d[1]], el = Math.hypot(...e), u = e.map((v) => v / el), v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
    const b = (far + 1) * Math.sqrt(rnd(i, k, seed + 2)), w = TAU * rnd(i, k, seed + 3), o = [0, 1, 2].map((j) => b * (Math.cos(w) * u[j] + Math.sin(w) * v[j]));
    let best = -1e9;
    for (const p of at) { const q = [o[0] - p[0], o[1] - p[1], o[2] - p[2]], h = q[0] * d[0] + q[1] * d[1] + q[2] * d[2], D = h * h - (q[0] * q[0] + q[1] * q[1] + q[2] * q[2] - 4); if (D >= 0) best = Math.max(best, -h + Math.sqrt(D)); }
    if (best < -1e8) continue;
    const P = o.map((x, j) => x + best * d[j]);
    at.push([...P, ...d]); far = Math.max(far, Math.hypot(...P));
    break;
  }
  return at;
}

// Two clusters of as many grains that meet, straight, and stay as they touch, and so on from single grains: what grows so is far looser than
// what gains its grains one by one (a fractal dimension of about 1.9, not nearly 3: Okuzumi et al. 2009; 1.8 by the 12 clusters measured here). [the grains of the first, about its
// own middle; those of the second where they stay, and M, its middle there; d, the way it came from (nearly across the view); C, the middle
// of both; how far the first reaches (far), and both about C (wide)]
function meet(A, B, seed) {
  const w = dir(rnd(1, 1, seed), rnd(1, 2, seed)), a = TAU * rnd(1, 3, seed), ca = Math.cos(a), sa = Math.sin(a), cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
  const T = B.map((p) => { const x = cross(w, p), k = dot(w, p) * (1 - ca); return p.map((v, i) => v * ca + x[i] * sa + w[i] * k); }), reach = (P) => P.reduce((m, p) => Math.max(m, Math.hypot(...p)), 0) + 1, far = reach(A), sum = far + reach(B);
  for (let k = 0; ; k++) {
    const h = TAU * rnd(k, 4, seed), tilt = 0.5 * (rnd(k, 5, seed) - 0.5), d = [Math.cos(h) * Math.cos(tilt), Math.sin(h) * Math.cos(tilt), Math.sin(tilt)], u = [-Math.sin(h), Math.cos(h), 0], v = cross(d, u), r = sum * Math.sqrt(rnd(k, 6, seed)), g = TAU * rnd(k, 7, seed), o = [0, 1, 2].map((i) => r * (Math.cos(g) * u[i] + Math.sin(g) * v[i]));
    let best = -1e9;
    for (const p of A) for (const q of T) { const e = [0, 1, 2].map((i) => q[i] + o[i] - p[i]), m = dot(e, d), D = m * m - dot(e, e) + 4; if (D >= 0) best = Math.max(best, -m + Math.sqrt(D)); }
    if (best < -1e8) continue;
    const M = o.map((x, i) => x + best * d[i]), P = T.map((p) => p.map((x, i) => x + M[i])), C = [0, 1, 2].map((i) => M[i] * B.length / (A.length + B.length));
    return { A, B: P, M, d, C, far, wide: reach([...A, ...P].map((p) => p.map((x, i) => x - C[i]))) };
  }
}
// each meeting in the life of one cluster, from a single grain to 2^n of them
export function family(n, seed) {
  const grown = (l, s) => { if (!l) return [[0, 0, 0]]; const m = meet(grown(l - 1, 2 * s), grown(l - 1, 2 * s + 1), 1000 * l + s); return [...m.A, ...m.B].map((p) => p.map((x, i) => x - m.C[i])); }, out = [];
  for (let l = 0, A = [[0, 0, 0]]; l < n; l++) { const m = meet(A, grown(l, 977 * seed + 31 * l), 500 + 7 * l + seed); out.push(m); A = [...m.A, ...m.B].map((p) => p.map((x, i) => x - m.C[i])); }
  return out;
}
const LEVELS = 8;

// A small body past a planet at the frame's middle, both free of the gas: from the left at the speed v with the offset b, the planet's
// pull gm; its places at even times, until it is out of the frame or meets the planet (hit)
function pass(b, z, v, gm, R, far = 1.35, dt = 0.012) {
  let p = [-far, b, z], q = [v, 0, 0]; const out = [[...p]];
  const pull = () => { const r = Math.hypot(...p); return p.map((x) => -gm * x / (r * r * r)); };
  let a = pull();
  for (let i = 0; i < 900 * far; i++) {
    q = q.map((x, j) => x + a[j] * dt / 2); p = p.map((x, j) => x + q[j] * dt); a = pull(); q = q.map((x, j) => x + a[j] * dt / 2);
    out.push([...p]);
    if (Math.hypot(...p) < R) return { at: out, hit: true };
    if (Math.hypot(...p) > far + 0.25 && i > 60) break;
  }
  return { at: out, hit: false };
}
// A pebble past a protoplanet: Hill's equations (x away from the star, y along the orbit, in Hill radii, the orbit's rate 1) with the drag
// of a gas that shears and lags by w (in Hill radii times the rate); its stopping time St
export function pebblePath(x0, y0, St, w, R = 0.03) {
  let p = [x0, y0], q = [0, -1.5 * x0 - w]; const out = [[...p]], dt = 0.006;
  for (let i = 0; i < 5200; i++) {
    const r = Math.hypot(...p), k = 3 / (r * r * r), h = Math.min(dt, 0.05 * Math.pow(r, 1.5));
    // (the drag taken at the step's end: stiff where the stopping time is short)
    const ax = 2 * q[1] + 3 * p[0] - k * p[0], ay = -2 * q[0] - k * p[1], g = -1.5 * p[0] - w;
    q = [(q[0] + h * ax) / (1 + h / St), (q[1] + h * (ay + g / St)) / (1 + h / St)];
    p = [p[0] + h * q[0], p[1] + h * q[1]];
    if (i % 4 === 0) out.push([...p]);
    if (r < R) return { at: out, hit: true };
    if (Math.abs(p[1]) > 1.05 * Math.abs(y0) || Math.abs(p[0]) > 4) break;
  }
  return { at: out, hit: false };
}
// Of a way worked out at many places, those that a line through them needs: none of the others lies farther than `eps` from it, a third of
// a pixel (Douglas and Peucker). Evenly chosen ones left corners where the way bends most
function bend(at, eps = 0.0011) {
  const keep = new Set([0, at.length - 1]), look = (i, j) => {
    const [x, y] = at[i], u = at[j][0] - x, v = at[j][1] - y, l = Math.hypot(u, v) || 1e-9; let far = eps, k = 0;
    for (let n = i + 1; n < j; n++) { const d = Math.abs((at[n][0] - x) * v - (at[n][1] - y) * u) / l; if (d > far) { far = d; k = n; } }
    if (k) { keep.add(k); look(i, k); look(k, j); }
  };
  look(0, at.length - 1);
  return [...keep].sort((i, j) => i - j).map((i) => at[i]);
}
const along = (at, u) => { const x = clamp(u) * (at.length - 1), i = Math.min(at.length - 2, Math.floor(x)), f = x - i; return at[i].map((v, k) => v + (at[i + 1][k] - v) * f); };

// The cut face of a primitive meteorite: round chondrules of many sizes beside each other, none over another, and some larger ragged white
// inclusions, with matrix between them (about as much of each as in the CV chondrites: chondrules under a half of the face, inclusions
// some per cent; chosen for the eye, not counted from one stone). Within its crust, whose edge is lens.js's (the kind `stone`)
function slab() {
  const crust = (x, y) => { const a = Math.atan2(y, x); return 0.925 / (1.115 + 0.045 * Math.sin(2 * a + 1) + 0.03 * Math.sin(3 * a + 2)); };
  const out = [], free = (x, y, r) => Math.hypot(x, y) + r < crust(x, y) && out.every((g) => Math.hypot(g.x - x, g.y - y) > (g.kind === 'cai' ? 0.94 : 1) * g.r + r + 0.007);
  const TONES = [[0.40, 0.35, 0.28], [0.46, 0.42, 0.35], [0.33, 0.33, 0.29], [0.42, 0.31, 0.22], [0.50, 0.47, 0.42]];
  [[-0.4, 0.34, 0.22], [0.52, 0.12, 0.13], [-0.08, -0.6, 0.15], [0.28, 0.6, 0.08], [-0.62, -0.2, 0.06], [0.55, -0.4, 0.07]].forEach(([x, y, r], i) => out.push({ kind: 'cai', x, y, r: 1.16 * r, seed: 1.3 + 0.71 * i, t: 0, c: [0.66, 0.61, 0.56] }));
  for (let i = 0, k = 0; i < 5200 && k < 620; i++) {
    // (tried from the largest down: a few of 0.15, many of 0.02)
    const r = (0.017 + 0.15 * Math.pow(1 - i / 5200, 26) + 0.045 * Math.pow(1 - i / 5200, 4)) * (0.72 + 0.5 * rnd(i, 3, 121)), q = 0.88 * Math.sqrt(rnd(i, 1, 121)), w = TAU * rnd(i, 2, 121), x = q * Math.cos(w), y = q * Math.sin(w);
    if (!free(x, y, r)) continue;
    out.push({ kind: 'chon', x, y, r, seed: 0.37 + 6.1 * rnd(k, 4, 121), t: rnd(k, 5, 121), c: TONES[Math.floor(5 * rnd(k, 6, 121))] }); k++;
  }
  return out;
}

// The debris of a great impact on a planet of the radius R: each piece on a round way of its own within `far`, nearer to the plane as they
// meet; thrown out on one side, and all round before long
function debris(s, i, seed, R0, far) {
  const R = 1.12 * R0 + (far - 1.12 * R0) * Math.pow(rnd(i, 1, seed), 0.8), a = TAU * (0.12 + (0.36 + 0.64 * ss(0.6, 3.6, s)) * rnd(i, 2, seed)) + s * 0.95 * Math.pow(R / 0.5, -1.5), out = ss(0, 1.5 + 1.2 * rnd(i, 5, seed), s);
  return { R: mix(0.95 * R0, R, out), a, z: 0.22 * (rnd(i, 3, seed) - 0.5) * Math.exp(-s / 2.4) * out + 0.02 * (rnd(i, 4, seed) - 0.5) };
}

// (Neptune is only a little bluer than Uranus, both a pale greenish blue: the deep blue of well-known pictures was stretched, Irwin et al. 2024)

// (dust as it is beyond the snow line, ice and some rock, no two quite alike)
const speck = (j) => (rnd(j, 5, 52) < 0.3 ? [0.56, 0.42, 0.31] : mixC([0.4, 0.52, 0.64], [0.62, 0.68, 0.72], rnd(j, 1, 52))).map((v) => v * (0.62 + 0.4 * rnd(j, 4, 52)));
// the stages where it is the view from farther off
export const WIDE = new Set(['birth', 'life']);

export const CLOSEUPS = {
  // the cloud's core that the disk is in the middle of, some 10,000 au across: it falls together and goes on falling in, with the page's own
  // picture framed in it, to the same scale
  birth(b, t, o) {
    const k = ss(-3, 9, t), sunk = ss(0, 9, t), [w, h] = o.view || [190, 118];
    b.back = { a: [0.018, 0.02, 0.034], b: [0.038, 0.042, 0.062], haze: 0.6, stars: 3.2, glow: 0, flow: [0.004, 0.004] };
    // (denser to its middle, ever more so, and pressed flat across the axis it turns about; dark before the stars behind it, as such cores
    // are seen)
    // (flat: how thick along that axis for how wide; so much of it is seen as the disk leans)
    const { tilt, spin: up } = flat(o), q = mix(0.97, 0.63, sunk);
    b.add('core', 0, 0, -0.5, 1.02, { c: [0.13, 0.155, 0.225], seed: 3.4, tilt, spin: Math.sqrt(up * up + q * q * (1 - up * up)), lump: k });
    b.add('glow', 0, 0, 0.05, 0.24, { c: [1, 0.56, 0.26], a: 0.5 * k, heat: 0 }); b.add('glow', 0, 0, 0.06, 0.05, { c: [1, 0.96, 0.88], a: k });
    b.frame = [0, 0, w / 5000, h / 5000];
  },
  // a little of what is within the ring: gas, a mist, and in it the dust, single grains of a micrometre and a few that have met. (They are
  // the ones that stick in the stage of settling)
  matter(b, t, o) {
    // (a ball of it out of the disk, all the way round, so that it can be turned: what goes on along the orbit leaves it on one side and
    // comes in on the other)
    const to = lie(o), W = 1.3, on = way(to([0, 1, 0])), wrapped = (x) => ((x % (2 * W)) + 2 * W) % (2 * W) - W, edge = (p) => 1 - ss(0.98, 1.28, Math.hypot(...p));
    b.back = { ...COLD, haze: 1, flow: [0.05 * on[0] * on[2], 0.05 * on[1] * on[2]] };
    for (let i = 0; i < 80; i++) { const p = to([wrapped(2 * W * rnd(i, 1, 31)), wrapped(2 * W * rnd(i, 2, 31) + (0.05 + 0.03 * rnd(i, 4, 31)) * t), wrapped(2 * W * rnd(i, 3, 31)) + 0.05 * Math.sin(0.4 * t + i)]); b.add('puff', ...p, 0.3 + 0.25 * rnd(i, 5, 31), { c: mixC([0.36, 0.52, 0.9], [0.5, 0.62, 0.86], rnd(i, 6, 31)), a: 0.2 * edge(p) * (1 - 0.6 * ss(0, 0.8, p[2])), seed: i, heat: 0.5 }); }
    // (each a grain by itself, no two of one shape: two or three balls together were read as molecules. Evenly scattered, not by chance, so
    // that hardly one lies on another; how large it is, by chance, or they stand in rows)
    for (let i = 0; i < 230; i++) {
      const [x0, y0, z0] = [0.8191725134, 0.6710436067, 0.5497004779].map((g, j) => (0.5 + g * i + 0.05 * rnd(i, 11 + j, 31)) % 1), big = rnd(i, 14, 31), k = 0.009 + 0.062 * big ** 5 * (0.6 + 0.7 * rnd(i, 7, 31)), rock = rnd(i, 5, 31) < 0.35;
      const p = to([wrapped(2 * W * x0), wrapped(2 * W * y0 + (0.035 + 0.05 * big) * t), wrapped(2 * W * z0) + 0.03 * Math.sin(0.5 * t + 2.1 * i)]);
      b.add(rock ? 'rock' : 'ice', ...p, k, { c: rock ? [0.56, 0.4, 0.28] : mixC(ICE, PALE, 0.45 * rnd(i, 8, 31)), rough: 0.42, lump: 0.6, seed: i, tilt: 3 * rnd(i, 9, 31), spin: (0.25 + 0.3 * rnd(i, 10, 31)) * t + i, a: (0.5 + 0.5 * ss(-1, 0.4, p[2])) * edge(p) });
    }
  },
  // young stars of one age, the page's own framed among them: fewer and fewer still have their disks
  life(b, t, o) {
    const { years, fade } = clockOf('life', t), N = 26, tau = 2.5e6; b.rigid = true;
    b.back = { ...SPACE, haze: 0.5, a: [0.02, 0.022, 0.045], b: [0.05, 0.035, 0.055], flow: [0.004, 0.002] };
    const age = years || 3e5;
    for (let i = 0; i < N; i++) {
      const r = 0.175 * Math.sqrt(i + 0.6), a = 2.39996 * i + 0.4, x = r * Math.cos(a), y = r * Math.sin(a), left = i === 12 ? F.HOLE[1] : -tau * Math.log(((i * 11) % N + 0.5) / N), on = (1 - (i === 12 ? ss(F.HOLE[0], F.HOLE[1], age) : ss(0.93, 1, age / left))) * fade;   // (each goes within a small part of its age, as the gas's end does)
      if (i === 12) { const [w, h] = o.view || [1.6, 1], k = 0.16 / Math.max(w, h); b.frame = [x, y, k * w, k * h]; }   // (the one of the page's own picture, whose gas is gone at that age: form.js holeAt)
      // (some nearer, some farther, but for that one; its disk leans as the page's own does, seen as it is on the way in: 36 degrees over it)
      const z = i === 12 ? 0 : 1.2 * (rnd(i, 6, 41) - 0.5) * Math.sqrt(Math.max(0, 1 - r * r)), m = Math.pow(rnd(i, 5, 41), 2.6), size = 0.085 + 0.045 * rnd(i, 1, 41) + 0.045 * m, tone = mixC([1, 0.5, 0.26], [1, 0.9, 0.78], 1.5 * m), big = 0.7 + 0.75 * m;
      b.add('disk', x, y, z, size, { c: [0.95, 0.52, 0.25], a: on, seed: 9 * rnd(i, 4, 41), tilt: i === 12 ? 0 : TAU * rnd(i, 2, 41), spin: i === 12 ? HERE[2][2] : 0.25 + 0.7 * rnd(i, 3, 41), lump: 0.03 + 0.5 * (i === 12 ? ss(F.HOLE[0], F.HOLE[1], age) : ss(0.55, 1, age / left)) });
      b.add('glow', x, y, z + 0.01, 0.1 * big, { c: tone, a: 0.22 + 0.3 * m }); b.add('glow', x, y, z + 0.012, 0.042 * big, { c: tone, a: 0.8 }); b.add('glow', x, y, z + 0.02, 0.021 * big, { c: mixC(tone, [1, 1, 1], 0.55).map((v) => 2.4 * v) });
    }
  },
  // grains that stick, one after another, till they are as large as the graph has them at 3 au by now
  settle(b, t) {
    const { s, years, fade } = clockOf('settle', t), size = F.grown(years, 3, 1e-4, 3), line = b.memo('line', () => family(LEVELS, 11)), full = b.memo('full', () => { let lo = 0, hi = TIMES.settle.run; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (F.grown(clockOf('settle', m).years, 3, 1e-4, 3) < 3) lo = m; else hi = m; } return lo; });
    b.rigid = true; b.say(0, -0.8, 'size', size, fade);
    // (the size is the graph's. The meetings come evenly in time, for the eye, and end as it is full grown; at each what comes has grown as
    // much, so that it looks alike all the way: there are far fewer grains than in a real one)
    const lv = Math.min(LEVELS, LEVELS * Math.max(0, s - 0.2) / (full - 0.2)), k = Math.min(LEVELS - 1, Math.floor(lv)), f = lv - k, { A, B, d, C: mid, far, wide } = line[k];
    // (the frame draws back and comes to the middle of the two as they close in; the last turns on, whole)
    const e = ss(0.3, 1, f), K = 0.68 / mix(Math.max(3, far), Math.max(3, wide), e), O = mid.map((v) => v * e), w = 0.45 * Math.sin(0.16 * t), c = Math.cos(w), q = Math.sin(w);
    b.back = COLD;
    const put = (p, j, r = 1, shade = 1) => { const x = p[0] * c - p[2] * q, z = p[0] * q + p[2] * c; b.add('grain', x * K, p[1] * K, z * K, r * K * (0.86 + 0.26 * rnd(j, 2, 52)), { c: speck(j).map((v) => v * shade), a: fade }); };   // (not all of one size)
    const deep = (p, j, m) => mix(0.5, 1.1, ss(0.1, 0.8, Math.hypot(p[0] - m[0], p[1] - m[1], p[2] - m[2]) / wide));
    A.forEach((p, j) => put(p.map((v, i) => v - O[i]), j, 1, deep(p, j, O)));
    // (what comes turns a little on its way, and meets it as it will stay)
    const g = 1 - f, D = 2.6 * wide * g, T = 1.3 * g, tc = Math.cos(T), ts = Math.sin(T), M = line[k].M;
    B.forEach((p, j) => { const x = p[0] - M[0], y = p[1] - M[1]; put([M[0] + x * tc - y * ts + d[0] * D - O[0], M[1] + x * ts + y * tc + d[1] * D - O[1], p[2] + d[2] * D - O[2]], j + A.length, 1, deep(p, j, M)); });
    // (others go by behind, smaller ones too)
    for (let i = 0; i < 9; i++) {
      const T = 7 + 4 * rnd(i, 1, 54), go = rnd(i, 2, 54) + t / T, n = Math.floor(go), u = go - n, came = lv - u * T * LEVELS / full, mine = b.memo('other' + i, () => family(4, 60 + i)), l = Math.max(0, Math.min(4, Math.floor(came - 1.5 * rnd(i, n, 55)))), a = TAU * rnd(i, n, 56), v = [Math.cos(a), Math.sin(a)], y = 1.5 * rnd(i, n, 57) - 0.75, x = 2.9 * u - 1.45, r = 0.6 * K, m = 0.5 * t + i, mc = Math.cos(m), ms = Math.sin(m), z = -0.9 + 0.3 * rnd(i, n, 58), back = 1 - ss(0, 0.4, b.rot([v[0] * x - v[1] * y, v[1] * x + v[0] * y, z])[2]);   // (not across the two that meet, once they are turned about)
      for (const [j, p] of (l < 4 ? mine[l].A : [...mine[3].A, ...mine[3].B]).entries()) b.add('grain', v[0] * x - v[1] * y + r * (p[0] * mc - p[1] * ms), v[1] * x + v[0] * y + r * (p[0] * ms + p[1] * mc), z + r * p[2], r, { c: speck(j + 7 * i).map((h) => 0.5 * h), a: 0.9 * fade * back });
    }
    for (let i = 0; i < 26; i++) { const z = 1.2 * rnd(i, 3, 53) - 0.9; b.add('grain', ((rnd(i, 1, 53) * 2.6 + 0.05 * t) % 2.6) - 1.3, 2 * rnd(i, 2, 53) - 1 + 0.03 * Math.sin(t + i), z, 0.012, { c: DUST, a: 0.5 }); }
  },
  // icy pebbles that come in over the snow line, one after another: the ice goes off as vapour, small grains of rock are left and go on.
  // (The line stands in the middle, as within the ring; they come from the side away from the star)
  snow(b, t, o) {
    // (in: a place as far in toward the star from the line, along it and over it; what is foreshortened comes from the farther off)
    const l = Math.hypot(b.light[0], b.light[1]) || 1, d = [b.light[0] / l, b.light[1] / l], n = [-d[1], d[0]], lay = lie(o, 0.5), into = (x, y, z = 0) => lay([-x, y, z]), seenIn = Math.max(0.4, way(into(1, 0))[2]), seenOn = Math.max(0.4, way(into(0, 1))[2]), EVERY = 5.2, V = 0.4 / seenIn, FROM = -1.4 / seenIn;
    b.back = { a: [0.03, 0.06, 0.125], b: [0.43, 0.235, 0.12], haze: 0.7, stars: 0, glow: 0.45, flow: [0.06 * d[0], 0.06 * d[1]] };
    for (let i = 0, N = Math.round(15 / seenOn); i < N; i++) { const at = (x) => { const p = into(0.06 * x * x, x); return [p[0], p[1], p[2] - 0.3]; }, x = (-1.1 + 2.2 * i / N) / seenOn; b.way([at(x), at(x + 0.045), at(x + 0.09)], 0.009, [0.56, 0.86, 1], 0.75); }
    for (let k = Math.floor(t / EVERY); k > Math.floor(t / EVERY) - 2; k--) {
      const s = t - k * EVERY, warm = ss(3, 5.4, s), side = 0.1 * Math.sin(2.4 * k + 0.6), x = FROM + V * s, r = 0.37 * (1 - 0.5 * warm), O = into(x, side), q0 = 97 * (((k % 7) + 7) % 7);
      for (let i = 0; i < 40; i++) {   // (the vapour, off the side in the light, then left behind)
        const q = (rnd(i, 1, 61) + 0.42 * s) % 1, on = ss(2.9, 4, s) * (1 - ss(5.4, 6.6, s)), a = Math.PI * 0.95 * (2 * rnd(i, 2, 61) - 1), R = r * (0.75 + 0.7 * q), u = Math.cos(a) * R - 0.5 * q * q, v = Math.sin(a) * R;
        b.add('puff', O[0] + d[0] * u + n[0] * v, O[1] + d[1] * u + n[1] * v, O[2] + 0.1 + 0.3 * (rnd(i, 3, 61) - 0.5), 0.11 + 0.27 * q, { c: [0.6, 0.78, 0.95], a: 0.42 * on * Math.sin(Math.PI * q), seed: i, heat: 0.35 });
      }
      // (a pebble need not be one solid lump: grains of ice and of rock that stick together, with gaps between them, turning as one. The ice
      // goes from the outside in and first on the side in the light; a grain of rock is let go as the ice about it is gone)
      const all = b.memo('pebble', () => { const at = aggregate(430, 23), l = at.map((p) => Math.hypot(p[0], p[1], p[2])).sort((x, y) => x - y), R = l[Math.floor(0.93 * l.length)]; return at.map((p) => { const h = Math.hypot(p[0], p[1], p[2]); return { p: p.slice(0, 3).map((v) => v / R), h: h / R, k: 1 / R }; }); });
      const L = Math.hypot(...b.light), sun = b.light.map((v) => v / L), kc = Math.cos(0.4), ks = Math.sin(0.4), turn = (p, at) => { const w = 0.35 * at + q0, c = Math.cos(w), e = Math.sin(w), x = c * p[0] + e * p[2], z = -e * p[0] + c * p[2]; return b.rot([kc * x - ks * p[1], ks * x + kc * p[1], z]); };
      all.forEach(({ p, h, k: g }, i) => {
        const rock = rnd(i, 5, 62) < 0.36, near = turn(p, 4), lit = (near[0] * sun[0] + near[1] * sun[1] + near[2] * sun[2]) / (h || 1), go = 3 + 1.9 * (1 - Math.min(1, h)) + 0.55 * (1 - lit) * 0.5 + 0.5 * rnd(i, 3, 62), e = s - go, was = Math.min(s, go), m = turn(p, was), r0 = 0.37 * g * (0.9 + 0.75 * rnd(i, 6, 62) ** 2.2);
        const now = (m[0] * sun[0] + m[1] * sun[1] + m[2] * sun[2]) / (h || 1), shade = mix(0.34, 1.12, ss(0.2, 0.95, h)) * mix(0.42, 1.1, ss(-0.8, 0.55, now));
        if (!rock) { const left = 1 - ss(-0.7, 0.2, e); b.add('ice', O[0] + 0.37 * m[0], O[1] + 0.37 * m[1], O[2] + 0.37 * m[2], 1.22 * r0 * left, { rough: 0.35, lump: 0.6, seed: i, tilt: 3 * rnd(i, 8, 62), spin: i + 0.35 * was, c: mixC(ICE, [0.86, 0.95, 1.05], 0.5 * rnd(i, 7, 62)).map((v) => 1.08 * v * shade), a: ss(0, 0.2, left) }); return; }
        const free = ss(0, 0.8, e), out = e > 0 ? (0.05 + 0.16 * rnd(i, 4, 62)) * e : 0, n = [0, 1, 2].map((j) => m[j] * (0.37 + out / (h + 0.25)));
        b.add('rock', O[0] + n[0], O[1] + n[1], O[2] + n[2], 1.1 * r0 * mix(1, 0.7, free), { rough: 0.5, lump: 0.6, seed: i, tilt: 3 * rnd(i, 8, 62), spin: i + 0.35 * s, c: mixC(ROCK, WARM, 0.25 * free).map((v) => v * mix(1.15 * shade, 1.6, free)) });
      });
    }
  },
  // a boulder in the headwind, which comes along its orbit: from where it is going, not from the star.
  // (Beyond the snow line half of it is ice)
  drift(b, t, o = {}) {
    const to = lie(o, 0.6), go = ([x, y, z]) => to([y, x, z]), far = 1.2 / Math.max(0.45, way(go([1, 0, 0]))[2]);   // (x: on along its orbit, y: out from the star, z: up; far: where the gas comes into sight)
    const R = 0.37, sway = [0.1 + 0.012 * Math.sin(0.9 * t), -0.02 + 0.015 * Math.sin(1.3 * t), 0];
    // (the one that the ring follows, all the way: from the cold, past the snow line, to the star, where it is lost; then its way again)
    const { s, fade } = clockOf('drift', t), { run, hold } = TIMES.drift, warm = s < run ? 1 - ss(0.7, 2.6, o.R ?? 5) : 1 - ss(0, hold, s - run), hot = { a: [0.16, 0.075, 0.035], b: [0.5, 0.27, 0.13] };
    b.back = { ...COLD, a: mixC(COLD.a, hot.a, warm), b: mixC(COLD.b, hot.b, warm), haze: 0.85, flow: [0, 0] };
    b.add('rock', ...go(sway), R, { c: mixC(mixC(ROCK, [0.4, 0.46, 0.52], 0.6 * F.icy(o.R ?? 5)), [0.86, 0.42, 0.2], 0.55 * warm), rough: 0.95, lump: 0.42, seed: 7, tilt: 0.5, spin: 0.3 * t, a: ss(0, 0.6, s) * (1 - ss(run - 0.5, run, s)) });
    for (let i = 0; i < 120; i++) {   // (the gas, from the front: it parts round the body)
      const T = (1.5 + 1.1 * rnd(i, 1, 71)) * far / 1.2, run = rnd(i, 2, 71) + t / T, u = run % 1, k = Math.floor(run), y0 = 2.4 * rnd(i, k, 72) - 1.2, z0 = 1.9 * (rnd(i, k, 73) - 0.5);
      const at = (x) => { const h = Math.hypot(y0, z0) || 1e-3, w = Math.sqrt(h * h + R * R * 1.18 * Math.exp(-((x - sway[0]) ** 2) / (x > sway[0] ? 0.09 : 0.3))) / h; return [x, y0 * w + (x < sway[0] ? 0.03 * Math.sin(9 * x + 3 * t + i) * ss(0, 0.5, sway[0] - x) : 0), z0 * w]; };
      const x = far * (1 - 2 * u), A = go(at(x)), B = go(at(x + 0.17));
      b.streak(A, B, 0.0055, mixC(mixC(GAS, [0.8, 0.9, 1], 0.4), [1, 0.78, 0.52], 0.8 * warm), 0.75 * Math.sin(Math.PI * u) * mix(0.5, 1, ss(-0.4, 0, A[2])), { thin: 0.3 });
    }
    for (let i = 0; i < 40; i++) { const u = (rnd(i, 1, 74) + 0.35 * t) % 1, y = 2 * rnd(i, 2, 74) - 1; b.add('grain', ...go([far * (1 - 2 * u), y, 1.6 * (rnd(i, 3, 74) - 0.5)]), 0.008, { c: DUST, a: 0.6 }); }
  },
  // where the pressure is the highest: pebbles come to it, most from outside, some from the gap's side, stop there and gather. (Laid as the
  // ring of them lies in the page's picture. How quickly they come is drawn; that those farther out fall behind and those inside go ahead
  // is the orbits' own shear)
  trap(b, t, o) {
    const W = 0.3, SPAN = 1.4 * W, at = patch(o, W), SPIN = 0.42, q = M.qOfM(1), gap = M.gapDepth({ a: 5.2, q, amp: 1 }), top = M.trapOf(gap, 5.2, [], q).R;
    const lnP = (R) => M.lnPressJS(top * R) + M.gapLnJS(top * R, gap, 5.2, q), most = lnP(1), press = (R) => Math.exp(lnP(R) - most);
    b.back = { a: [0.012, 0.018, 0.034], b: [0.03, 0.042, 0.07], haze: 0.5, stars: 0, glow: 0, flow: [0.02, 0.02] };
    // (the gas, by its pressure, the model's own (lnPressJS), over that at the ring: a bank of it along the orbit, steep to the gap's side)
    for (let i = 0; i < 110; i++) { const R = 1 + W * (2.7 * ((0.5 + 0.7548776662 * i) % 1) - 1.35), w = 2 * SPAN, a = ((w * ((0.5 + 0.5698402910 * i) % 1) + (Math.pow(R, -1.5) - 1) * SPIN * t) % w + w) % w - SPAN, p = at(R, a); b.add('puff', p[0], p[1], p[2] - 0.35, 0.34, { c: [0.34, 0.47, 0.78], a: 0.42 * press(R) * ss(SPAN, 0.7 * SPAN, Math.abs(a)), seed: i, heat: 0.3 }); }
    for (let i = 0; i <= 26; i++) { const p = at(1, SPAN * (i / 13 - 1)); b.add('glow', p[0], p[1], p[2] - 0.3, 0.24, { c: [0.5, 0.68, 1], a: 0.2 }); }
    for (let i = 0; i < 470; i++) {
      const T = 9 + 5 * rnd(i, 1, 171), go = rnd(i, 2, 171) + t / T, u = go % 1, n = Math.floor(go), x0 = rnd(i, n, 172) < 0.16 ? -0.21 : 0.44, a1 = SPAN * (2 * rnd(i, n, 173) - 1), off = 0.035 * (rnd(i, n, 174) + rnd(i, n, 175) - 1), up = 0.05 * (rnd(i, n, 176) - 0.5), big = rnd(i, 3, 171) ** 4;
      const way = (v) => { const x = x0 * Math.exp(-5.5 * v); return at(1 + x + off * ss(0.25, 0.5, v), a1 + 1.5 * SPIN * x * T / 5.5, up * (1 - 0.6 * ss(0, 0.6, v))); }, p = way(u), on = ss(0, 0.06, u) * (1 - ss(0.92, 1, u));
      if (Math.hypot(p[0], p[1]) > 1.1) continue;
      if (u < 0.4 && x0) b.trail([0, 0.016, 0.034, 0.055].map((d) => way(Math.max(0, u - d))), 0.0052, [0.55, 0.76, 1], 0.55 * on * (1 - ss(0.28, 0.4, u)), { point: false });
      b.add(big > 0.2 ? 'ice' : 'grain', ...p, 0.011 + 0.03 * big, { c: big > 0.2 ? ICE : mixC(ICE, [0.8, 0.86, 0.95], rnd(i, 4, 171)), rough: 0.5, lump: 0.3, seed: i, spin: 0.6 * t + i, a: on });
    }
  },
  // a crowd of pebbles that falls together under its own gravity into a pair of lobes
  clump(b, t) {
    // (in step with the planetesimal that it follows in the disk, solids.js HERO: a body from about 8.6 s on)
    const { s: now, fade } = clockOf('clump', t), s = now - 2.4, k = ss(0.5, 6.2, s), body = ss(4.6, 6.6, s), turn = 0.35 * s + 1.7 * ss(1, 7, s), put = lay(0.75, 0.25);
    b.back = { ...COLD, flow: [0.06, 0.01] }; b.rigid = true;
    const lobes = [[-0.17, 0.235], [0.2, 0.175]].map(([x, r]) => [put([x * Math.cos(turn), x * Math.sin(turn), 0]), r]);
    lobes.forEach(([p, r], i) => b.add('rock', ...p, r * mix(0.55, 1, body), { c: [0.5, 0.3, 0.2], rough: 0.8, lump: 0.3, seed: 3 + 5 * i, tilt: 0.75, spin: turn, a: fade * ss(4.2, 5.4, s) }));
    for (let i = 0; i < 1150; i++) {
      const near = rnd(i, 4, 81) < 0.62 ? 0 : 1, d = dir(rnd(i, 1, 81), rnd(i, 2, 81)), r0 = 0.35 + 0.75 * Math.cbrt(rnd(i, 3, 81)), stay = rnd(i, 6, 81) < 0.1, [P, R] = lobes[near], q = Math.pow(k, 1 + 1.3 * rnd(i, 5, 81)), f = stay ? 0.35 * q : q;
      const a = Math.atan2(d[1], d[0]) + turn * (0.6 + 0.8 * f) + 0.25 * s * (1 - r0), c = r0 * Math.hypot(d[0], d[1]), far = put([c * Math.cos(a), c * Math.sin(a), r0 * d[2] * 0.75 * (1 - 0.3 * f)]);
      const gone = stay ? 0 : ss(5.2, 7.2 + 1.6 * rnd(i, 9, 81), s), p = far.map((x, j) => mix(x, P[j] + 0.9 * R * d[j], f));   // (those that the body takes in grow small on it: faded, they looked like frosted glass)
      b.add(i % 5 ? 'grain' : 'ice', p[0], p[1], p[2], (0.008 + 0.015 * Math.pow(rnd(i, 7, 81), 2)) * (1 - gone), { c: i % 5 ? mixC(ICE, DUST, rnd(i, 8, 81)) : ICE, rough: 0.4, lump: 0.3, seed: i, a: fade * (1 - ss(0.4, 0.75, gone)) });
    }
  },
  // a big one bends the small ones' ways to itself: more meet it than it would sweep up by its size
  oligarch(b, t, o) {
    // (laid by the directions there: x out from the star, y on along its orbit. Seen from the protoplanet, bodies farther out than it
    // fall behind, so they come from ahead of it; those farther in go faster and come from behind. Each as of two bodies only, all at one
    // speed, 0.45 of what it takes to leave the big one: so it catches from 2.4 times its own radius. Their orbits lean and are not round, so
    // they come from any direction, more or less that way)
    const to = lie(o, 0.6), on = way(to([0, 1, 0])), long = 1 / Math.max(0.4, on[2]), R = 0.21, gm = 0.067, v = 0.45 * Math.sqrt(2 * gm / R), lay = ([x, y, z], side) => (side > 0 ? [y, -x, z] : [-y, x, z]), turned = (at, w) => at.map(([x, y, z]) => [x * Math.cos(w) - y * Math.sin(w), x * Math.sin(w) + y * Math.cos(w), z]);
    b.back = { ...COLD, haze: 0.45, stars: 0.5, flow: [-0.05 * on[0] * on[2], -0.05 * on[1] * on[2]] };
    // (its orbit, a line on which it moves on: the marks fall behind it; and the way it goes)
    const D = 0.17, orbit = (y) => to([-0.07 * y * y, y, 0]);
    for (let y = 1.2 * long - ((0.16 * t) % D); y > -1.2 * long; y -= D) if (Math.abs(y) > R + 0.02) b.way([orbit(y), orbit(y - 0.45 * D)], 0.0055, [0.92, 0.95, 1], 0.42);
    { const k = ss(0.15, 0.4, on[2]), d = 0.7 + 0.2 * Math.abs(on[0]); b.arrow(orbit((R + 0.07) * long), orbit((R + 0.42) * long), 0.013, [1, 0.8, 0.5], 0.95 * k); b.say(d * on[0], d * on[1], 'ahead', null, k); } starward(b, o);
    b.add('rock', 0, 0, 0, R, { c: [0.5, 0.38, 0.3], rough: 0.9, lump: 0.05, seed: 3, tilt: 0.3, spin: 0.12 * t });
    // (whole ways past it, from as many directions: those that meet it, those that go by. The bodies go along these and no others, so that
    // each is seen to be turned by the pull: on ways of their own, not drawn, they looked as if they went anywhere)
    const ways = b.memo('ways', () => [1, -1].flatMap((side) => [0.12, 0.3, 0.46, 0.62, 0.9].map((y, j) => {
      // (each in a plane of its own, which leans about the way that it comes)
      const { at, hit } = pass(y, 0, v, gm, 0.97 * R, 2.3), w = 0.5 * ([3, 0, 4, 1, 2][j] - 2) + 0.12 * side, g = [0.55, -0.4, 0.2, -0.55, 0.35][j] * side, from = [Math.sin(w), -Math.cos(w)], lean = ([x, y]) => { const a = x * from[0] + y * from[1], c = x * from[1] - y * from[0], q = c * Math.cos(g); return [a * from[0] + q * from[1], a * from[1] - q * from[0], c * Math.sin(g)]; };
      const own = turned(at.map((p) => lay(p, side)), w).map(lean); return { hit, at: own, pts: bend(own) };
    })));
    for (const { pts, hit } of ways) b.way(pts.map(to), 0.0042, hit ? WARM : [0.5, 0.62, 0.85], hit ? 0.5 : 0.3);
    ways.forEach(({ at, hit }, i) => {
      const T = at.length * 0.012, wait = hit ? 0.8 : 0.4, n = Math.max(2, Math.round(T / 1.5)), turn = T + wait;
      for (let k = 0; k < n; k++) {
        const s = (t * 0.9 + (k + 0.6 * rnd(i, k, 91)) * turn / n + 3 * i) % turn, seed = 10 * i + k;
        if (s < T) {
          const j = s / T, p = to(along(at, j)), on = ss(0, 0.06, j) * (hit ? 1 : 1 - ss(0.94, 1, j)), c = hit ? WARM : [0.6, 0.72, 0.95];
          b.trail([0, 1, 2, 3, 4].map((m) => to(along(at, Math.max(0, j - 0.009 * m)))), 0.0062, c, 0.7 * on, { point: false });
          b.add('rock', ...p, 0.018 + 0.014 * rnd(seed, 5, 91), { c: DARK.map((x) => x * 1.7), rough: 0.7, lump: 0.45, seed, spin: t, a: on });
        } else if (hit) { const e = (s - T) / 0.5, p = to(at.at(-1)); b.add('glow', p[0], p[1], p[2] + 0.12, 0.045 + 0.05 * e, { c: [1, 0.72, 0.42], a: 0.8 * (1 - ss(0, 1, e)) }); }
      }
    });
  },
  // pebbles past a protoplanet: the gas slows those that come near, and they fall in, winding round it. (Laid by the
  // directions there: those farther out than it fall behind it, and those farther in go ahead)
  pebble(b, t, o) {
    // (since when it holds them off, s, as in the disk: solids.js)
    const since = clockOf('pebble', t).s - b.memo('stop', () => pebblesStop()), few = 1 - 0.65 * ss(0, 2.5, since), to = lie(o, 0.6), star = starward(b, o); b.say(0, star[1] > 0 ? -0.72 : 0.72, 'held', null, ss(2, 3, since) * clockOf('pebble', t).fade);
    const k = 0.52, ways = b.memo('peb', () => Array.from({ length: 78 }, (_, i) => { const side = i % 3 ? 1 : -1, far = i >= 48, x = side > 0 ? (far ? 2.2 : 0.12) + (far ? 1.4 : 2.1) * rnd(i, 1, 101) : -(far ? 2 : 0.5) - (far ? 1.6 : 1.5) * rnd(i, 1, 101); return pebblePath(x, 4.2 * side, 0.12, 0.35); })), on = to([0, 0.05, 0]);
    b.back = { ...COLD, flow: [on[0], on[1]] };
    // (whole ways past it, evenly spaced: those that it catches, those that go by)
    const lines = b.memo('lines', () => [-3.6, -3.15, -2.72, -2.32, -1.95, -1.6, -1.27, -0.97, -0.7, -0.45, 0.18, 0.34, 0.5, 0.68, 0.88, 1.1, 1.34, 1.6, 1.88, 2.18, 2.5, 2.85, 3.22, 3.6].map((x) => {
      const { at, hit } = pebblePath(x, x > 0 ? 4.2 : -4.2, 0.12, 0.35);
      return { pts: bend(at.map(([u, v]) => [k * u, k * v, 0])), hit };
    }));
    for (const { pts, hit } of lines) b.way(pts.map(to), 0.0042, hit ? WARM : [0.5, 0.68, 0.95], (hit ? 0.5 : 0.3) * few);
    b.add('glow', 0, 0, 0, 0.42, { c: [0.9, 0.5, 0.25], a: 0.3 * few });
    b.add('molten', 0, 0, 0, 0.105, { c: [0.42, 0.33, 0.27], heat: 0.4, rough: 0.7, seed: 8, tilt: 0.3, spin: 0.3 * t });
    ways.forEach(({ at, hit }, i) => {
      for (let n = 0; n < 2; n++) {
        const T = 1.6 + at.length / 170, j = (t / T + rnd(i, 2, 101) + n / 2) % 1; if (since > j * T) continue;   // (it would have set out since then)
        const z = 0.12 * (rnd(i, 3, 101) - 0.5) * (1 - j), on = ss(0, 0.08, j) * (hit ? 1 - ss(0.985, 1, j) : 1 - ss(0.9, 1, j)), at3 = (u) => { const p = along(at, u); return to([p[0] * k, p[1] * k, z]); };
        const p = at3(j), c = hit ? WARM : [0.62, 0.8, 1], d = 0.009;
        b.trail([0, 1, 2, 3, 4].map((q) => at3(j - q * d)), 0.0065, c, (hit ? 0.85 : 0.5) * on, { point: false });
        b.add('grain', ...p, 0.015, { c: hit ? [1.4, 0.95, 0.6] : [0.9, 1.1, 1.3], a: on });
      }
    });
  },
  // gas onto a core: an envelope that shrinks under its own weight, then a giant (o.m: its mass so far, in Earth masses)
  gas(b, t, o) {
    const m = o.m || 10, big = ss(25, 110, m), r = mix(0.1, 0.4, ss(30, 318, m)), put = lie(o);
    b.back = { ...COLD, haze: 0.8, flow: [0.03, 0.02] };
    for (const half of [1, 2]) b.add('disk', 0, 0, half === 1 ? 0.03 : -0.03, 0.92, { c: [0.85, 0.5, 0.28], a: 0.75 * big, ...flat(o), lump: 1.14 * r / 0.92, hue: half });
    // (the envelope: as thick on every side, its places evenly spread over a ball; inside it is hot, and hides the core more and more)
    const thin = 1 - ss(60, 150, m);
    for (let i = 0; i < 44; i++) { const y = 1 - 2 * (i + 0.5) / 44, q = Math.sqrt(1 - y * y), w = 2.39996 * i + 0.2 * t, R = (0.2 + 0.14 * rnd(i, 3, 111)) * (1 - 0.3 * big); b.add('puff', q * Math.cos(w) * R, y * R, q * Math.sin(w) * R, 0.27, { c: mixC([0.46, 0.6, 0.95], [1, 0.66, 0.42], 0.5 * big), a: 0.3 * thin, seed: i, heat: 0.25 }); }
    b.add('glow', 0, 0, 0.36, 0.46, { c: [1, 0.5, 0.2], a: 0.5 * thin }); b.add('glow', 0, 0, 0.37, 0.2, { c: [1, 0.74, 0.46], a: (0.35 + 0.55 * big) * thin, heat: 0.5 * big });
    b.add('molten', 0, 0, 0.32, 0.1, { c: [0.4, 0.3, 0.25], heat: 0.34, rough: 0.6, seed: 5, spin: 0.2 * t, a: 1 - ss(22, 55, m) });
    b.add('giant', 0, 0, 0.01, r, { ...JUPITER, heat: 0.34 * (1 - ss(150, 330, m)) + 0.05, seed: 1, tilt: -0.2, spin: 0.35 * t, a: big });
    const flow = 0.45 + 0.55 * big;
    for (let i = 0; i < 190; i++) {
      const T = 2.2 + 1.4 * rnd(i, 1, 112), go = rnd(i, 2, 112) + t / T, u = go % 1, n = Math.floor(go), a0 = TAU * rnd(i, n, 113), up = (0.6 + 0.6 * rnd(i, n, 114)) * (i % 5 < 3 ? 1 : -1);   // (down from high over the plane and under it, as in the disk)
      const at = (v) => { const x = clamp(v), R = mix(1.1, r * 0.98, 1 - Math.pow(1 - x, 1.7)), a = a0 + 0.8 * x + 3.6 * x ** 3; return put([R * Math.cos(a), R * Math.sin(a), up * (1 - ss(-0.25, 0.75, x))]); };
      const p = at(u);
      b.trail([0, 1, 2, 3, 4, 5].map((j) => at(u - 0.022 * j)), 0.0046, mixC([0.42, 0.62, 1], WARM, 0.85 * u), 0.8 * flow * ss(0, 0.15, u) * (1 - ss(0.93, 1, u)) * (p[2] > 0 ? 0.12 + 0.88 * ss(r, 1.35 * r, Math.hypot(p[0], p[1])) : 1));   // (what comes down before the planet leaves its face free)
    }
  },
  // a piece of the disk itself that falls together: a giant at once, without a core
  unstable(b, t, o) {
    // (in step with the second of the disk's clumps, solids.js clumpsAt)
    const s = Math.max(0, t - TIMES.unstable.wait), born = clumpsAt(s)[1].born, fade = 1, k = ss(born - 2.6, born + 3, s), ball = ss(born + 1.8, born + 4.4, s), put = lie(o);
    b.back = { ...COLD, haze: 0.9, flow: [0.08, 0.02] };
    for (let i = 0; i < 120; i++) {
      const q = rnd(i, 1, 121), R0 = 0.12 + 0.95 * Math.sqrt(q), R = mix(R0, 0.1 + 0.5 * R0 * (1 - 0.35 * ball), k), a = TAU * rnd(i, 2, 121) + (0.5 * s + 2.2 * k) * Math.pow(0.3 / Math.max(R, 0.16), 0.75), arm = 1 + 0.22 * Math.sin(2 * a - 5 * R + 1.2 * s) * (1 - k);
      const p = put([R * arm * 1.15 * Math.cos(a), R * arm * Math.sin(a), 0.3 * (rnd(i, 3, 121) - 0.5) * R]);
      b.add('puff', p[0], p[1], p[2], mix(0.34, 0.24, k), { c: mixC([0.4, 0.52, 0.85], [1, 0.62, 0.36], k * (1 - R)), a: 0.4 * fade * (1 - 0.45 * ball) * (1 - 0.75 * ball * ss(0, 0.1, p[2]) * ss(0.36, 0.22, Math.hypot(p[0], p[1]))), seed: i });
    }
    // (some of the gas on its way, with the way it came: as the puffs go)
    for (let i = 0; i < 130; i++) {
      const R0 = 0.14 + 0.95 * Math.sqrt(rnd(i, 1, 122)), z = 0.12 * (rnd(i, 3, 122) - 0.5), way = (x) => { const y = Math.max(0, x), k = ss(born - 2.6, born + 3, y), R = mix(R0, 0.24 + 0.45 * R0, k), a = TAU * rnd(i, 2, 122) + (0.5 * y + 2.2 * k) * Math.pow(0.3 / R, 0.75); return put([R * Math.cos(a), R * Math.sin(a), z]); };
      b.trail([0, 0.2, 0.42, 0.68].map((d) => way(s - d)), 0.0042, mixC([0.62, 0.72, 1], WARM, 0.8 * k * (1 - R0)), 0.5 * fade * ss(0.2, 0.42, R0));
    }
    b.add('glow', 0, 0, 0.02, 0.62, { c: [1, 0.5, 0.2], a: 0.85 * ss(born - 0.5, born + 3, s) * fade });
    b.add('giant', 0, 0, 0.05, 0.3 * mix(0.6, 1, ball), { c: [0.95, 0.66, 0.46], lump: 0.05, heat: 0.5, seed: 6, tilt: 0.2, spin: 0.8 * t, a: ball * fade });
  },
  // the two waves that the planet raises in the gas, and which way each pulls it: the one inside its orbit runs ahead of it and pulls it on,
  // the one outside trails and pulls it back, the more strongly (Kley & Nelson 2012). (Laid as the planet's surroundings lie in the page's
  // picture; the waves' shape, that of the picture, by the thickness that is drawn, and how much gas there is across the gap are the model's)
  migrate(b, t, o) {
    const W = 0.42, SPAN = 1.5 * W, at = patch(o, W), SPIN = 0.5, h = M.Hof(5.2) / 5.2, q = M.qOfM(1), gap = M.gapDepth({ a: 5.2, q, amp: 1 }), gas = (R) => Math.exp(M.gapLnJS(5.2 * R, gap, 5.2, q));
    const crest = (R) => Math.sign(R - 1) * (4.8 - 4 * Math.pow(R, -0.25) - 0.8 * Math.pow(R, 1.25)) / h;   // (how far round from the planet, rad: disk3d-model.js wake1)
    b.back = { ...COLD, a: [0.012, 0.018, 0.034], b: [0.03, 0.042, 0.07], haze: 0.35, glow: 0, flow: [0, 0] };
    for (let i = 0; i < 120; i++) { const R = 1 + W * (2.8 * ((0.5 + 0.7548776662 * i) % 1) - 1.4), w = 2 * SPAN, a = ((w * ((0.5 + 0.5698402910 * i) % 1) + (Math.pow(R, -1.5) - 1) * SPIN * t) % w + w) % w - SPAN, p = at(R, a); b.add('puff', p[0], p[1], p[2] - 0.35, 0.3, { c: [0.34, 0.47, 0.78], a: 0.5 * Math.sqrt(gas(R)) * ss(SPAN, 0.75 * SPAN, Math.abs(a)), seed: i, heat: 0.3 }); }
    const arms = b.memo('arms', () => [1, -1].map((side) => { const out = []; for (let x = 0.03, last = 0; x < W * 1.4; x += 0.0015) { const R = 1 + side * x, a = crest(R); if (Math.abs(a) > SPAN) break; if (Math.hypot(a - last, 0) > 0.018) { out.push([R, a]); last = a; } } return out; }));
    for (const arm of arms) for (const [R, a] of arm) { const p = at(R, a), on = ss(0.02, 0.12, Math.abs(a)); b.add('glow', p[0], p[1], p[2] - 0.2, 0.15, { c: [0.45, 0.62, 1], a: 0.16 * on }); b.add('glow', p[0], p[1], p[2] - 0.2, 0.06, { c: [0.75, 0.88, 1], a: 0.22 * on }); }
    // (the gas goes by, ahead of the planet inside its orbit, falling behind outside, and is bright as it crosses a wave)
    for (let i = 0; i < 520; i++) {
      const R = 1 + W * (2.6 * rnd(i, 1, 181) - 1.3), rate = (Math.pow(R, -1.5) - 1) * SPIN, w = 2 * SPAN, a = ((w * rnd(i, 2, 181) + rate * t) % w + w) % w - SPAN, d = (a - crest(R)) * R * 0.3, lit = Math.exp(-((d / 0.022) ** 2)), z = 0.03 * (rnd(i, 3, 181) - 0.5);
      b.streak(at(R, a, z), at(R, a - 0.45 * rate - 0.004 * Math.sign(rate), z), 0.0042 + 0.003 * lit, mixC([0.4, 0.55, 0.92], [0.85, 0.93, 1], lit), (0.18 + 0.5 * Math.sqrt(gas(R)) + 0.4 * lit) * ss(SPAN, 0.8 * SPAN, Math.abs(a)));
    }
    b.way(Array.from({ length: 25 }, (_, i) => at(1, SPAN * (i / 12 - 1))), 0.0045, [0.9, 0.93, 1], 0.3);
    b.add('giant', 0, 0, 0.05, 0.12, { ...JUPITER, seed: 1, tilt: 0.1, spin: 0.35 * t, heat: 0.05 });
    // (the pulls: to each wave; how long they are is drawn, only that the one behind wins is meant. The words beside them, clear of the
    // orbit: of the one inside it on the star's side, of the one outside on the other)
    const star = at(0.9, 0);
    for (const [arm, tip, key, half] of [[arms[1], 0.42, 'on', 0.3], [arms[0], 0.66, 'back', 0.46]]) {
      const p = arm.map(([R, a]) => at(R, a)).find(([x, y]) => Math.hypot(x, y) > tip) || at(...arm.at(-1)), l = Math.hypot(p[0], p[1]), u = [p[0] / l, p[1] / l], k = (key === 'on' ? 1 : -1) * Math.sign(u[0] * star[1] - u[1] * star[0]), n = [-k * u[1], k * u[0]], along = Math.max(0.8 * tip, (half + 0.18) * Math.abs(u[0])), off = 0.12 * Math.abs(n[1]) + (half + 0.05) * Math.abs(n[0]);
      b.arrow([0.16 * u[0], 0.16 * u[1], 0.4], [tip * u[0], tip * u[1], 0.4], 0.013, [1, 0.8, 0.5], 0.95); b.say(along * u[0] + off * n[0], along * u[1] + off * n[1], key);
    }
  },
  // two protoplanets that meet
  impact(b, t) {
    // (in step with the impacts on the largest planet's way, which it follows in the disk, solids.js hitsSeen; between two of them the one
    // that has merged gives way to the next two)
    const { s, fade: all } = clockOf('impact', t), hits = hitsSeen(), LEAD = 2.6, n = hits.findLastIndex((h) => s >= h - (h === hits[0] ? 1e9 : LEAD)), e = s - hits[n], next = hits[n + 1] - LEAD;
    const fade = all * (n ? ss(-LEAD, 0.5 - LEAD, e) : 1) * (next ? 1 - ss(next - 0.6, next, s) : 1), hot = e < 0 ? 0 : (0.1 * ss(0, 0.5, e) + 0.42 * ss(0.1, 1.9, e)) * Math.exp(-Math.max(0, e - 1.9) / 4);
    b.back = { ...SPACE, glow: 0.5 }; b.tint = NIGHT; b.rigid = true;
    const d = 2.4 * (1 - Math.exp(Math.min(0, e) / 2.4)), A = [-0.16 - 0.17 * d, 0.03 + 0.025 * d, 0], B = [0.3 + 0.36 * d, -0.06 + 0.34 * d, 0.05], sink = ss(0, 1.1, e), one = [0, 0, 0];
    const p = A.map((v, i) => mix(v, one[i], sink)), q = B.map((v, i) => mix(v, one[i], sink)); b.into = [...p, mix(0.3, 0.345, sink)];
    b.add('molten', ...p, mix(0.3, 0.345, sink), { c: [0.4, 0.3, 0.25], heat: hot, rough: 0.8, seed: 2, tilt: 0.3, spin: 0.2 * t, a: fade });
    b.add('molten', ...q, 0.21, { c: [0.45, 0.33, 0.27], heat: hot, rough: 0.8, seed: 9, tilt: -0.2, spin: -0.3 * t, a: fade * (1 - ss(0.8, 1.25, e)) });
    if (e > 0) {
      // (N: the line between the two where they meet, at C; U, V: across it. What is thrown out leaves the edge of where they touch, which
      // widens, as a curtain that leans to the smaller one's side; it slows, and most of it falls back)
      const N = [0.976, -0.191, 0.106], U = [0.191, 0.982, 0], V = [-0.104, 0.02, 0.995], C = [0.133, -0.027, 0.032], out = (w, u, n) => C.map((c, j) => c + u * (Math.cos(w) * U[j] + Math.sin(w) * V[j]) + n * N[j]);
      b.add('glow', ...C, 0.35 + 0.9 * ss(0, 0.8, e), { c: [1, 0.72, 0.4], a: 0.8 * Math.exp(-e / 0.55) }); b.add('glow', C[0], C[1], 0.1, 0.2, { c: [1, 0.95, 0.85], a: 0.9 * Math.exp(-e / 0.22) });
      b.add('glow', 0, 0, -0.1, 0.75, { c: [1, 0.35, 0.1], a: 0.6 * hot * fade });
      for (let i = 0; i < 260; i++) {
        const w = TAU * rnd(i, 1, 141), e0 = 0.5 * Math.pow(rnd(i, 7, 141), 1.5), x = e - e0, r0 = 0.19 * Math.sqrt(e0 / 0.5), lean = 0.12 + 0.75 * rnd(i, 3, 141), v = (0.2 + 0.95 * Math.pow(rnd(i, 2, 141), 2.2)) * (1 - 0.5 * e0), g = 0.13;
        const on = (1 - ss(0.5, 1, x / Math.min(5.5, v / g))) * ss(0, 0.05, x) * fade;
        if (!(on > 0.01)) continue;
        const go = (y) => { const d = Math.max(0, v * y - g * y * y); return out(w, r0 + d * Math.cos(lean), d * Math.sin(lean)); };
        const h = Math.exp(-x / (0.9 + 1.4 * rnd(i, 4, 141))), c = [0.3 + 1.2 * h, 0.16 + 0.5 * h * h, 0.11 + 0.16 * h * h * h], P = go(x);
        b.trail([0, 0.05, 0.11, 0.18].map((d) => go(Math.max(0, x - d))), 0.0022 + 0.0032 * Math.pow(rnd(i, 5, 141), 2), c, 0.9 * on);
        if (i % 6 === 0) b.add('rock', ...P, 0.007 + 0.012 * Math.pow(rnd(i, 6, 141), 2), { c: DARK, heat: 0.5 * h, rough: 0.6, lump: 0.5, seed: i, spin: 3 * t, a: on });
      }
      for (let i = 0; i < 26; i++) { const w = TAU * rnd(i, 1, 142), x = 0.12 + 0.45 * rnd(i, 2, 142) * ss(0, 1.6, e); b.add('puff', ...out(w, x, 0.4 * x), 0.27, { c: [1, 0.5, 0.25], a: 0.4 * ss(0, 0.3, e) * Math.exp(-e / 1.7), seed: i, heat: 0.6 }); }
    }
  },
  // the Moon out of the debris of the last great impact
  moon(b, t) {
    const T = TIMES.moon.run + TIMES.moon.hold, s = t % T, e = s - MOON.hit, fade = ss(0, 0.5, s) * (1 - ss(T - 0.8, T, s)), hot = e < 0 ? 0 : 0.62 * ss(0, 0.3, e) * (0.65 + 0.35 * Math.exp(-Math.max(0, e - 1) / 5.5));   // (still molten at the end, a hundred years on: Zahnle et al. 2007)
    // (within ROCHE, 2.9 of the Earth's radii, its tides let nothing gather: there a disk of melt and vapour, outside lumps that join)
    const R = 0.215, ROCHE = 2.9 * R, AM = 3.55 * R, TILT = 0.36, TURN = -0.22, put = lay(TILT, TURN), rate = (r) => 0.95 * Math.pow(r / 0.5, -1.5), round = (r, a, z = 0) => put([r * Math.cos(a), r * Math.sin(a), z]);
    b.back = { ...SPACE, glow: 0.4 }; b.tint = NIGHT; b.rigid = true;
    b.add('molten', 0, 0, 0, R, { c: [0.36, 0.3, 0.28], heat: hot, rough: 0.7, seed: 4, tilt: 0.36, spin: 0.7 * t, a: fade }); b.into = [0, 0, 0, R];
    if (e < 0.5) { const d = Math.max(-0.12, -e); b.add('molten', ...put([-(0.235 + 0.36 * d), -0.23, 0]), 0.53 * R, { c: [0.45, 0.33, 0.26], heat: 0.9 * ss(-0.1, 0.2, e), rough: 0.8, seed: 7, spin: 0.4 * t, a: fade * (1 - ss(0, 0.45, e)) }); }
    if (e <= 0) return;
    b.add('glow', -0.16, -0.02, 0.22, 0.3 + 0.7 * ss(0, 0.7, e), { c: [1, 0.74, 0.42], a: Math.exp(-e / 0.5) }); b.add('glow', 0, 0, -0.1, 0.52, { c: [1, 0.38, 0.12], a: 0.5 * hot * fade });
    // how much of the Moon there is, as in the graph (form.js moonAt): two fifths out of what flew beyond ROCHE, within months; the rest
    // over a hundred years, as the melt spreads out over that edge
    const got = F.moonAt(MOON.years(t)), left = 1 - ss(0.42, 1, got), spread = ss(0, 1.8, e), cool = Math.exp(-e / 4.5);
    for (const half of [1, 2]) b.add('disk', 0, 0, half === 1 ? 0.12 : -0.12, mix(0.35, 0.68, spread), { c: [0.34 + 0.75 * cool, 0.25 + 0.27 * cool, 0.21 + 0.04 * cool], a: 0.9 * spread * left * fade, seed: 2.1, tilt: TURN, spin: Math.sin(TILT), lump: 0.3, hue: half });
    const grain = (i, P, size, h, a) => { const shade = 0.7 + 0.6 * rnd(i, 9, 151); if (size > 0.0085) b.add('rock', ...P, 1.1 * size, { c: [0.3 * shade, 0.25 * shade, 0.21 * shade], heat: 0.5 * h, rough: 0.34, lump: 0.55, seed: i, spin: (0.4 + rnd(i, 10, 151)) * t, a }); else b.add('grain', ...P, size, { c: [0.3 * shade + 1.9 * h, 0.24 * shade + 0.8 * h * h, 0.2 * shade + 0.16 * h * h * h], a }); };
    const heat = (i) => Math.exp(-e / (1.6 + 2.5 * rnd(i, 7, 151)));
    for (let i = 0; i < 520; i++) {   // (drops in the melt, and what falls back)
      const q = debris(e, i, 151, R, ROCHE); grain(i, round(q.R, q.a, q.z), 0.0028 + 0.0045 * Math.pow(rnd(i, 5, 151), 2), heat(i), fade * ss(0, 0.25, e) * left * (1 - ss(0.5, 1, rnd(i, 8, 151) * 0.6 + 0.6 * ss(5, 11, e))));
    }
    // (one that joins another from the time e0 on: both go on round, the way between them closes, by the shorter side)
    const join = (r, a, r1, a1, e0, d) => { const f = ss(e0, e0 + d, e), n = TAU * Math.round((a1 + rate(r1) * e0 - a - rate(r) * e0) / TAU), x = a + rate(r) * e, y = a1 + rate(r1) * e; return [mix(r, r1, f), x + f * (y - x - n)]; };
    const a0 = 1.1, lots = 6, moonR = 0.273 * R, part = moonR * Math.cbrt(0.4 / lots), lot = (j) => ({ r: j ? ROCHE + 0.05 + 0.045 * j : AM, a: a0 + [0, -2, -1.1, 1, 1.9, -1.5][j], e0: 2.9 + 0.4 * j }), full = (j) => ss(0.8, 3, e - 0.12 * j);
    for (let i = 0; i < 330; i++) {   // (what flew beyond that edge: into six lumps)
      const j = i % lots, l = lot(j), r = ROCHE + 0.02 + 0.3 * rnd(i, 1, 152), e1 = 0.4 + 1.5 * rnd(i, 2, 152) + 0.1 * j, a = l.a + rate(l.r) * e1 - rate(r) * e1 + 2.2 * (rnd(i, 3, 152) - 0.5), out = ss(0, 1.1 + 0.5 * rnd(i, 4, 152), e);
      if (e > e1 + 1) continue;
      const [x, w] = join(r, a, l.r, l.a, e1, 1);
      grain(i, round(mix(0.9 * R, x, out), w, 0.2 * (rnd(i, 5, 152) - 0.5) * Math.exp(-e / 1.6) * out), 0.004 + 0.009 * Math.pow(rnd(i, 6, 152), 2.5), heat(i), fade * ss(0, 0.25, e));
    }
    const stone = (r, a, size, h, seed, k = 1) => b.add('rock', ...round(r, a), size, { c: [0.52, 0.5, 0.48], heat: 0.75 * h, rough: 0.8, lump: 0.3 * (1 - ss(0.5, 1, size / moonR)), seed, tilt: 0.3, spin: 0.4 * t, a: fade * k });
    for (let j = 1; j < lots; j++) { const l = lot(j); if (e < l.e0 + 1.8) stone(...join(l.r, l.a, AM, a0, l.e0, 1.8), part * Math.cbrt(full(j)), 0.7 * cool, 20 + j, ss(0, 0.2, full(j))); }
    for (let j = 0; j < 6; j++) { const e0 = 7.4 + 0.62 * j; if (e > e0 && e < e0 + 1.5) stone(...join(ROCHE, a0 + (rate(AM) - rate(ROCHE)) * e0 - 0.5 - 0.5 * rnd(j, 1, 153), AM, a0, e0 + 0.3, 1.2), 1.15 * part * ss(0, 0.4, e - e0), 0.3, 30 + j); }
    stone(AM, a0 + rate(AM) * e, Math.max(moonR * Math.cbrt(got), part * Math.cbrt(full(0))), 0.6 * cool, 12, ss(0, 0.2, full(0)));
  },
  // an ice giant that throws small icy bodies about, and is moved by it
  scatter(b, t) {
    const R = 0.24, ways = b.memo('ways', () => Array.from({ length: 40 }, (_, i) => pass((rnd(i, 1, 161) - 0.5) * 1.8, 0.6 * (rnd(i, 2, 161) - 0.5), 0.42 + 0.14 * rnd(i, 3, 161), 0.105, 0.97 * R)).filter((w) => !w.hit));
    b.back = { ...SPACE, a: [0.01, 0.017, 0.034], b: [0.02, 0.03, 0.05], glow: 0.06 }; b.tint = NIGHT; b.rigid = true;
    b.add('giant', 0, 0, 0, R, { ...NEPTUNE, seed: 2, tilt: 0.45, spin: 0.25 * t });
    // (fewer and fewer, as the belt that they come from is thinned: solids.js)
    const left = 1 - 0.8 * ss(0.35, 0.95, clockOf('scatter', t).u);
    ways.forEach(({ at }, i) => {
      if (rnd(i, 6, 161) > left) return;
      const T = at.length * 0.012, s = (t * 0.85 + rnd(i, 4, 161) * 9) % (T + 0.4);
      if (s > T) return;
      const j = s / T, on = ss(0, 0.06, j) * (1 - ss(0.93, 1, j)), P = [0, 1, 2, 3, 4, 5].map((n) => along(at, j - 0.02 * n));
      b.trail(P, 0.006, [0.6, 0.8, 1], 0.55 * on, { point: false });
      b.add('ice', ...P[0], 0.024 + 0.022 * rnd(i, 5, 161), { c: ICE, rough: 0.6, lump: 0.5, seed: i, spin: t, a: on });
    });
  },
  // a meteorite, from its asteroid to its cut face, in step with the piece that falls in the page's picture (solids.js PIECE): it leaves its
  // parent and comes to the Earth, which lies ahead of it on the side that it is on in the picture; goes through the air; lies on the ground;
  // and is cut, and seen nearer. Then, as the graph's time begins, its oldest grains are ringed, the white inclusions, and after them the chondrules
  ages(b, t, o = {}) {
    const { s, years, fade } = clockOf('ages', t), { off, hit, lies, cut, near } = PIECE, STONE = { rough: 0.55, lump: 0.55, seed: 5 };
    if (s < lies) {
      const [ax, ay] = o.aim || [-0.8, -0.6], come = clamp((s - off) / (hit - off)), air = ss(hit - 0.25, hit + 0.5, s);
      b.back = { ...SPACE, a: mixC(SPACE.a, [0.04, 0.1, 0.24], air), b: mixC(SPACE.b, [0.16, 0.32, 0.56], air), stars: 1 - air, glow: 0.3 * (1 - air) }; b.tint = mixC(NIGHT, [0.2, 0.24, 0.32], air);
      // (the Earth, ever larger, till it is all that lies ahead. Behind: its place and size are given as they are to be seen)
      const E = 0.075 * Math.exp(3.5 * come * come), d = E + mix(0.55, 0.36, come) - 1.35 * ss(hit - 0.1, lies, s), f = 5 / 6.6;
      b.add('earth', d * ax / f, d * ay / f, -1.6, E / f, { seed: 1, tilt: 0.41, spin: 0.35 * t, a: fade });
      const left = ss(off - 0.3, off + 2.2, s); if (left < 1) b.add('rock', -(0.52 + 1.2 * left) * ax, -(0.52 + 1.2 * left) * ay, -0.45, mix(0.62, 0.16, left), { c: [0.3, 0.25, 0.21], rough: 0.95, lump: 0.4, seed: 21, spin: 0.12 * t, a: fade * (1 - ss(0.75, 1, left)) });
      b.add('rock', 0, 0, 0, 0.25, { ...STONE, c: mixC([0.34, 0.27, 0.22], [0.12, 0.09, 0.08], air), heat: 0.24 * air, tilt: 0.5, spin: 0.9 * t, a: fade });
      if (air > 0) {
        // (what burns off it streams back; the air before it glows the brightest)
        for (let i = 0; i < 90; i++) { const q = (rnd(i, 1, 191) + (1.1 + 0.8 * rnd(i, 2, 191)) * t) % 1, w = 0.5 * (rnd(i, 3, 191) + rnd(i, 4, 191) - 1), at = (x) => [-ax * (1.5 * x - 0.12) - ay * w * (1 + 0.35 * x), -ay * (1.5 * x - 0.12) + ax * w * (1 + 0.35 * x), rnd(i, 5, 191) - 0.6]; b.trail([0, 0.05, 0.1, 0.17].map((k) => at(q + k)), 0.006 + 0.012 * rnd(i, 6, 191), mixC([1, 0.86, 0.6], [1, 0.42, 0.12], 1.4 * q), 0.75 * air * (1 - q)); }
        b.add('glow', 0.1 * ax, 0.1 * ay, -0.05, 0.75, { c: [1, 0.5, 0.18], a: 0.8 * air }); b.add('glow', 0.24 * ax, 0.24 * ay, 0.3, 0.26, { c: [1, 0.86, 0.6], a: 0.95 * air });
        b.say(0, ay > 0 ? 0.74 : -0.74, 'air', null, ss(hit + 0.1, hit + 0.45, s) * (1 - ss(lies - 0.3, lies - 0.05, s)));
      }
    } else {
      // (on the ground, from here on: that has nothing to do with how the disk is turned)
      b.rel = b.world = null;
      const x = Math.log10(years || 1), zoom = ss(near - 0.7, near + 0.5, s), R = mix(0.5, 1.06, zoom), open = ss(cut, cut + 0.75, s), w = 0.45 * t;
      const on = years ? fade : 0, old = on * (1 - ss(5.7, 6.1, x)), round = on * ss(5.8, 6.25, x) * (1 - ss(6.9, 7.4, x));   // (the chondrules as the graph comes to when they are agreed to have formed: form.js AGES)
      b.light = [-0.62 + 0.22 * Math.cos(w), 0.5 + 0.2 * Math.sin(w), 0.62]; b.tint = [0.42, 0.42, 0.46];
      b.back = { a: mixC([0.27, 0.215, 0.16], [0.03, 0.028, 0.028], zoom), b: mixC([0.47, 0.385, 0.29], [0.05, 0.045, 0.04], zoom), haze: 0.18, stars: 0, glow: 0, flow: [0, 0] };
      for (let i = 0; i < 46; i++) { const r = 0.62 + 0.45 * rnd(i, 1, 192), a = TAU * rnd(i, 2, 192), k = 1 + 1.4 * zoom; b.add('rock', k * r * Math.cos(a), k * r * Math.sin(a), -0.4, 0.008 + 0.028 * rnd(i, 3, 192) ** 3, { c: mixC([0.5, 0.4, 0.29], [0.3, 0.25, 0.2], rnd(i, 4, 192)), rough: 0.4, lump: 0.4, seed: i, a: 1 - zoom }); }
      b.add('glow', 0.09, -0.08, -0.35, 1.45 * R, { c: [0, 0, 0], heat: 1, a: 0.85 * (1 - zoom) });   // (its shadow)
      // (the near half goes aside, and the face is there)
      if (open > 0) {
        const lit = Math.max(old, round);
        b.add('stone', 0, 0, -0.06, R, { seed: 2.3, tilt: -0.5 * lit, spin: 1, a: ss(0, 0.2, open) * fade });
        for (const g of b.memo('slab', slab)) b.add(g.kind, R * g.x, R * g.y, -0.05, R * g.r, { c: g.c, rough: g.r * R, seed: g.seed, lump: g.t, tilt: g.kind === 'cai' ? 0.9 * old - 0.3 * round : 0.9 * round - 0.6 * old, a: ss(0, 0.2, open) * fade });
      }
      if (open < 1) b.add('rock', 1.25 * open, -0.3 * open, 0.05, 0.9 * R, { ...STONE, c: [0.075, 0.064, 0.056], tilt: 0.5, spin: 0.9 * lies + 0.9 * open, a: 1 - ss(0.7, 1, open) });
      b.say(0, -0.74, 'stone', null, ss(lies + 0.35, lies + 0.6, s) * (1 - ss(cut, cut + 0.2, s))); b.say(0, -0.74, 'face', null, ss(cut + 0.35, cut + 0.6, s) * (1 - ss(near + 0.1, near + 0.4, s)));
      if (on) {
        const one = b.memo('one', () => b.memo('slab', slab).filter((g) => g.kind === 'chon' && g.x > 0.08 && g.y < 0 && Math.hypot(g.x, g.y) < 0.72).reduce((p, q) => (q.r > p.r ? q : p))), cai = b.memo('slab', slab)[0];
        for (const [g, key, since] of [[cai, 'cai', ss(4.6, 4.75, x)], [one, 'chondrule', ss(5.9, 6.25, x)]]) {
          const r = 1.1 * R * g.r + 0.012, a = since * fade, [u, v] = [R * g.x, R * g.y];
          if (a > 0) { b.way(Array.from({ length: 45 }, (_, i) => [u + r * Math.cos(TAU * i / 44), v + r * Math.sin(TAU * i / 44), 0.4]), 0.009, [1, 1, 1], 0.95 * a); b.say(u, v + (key === 'cai' ? 1 : -1) * (r + 0.12), key, null, a); }
        }
      }
    }
    const flash = ss(lies - 0.4, lies, s) * (1 - ss(lies, lies + 0.55, s)); if (flash > 0) b.add('glow', 0, 0, 0.9, 5, { c: [1.1, 0.98, 0.82], a: flash });
  },
  // the six planets of the page's picture, each as large beside the others as it is (form.js KEPLER11: Lissauer et al. 2013), and the Earth;
  // the looks are those that they have there, chosen for the eye
  worlds(b, t) {
    const k = 0.069, at = [[-0.47, 0.42], [-0.05, 0.4], [0.47, 0.38], [-0.46, -0.24], [0.1, -0.25], [0.58, -0.25]], looks = [VENUS, URANUS, NEPTUNE, URANUS, VENUS, NEPTUNE];
    b.back = { ...SPACE, glow: 0.35 }; b.tint = NIGHT;
    F.KEPLER11.forEach(([, r, name], i) => { const [x, y] = at[i]; b.add('giant', x, y, 0, r * k, { ...looks[i], seed: 1 + 2.3 * i, tilt: 0.15 + 0.1 * i, spin: 0.16 * t }); b.say(x, y - r * k - 0.075, 'own', name); });
    b.add('earth', 0, -0.68, 0, k, { seed: 1, tilt: 0.41, spin: 0.35 * t }); b.say(0, -0.68 - k - 0.075, 'earth');
  },
  ...PLASMA   // (those of "the physics of the disk")
};
function mixC(a, b, f) { return a.map((v, i) => v + (b[i] - v) * clamp(f)); }

// Bodies alone, for the disk's picture and the ladder of sizes: lit from the left, or by `light`, the way to the star for the eye
// (motes.js lightAt); then in dark space, their night sides dark but not lost
// (fill: the ball's radius over half the picture's width)
// (within: in the disk, whose bright gas and dust are all round; the night side of clouds takes less of such light in lens.js, so more of it)
const alone = (name, r = 0.92) => Object.assign((b, light = null, within = false) => {
  const [kind, o, ring] = LOOKS[name], k = !light || (kind !== 'giant' && kind !== 'earth') ? 1 : 2.4;
  b.light = light || [-0.8, 0.12, 0.56]; b.tint = (!light ? [0.42, 0.46, 0.56] : within ? [1.7, 1.5, 1.28] : [0.27, 0.3, 0.38]).map((v) => k * v);
  if (ring) b.add('disk', 0, 0, -0.1, 0.98, { ...ring, hue: 2 });
  b.add(kind, 0, 0, 0, r, o);
  if (ring) b.add('disk', 0, 0, 0.1, 0.98, { ...ring, hue: 1 });
}, { fill: r });
export const BODIES = {
  rock: alone('rock', 0.8), ice: alone('ice', 0.82), body: alone('body', 0.74), hot: alone('hot', 0.74), mercury: alone('mercury'), venus: alone('venus', 0.9), earth: alone('earth', 0.74),
  mars: alone('mars'), jupiter: alone('jupiter', 0.9), young: alone('young', 0.9), saturn: alone('saturn', 0.46), uranus: alone('uranus', 0.9), neptune: alone('neptune', 0.9),
  grain: Object.assign((b) => { b.light = [-0.6, 0.5, 0.62]; const all = b.memo('few', () => { const { A, B, C } = family(5, 5)[4]; return [...A, ...B].map((p) => p.map((x, i) => x - C[i])); }); for (const [i, p] of all.entries()) b.add('grain', p[0] * 0.115, p[1] * 0.115, p[2] * 0.115, 0.118, { c: mixC(DUST, PALE, 0.4 * rnd(i, 1, 52)).map((v) => v * (0.55 + 0.5 * clamp(Math.hypot(...p.slice(0, 3)) / 6))) }); }, { fill: 0.8 })
};
