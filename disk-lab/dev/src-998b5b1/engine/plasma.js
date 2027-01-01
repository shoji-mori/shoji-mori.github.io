// What the magnifier shows at each stage of "the physics of the disk" (places.js PROCESSES), as closeups.js has it for "how planets form": one close-up to a
// stage, a function of its time t (s) alone, laid as its place lies for the lens's eye (lens.js; processes.js has what is ringed there).
//
// The four of non-ideal MHD show single particles: the hydrogen molecules, of which there are all but one in 10^13 or so, an ion here and there, an electron
// here and there. What is worked out there and not only drawn: each charged particle turns about its field line, electrons one way and ions the other, and flies
// on along it, till it hits a molecule and leaves with what that had (path). How many turns it makes between two knocks is all that differs from one picture to the
// next (BETA, model/coupling.js hall): from it alone comes who stays with the field and who goes with the gas. The field lines are those that the electrons are
// held to, so that they stand, and the gas goes by. For the eye, and said in the words: an electron turns some thousand times tighter and quicker than
// an ion, the gas goes by far slower than any of them flies, and there are as many of each as can be told apart.

import { M } from '../model/disk.js';
import { AT, bead } from '../model/mhd.js';
import { rnd } from './marks.js';
import { apart, MRI } from './processes.js';
import { clockOf } from './stagetime.js';

const { ss } = M, TAU = 2 * Math.PI, mix = (a, b, f) => a + (b - a) * f, clamp = (x) => Math.min(1, Math.max(0, x)), mixC = (a, b, f) => a.map((v, i) => v + (b[i] - v) * clamp(f));
export const INKS = { elec: [0.36, 0.7, 1], ion: [1, 0.56, 0.22], neut: [0.56, 0.6, 0.68] };
const NEUT = [0.3, 0.33, 0.4];   // (linear light: lens.js film)
const FIELD = [0.7, 0.83, 1], FLOW = [1, 0.7, 0.36], TURN = [0.45, 0.95, 0.62], GAS = [0.4, 0.58, 0.95];
const DEEP = { a: [0.018, 0.027, 0.05], b: [0.05, 0.066, 0.105], haze: 0.8, stars: 0, glow: 0.12, flow: [0, 0] };
// (closeups.js: the directions at the place shown, out from the star, on along the orbit and up from the disk, in the eye's frame)
const HERE = [[1, 0, 0], [0, 0.588, -0.809], [0, 0.809, 0.588]];
const lie = ({ on = HERE } = {}, deep = 1) => ([x, y, z = 0]) => [0, 1, 2].map((i) => (x * on[0][i] + y * on[1][i] + z * on[2][i]) * (i < 2 ? 1 : deep));
const patch = (o, W) => { const to = lie(o, 0.5); return (R, a, z = 0) => to([(R * Math.cos(a) - 1) / W, R * Math.sin(a) / W, z / W]); };
const gauss = (i, k, s) => Math.sqrt(-2 * Math.log(rnd(i, k, s) + 1e-9)) * Math.cos(TAU * rnd(i, k, s + 1));

// ---- single particles
// The gas goes by at WIND (the lens's radius a second), inward. turn: how fast a particle goes round, rad s^-1 (ions the other way about), wide: how wide
const WIND = 0.17, KINDS = { elec: { turn: 15, wide: 0.05, along: 0.34 }, ion: { turn: -4.6, wide: 0.115, along: 0.2 } }, LIFE = 9, DT = 1 / 60;
// how many turns (rad) from one knock to the next, in each picture
export const BETA = { tied: { elec: 40, ion: 14 }, ohm: { elec: 0.55, ion: 0.12 }, hall: { elec: 34, ion: 0.16 }, ambi: { elec: 40, ion: 12 } };
// The way of a particle in the frame of the field lines, [x (out), y (on along the orbit), z (up)] every DT from where it sets out, and the times (s) of its knocks. Turned about
// the line exactly at each step; at a knock it has the speed of the molecule that it hit: the gas's, and as much heat as keeps its circles as wide as they were
export function path(kind, beta, i, life = LIFE, wind = WIND) {
  const { turn, wide, along } = KINDS[kind], w = Math.abs(turn) * wide, n = Math.round(life / DT), at = [[0, 0, 0]], hits = [], rate = Math.abs(turn) / beta, new1 = (k) => { const a = TAU * rnd(i, k, 301), v = w * (0.75 + 0.5 * rnd(i, k, 302)); return [Math.cos(a) * v - wind, Math.sin(a) * v, along * (rnd(i, k, 303) < 0.5 ? -1 : 1) * (0.5 + 0.8 * rnd(i, k, 304))]; };
  const c = Math.cos(turn * DT), s = Math.sin(turn * DT);
  let v = new1(0), next = -Math.log(1 - rnd(i, 0, 305)) / rate;
  for (let j = 1; j <= n; j++) {
    const p = at[j - 1], t = j * DT;
    if (t > next) { v = new1(hits.length + 1); hits.push(t); next = t - Math.log(1 - rnd(i, hits.length, 305)) / rate; }
    const u = [c * v[0] - s * v[1], s * v[0] + c * v[1], v[2]];
    at.push(p.map((q, k) => q + (v[k] + u[k]) / 2 * DT)); v = u;
  }
  return { at, hits };
}
const place = (P, t) => { const x = Math.min(P.at.length - 1.001, Math.max(0, t / DT)), i = Math.floor(x), f = x - i; return P.at[i].map((v, k) => v + (P.at[i + 1][k] - v) * f); };

