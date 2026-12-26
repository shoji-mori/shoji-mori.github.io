// What the magnifier shows at each stage of "how planets form" (lens.js draws it; story.js): one close-up to a stage, each a function of
// the stage's own time t (s) alone, as what moves over the disk is (solids.js). The frame is the lens's: its rim at 1 from the middle,
// the star's light from the upper left. They are pictures of what the stage's words tell, not to one scale; how wide each is, the words
// under it say (words.js story.lens). What is worked out and not only drawn: how grains stick (each flies in straight and stays where it
// touches), pebbles passing a protoplanet through the gas (Hill's equations with the gas's drag) and planetesimals passing one without
// (two bodies), the planets' sizes beside each other.

import { M } from '../model/disk.js';
import * as F from '../model/form.js';
import { rnd } from './marks.js';
import { clockOf, clumpsAt, hitsSeen, MOON, TIMES } from './solids.js';

const { ss } = M, TAU = 2 * Math.PI, mix = (a, b, f) => a + (b - a) * f, clamp = (x) => Math.min(1, Math.max(0, x));
const ROCK = [0.4, 0.27, 0.18], DARK = [0.26, 0.2, 0.16], ICE = [0.42, 0.62, 0.8], DUST = [0.66, 0.4, 0.21], GAS = [0.32, 0.55, 0.95], WARM = [1, 0.56, 0.24], PALE = [0.85, 0.7, 0.52];
const SPACE = { a: [0.012, 0.016, 0.03], b: [0.03, 0.028, 0.03], haze: 0.15, stars: 1, glow: 0.3, flow: [0, 0] };
// a direction from two chances
const dir = (u, v) => { const z = 2 * u - 1, s = Math.sqrt(1 - z * z), a = TAU * v; return [s * Math.cos(a), s * Math.sin(a), z]; };
// a turn about an axis that leans by `tilt` toward the eye: a place in a flat disk (x, y) and over it (z) to the frame
const lay = (tilt, turn = 0) => { const c = Math.cos(tilt), s = Math.sin(tilt), e = Math.cos(turn), f = Math.sin(turn); return ([x, y, z]) => { const Y = y * s + z * c, Z = z * s - y * c; return [x * e - Y * f, x * f + Y * e, Z]; }; };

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