// The picture: field lines, molecules that go by, and electrons and ions, as BETA has them. sway: the lines move with the gas instead (all are tied to each other).
// `band`: only what lies between these heights is as this one is (zones); o.small: for a picture as small as a thumbnail, from nearer
function slip(b, t, o, { id, sway = 0, lines = [-0.62, 0, 0.62], n = 60, e = 9, ions = 6, band = null, legend = true, seed = 0 }) {
  const near1 = o.small ? 1.8 : 1, flat = lie(o, 0.6), to = (p) => flat(p.map((v) => near1 * v)), beta = BETA[id], shift = (z, s) => sway * Math.sin(0.95 * s + 1.1 * z) * (sway ? 1 : 0), wind = sway ? 0 : WIND, lo = band ? band[0] : -1.35, hi = band ? band[1] : 1.35, tall = hi - lo, wrapZ = (z) => lo + ((z - lo) % tall + tall) % tall, edge = (z) => (band ? ss(0, 0.1, z - lo) * ss(0, 0.1, hi - z) : 1);
  if (!band) for (const x of lines) for (const y of [-0.55, 0.45]) {
    const at = Array.from({ length: sway ? 41 : 9 }, (_, j) => { const z = -1.4 + 2.8 * j / (sway ? 40 : 8); return to([x + 0.12 * y + shift(z, t), y, z]); }), near = y < 0;
    b.beam(at, near1 ** 2 * (near ? 0.0062 : 0.0045), FIELD, near ? 0.95 : 0.45);
  }
  // (hydrogen molecules: two atoms each, tumbling, on their way inward with the gas)
  for (let i = 0; i < n; i++) {
    const w = 2.9, x = ((w * rnd(i, 1, 310 + seed) - wind * t * (0.9 + 0.2 * rnd(i, 5, 310))) % w + w) % w - w / 2, y = 1.7 * (rnd(i, 2, 310 + seed) - 0.5), z0 = lo + tall * rnd(i, 3, 310 + seed), j = 0.02 * Math.sin((1.4 + rnd(i, 6, 310)) * t + 7 * i), z = z0 + j, P = to([x + shift(z, t) + j, y, z]);
    if (Math.hypot(P[0], P[1]) > 1.12) continue;
    const a = 1.3 * t * (rnd(i, 7, 310) - 0.5) * 2 + 6 * i, q = 1.1 * rnd(i, 8, 310) - 0.5, d = 0.021 * near1, D = [d * Math.cos(a) * Math.cos(q), d * Math.sin(a) * Math.cos(q), d * Math.sin(q)], on = 0.85 * edge(z) * ss(w / 2, w / 2 - 0.2, Math.abs(x));
    for (const s of [1, -1]) b.add('grain', P[0] + s * D[0], P[1] + s * D[1], P[2] + s * D[2], 0.03 * near1, { c: NEUT, a: on });
  }
  for (const [kind, count, r, long] of [['elec', e, 0.024 * near1, 44], ['ion', ions, 0.046 * near1, 40]]) {
    const held = beta[kind] > 1, col = INKS[kind], few = 12;
    for (let i = 0; i < count; i++) {
      const go = rnd(i, 1, 320 + seed) + (i / count) + t / LIFE, k = Math.floor(go), s = (go - k) * LIFE, P = b.memo(`${id}/${kind}/${i % few}/${k % 3}`, () => path(kind, beta[kind], 40 * (i % few) + (k % 3) + (kind === 'ion' ? 7000 : 0), LIFE, wind));
      // (one that is held sets out about a line; one that goes with the gas, from where it comes into sight by its middle in the middle of its life)
      const L = lines[(i + k) % lines.length], y0 = held ? (i % 2 ? 0.45 : -0.55) : 1.2 * (rnd(i, k, 321) - 0.5), x0 = held ? L + 0.12 * y0 - Math.sign(KINDS[kind].turn) * 0 : 0.95 * (2 * rnd(i, k, 322) - 1) + wind * LIFE / 2, z0 = lo + tall * rnd(i, k, 323 + seed);
      const spot = (v) => { const p = place(P, v), z = z0 + p[2]; return [x0 + p[0] + shift(z, t - s + v), y0 + p[1], z]; }, on = ss(0, 0.5, s) * (1 - ss(LIFE - 0.5, LIFE, s));
      const now = spot(s), zw = wrapZ(now[2]), dz = zw - now[2], A = to([now[0], now[1], zw]); if (Math.hypot(A[0], A[1]) > 1.12) continue;
      const lit = on * edge(zw);
      b.beam(Array.from({ length: long }, (_, j) => { const q = spot(Math.max(0, s - j * (kind === 'elec' ? 0.021 : 0.05))); return to([q[0], q[1], q[2] + dz]); }), near1 ** 2 * (kind === 'elec' ? 0.0052 : 0.0066), col, (u) => 0.95 * lit * (1 - u) ** 1.2, 0.8);
      b.add('glow', A[0], A[1], A[2], 3.2 * r, { c: col, a: 0.4 * lit }); b.add('grain', A[0], A[1], A[2] + 0.02, r, { c: col.map((v) => 1.5 * v ** 1.6 + 0.12), a: lit });
      // (a knock: a spark where it was)
      for (const h of P.hits) { const a = s - h; if (a >= 0 && a < 0.28 && beta[kind] > 0.3) { const q = spot(h), Q = to([q[0], q[1], q[2] + dz]); b.add('glow', Q[0], Q[1], Q[2] + 0.05, 0.04 + 0.2 * a, { c: [1, 0.95, 0.85], a: (beta[kind] > 1 ? 0.75 : 0.28) * lit * (1 - a / 0.28) }); } }
    }
  }
  if (legend) key(b);
}
// (who is who: dots with their names, at the foot)
const key = (b) => { for (const [x, name] of [[-0.5, 'elec'], [0.03, 'ion'], [0.5, 'neut']]) b.say(x, -0.56, name, null, 1, INKS[name]); };
const quiet = (b, seed = 0, c = [0.3, 0.42, 0.72], a = 0.3) => { b.back = DEEP; for (let i = 0; i < 16; i++) b.add('puff', 2 * rnd(i, 1, 300 + seed) - 1, 2 * rnd(i, 2, 300 + seed) - 1, -0.9, 0.55, { c, a, seed: i + seed, heat: 0.4 }); };
// a parcel of gas: a small cloud that shines, and its light about it
const parcel = (b, P, r, c, a, seed = 1) => { b.add('glow', P[0], P[1], P[2], 2.3 * r, { c, a: 0.5 * a }); for (let i = 0; i < 5; i++) { const w = TAU * i / 5 + seed; b.add('puff', P[0] + 0.32 * r * Math.cos(w), P[1] + 0.32 * r * Math.sin(w), P[2] + 0.02, 0.95 * r, { c: mixC(c, [1, 1, 1], 0.25), a: 0.75 * a, seed: seed + 3 * i, heat: 0.7 }); } b.add('glow', P[0], P[1], P[2] + 0.05, 0.75 * r, { c: mixC(c, [1, 1, 1], 0.7), a: 0.9 * a }); };

// Of the three beads on the steepest wire of the stage of the sling, as the magnifier has them, the farthest that is still in sight: how far from its foot it is at t (the graph follows it, plotphys.js)
export const SLUNG = { T: 6.6, v0: 0.09, len: 1.28 };
let steep = null;
const onWire = (way, v) => { const x = clamp(v / SLUNG.T) * 1.02 * (way.length - 1), j = Math.min(way.length - 2, Math.floor(x)); return Math.max(0, way[j] + (way[j + 1] - way[j]) * Math.min(1, x - j)); };
const wire = (deg) => bead(deg * Math.PI / 180, { v0: SLUNG.v0, n: 700, dt: 0.02, far: 1.6 });
export function slung(t) { let far = null; for (let n = 0; n < 3; n++) { const go = t / SLUNG.T + n / 3 + 0.26, s = onWire(steep ||= wire(45), (go - Math.floor(go)) * SLUNG.T); if (s < SLUNG.len && s > (far ?? -1)) far = s; } return far; }

// The reactions of the stage on ionization, step s each, what meets meeting at `hit`; as they are written under them (null: words.js has the words)
export const CHEM = { step: 4.2, hit: 1.6, of: ['H₂ → H₂⁺ + e⁻', 'H₂⁺ + H₂ → H₃⁺ + H', 'H₃⁺ + CO → HCO⁺ + H₂', 'HCO⁺ + e⁻ → CO + H', null] };
CHEM.T = CHEM.step * CHEM.of.length;
// (the atoms: how large, and their colours, linear light; and the molecules of them)
const ATOM = { H: [0.068, [0.62, 0.66, 0.74]], C: [0.088, [0.085, 0.095, 0.12]], O: [0.084, [0.62, 0.075, 0.05]] };
const H2 = [[-0.047, 0, 'H'], [0.047, 0, 'H']], H3 = [0, 1, 2].map((i) => [0.056 * Math.cos(TAU * i / 3), 0.056 * Math.sin(TAU * i / 3), 'H']), CO = [[-0.055, 0, 'C'], [0.06, 0, 'O']], HCO = [[-0.155, 0, 'H'], ...CO];