// A small body past a planet at the frame's middle, both free of the gas: from the left at the speed v with the offset b, the planet's
// pull gm; its places at even times, until it is out of the frame or meets the planet (hit)
function pass(b, z, v, gm, R, dt = 0.012) {
  let p = [-1.35, b, z], q = [v, 0, 0]; const out = [[...p]];
  const pull = () => { const r = Math.hypot(...p); return p.map((x) => -gm * x / (r * r * r)); };
  let a = pull();
  for (let i = 0; i < 900; i++) {
    q = q.map((x, j) => x + a[j] * dt / 2); p = p.map((x, j) => x + q[j] * dt); a = pull(); q = q.map((x, j) => x + a[j] * dt / 2);
    out.push([...p]);
    if (Math.hypot(...p) < R) return { at: out, hit: true };
    if (Math.hypot(...p) > 1.6 && i > 60) break;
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
const along = (at, u) => { const x = clamp(u) * (at.length - 1), i = Math.min(at.length - 2, Math.floor(x)), f = x - i; return at[i].map((v, k) => v + (at[i + 1][k] - v) * f); };

// The cut face of a primitive meteorite: round chondrules of many sizes beside each other, none over another, and some larger ragged white
// inclusions, with matrix between them (about as much of each as in the CV chondrites: chondrules under a half of the face, inclusions
// some per cent; chosen for the eye, not counted from one stone)
function slab() {
  const out = [], free = (x, y, r) => out.every((g) => Math.hypot(g.x - x, g.y - y) > (g.kind === 'cai' ? 0.94 : 1) * g.r + r + 0.007);
  const TONES = [[0.40, 0.35, 0.28], [0.46, 0.42, 0.35], [0.33, 0.33, 0.29], [0.42, 0.31, 0.22], [0.50, 0.47, 0.42]];
  [[-0.4, 0.34, 0.22], [0.52, 0.12, 0.13], [-0.08, -0.6, 0.15], [0.36, 0.74, 0.09], [-0.8, -0.3, 0.07], [0.74, -0.46, 0.08]].forEach(([x, y, r], i) => out.push({ kind: 'cai', x, y, r: 1.16 * r, seed: 1.3 + 0.71 * i, t: 0, c: [0.9, 0.88, 0.84] }));
  for (let i = 0, k = 0; i < 5200 && k < 620; i++) {
    // (tried from the largest down: a few of 0.15, many of 0.02)
    const r = (0.017 + 0.15 * Math.pow(1 - i / 5200, 26) + 0.045 * Math.pow(1 - i / 5200, 4)) * (0.72 + 0.5 * rnd(i, 3, 121)), q = 1.12 * Math.sqrt(rnd(i, 1, 121)), w = TAU * rnd(i, 2, 121), x = q * Math.cos(w), y = q * Math.sin(w);
    if (!free(x, y, r)) continue;
    out.push({ kind: 'chon', x, y, r, seed: 0.37 + 6.1 * rnd(k, 4, 121), t: rnd(k, 5, 121), c: TONES[Math.floor(5 * rnd(k, 6, 121))] }); k++;
  }
  return out;
}

// The debris of a great impact on a planet of the radius R: each piece on a round way of its own within `far`, nearer to the plane as they meet
function debris(s, i, seed, R0, far) {
  const R = 1.12 * R0 + (far - 1.12 * R0) * Math.pow(rnd(i, 1, seed), 0.8), a = TAU * (0.12 + 0.36 * rnd(i, 2, seed)) + s * 0.95 * Math.pow(R / 0.5, -1.5), out = ss(0, 1.5 + 1.2 * rnd(i, 5, seed), s);
  return { R: mix(0.95 * R0, R, out), a, z: 0.22 * (rnd(i, 3, seed) - 0.5) * Math.exp(-s / 2.4) * out + 0.02 * (rnd(i, 4, seed) - 0.5) };
}

const JUPITER = { c: [0.86, 0.66, 0.44], lump: 0.9, hue: 0 }, NEPTUNE = { c: [0.2, 0.42, 0.85], lump: 0.45, hue: 1 };

export const CLOSEUPS = {
  // a cloud's core that falls together: flatter and quicker as it shrinks, a star in its middle
  birth(b, t) {
    const T = 13, s = t % (T + 3), u = clamp(s / T), fade = ss(0, 0.8, s) * (1 - ss(T + 2.2, T + 3, s)), k = ss(0.05, 0.82, u), flat = ss(0.15, 0.9, u), put = lay(0.42, -0.18);
    b.back = { a: [0.016, 0.02, 0.04], b: [0.03, 0.032, 0.055], haze: 0.7, stars: 1, glow: 0, flow: [0.006, 0.006] };
    const at = (i, seed, R1, s) => {
      const u = clamp(s / T), k = ss(0.05, 0.82, u), d = dir(rnd(i, 1, seed), rnd(i, 2, seed)), r0 = 0.9 * Math.cbrt(rnd(i, 3, seed) * 0.94 + 0.06), c0 = r0 * Math.hypot(d[0], d[1]), c1 = 0.06 + R1 * c0;
      const c = mix(c0, c1, k);
      // (each keeps its spin: the angle goes as the time spent at 1 / c^2)
      let a = Math.atan2(d[1], d[0]); const n = 12; for (let j = 0; j < n; j++) { const v = ss(0.05, 0.82, u * (j + 0.5) / n), e = mix(c0, c1, v); a += 0.42 * Math.min(12, c0 * c0 / (e * e) * 0.3 + 0.12) * s / n; }
      return put([c * Math.cos(a), c * Math.sin(a), r0 * d[2] * (1 - 0.94 * ss(0.15, 0.9, u))]);
    };
    // (the core itself: denser to its middle, ever more so, and pressed flat across the axis it turns about)
    b.add('core', 0, 0, -0.5, 1.02, { c: [0.3, 0.32, 0.4], a: fade, seed: 3.4, tilt: -0.18, spin: mix(0.95, 0.58, flat), lump: k });
    for (let i = 0; i < 420; i++) { const p = at(i, 22, 0.6, s), q = at(i, 22, 0.6, s - 0.16); b.streak(p, q, 0.0035 + 0.0035 * rnd(i, 4, 22), mixC([0.5, 0.56, 0.7], WARM, k * (1.15 - Math.hypot(p[0], p[1]))), 0.6 * fade, { thin: 0.5 }); }
    const on = ss(0.5, 0.95, u) * fade;
    b.add('disk', 0, 0, -0.02, 0.26, { c: [1, 0.55, 0.26], a: 0.9 * ss(0.6, 1, u) * fade, tilt: -0.18, spin: 0.4, seed: 1.3, lump: 0.02 });
    b.add('glow', 0, 0, 0.05, 0.3 * on, { c: [1, 0.56, 0.26], a: 0.5 * on, heat: 0 }); b.add('glow', 0, 0, 0.06, 0.075 * on, { c: [1, 0.96, 0.88], a: on });
  },
  // a hundred parts of the disk's weight: hydrogen, helium, and one of dust
  matter(b, t) {
    b.back = { a: [0.03, 0.045, 0.09], b: [0.09, 0.1, 0.14], haze: 0.35, stars: 0, glow: 0.12, flow: [0.02, 0.01] };
    for (let i = 0; i < 100; i++) {
      const r = 0.088 * Math.sqrt(i + 0.5), a = 2.39996 * i + 0.05 * t, dust = i === 8, he = !dust && (i * 27) % 99 < 27, up = 0.03 * Math.sin(1.1 * t + 5 * rnd(i, 1, 31)), x = r * Math.cos(a), y = r * Math.sin(a);
      if (dust) { b.add('glow', x, y, 0.1, 0.2, { c: WARM, a: 0.55 + 0.15 * Math.sin(2 * t) }); b.add('rock', x, y, 0.14, 0.078, { c: [0.85, 0.5, 0.26], rough: 0.7, lump: 0.35, seed: 4, spin: 0.5 * t }); }
      else b.add('bubble', x, y, up, he ? 0.07 : 0.066, { c: he ? [0.95, 0.78, 0.42] : [0.36, 0.6, 1], a: 0.92 });
    }
  },
  // young stars of one age: fewer and fewer still have their disks
  life(b, t) {
    const { years, fade } = clockOf('life', t), N = 26, tau = 2.5e6;
    b.back = { ...SPACE, haze: 0.5, a: [0.02, 0.022, 0.045], b: [0.05, 0.035, 0.055], flow: [0.004, 0.002] };
    const age = years || 3e5;
    for (let i = 0; i < N; i++) {
      const r = 0.175 * Math.sqrt(i + 0.6), a = 2.39996 * i + 0.4, x = r * Math.cos(a), y = r * Math.sin(a), left = -tau * Math.log(((i * 11) % N + 0.5) / N), on = (1 - ss(0.8, 1.05, age / left)) * fade + 0;
      const size = 0.105 + 0.05 * rnd(i, 1, 41);
      b.add('disk', x, y, 0, size, { c: [0.95, 0.52, 0.25], a: on, seed: 9 * rnd(i, 4, 41), tilt: TAU * rnd(i, 2, 41), spin: 0.25 + 0.7 * rnd(i, 3, 41), lump: 0.03 + 0.5 * ss(0.55, 1, age / left) });
      b.add('glow', x, y, 0.01, 0.055, { c: [1, 0.86, 0.66], a: 1 }); b.add('grain', x, y, 0.02, 0.011, { c: [3, 2.8, 2.4] });
    }
  },
  // grains that stick, one after another
  settle(b, t) {
    const N = 230, T = 13, s = t % (T + 2.5), all = b.memo('agg', () => aggregate(N, 51)), fade = ss(0, 0.5, s) * (1 - ss(T + 1.8, T + 2.5, s)), n = 1 + (N - 1) * Math.pow(clamp(s / T), 1.7);
    // (the frame draws back as it grows)
    const ext = b.memo('ext', () => { let m = 1; return all.map((p) => (m = Math.max(m, Math.hypot(p[0], p[1], p[2]))) + 1); }), i0 = Math.min(N - 1, Math.floor(n)), k = 0.66 / mix(3.4, ext[i0], ss(0, 12, i0)), a = 0.25 * t, c = Math.cos(a), e = Math.sin(a);
    b.back = { a: [0.05, 0.06, 0.1], b: [0.2, 0.17, 0.17], haze: 0.7, stars: 0, glow: 0.5, flow: [0.04, 0.02] };
    const put = (p, j, own) => { const x = p[0] * c - p[2] * e, z = p[0] * e + p[2] * c, y = p[1], out = own ? clamp(Math.hypot(p[0], p[1], p[2]) * k / 0.55) : 1; b.add('grain', x * k, y * k, z * k, k * 1.02, { c: mixC(DUST, PALE, 0.35 * rnd(j, 1, 52)).map((v) => v * (0.24 + 0.86 * out * out)), a: fade }); };
    for (let j = 0; j < i0; j++) put(all[j], j, true);
    for (let j = i0; j < Math.min(N, i0 + 26); j++) { const d = (j + 1 - n) * 0.62; put([0, 1, 2].map((q) => all[j][q] + all[j][q + 3] * d * 2.2), j, false); }
    for (let i = 0; i < 26; i++) { const z = 1.2 * rnd(i, 3, 53) - 0.9; b.add('grain', ((rnd(i, 1, 53) * 2.6 + 0.05 * t) % 2.6) - 1.3, 2 * rnd(i, 2, 53) - 1 + 0.03 * Math.sin(t + i), z, 0.012, { c: DUST, a: 0.5 }); }
  },
  // an icy pebble that comes in over the snow line: the ice goes off as vapour, small grains of rock are left
  snow(b, t) {
    const T = 10, s = t % T, warm = ss(3, 7.6, s), fade = ss(0, 0.7, s) * (1 - ss(T - 0.7, T, s)), r = 0.44 * (1 - 0.5 * warm);
    b.back = { a: mixC([0.05, 0.09, 0.17], [0.13, 0.09, 0.08], ss(1.5, 5, s)), b: mixC([0.11, 0.17, 0.27], [0.42, 0.24, 0.13], ss(1.5, 5, s)), haze: 0.7, stars: 0, glow: 0.3 + 0.7 * ss(1.5, 5, s), flow: [-0.05, 0.03] };
    const drift = [0.12 - 0.14 * ss(0, T, s), 0.02 * Math.sin(t)];
    for (let i = 0; i < 46; i++) {   // (the vapour, off the side in the light, then away from it)
      const q = (rnd(i, 1, 61) + 0.42 * s) % 1, on = ss(2.6, 4.2, s) * (1 - ss(8, 9.4, s)), a = Math.PI * (0.8 + 0.9 * (rnd(i, 2, 61) - 0.5) * 2), x = Math.cos(a), y = -Math.sin(a) * 1 + 0.25;
      b.add('puff', drift[0] + x * r * (0.75 + 0.7 * q) + 0.5 * q * q, drift[1] + y * r * (0.75 + 0.7 * q) - 0.3 * q * q, 0.1 + 0.3 * (rnd(i, 3, 61) - 0.5), 0.13 + 0.3 * q, { c: [0.6, 0.78, 0.95], a: 0.42 * on * Math.sin(Math.PI * q) * fade, seed: i, heat: 0.35 });
    }
    b.add('ice', ...drift, 0, r, { c: mixC(ICE, [0.55, 0.42, 0.32], 0.75 * warm), rough: 0.55 + 0.35 * warm, lump: 0.32, seed: 2, tilt: 0.4, spin: 0.35 * t, a: fade * (1 - ss(6.4, 7.8, s)) });
    for (let i = 0; i < 90; i++) {   // (what is left)
      const d = dir(rnd(i, 1, 62), rnd(i, 2, 62)), q = ss(4.4 + 1.6 * rnd(i, 3, 62), 9.6, s), R = r * 0.86 + 0.62 * q * (0.3 + rnd(i, 4, 62)), on = ss(4.2, 6.4, s) * fade;
      b.add('grain', drift[0] + d[0] * R, drift[1] + d[1] * R - 0.1 * q, d[2] * R * 0.7, 0.013 + 0.017 * rnd(i, 5, 62), { c: mixC(ROCK, WARM, 0.25).map((v) => v * 1.5), a: on });
    }
  },
  // a boulder in the headwind
  drift(b, t) {
    const R = 0.37, sway = [0.1 + 0.012 * Math.sin(0.9 * t), -0.02 + 0.015 * Math.sin(1.3 * t)];
    b.back = { a: [0.06, 0.09, 0.16], b: [0.24, 0.19, 0.18], haze: 0.85, stars: 0, glow: 0.45, flow: [-0.42, 0] };
    b.add('rock', ...sway, 0, R, { c: ROCK, rough: 0.95, lump: 0.42, seed: 7, tilt: 0.5, spin: 0.3 * t });
    for (let i = 0; i < 120; i++) {   // (the gas, from the front: it parts round the body)
      const T = 1.5 + 1.1 * rnd(i, 1, 71), go = rnd(i, 2, 71) + t / T, u = go % 1, k = Math.floor(go), y0 = 2 * rnd(i, k, 72) - 1, z0 = 1.3 * (rnd(i, k, 73) - 0.5);
      const at = (x) => { const h = Math.hypot(y0, z0) || 1e-3, w = Math.sqrt(h * h + R * R * 1.18 * Math.exp(-((x - sway[0]) ** 2) / (x > sway[0] ? 0.09 : 0.3))) / h; return [x, y0 * w + (x < sway[0] ? 0.03 * Math.sin(9 * x + 3 * t + i) * ss(0, 0.5, sway[0] - x) : 0), z0 * w]; };
      const x = 1.2 - 2.4 * u, A = at(x), B = at(x + 0.17);
      b.streak(A, B, 0.0055, mixC(GAS, [0.8, 0.9, 1], 0.4), 0.75 * Math.sin(Math.PI * u) * (z0 < -0.25 ? 0.5 : 1), { thin: 0.3 });
    }
    for (let i = 0; i < 40; i++) { const u = (rnd(i, 1, 74) + 0.35 * t) % 1, y = 2 * rnd(i, 2, 74) - 1; b.add('grain', 1.2 - 2.4 * u, y, rnd(i, 3, 74) - 0.6, 0.008, { c: DUST, a: 0.6 }); }
  },
  // the disk with a planet in it as a radio telescope would see it
  trap(b) {
    b.back = { a: [0.004, 0.002, 0.006], b: [0.004, 0.002, 0.006], haze: 0, stars: 0, glow: 0, flow: [0, 0] };
    b.add('rings', 0, 0, 0, 0.97, { a: 1, tilt: 0.42, spin: 0.72, lump: 0.6 });
  },
  // a crowd of pebbles that falls together under its own gravity into a pair of lobes
  clump(b, t) {
    // (in step with the planetesimal that it follows in the disk, solids.js HERO: a body from about 8.6 s on)
    const { s: now, fade } = clockOf('clump', t), s = now - 2.4, k = ss(0.5, 6.2, s), body = ss(4.6, 6.6, s), turn = 0.35 * s + 1.7 * ss(1, 7, s), put = lay(0.75, 0.25);
    b.back = { a: [0.04, 0.06, 0.12], b: [0.13, 0.14, 0.2], haze: 0.7, stars: 0, glow: 0.25, flow: [0.06, 0.01] };
    const lobes = [[-0.17, 0.235], [0.2, 0.175]].map(([x, r]) => [put([x * Math.cos(turn), x * Math.sin(turn), 0]), r]);
    lobes.forEach(([p, r], i) => b.add('rock', ...p, r * mix(0.55, 1, body), { c: [0.5, 0.3, 0.2], rough: 0.8, lump: 0.3, seed: 3 + 5 * i, tilt: 0.75, spin: turn, a: fade * ss(4.2, 5.4, s) }));
    for (let i = 0; i < 1150; i++) {
      const near = rnd(i, 4, 81) < 0.62 ? 0 : 1, d = dir(rnd(i, 1, 81), rnd(i, 2, 81)), r0 = 0.35 + 0.75 * Math.cbrt(rnd(i, 3, 81)), stay = rnd(i, 6, 81) < 0.1, [P, R] = lobes[near], q = Math.pow(k, 1 + 1.3 * rnd(i, 5, 81)), f = stay ? 0.35 * q : q;
      const a = Math.atan2(d[1], d[0]) + turn * (0.6 + 0.8 * f) + 0.25 * s * (1 - r0), c = r0 * Math.hypot(d[0], d[1]), far = put([c * Math.cos(a), c * Math.sin(a), r0 * d[2] * 0.75 * (1 - 0.3 * f)]);
      const p = far.map((x, j) => mix(x, P[j] + 0.9 * R * d[j], f)), gone = stay ? 0.4 * ss(6, 12, s) : ss(5.2, 6.8, s);
      b.add(i % 5 ? 'grain' : 'ice', p[0], p[1], p[2], 0.008 + 0.015 * Math.pow(rnd(i, 7, 81), 2), { c: i % 5 ? mixC(ICE, DUST, rnd(i, 8, 81)) : ICE, rough: 0.4, lump: 0.3, seed: i, a: fade * (1 - gone) });
    }
  },
  // a big one bends the small ones' ways to itself: more meet it than it would sweep up by its size
  oligarch(b, t) {
    // (all come at one speed, 0.45 of what it takes to leave the big one: so it catches from 2.4 times its own radius)
    const R = 0.235, gm = 0.075, v = 0.45 * Math.sqrt(2 * gm / R), way = (y, z) => pass(y, z, v, gm, 0.97 * R), ways = b.memo('ways', () => Array.from({ length: 40 }, (_, i) => way((rnd(i, 1, 91) - 0.5) * 1.95, 0.16 * (rnd(i, 2, 91) - 0.3))));
    b.back = { a: [0.03, 0.035, 0.06], b: [0.12, 0.1, 0.1], haze: 0.45, stars: 0.5, glow: 0.4, flow: [0.02, 0] };
    b.add('rock', 0, 0, 0, R, { c: [0.5, 0.38, 0.3], rough: 0.9, lump: 0.05, seed: 3, tilt: 0.3, spin: 0.12 * t });
    // (whole ways past it, evenly spaced: those that meet it, those that go by)
    const lines = b.memo('lines', () => Array.from({ length: 15 }, (_, i) => { const w = way(0.13 * (i - 7) + 0.03, 0), n = 34; return { hit: w.hit, pts: Array.from({ length: n + 1 }, (_, j) => along(w.at, j / n)) }; }));
    for (const { pts, hit } of lines) for (let j = 1; j < pts.length; j++) b.streak(pts[j], pts[j - 1], 0.004, hit ? WARM : [0.5, 0.62, 0.85], hit ? 0.45 : 0.26, { fade: 0, thin: 1 });
    ways.forEach(({ at, hit }, i) => {
      const T = at.length * 0.012, wait = hit ? 0.8 : 0.4, s = (t * 0.9 + rnd(i, 4, 91) * 9) % (T + wait);
      if (s < T) {
        const j = s / T, p = along(at, j), on = ss(0, 0.06, j) * (hit ? 1 : 1 - ss(0.94, 1, j)), c = hit ? WARM : [0.6, 0.72, 0.95];
        for (let n = 0; n < 4; n++) b.streak(along(at, j - 0.014 * n), along(at, j - 0.014 * (n + 1)), 0.0062 * (1 - 0.15 * n), c, 0.6 * on * (1 - n / 4), { fade: 0, thin: 0.85 });
        b.add('rock', ...p, 0.016 + 0.014 * rnd(i, 5, 91), { c: DARK.map((v) => v * 1.7), rough: 0.7, lump: 0.45, seed: i, spin: t, a: on });
      } else if (hit) { const e = (s - T) / 0.5, p = at.at(-1).map((v) => v * 1.0); b.add('glow', p[0], p[1], p[2] + 0.12, 0.045 + 0.05 * e, { c: [1, 0.72, 0.42], a: 0.8 * (1 - ss(0, 1, e)) }); }
    });
  },
  // pebbles past a protoplanet: the gas slows those that come near, and they spiral in
  pebble(b, t) {
    const k = 0.52, ways = b.memo('peb', () => Array.from({ length: 48 }, (_, i) => { const side = i % 3 ? 1 : -1, x = side > 0 ? 0.12 + 2.1 * rnd(i, 1, 101) : -(0.5 + 1.5 * rnd(i, 1, 101)); return pebblePath(x, 2.5 * side, 0.12, 0.35); }));
    b.back = { a: [0.04, 0.06, 0.11], b: [0.16, 0.14, 0.15], haze: 0.75, stars: 0, glow: 0.4, flow: [0, 0.05] };
    // (whole ways past it, evenly spaced: those that it catches, those that go by)
    const lines = b.memo('lines', () => [-1.95, -1.6, -1.27, -0.97, -0.7, -0.45, 0.18, 0.34, 0.5, 0.68, 0.88, 1.1, 1.34, 1.6, 1.88, 2.18].map((x) => {
      const { at, hit } = pebblePath(x, x > 0 ? 2.5 : -2.5, 0.12, 0.35), d = [0];
      for (let i = 1; i < at.length; i++) d.push(d[i - 1] + Math.hypot(at[i][0] - at[i - 1][0], at[i][1] - at[i - 1][1]));
      const n = 36, pts = []; for (let j = 0, i = 0; j <= n; j++) { const q = d[d.length - 1] * j / n; while (i < d.length - 2 && d[i + 1] < q) i++; const f = (q - d[i]) / Math.max(d[i + 1] - d[i], 1e-9); pts.push([-k * mix(at[i][0], at[i + 1][0], f), k * mix(at[i][1], at[i + 1][1], f), -0.02]); }
      return { pts, hit };
    }));
    for (const { pts, hit } of lines) for (let j = 1; j < pts.length; j++) b.streak(pts[j], pts[j - 1], 0.0042, hit ? WARM : [0.5, 0.68, 0.95], hit ? 0.5 : 0.3, { fade: 0, thin: 1 });
    b.add('glow', 0, 0, 0, 0.42, { c: [0.9, 0.5, 0.25], a: 0.3 });
    b.add('molten', 0, 0, 0, 0.105, { c: [0.42, 0.33, 0.27], heat: 0.4, rough: 0.7, seed: 8, tilt: 0.3, spin: 0.3 * t });
    ways.forEach(({ at, hit }, i) => {
      for (let n = 0; n < 2; n++) {
        const T = 1.6 + at.length / 170, j = (t / T + rnd(i, 2, 101) + n / 2) % 1, z = 0.12 * (rnd(i, 3, 101) - 0.5) * (1 - j), on = ss(0, 0.08, j) * (hit ? 1 - ss(0.985, 1, j) : 1 - ss(0.9, 1, j)), at3 = (u) => { const p = along(at, u); return [-p[0] * k, p[1] * k, z]; };
        const p = at3(j), c = hit ? WARM : [0.62, 0.8, 1], d = 0.014;
        for (let q = 0; q < 4; q++) b.streak(at3(j - q * d), at3(j - (q + 1) * d), 0.0065 * (1 - 0.18 * q), c, (hit ? 0.75 : 0.4) * on * (1 - q / 4), { fade: 0, thin: 0.85 });
        b.add('grain', ...p, 0.015, { c: hit ? [1.4, 0.95, 0.6] : [0.9, 1.1, 1.3], a: on });
      }
    });
  },
  // gas onto a core: an envelope that shrinks under its own weight, then a giant (o.m: its mass so far, in Earth masses)
  gas(b, t, o) {
    const m = o.m || 10, big = ss(25, 110, m), r = mix(0.1, 0.4, ss(30, 318, m)), put = lay(0.4, -0.2);
    b.back = { a: [0.05, 0.06, 0.1], b: [0.22, 0.16, 0.14], haze: 0.8, stars: 0, glow: 0.45, flow: [0.03, 0.02] };
    b.add('disk', 0, 0, -0.02, 0.92, { c: [0.85, 0.5, 0.28], a: 0.75 * big, tilt: -0.2, spin: 0.39, lump: 0.36 });
    for (let i = 0; i < 24; i++) { const d = dir(rnd(i, 1, 111), rnd(i, 2, 111)), R = 0.3 * (1 - 0.35 * big) * (0.4 + rnd(i, 3, 111)), a = 0.2 * t; b.add('puff', (d[0] * Math.cos(a) - d[2] * Math.sin(a)) * R, d[1] * R, (d[0] * Math.sin(a) + d[2] * Math.cos(a)) * R, 0.34, { c: [0.45, 0.6, 0.95], a: 0.5 * (1 - big), seed: i }); }
    b.add('glow', 0, 0, 0.3, 0.34, { c: [1, 0.55, 0.22], a: 0.75 * (1 - big) });
    b.add('molten', 0, 0, 0.32, 0.1, { c: [0.4, 0.3, 0.25], heat: 0.55, rough: 0.6, seed: 5, spin: 0.2 * t, a: 1 - ss(30, 90, m) });
    b.add('giant', 0, 0, 0.01, r, { ...JUPITER, heat: 0.34 * (1 - ss(150, 330, m)) + 0.05, seed: 1, tilt: 0.22, spin: 0.35 * t, a: big });
    const flow = 0.45 + 0.55 * big;
    for (let i = 0; i < 150; i++) {
      const T = 2.2 + 1.4 * rnd(i, 1, 112), go = rnd(i, 2, 112) + t / T, u = go % 1, n = Math.floor(go), a0 = TAU * rnd(i, n, 113), up = (rnd(i, n, 114) - 0.5) * 1.3;
      const at = (v) => { const R = mix(1.25, r * 0.98, Math.pow(clamp(v), 0.8)), a = a0 + 2.6 * Math.pow(clamp(v), 1.7); return put([R * Math.cos(a), R * Math.sin(a), up * Math.pow(1 - clamp(v), 1.4)]); };
      b.streak(at(u), at(u - 0.075), 0.0075, mixC(GAS, WARM, 0.75 * u), 0.85 * flow * ss(0, 0.15, u) * (1 - ss(0.93, 1, u)));
    }
  },
  // a piece of the disk itself that falls together: a giant at once, without a core
  unstable(b, t) {
    // (in step with the second of the disk's clumps, solids.js clumpsAt)
    const s = Math.max(0, t - TIMES.unstable.wait), born = clumpsAt(s)[1].born, fade = 1, k = ss(born - 2.6, born + 3, s), ball = ss(born + 1.8, born + 4.4, s), put = lay(0.5, 0.2);
    b.back = { a: [0.04, 0.055, 0.11], b: [0.12, 0.12, 0.18], haze: 0.9, stars: 0, glow: 0.2, flow: [0.08, 0.02] };
    for (let i = 0; i < 120; i++) {
      const q = rnd(i, 1, 121), R0 = 0.12 + 0.95 * Math.sqrt(q), R = mix(R0, 0.1 + 0.5 * R0 * (1 - 0.35 * ball), k), a = TAU * rnd(i, 2, 121) + (0.5 * s + 2.2 * k) * Math.pow(0.3 / Math.max(R, 0.16), 0.75), arm = 1 + 0.22 * Math.sin(2 * a - 5 * R + 1.2 * s) * (1 - k);
      const p = put([R * arm * 1.15 * Math.cos(a), R * arm * Math.sin(a), 0.3 * (rnd(i, 3, 121) - 0.5) * R]);
      b.add('puff', p[0], p[1], p[2], mix(0.34, 0.24, k), { c: mixC([0.4, 0.52, 0.85], [1, 0.62, 0.36], k * (1 - R)), a: 0.4 * fade * (1 - 0.45 * ball), seed: i });
    }
    for (let i = 0; i < 260; i++) { const R0 = 0.1 + Math.sqrt(rnd(i, 1, 122)), R = mix(R0, 0.24 + 0.45 * R0, k), a = TAU * rnd(i, 2, 122) + (0.5 * s + 2.2 * k) * Math.pow(0.3 / R, 0.75), p = put([R * Math.cos(a), R * Math.sin(a), 0.1 * (rnd(i, 3, 122) - 0.5)]); b.add('grain', ...p, 0.006 + 0.005 * rnd(i, 4, 122), { c: [0.8, 0.85, 1], a: 0.7 * fade }); }
    b.add('glow', 0, 0, 0.02, 0.62, { c: [1, 0.5, 0.2], a: 0.85 * ss(born - 0.5, born + 3, s) * fade });
    b.add('giant', 0, 0, 0.05, 0.3 * mix(0.6, 1, ball), { c: [0.95, 0.66, 0.46], lump: 0.5, heat: 0.5, seed: 6, tilt: 0.3, spin: 0.8 * t, a: ball * fade });
  },
  // a hot Jupiter close to its star
  migrate(b, t) {
    b.back = { ...SPACE, glow: 0, haze: 0.3 };
    const a = -0.9 + 0.32 * t, R = 0.86, x = -0.62 + R * Math.cos(a) * 1.25, y = 0.12 + 0.2 * Math.sin(a) * -1, z = -R * Math.sin(a) * -1;
    b.light = [-0.62 - x, 0.12 - y, -z * 0.9 + 0.12];
    b.add('glow', -0.62, 0.12, -0.02, 1.5, { c: [1, 0.55, 0.22], a: 0.5 }); b.add('sun', -0.62, 0.12, 0, 0.5, { c: [1, 0.66, 0.34], seed: 2 });
    const far = [x + 0.62, y - 0.12, z], l = Math.hypot(...far), w = far.map((v) => v / l);
    for (let i = 0; i < 46; i++) { const q = (rnd(i, 1, 131) + 0.3 * t) % 1, s = 0.12 * (rnd(i, 2, 131) - 0.5), p = [x + w[0] * 0.55 * q + s * w[1], y + w[1] * 0.55 * q + s - 0.05 * q, z + w[2] * 0.55 * q - 0.02]; b.add('puff', ...p, 0.08 + 0.13 * q, { c: [0.7, 0.62, 0.9], a: 0.34 * Math.sin(Math.PI * q), seed: i, heat: 0.4 }); }
    b.add('giant', x, y, z, 0.17, { c: [0.72, 0.5, 0.42], lump: 0.6, hue: 0.25, heat: 0.24, seed: 3, spin: 0.3 * t, tilt: 0.2 });
  },
  // two protoplanets that meet
  impact(b, t) {
    // (in step with the impacts on the largest planet's way, which it follows in the disk, solids.js hitsSeen; between two of them the one
    // that has merged gives way to the next two)
    const { s, fade: all } = clockOf('impact', t), hits = hitsSeen(), LEAD = 2.6, n = hits.findLastIndex((h) => s >= h - (h === hits[0] ? 1e9 : LEAD)), e = s - hits[n], next = hits[n + 1] - LEAD;
    const fade = all * (n ? ss(-LEAD, 0.5 - LEAD, e) : 1) * (next ? 1 - ss(next - 0.6, next, s) : 1), hot = e < 0 ? 0 : 0.12 * ss(0, 0.35, e) + 0.5 * ss(0, 0.35, e) * Math.exp(-Math.max(0, e - 0.8) / 3.5);
    b.back = { ...SPACE, glow: 0.5 };
    const d = 2.4 * (1 - Math.exp(Math.min(0, e) / 2.4)), A = [-0.16 - 0.17 * d, 0.03 + 0.025 * d, 0], B = [0.3 + 0.36 * d, -0.06 - 0.15 * d, 0.05], sink = ss(0, 1.1, e), one = [0, 0, 0];
    const p = A.map((v, i) => mix(v, one[i], sink)), q = B.map((v, i) => mix(v, one[i], sink));
    b.add('molten', ...p, mix(0.3, 0.345, sink), { c: [0.4, 0.3, 0.25], heat: hot, rough: 0.8, seed: 2, tilt: 0.3, spin: 0.2 * t, a: fade });
    b.add('molten', ...q, 0.21, { c: [0.45, 0.33, 0.27], heat: hot, rough: 0.8, seed: 9, tilt: -0.2, spin: -0.3 * t, a: fade * (1 - ss(0.8, 1.25, e)) });
    if (e > 0) {
      const at = [0.13, -0.02, 0.2];
      b.add('glow', ...at, 0.35 + 0.9 * ss(0, 0.8, e), { c: [1, 0.72, 0.4], a: 1.0 * Math.exp(-e / 0.55) }); b.add('glow', ...at, 0.24, { c: [1, 0.95, 0.85], a: Math.exp(-e / 0.25) });
      b.add('glow', 0, 0, -0.1, 0.75, { c: [1, 0.35, 0.1], a: 0.6 * hot * fade });
      for (let i = 0; i < 230; i++) {   // (what flies off: out, slower, some of it back)
        const w = TAU * rnd(i, 1, 141), v = 0.25 + 0.95 * Math.pow(rnd(i, 2, 141), 2), g = 0.13, f = [Math.cos(w) * 0.75 + 0.35, Math.sin(w) * 0.9 - 0.1, 0.8 * (rnd(i, 3, 141) - 0.4)], go = (x) => at.map((c, j) => c * (1 - ss(0, 2, x)) + f[j] * (v * x - g * x * x) * (v * x - g * x * x > 0 ? 1 : 0));
        const life = v / g, on = (1 - ss(0.5, 1, e / Math.min(5.5, life))) * fade;
        if (!(on > 0.01)) continue;
        const h = Math.exp(-e / (1.1 + 1.4 * rnd(i, 4, 141))), c = [0.35 + 1.3 * h, 0.2 + 0.7 * h * h, 0.14 + 0.3 * h * h * h], P = go(e);
        b.streak(P, go(Math.max(0, e - 0.09)), 0.0035 + 0.006 * rnd(i, 5, 141), c, 0.95 * on);
        if (i % 6 === 0) b.add('rock', ...P, 0.012 + 0.014 * rnd(i, 6, 141), { c: DARK, heat: h, rough: 0.6, lump: 0.5, seed: i, spin: 3 * t, a: on });
      }
      for (let i = 0; i < 26; i++) { const w = TAU * rnd(i, 1, 142), x = 0.2 + 0.42 * rnd(i, 2, 142) * ss(0, 1.6, e); b.add('puff', Math.cos(w) * x, Math.sin(w) * x * 0.8, 0.15, 0.3, { c: [1, 0.5, 0.25], a: 0.4 * ss(0, 0.3, e) * Math.exp(-e / 1.7), seed: i, heat: 0.6 }); }
    }
  },
  // the Moon out of the debris of the last great impact
  moon(b, t) {
    const T = TIMES.moon.run + TIMES.moon.hold, s = t % T, e = s - MOON.hit, fade = ss(0, 0.5, s) * (1 - ss(T - 0.8, T, s)), hot = e < 0 ? 0 : 0.62 * ss(0, 0.3, e) * Math.exp(-Math.max(0, e - 1) / 5.5);
    // (within ROCHE, 2.9 of the Earth's radii, its tides let nothing gather: there a disk of melt and vapour, outside lumps that join)
    const R = 0.215, ROCHE = 2.9 * R, AM = 3.55 * R, TILT = 0.36, TURN = -0.22, put = lay(TILT, TURN), rate = (r) => 0.95 * Math.pow(r / 0.5, -1.5), round = (r, a, z = 0) => put([r * Math.cos(a), r * Math.sin(a), z]);
    b.back = { ...SPACE, glow: 0.4 };
    b.add('molten', 0, 0, 0, R, { c: [0.36, 0.3, 0.28], heat: hot, rough: 0.7, seed: 4, tilt: 0.36, spin: 0.7 * t, a: fade });
    if (e < 0.5) { const d = Math.max(-0.12, -e); b.add('molten', 0.235 + 0.36 * d, 0.19 + 0.12 * d * d + 0.12 * d, 0.1, 0.53 * R, { c: [0.45, 0.33, 0.26], heat: 0.9 * ss(-0.1, 0.2, e), rough: 0.8, seed: 7, spin: 0.4 * t, a: fade * (1 - ss(0, 0.45, e)) }); }
    if (e <= 0) return;
    b.add('glow', 0.19, 0.15, 0.2, 0.3 + 0.7 * ss(0, 0.7, e), { c: [1, 0.74, 0.42], a: Math.exp(-e / 0.5) }); b.add('glow', 0, 0, -0.1, 0.52, { c: [1, 0.38, 0.12], a: 0.5 * hot * fade });
    // how much of the Moon there is, as in the graph (form.js moonAt): two fifths out of what flew beyond ROCHE, within months; the rest
    // over a hundred years, as the melt spreads out over that edge
    const got = F.moonAt(MOON.years(t)), left = 1 - ss(0.42, 1, got), spread = ss(0, 1.8, e), cool = Math.exp(-e / 4.5);
    for (const half of [0, 1]) b.add('disk', 0, 0, half ? 0.12 : -0.12, mix(0.35, 0.68, spread), { c: [0.34 + 0.75 * cool, 0.25 + 0.27 * cool, 0.21 + 0.04 * cool], a: (half ? 0.95 : 0.8) * spread * left * fade, seed: 2.1, tilt: TURN, spin: Math.sin(TILT), lump: 0.3, hue: half });
    const grain = (i, P, size, h, a) => { const shade = 0.7 + 0.6 * rnd(i, 9, 151); if (size > 0.0085) b.add('rock', ...P, 1.2 * size, { c: [0.3 * shade, 0.25 * shade, 0.21 * shade], heat: 0.95 * h, rough: 0.34, lump: 0.55, seed: i, spin: (0.4 + rnd(i, 10, 151)) * t, a }); else b.add('grain', ...P, size, { c: [0.3 * shade + 1.9 * h, 0.24 * shade + 0.8 * h * h, 0.2 * shade + 0.16 * h * h * h], a }); };
    const heat = (i) => Math.exp(-e / (1.6 + 2.5 * rnd(i, 7, 151)));
    for (let i = 0; i < 520; i++) {   // (drops in the melt, and what falls back)
      const q = debris(e, i, 151, R, ROCHE); grain(i, round(q.R, q.a, q.z), 0.0028 + 0.0045 * Math.pow(rnd(i, 5, 151), 2), heat(i), fade * ss(0, 0.25, e) * left * (1 - ss(0.5, 1, rnd(i, 8, 151) * 0.6 + 0.6 * ss(5, 11, e))));
    }
    // (one that joins another from the time e0 on: both go on round, the way between them closes, by the shorter side)
    const join = (r, a, r1, a1, e0, d) => { const f = ss(e0, e0 + d, e), n = TAU * Math.round((a1 + rate(r1) * e0 - a - rate(r) * e0) / TAU), x = a + rate(r) * e, y = a1 + rate(r1) * e; return [mix(r, r1, f), x + f * (y - x - n)]; };
    const a0 = 1.1, lots = 6, moonR = 0.273 * R, part = moonR * Math.cbrt(0.4 / lots), lot = (j) => ({ r: j ? ROCHE + 0.03 + 0.05 * j : AM, a: j ? a0 + 2.39996 * j : a0, e0: 3.1 + 0.52 * j }), full = (j) => ss(0.8, 3, e - 0.12 * j);
    for (let i = 0; i < 330; i++) {   // (what flew beyond that edge: into six lumps)
      const j = i % lots, l = lot(j), r = ROCHE + 0.02 + 0.3 * rnd(i, 1, 152), e1 = 0.5 + 2 * rnd(i, 2, 152) + 0.1 * j, a = l.a + rate(l.r) * e1 - rate(r) * e1 + 2.2 * (rnd(i, 3, 152) - 0.5), out = ss(0, 1.1 + 0.5 * rnd(i, 4, 152), e);
      if (e > e1 + 1) continue;
      const [x, w] = join(r, a, l.r, l.a, e1, 1);
      grain(i, round(mix(0.9 * R, x, out), w, 0.2 * (rnd(i, 5, 152) - 0.5) * Math.exp(-e / 1.6) * out), 0.004 + 0.009 * Math.pow(rnd(i, 6, 152), 2.5), heat(i), fade * ss(0, 0.25, e));
    }
    const stone = (r, a, size, h, seed, k = 1) => b.add('rock', ...round(r, a), size, { c: [0.52, 0.5, 0.48], heat: h, rough: 0.8, lump: 0.3 * (1 - ss(0.5, 1, size / moonR)), seed, tilt: 0.3, spin: 0.4 * t, a: fade * k });
    for (let j = 1; j < lots; j++) { const l = lot(j); if (e < l.e0 + 0.9) stone(...join(l.r, l.a, AM, a0, l.e0, 0.9), part * Math.cbrt(full(j)), 0.7 * cool, 20 + j, ss(0, 0.2, full(j))); }
    for (let j = 0; j < 6; j++) { const e0 = 7.4 + 0.62 * j; if (e > e0 && e < e0 + 1.5) stone(...join(ROCHE, a0 + 1.9 * j - 1.2, AM, a0, e0 + 0.3, 1.2), 1.15 * part * ss(0, 0.4, e - e0), 0.3, 30 + j); }
    stone(AM, a0 + rate(AM) * e, Math.max(moonR * Math.cbrt(got), part * Math.cbrt(full(0))), 0.6 * cool, 12, ss(0, 0.2, full(0)));
  },
  // an ice giant that throws small icy bodies about, and is moved by it
  scatter(b, t) {
    const R = 0.24, ways = b.memo('ways', () => Array.from({ length: 40 }, (_, i) => pass((rnd(i, 1, 161) - 0.5) * 1.8, 0.6 * (rnd(i, 2, 161) - 0.5), 0.42 + 0.14 * rnd(i, 3, 161), 0.105, 0.97 * R)).filter((w) => !w.hit));
    b.back = { ...SPACE, glow: 0.18 };
    b.add('giant', 0, 0, 0, R, { ...NEPTUNE, seed: 2, tilt: 0.45, spin: 0.25 * t });
    ways.forEach(({ at }, i) => {
      const T = at.length * 0.012, s = (t * 0.85 + rnd(i, 4, 161) * 9) % (T + 0.4);
      if (s > T) return;
      const j = s / T, on = ss(0, 0.06, j) * (1 - ss(0.93, 1, j)), P = [0, 1, 2, 3, 4, 5].map((n) => along(at, j - 0.02 * n));
      for (let n = 0; n < 5; n++) b.streak(P[n], P[n + 1], 0.006, [0.6, 0.8, 1], 0.5 * on * (1 - n / 5), { fade: 0, thin: 1 });
      b.add('ice', ...P[0], 0.024 + 0.022 * rnd(i, 5, 161), { c: ICE, rough: 0.6, lump: 0.5, seed: i, spin: t, a: on });
    });
  },
  // a broken meteorite: as the graph's time goes by, first its oldest grains stand out, the white inclusions, then the chondrules
  ages(b, t) {
    const { years, fade } = clockOf('ages', t), x = Math.log10(years), old = (1 - ss(5, 5.7, x)) * fade, round = ss(4.9, 5.7, x) * (1 - ss(6.3, 6.9, x)) * fade, w = 0.45 * t;
    b.light = [-0.62 + 0.22 * Math.cos(w), 0.5 + 0.2 * Math.sin(w), 0.62]; b.tint = [0.42, 0.42, 0.46];
    // (it turns in its own plane, slowly; the face is flat)
    const c = Math.cos(0.02 * t), s = Math.sin(0.02 * t);
    b.add('stone', 0, 0, -0.2, 1.02, { seed: 2.3, tilt: -0.55 * Math.max(old, round) });
    for (const g of b.memo('slab', slab)) b.add(g.kind, c * g.x - s * g.y, s * g.x + c * g.y, 0, g.r, { c: g.c, rough: g.r, seed: g.seed, lump: g.t, tilt: g.kind === 'cai' ? old - 0.35 * round : round - 0.7 * old });
  },
  // four planets, each as large beside the others as it is: the Earth, one of 1.6 and one of 2.6 Earth radii, a Jupiter of 11.2
  worlds(b, t) {
    const k = 0.056;
    b.back = { ...SPACE, glow: 0.35 };
    b.add('giant', -0.16, 0.16, -0.3, 11.2 * k, { ...JUPITER, seed: 1, heat: 0.03, tilt: 0.12, spin: 0.12 * t });
    b.add('giant', 0.5, -0.36, 0.3, 2.6 * k, { ...NEPTUNE, c: [0.55, 0.75, 0.9], lump: 0.2, seed: 5, tilt: 0.3, spin: 0.2 * t });
    b.add('molten', 0.12, -0.56, 0.35, 1.6 * k, { c: [0.45, 0.32, 0.24], heat: 0.3, rough: 0.7, seed: 6, spin: 0.2 * t });
    b.add('earth', -0.24, -0.62, 0.4, k, { seed: 1, tilt: 0.41, spin: 0.35 * t });
  }
};
function mixC(a, b, f) { return a.map((v, i) => v + (b[i] - v) * clamp(f)); }

// Bodies alone, for the disk's picture and the ladder of sizes: lit from the left (turned toward the star where they are painted)
// (fill: the ball's radius over half the picture's width)
const alone = (kind, o = {}, r = 0.92, ring = null) => Object.assign((b) => {
  b.light = [-0.8, 0.12, 0.56]; b.tint = [0.42, 0.46, 0.56];
  if (ring) b.add('disk', 0, 0, -0.1, 0.98, { ...ring, hue: 0 });
  b.add(kind, 0, 0, 0, r, o);
  if (ring) b.add('disk', 0, 0, 0.1, 0.98, { ...ring, hue: 1 });
}, { fill: r });
export const BODIES = {
  rock: alone('rock', { c: [0.62, 0.42, 0.28], rough: 0.8, lump: 0.3, seed: 7 }, 0.8),
  ice: alone('ice', { c: ICE, rough: 0.5, lump: 0.28, seed: 2 }, 0.82),
  body: alone('molten', { c: [0.62, 0.48, 0.38], heat: 0.12, rough: 0.7, seed: 3 }, 0.74),
  mercury: alone('rock', { c: [0.5, 0.45, 0.4], rough: 0.8, seed: 5 }),
  venus: alone('giant', { c: [0.95, 0.84, 0.6], lump: 0.18, seed: 8 }, 0.9),
  earth: alone('earth', { seed: 1, tilt: 0.41, spin: 1.2 }, 0.74),
  mars: alone('rock', { c: [0.78, 0.36, 0.18], rough: 0.45, seed: 3 }),
  jupiter: alone('giant', { ...JUPITER, seed: 1, tilt: 0.1, spin: 0.3 }, 0.9),
  saturn: alone('giant', { c: [0.93, 0.8, 0.56], lump: 0.35, seed: 4, tilt: 0.3 }, 0.46, { c: [0.95, 0.8, 0.58], a: 1, tilt: 0.3, spin: 0.34, lump: 0.58, seed: 2.2 }),
  uranus: alone('giant', { c: [0.6, 0.86, 0.9], lump: 0.08, hue: 1, seed: 6 }, 0.9),
  neptune: alone('giant', { ...NEPTUNE, seed: 2 }, 0.9),
  grain: Object.assign((b) => { b.light = [-0.6, 0.5, 0.62]; const all = b.memo('few', () => aggregate(46, 5)); for (const [i, p] of all.entries()) b.add('grain', p[0] * 0.115, p[1] * 0.115, p[2] * 0.115, 0.118, { c: mixC(DUST, PALE, 0.4 * rnd(i, 1, 52)).map((v) => v * (0.55 + 0.5 * clamp(Math.hypot(...p.slice(0, 3)) / 6))) }); }, { fill: 0.8 })
};