export const PLASMA = {
  // the parcel, the gas inside its orbit that runs ahead and the gas outside that falls behind; what it hands on goes outward
  spin(b, t, o) {
    const W = 0.36, SPAN = 1.5 * W, at = patch(o, W), SPIN = 0.75; quiet(b);
    for (let i = 0; i < 430; i++) {
      const R = 1 + W * (2.7 * rnd(i, 1, 331) - 1.35), rate = (Math.pow(R, -1.5) - 1) * SPIN, w = 2 * SPAN, a = ((w * rnd(i, 2, 331) + rate * t) % w + w) % w - SPAN, z = 0.05 * (rnd(i, 3, 331) - 0.5);
      b.streak(at(R, a, z), at(R, a - 0.42 * rate - 0.004 * Math.sign(rate), z), 0.0045, mixC(GAS, [0.85, 0.92, 1], 0.5 * rnd(i, 4, 331)), 0.55 * ss(SPAN, 0.8 * SPAN, Math.abs(a)));
    }
    for (let k = 0; k < 4; k++) { const u = ((t / 3.4 + k / 4) % 1), R = 1 + W * (0.12 + 1.15 * u), long = 0.2 + 0.12 * u; const on = ss(0, 0.2, u) * (1 - ss(0.6, 1, u)); b.beam(Array.from({ length: 25 }, (_, j) => at(R, long * (j / 9 - 1.6), 0.01)), 0.011, TURN, (v) => 0.9 * on * Math.sin(Math.PI * v) ** 2, 1.4); }
    const P = at(1, 0, 0.02); b.beam(Array.from({ length: 26 }, (_, j) => at(1 + 0.0035 * j, -0.016 * j, 0.02)), 0.012, FLOW, (v) => 0.9 * (1 - v) ** 1.3, 1.2);
    parcel(b, P, 0.12, FLOW, 1, 3);
    b.dart(at(1 - 0.1 * W, 0.02, 0.03), at(1 - 0.56 * W, 0.06, 0.03), FLOW, 0.95);
    const up = at(1 + 0.86 * W, 0.04); b.say(up[0], up[1], 'handed', null, 1);
  },
  // the two parcels on one field line, from near: which way each goes against the orbit, and what the line's pull does to it
  mri(b, t, o) {
    const { s, fade } = clockOf('mri', t), a = apart(s) / MRI.most, W = 0.36, at = patch(o, W), SPIN = 0.55, SPAN = 1.5 * W, d = 0.5 * W * a, h = 0.55 * W; quiet(b);
    for (let i = 0; i < 260; i++) {
      const R = 1 + W * (2.7 * rnd(i, 1, 341) - 1.35), rate = (Math.pow(R, -1.5) - 1) * SPIN, w = 2 * SPAN, q = ((w * rnd(i, 2, 341) + rate * t) % w + w) % w - SPAN, z = 1.6 * W * (rnd(i, 3, 341) - 0.5);
      b.streak(at(R, q, z), at(R, q - 0.45 * rate - 0.004 * Math.sign(rate), z), 0.0042, GAS, 0.4 * ss(SPAN, 0.8 * SPAN, Math.abs(q)));
    }
    // (the line: straight far up and down, and through both parcels)
    const bend = (z) => (Math.abs(z) < h ? Math.sin(Math.PI / 2 * z / h) : Math.sign(z) * Math.cos(Math.PI / 2 * Math.min(1, (Math.abs(z) - h) / (1.5 * h))) ** 2), pt = (z) => at(1 + d * bend(z), -d * bend(z), z), all = Array.from({ length: 61 }, (_, j) => pt(1.5 * W * (j / 30 - 1) * 1.5));
    b.beam(all, 0.0095, FIELD, fade, 1.5);
    const said = [], held = [];
    for (const [g, ink, name] of [[1, GAS, 'forward'], [-1, FLOW, 'back2']]) {
      const P = pt(g * h), on = ss(0.12, 0.4, a) * fade;
      parcel(b, P, 0.13, ink, fade, 5 + 2 * g);
      // (the line's pull on it: toward the other one; and the way it goes for it, farther out or in)
      const R = 1 + g * d, pull = at(R - g * 0.05 * W, -g * d + g * 0.4 * W, g * h), far = at(R + g * 0.36 * W, -g * d, g * h);
      b.dart(P.map((v, i) => v + 0.25 * (pull[i] - v)), pull, FIELD, 0.95 * on); b.dart(P.map((v, i) => v + 0.3 * (far[i] - v)), far, ink, 0.95 * on);
      // (the words beyond the arrows' points)
      const x = far[0] - P[0], y = far[1] - P[1], l = Math.hypot(x, y) || 1, m = P.map((v, i) => v + 0.95 * (pull[i] - v)), X = pull[0] - P[0], Y = pull[1] - P[1], L = Math.hypot(X, Y) || 1, off = (y * X - x * Y > 0 ? -1 : 1) * (0.07 + 0.13 * Math.abs(Y) / L);
      const wx = far[0] + x / l * (0.07 + 0.11 * Math.abs(x) / l), wy = far[1] + y / l * 0.075, out = Math.min(1, 0.86 / Math.hypot(wx, wy));   // (its name within the glass, from wherever it is seen)
      said.push([wx * out, wy * out, name, on * ss(0.3, 0.5, a), ink], [m[0] - off * Y / L, m[1] + off * X / L, g > 0 ? 'ahead1' : 'back1', on * ss(0.3, 0.5, a), ink]); held.push(P);   // (beyond the one arrow's point, and beside the other's, away from the first)
    }
    // (where two of the four would lie over each other, or one over a parcel, as from some sides, they go up and down from each other by what a line of words is high; each with
    // a dot in the colour of the gas that it speaks of. From a parcel near the rim, toward the middle)
    const part = (p, q, w, h, both) => {
      const dy = p[1] - q[1], up = !both && Math.abs(q[1]) > 0.68 ? -Math.sign(q[1]) : dy < 0 ? -1 : 1, k = Math.abs(p[0] - q[0]) < w && Math.abs(dy) < h ? h * up - dy : 0;
      p[1] += both ? k / 2 : k; if (both) q[1] -= k / 2;
    };
    for (let n = 0; n < 24; n++) for (let i = 0; i < 4; i++) { for (const P of held) part(said[i], P, 0.34, 0.14, false); for (let j = 0; j < i; j++) part(said[i], said[j], 0.62, 0.135, true); }
    for (const [x, y, name, on, ink] of said) b.say(x, y, name, null, on, ink);
  },
  // the tangle that it comes to: lines that bend and wind and are torn along, and the gas about them
  eddy(b, t, o) {
    const W = 0.34, at = patch(o, W), on = ss(0.2, 4, t); quiet(b);
    for (let k = 0; k < 15; k++) {
      const R0 = 1 + W * (2.4 * rnd(k, 1, 351) - 1.2), w0 = W * 2.2 * (rnd(k, 2, 351) - 0.5), c = [1, 2, 3, 4, 5].map((m) => [m, (0.55 + rnd(k, m, 352)) / m ** 0.75, TAU * rnd(k, m, 353), (0.6 + 0.8 * rnd(k, m, 354)) * ((k + m) & 1 ? 1 : -1)]), q = (u, d) => c.reduce((x, [m, g, p, v]) => x + g * Math.sin(2.4 * m * u + p + d + v * t), 0), hot = k % 5 === 0;
      const pts = Array.from({ length: 54 }, (_, j) => { const u = j / 26.5 - 1, e = on * 0.19 * W; return at(R0 + e * q(u, 0), w0 + 1.5 * e * q(u, 1.9), 1.35 * W * u + 0.4 * e * q(u, 3.1)); });
      b.beam(pts, hot ? 0.0078 : 0.005, FIELD, (v) => (hot ? 1 : 0.42) * Math.sin(Math.PI * Math.min(1, Math.max(0, 0.04 + 0.92 * v))) ** 0.4, hot ? 1.4 : 0.8);
    }
    for (let i = 0; i < 150; i++) {
      const T = 3.4 + 2 * rnd(i, 1, 355), go = rnd(i, 2, 355) + t / T, k = Math.floor(go), u = go - k, R0 = 1 + W * (2.4 * rnd(i, k, 356) - 1.2), a0 = W * 2.4 * (rnd(i, k, 357) - 0.5), z0 = 2 * W * (rnd(i, k, 358) - 0.5), r = W * (0.06 + 0.17 * rnd(i, 3, 355)) * on, v = (i & 1 ? 1 : -1) * (1.3 + 1.6 * rnd(i, 4, 355)), p = TAU * rnd(i, k, 359);
      const pos = (x) => { const y = v * x * T + p; return at(R0 - 0.13 * W * x * on * 2 + r * Math.cos(y), a0 + r * Math.sin(y), z0 + 0.5 * r * Math.sin(1.3 * y)); };
      b.beam(Array.from({ length: 9 }, (_, j) => pos(Math.max(0, u - 0.06 / T * j))), 0.0052, mixC(FLOW, [1, 0.9, 0.7], 0.5 * rnd(i, 5, 355)), (v) => 0.9 * (1 - v) * ss(0, 0.15, u) * (1 - ss(0.8, 1, u)), 0.7);
    }
  },
  // three wires that go round with their feet, leaning by 15, 30 and 45 degrees from the axis, and a bead of gas on each (model/mhd.js bead)
  sling(b, t, o) {
    const to = lie(o, 0.8), foot = [-0.5, 0, -0.62], k = 1.02; b.back = { ...DEEP, a: [0.016, 0.018, 0.03], b: [0.06, 0.05, 0.06] };
    // (the disk's face that they stand on: gas that goes round, and the soft light of what is under it)
    for (let i = 0; i < 30; i++) { const p = to([2.8 * rnd(i, 4, 361) - 1.4, 1.4 * (rnd(i, 5, 361) - 0.5), -0.95]); b.add('puff', p[0], p[1], p[2] - 0.4, 0.42, { c: [0.8, 0.5, 0.36], a: 0.34, seed: i, heat: 0.4 }); }
    for (let i = 0; i < 170; i++) { const x = 2.8 * rnd(i, 1, 361) - 1.4, w = 2.6, y = ((w * rnd(i, 2, 361) + 0.6 * t * Math.pow(1.7 + x, -0.5)) % w + w) % w - w / 2, z = -0.66 - 0.36 * rnd(i, 3, 361) ** 1.3; b.beam([to([x, y, z]), to([x, y - 0.1, z]), to([x, y - 0.2, z])], 0.0045, mixC(FLOW, [1, 0.9, 0.8], 0.4 * rnd(i, 6, 361)), (v) => 0.75 * (1 - v) * ss(w / 2, 0.36 * w, Math.abs(y)), 0.8); }
    for (const [i, deg] of [15, 30, 45].entries()) {
      const a = deg * Math.PI / 180, F = [foot[0] + 0.3 * i, foot[1], foot[2]], len = deg === 45 ? SLUNG.len : 1.36, end = (s) => to([F[0] + k * s * Math.sin(a), F[1], F[2] + k * s * Math.cos(a)]), way = b.memo(`w${deg}`, () => wire(deg));
      b.beam(Array.from({ length: 13 }, (_, j) => end(len * j / 12)), 0.0068, FIELD, (v) => 0.95 * (1 - 0.6 * v ** 3), 1.2);
      for (let n = 0; n < 3; n++) {
        const { T } = SLUNG, go = t / T + n / 3 + 0.13 * i, u = (go - Math.floor(go)) * T, at = (v) => onWire(way, v), s = at(u), on = ss(0, 0.3, u) * (1 - ss(T - 0.35, T, u)) * (1 - ss(len - 0.16, len, s)), ink = deg > 30 ? FLOW : GAS;
        if (!(on > 0.01)) continue;
        b.beam(Array.from({ length: 12 }, (_, j) => end(at(Math.max(0, u - 0.05 * j)))), 0.011, ink, (v) => 0.95 * on * (1 - v), 1.3); parcel(b, end(s), 0.062, ink, on, i + 1);
      }
      // (the way up from its foot, along the disk's axis: what the lean is measured from)
      for (let j = 0; j < 9; j += 2) b.beam([to([F[0], F[1], F[2] + 0.05 * j]), to([F[0], F[1], F[2] + 0.05 * (j + 1)])], 0.003, [0.8, 0.86, 0.95], 0.5, 0.3);
      const w = end(deg === 45 ? 0.98 : 1.2), q = end(0), X = w[0] - q[0], Y = w[1] - q[1], l = Math.hypot(X, Y) || 1, off = 0.11 * (X * Y > 0 ? 1 : -1); b.say(w[0] + off * Y / l, w[1] - off * X / l, 'lean', deg);   // (beside the line, on its lower side)
    }
  },
  // the disk's upper face: the gas of the thin layer goes round, the lines out of it are swept back by the wind that they carry, and pull that gas back; so it goes in
  brake(b, t, o) {
    const W = 0.5, at = patch(o, W), SPIN = 0.6, SPAN = 1.5 * W; b.back = { ...DEEP, b: [0.06, 0.055, 0.075] };
    for (let i = 0; i < 40; i++) { const p = at(1 + W * (2.6 * rnd(i, 1, 371) - 1.3), W * 2.4 * (rnd(i, 2, 371) - 0.5), -0.42 * W); b.add('puff', p[0], p[1], p[2] - 0.4, 0.36, { c: [0.4, 0.36, 0.44], a: 0.3, seed: i, heat: 0.2 }); }
    const go = (R0, a0, v) => [R0 - 0.24 * W * v, a0 + SPIN * v * 0.55];
    for (let i = 0; i < 230; i++) {
      const T = 3.2, r = rnd(i, 1, 372) + t / T, k = Math.floor(r), u = r - k, R0 = 1 + W * (2.6 * rnd(i, k, 373) - 1.05), a0 = W * 3 * (rnd(i, k, 374) - 0.6), z = -0.12 * W * rnd(i, 2, 372), pos = (v) => { const [R, a] = go(R0, a0, v * T * 0.6); return at(R, a, z); };
      b.beam(Array.from({ length: 6 }, (_, j) => pos(u - 0.022 * j)), 0.0052, FLOW, (v) => 0.85 * (1 - v) * ss(0, 0.15, u) * (1 - ss(0.85, 1, u)), 0.7);
    }
    // (each line: rooted in the layer, carried on and in with it; the farther up, the farther behind)
    for (let i = 0; i < 6; i++) {
      const T = 9, r = i / 6 + t / T, k = Math.floor(r), u = r - k, [R, a] = go(1.24 + 0.42 * W * ((i * 0.618 + k * 0.37) % 1), -1.05 * W, u * T * 0.6), hero = i % 2 === 0, on = ss(0, 0.14, u) * (1 - ss(0.86, 1, u));
      const pt = (h) => at(R + 0.42 * h, a - 0.95 * h * h / (h + 0.12 * W) * 0.9, h), pts = Array.from({ length: 31 }, (_, j) => pt(1.15 * W * (j / 30) ** 1.2));
      b.beam(pts, hero ? 0.0085 : 0.0055, FIELD, (v) => (hero ? 1 : 0.5) * on * (1 - 0.7 * v ** 3), 1.3);
      const P = pt(0); parcel(b, P, hero ? 0.075 : 0.045, FLOW, on, i + 1);
      // (what goes up along it, taking the angular momentum)
      for (let j = 0; j < 3; j++) { const v = (t / 2.6 + j / 3 + 0.31 * i) % 1, q = pt(1.15 * W * v), q1 = pt(1.15 * W * Math.max(0, v - 0.09)); b.beam([q, q.map((x, m) => (x + q1[m]) / 2), q1], 0.013, TURN, (x) => 0.95 * on * ss(0, 0.12, v) * (1 - ss(0.7, 1, v)) * (1 - x), 1.5); }
      if (hero && on > 0.9) { const Q = pt(0.4 * W); b.dart(P, at(R - 0.02, a - 0.5 * W, 0.05 * W), FIELD, 0.95 * on); }
    }
  },
  // How the few charged particles come to be and are lost, a reaction at a time, each every CHEM.T: a ray sets an electron free from a hydrogen molecule; what is left takes an atom from the next
  // molecule, and gives a proton to carbon monoxide (Ilgner & Nelson 2006, their table 2: these four); that takes up an electron and falls apart. Or, as most of them do at the midplane, they end on a grain of dust.
  // The molecules are laid for the eye, so that they are read from every height; the gas about them lies as its place does. Not to scale: a grain is a thousand times as large as a molecule
  ions(b, t, o) {
    quiet(b);
    const { T, step, hit } = CHEM, u = ((t % T) + T) % T, n = Math.min(CHEM.of.length - 1, Math.floor(u / step)), s = u - n * step, k = o.small ? 1.45 : 1, to = lie(o, 0.6), show = ss(0, 0.35, s), done = ss(hit - 0.05, hit + 0.05, s), late = s - hit, go = ss(0.1, hit, s), last = n === CHEM.of.length - 1, out = last ? 1 - ss(step - 0.6, step, s) : 1;
    for (let i = 0; i < 26; i++) {
      const w = 2.8, x = ((w * rnd(i, 1, 391) - 0.05 * t) % w + w) % w - w / 2, P = to([x, 2.4 * (rnd(i, 2, 391) - 0.5), 2.4 * (rnd(i, 3, 391) - 0.5)]), a = 0.7 * t * (rnd(i, 4, 391) - 0.5) + 6 * i, l = Math.hypot(P[0], P[1]);
      if (l > 1.1 || l < 0.42) continue;
      for (const q of [1, -1]) b.add('grain', P[0] + q * 0.02 * Math.cos(a), P[1] + q * 0.02 * Math.sin(a), -0.75, 0.029, { c: NEUT, a: 0.6 });
    }
    // (atoms about a middle P, turned by w: [across, up, which])
    const put = (atoms, P, w, a) => { for (const [x, y, id] of atoms) { const c = Math.cos(w), e = Math.sin(w), [r, col] = ATOM[id]; b.add('grain', k * (P[0] + c * x - e * y), k * (P[1] + e * x + c * y), k * (P[2] || 0) + 0.1 * x * e, k * r, { c: col, a: a * out }); } };
    const charged = (P, a, r = 0.34) => b.add('glow', k * P[0], k * P[1], -0.15, k * r, { c: INKS.ion, a: 0.75 * a * out }), flash = (P, c = [1, 0.95, 0.85]) => { if (late > 0 && late < 0.5) b.add('glow', k * P[0], k * P[1], 0.3, k * (0.18 + 0.5 * late), { c, a: 0.95 * (1 - late / 0.5) }); };
    const elec = (way, a = 1) => { b.beam(Array.from({ length: 14 }, (_, j) => { const q = way(Math.max(0, s - 0.035 * j)); return [k * q[0], k * q[1], 0.2]; }), 0.0062 * k, INKS.elec, (v) => 0.9 * a * out * (1 - v), 0.9); const q = way(s); b.add('glow', k * q[0], k * q[1], 0.2, 0.1 * k, { c: INKS.elec, a: 0.6 * a * out }); b.add('grain', k * q[0], k * q[1], 0.22, 0.027 * k, { c: INKS.elec.map((v) => 1.5 * v ** 1.6 + 0.12), a: a * out }); };
    const O = [0, 0.03], from = (P, d = [0, 0]) => P.map((v, i) => mix(v, O[i] + (d[i] || 0), go)), off = (d, v = 0.42, at = O) => at.map((x, i) => x + d[i] * v * Math.max(0, late)), gone = 1 - ss(1.5, 2.3, late), turn = 0.25 * t;
    // (the electron that was set free waits about until it is taken up)
    const wait = (x) => [0.6 + 0.03 * Math.sin(2.1 * x), 0.4 + 0.03 * Math.cos(1.7 * x)];
    if (n === 0) {
      const x = -1.15 + 2.3 * ss(hit - 0.55, hit + 0.55, s), ray = (v) => [k * v, k * (O[1] - 0.62 * v), 0.1], on = 1 - ss(0.45, 1.3, late);
      if (s > hit - 0.55) b.beam([ray(x), ray(mix(x, -1.15, 0.5)), ray(-1.15)], 0.011 * k, [1, 0.82, 0.5], (v) => on * (1 - 0.55 * v), 1.5);
      charged(O, done); put(H2, O, turn, show); flash(O); if (late > 0) elec((x) => { const f = ss(0, 1.7, x - hit), w = wait(x + u - s - step); return O.map((v, i) => mix(v, w[i], f)); });
    } else if (n === 1) {
      charged(O, 1); if (late < 0) { put(H2, O, turn, 1); put(H2, from([-1.05, -0.35], [-0.1, -0.05]), 0.6 - 0.5 * s, show); } else { put(H3, O, turn, 1); put([[0, 0, 'H']], off([0.8, -0.6]), 0, gone); } flash(O);
    } else if (n === 2) {
      if (late < 0) { charged(O, 1); put(H3, O, turn, 1); put(CO, from([-1.05, 0.5], [-0.12, 0.06]), -0.5, show); } else { charged(O, 1); put(HCO, O, -0.5 + 0.12 * late, 1); put(H2, off([0.75, -0.65]), 1.1 * late, gone); } flash(O);
    } else if (n === 3) {
      if (late < 0) { charged(O, 1); put(HCO, O, -0.5 + 0.12 * (step - hit) + 0.12 * s, 1); elec((x) => { const w = wait(x + u - s - step), f = ss(0.3, hit, x); return O.map((v, i) => mix(w[i], v, f * f)); }); }
      else { const w = -0.5 + 0.12 * step, a = 1 - ss(step - hit - 0.5, step - hit, late); put(CO, off([Math.cos(w), Math.sin(w)], 0.07), w, a); put([[0, 0, 'H']], off([-Math.cos(w), -Math.sin(w)], 0.45, [O[0] - 0.13 * Math.cos(w), O[1] - 0.13 * Math.sin(w)]), 0, gone); } flash(O, INKS.elec);
    } else {
      // (a grain, and what ends on it: an electron, which stays, and an ion, whose charge that takes up)
      const R = 0.3, C = [0.02, 0.05], edge = (a) => [C[0] + R * Math.cos(a), C[1] + R * Math.sin(a)], fly = (a, d, x, h) => { const E = edge(a), f = ss(0.15, h, x); return E.map((v, i) => mix(v + d * (i ? Math.sin(a) : Math.cos(a)), v, f)); }, h2 = hit + 0.9;
      b.add('rock', k * C[0], k * C[1], -0.05, k * R, { c: [0.42, 0.29, 0.2], rough: 0.9, lump: 0.5, seed: 12, tilt: 0.4, spin: 0.08 * t, a: show * out });
      for (const [a, h] of [[0.75, hit], [2.5, hit + 0.45]]) { elec((x) => fly(a, 0.75, x, h), show); const l = s - h; if (l > 0 && l < 0.4) { const E = edge(a); b.add('glow', k * E[0], k * E[1], 0.3, k * (0.1 + 0.25 * l), { c: INKS.elec, a: 0.8 * (1 - l / 0.4) }); } }
      const I = fly(-2.5, 0.62, s, h2), l = s - h2; charged(I, show * (1 - ss(-0.05, 0.1, l)), 0.26); put(HCO, I.map((v, i) => v + 0.09 * (i ? Math.sin(-2.5) : Math.cos(-2.5))), 0.9, show * (1 - ss(0.5, 1.1, l))); if (l > 0 && l < 0.5) { const E = edge(-2.5); b.add('glow', k * E[0], k * E[1], 0.3, k * (0.15 + 0.4 * l), { c: [1, 0.95, 0.85], a: 1 - l / 0.5 }); }
    }
    const said = show * ss(step, step - 0.35, s); b.say(0, 0.74, 'what', n, said); b.say(0, -0.68, 'rx', CHEM.of[n], said);
  },
  tied(b, t, o) { quiet(b); slip(b, t, o, { id: 'tied', sway: 0.17 }); },
  ohm(b, t, o) { quiet(b); slip(b, t, o, { id: 'ohm' }); },
  hall(b, t, o) { quiet(b); slip(b, t, o, { id: 'hall' }); },
  ambi(b, t, o) { quiet(b); slip(b, t, o, { id: 'ambi' }); },
  // the three over each other, as they lie over one radius: at the top the field holds both, in the middle the electrons, at the midplane neither
  zones(b, t, o) {
    quiet(b); const to = lie(o, 0.6);
    for (const x of [-0.55, 0.05, 0.65]) for (const y of [-0.45, 0.45]) { const at = Array.from({ length: 21 }, (_, j) => to([x + 0.1 * y, y, -1.3 + 0.13 * j])); b.beam(at, y < 0 ? 0.0058 : 0.004, FIELD, y < 0 ? 0.85 : 0.4); }
    for (const [i, id] of ['ohm', 'hall', 'ambi'].entries()) slip(b, t, { ...o, small: false }, { id, lines: [-0.55, 0.05, 0.65], n: [44, 22, 9][i], e: 5, ions: 4, band: [-1.02 + 0.68 * i, -0.34 + 0.68 * i], legend: false, seed: 40 * i });
    for (const z of [-0.34, 0.34]) for (let j = 0; j < 22; j++) { const x = -1.2 + 0.11 * j; b.streak(to([x, 0, z]), to([x + 0.05, 0, z]), 0.006, [0.8, 0.86, 0.95], 0.5, { fade: 0, thin: 1 }); }
    for (const [z, name] of [[0.72, 'topmost'], [0.03, 'between'], [-0.68, 'lowest']]) b.say(0.52, z, name);
  }
};
