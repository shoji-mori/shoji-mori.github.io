// Where the disk lies: the plan of the cloud around it, to several parsecs. Two surroundings: 'cloud', a quiet cloud of low-mass
// stars as Taurus is, with the star's own dense core on a filament; 'massive', the inside of an H II region as the Orion Nebula is,
// a young star of about 40 solar masses near the disk. Positions in parsecs from the star, in the disk's frame (z its axis).
// What is taken from the observations:
// - filaments about 0.1 pc wide (their column density's FWHM, Arzoumanian et al. 2011, A&A 529, L6: median 0.10 +- 0.03 pc), up to 10 pc
//   long (L1495/B213 in Taurus: Tafalla & Hacar 2015, A&A 574, A104); its cores 0.05 to 0.1 pc in size, in chains some 0.5 pc long;
// - Taurus as a whole some 20 to 30 pc across, 140 pc from the Sun (Goldsmith et al. 2008, ApJ 680, 428: a map of 28 x 21 pc); here a
//   piece of a cloud of that kind, 11 pc across.
// The arrangement itself is of this page's making: no cloud on the sky lies like this. (Made with a fixed seed: the same each time.)

export const PC = 206265;                    // au in a parsec
// a length for reading, its unit with it: in au to a twentieth of a parsec, in parsecs from there
export const lengthText = (s) => (s >= 0.05 * PC ? `${s < PC ? (s / PC).toFixed(2) : (s / PC).toFixed(1)} pc`
  : `${s >= 1000 ? Math.round(s / 100) * 100 : s >= 10 ? Math.round(s) : s >= 1 ? s.toFixed(1) : s >= 0.1 ? s.toFixed(2) : s.toFixed(3)} au`);
export const LEVELS = [5.6, 1.4, 0.35, 0.0875];   // the half-widths (pc) of the four nested boxes the cloud is held in (around.js)
export const FIL_R = 0.033;                  // a filament's flat radius (pc): with rho as 1/(1 + (r/R)^2) the FWHM of its column is 3.46 R / 1.2

const rng = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const add = (a, b, k = 1) => [a[0] + k * b[0], a[1] + k * b[1], a[2] + k * b[2]];
const len = (a) => Math.hypot(...a), unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// the direction of the filament the star's core lies on, across the first views' line of sight and a little out of the disk's plane
export const FIL_U = unit([-0.62, 0.66, 0.42]);
// from the disk to the massive star
export const MASSIVE_U = unit([0.30, 0.78, 0.55]);

function wavy(r, from, dir, L0, L1, { step = 0.16, bend = 0.1, hold = null } = {}) {
  const v = unit(cross(dir, [0.31, 0.2, 0.93])), w = cross(dir, v), W = [0, 1, 2, 3].map(() => ({ k: 0.7 + 3.4 * r() ** 1.5, a: r() * 6.28, b: r() * 6.28, g: r() }));
  const off = (s) => { let x = 0, y = 0; for (const q of W) { const g = bend * (0.4 + q.g) / (0.6 + q.k); x += g * Math.sin(q.k * s + q.a) * 2.2; y += g * Math.sin(q.k * s * 1.13 + q.b) * 2.2; } return [x, y]; };
  const o0 = hold == null ? [0, 0] : off(hold), out = [];
  for (let s = L0; s <= L1 + 1e-6; s += step) { const o = off(s); out.push(add(add(add(from, dir, s), v, o[0] - o0[0]), w, o[1] - o0[1])); }
  return out;
}

function quietCloud() {
  const r = rng(41), fil = [], cores = [], stars = [], g = () => (r() + r() + r() - 1.5) / 0.75;
  const main = wavy(r, [0, 0, 0], FIL_U, -4.4, 4.8, { bend: 0.34, hold: 0 });
  fil.push({ p: main, m: 1, w: 1 });
  // (fibres beside it: a filament of this kind is a bundle of them, Hacar et al. 2013)
  for (let i = 0; i < 4; i++) fil.push({ p: wavy(r, [0.05 * g(), 0.05 * g(), 0.05 * g()], unit(add(FIL_U, [0.12 * g(), 0.12 * g(), 0.12 * g()])), -1.5 + 0.5 * g(), 1.4 + 0.5 * g(), { bend: 0.12, step: 0.1 }), m: 0.4, w: 0.55 });
  // (the rest of the cloud's web of filaments is made in the bake: around.js web)
  // (thin ones that run into the main one from its sides)
  for (let i = 0; i < 8; i++) {
    const s = -2.3 + 4.6 * (i + r()) / 8, at = main[Math.round((s + 4.4) / 0.16)] || [0, 0, 0], v = unit(cross(FIL_U, [0, 0, 1])), w = cross(FIL_U, v), a = (i % 2 ? 0.25 : 3.4) + 0.7 * g();
    const dir = unit(add(add(add([0, 0, 0], v, Math.cos(a)), w, Math.sin(a)), FIL_U, 0.35 * g()));
    if (Math.abs(s) > 0.18) fil.push({ p: wavy(r, at, dir, 0, 0.45 + 0.8 * r(), { bend: 0.1, step: 0.1, hold: 0 }), m: 0.22, w: 0.6 });
  }
  const onMain = (s) => { const x = (s + 4.4) / 0.16, i = Math.max(0, Math.min(main.length - 2, Math.floor(x))), f = x - i; return main[i].map((c, k) => c + f * (main[i + 1][k] - c)); };
  // (the cores in chains along the main filament, 0.15 to 0.3 pc apart; about half hold a young star)
  for (const s of [-3.1, -2.86, -2.62, -1.62, -1.41, -1.22, -0.78, -0.52, -0.27, 0.21, 0.44, 0.63, 1.24, 1.46, 1.71, 2.7, 2.93]) {
    const p = add(onMain(s), [0.012 * g(), 0.012 * g(), 0.012 * g()]), k = 0.55 + 0.75 * r();
    cores.push({ p, r: 0.022 + 0.01 * r(), k });
    if (r() < 0.5) stars.push({ p: add(p, [0.006 * g(), 0.006 * g(), 0.006 * g()]), L: 0.5 + 1.2 * r(), c: 0 });
  }
  for (const f of fil.slice(5)) for (let i = 2; i < f.p.length - 2; i += 3 + Math.floor(3 * r())) if (r() < 0.55) {
    cores.push({ p: f.p[i], r: 0.028 + 0.012 * r(), k: 0.4 + 0.5 * r() });
    if (r() < 0.45) stars.push({ p: add(f.p[i], [0.02 * g(), 0.02 * g(), 0.02 * g()]), L: 0.5 + 1.5 * r(), c: r() < 0.5 ? 0 : 1 });
  }
  // (older ones that have come out of their cores)
  for (let i = 0; i < 16; i++) { const f = fil[Math.floor(r() * fil.length)], p = f.p[Math.floor(r() * f.p.length)]; stars.push({ p: add(p, [0.34 * g(), 0.34 * g(), 0.34 * g()]), L: 0.6 + 2.2 * r() ** 3, c: 1 + r() }); }
  return { kind: 'cloud', fil, cores, stars: stars.filter((s) => len(s.p) > 0.06 && len(s.p) < 5).slice(0, 48) };
}

// The H II region: the massive star near the disk, three more hot stars beside it and a cluster about them. The cloud lies behind and
// around (around.js bakes it with the cavity the hot star has made in it); a few dense globules and filaments reach into the cavity.
function massiveCloud() {
  const r = rng(77), g = () => (r() + r() + r() - 1.5) / 0.75, stars = [], fil = [], cores = [];
  for (let i = 0; i < 90; i++) {
    const R = 0.05 + 1.1 * r() ** 1.7, u = unit([g(), g(), g()]);
    stars.push({ p: add([0, 0, 0], u, R), L: 0.35 + 1.9 * r() ** 4, c: 0.4 + 1.3 * r(), hub: 1 });
  }
  for (let i = 0; i < 7; i++) {
    const u = unit([g(), g() - 0.4, g() - 0.8]), at = add([0, 0, 0], u, 1.15 + 0.5 * r());
    fil.push({ p: wavy(r, at, unit(add(u, [0.5 * g(), 0.5 * g(), 0.5 * g()])), -0.28, 1.4, { bend: 0.16 }), m: 0.7 + 0.5 * r(), w: 1.3 });
    cores.push({ p: add(at, u, -0.3), r: 0.04, k: 0.9 });
  }
  return { kind: 'massive', fil, cores, stars };
}

const made = {};
export const planOf = (kind) => made[kind] || (made[kind] = kind === 'massive' ? massiveCloud() : quietCloud());

// ---- the disk near a massive star ----
// The far ultraviolet light heats the disk's surface and drives gas off its edge; at the radius R_IF, where the ionizing photons that
// arrive are all taken up by the gas flowing out, it is ionized and shines: the bright front of a proplyd. In ionization equilibrium
//   Mdot / 1e-8 = (1/1200)^(3/2) (R_IF / au)^(3/2) (d / pc)^(-1) (Phi / 1e45 s^-1)^(1/2)
// (Winter & Haworth 2022, EPJ Plus 137, 1132, equation 14; Johnstone et al. 1998). Phi: theta1 Orionis C's, 1.6e49 s^-1 (as in Aru et
// al. 2024, A&A 687, A93). In Orion the fronts have radii of some 40 to 90 au, the largest 800 au, at projected distances of 0.009 to
// 0.31 pc, with mass-loss rates of 1e-7 to 9e-6 solar masses a year (Aru et al. 2024).
export const PHI = 1.6e49;
export const DIST_SPEC = { def: 0.1, min: 0.01, max: 0.3, log: true };        // the massive star's distance, pc
export const LOSS_SPEC = { def: 3e-7, min: 1e-8, max: 1e-5, log: true };      // the disk's mass-loss rate, solar masses a year
// The surroundings as the page's state and its link have them: { kind, dist, loss }. ar=massive:0.1:3e-7 in a link, left out for the quiet
// cloud (whose sliders are not there)
export const AROUND_DEF = { kind: 'cloud', dist: DIST_SPEC.def, loss: LOSS_SPEC.def };
const within = (S, v) => { const x = v == null || v === '' ? NaN : Number(v); return Number.isFinite(x) ? Math.min(S.max, Math.max(S.min, +x.toPrecision(2))) : S.def; };
export const aroundClean = (o) => ({ kind: o?.kind === 'massive' ? 'massive' : 'cloud', dist: within(DIST_SPEC, o?.dist), loss: within(LOSS_SPEC, o?.loss) });
export const aroundToLink = (o) => { const a = aroundClean(o); return a.kind === 'massive' ? `massive:${a.dist}:${a.loss.toExponential().replace('.0e', 'e')}` : ''; };
export const aroundFromLink = (v) => { const [kind, dist, loss] = String(v).split(':'); return aroundClean({ kind, dist, loss }); };
export const frontOf = (dist, loss) => 1200 * Math.cbrt((loss / 1e-8 * dist) ** 2 / (PHI / 1e45));   // R_IF, au

// ---- streamers ----
// Gas that falls in along a narrow lane rather than from all sides (Pineda et al. 2020, Nature Astronomy 4, 1158: one some 10,500 au
// long, carrying about 1e-6 solar masses a year, onto Per-emb-2). Drawn as orbits of parcels in the star's gravity alone, the
// pressure neglected, as in Ulrich (1976) and Mendoza, Tejeda & Nagel (2009, MNRAS 393, 579): parabolas from rest far away, whose plane
// holds the direction they come from and the disk's rotation there. With the angle nu turned since the start, r = rc / (1 - cos nu), and
// a parcel meets the disk's plane at nu = 90 degrees, at r = rc; rc goes as the square of its angular momentum.
// (from: the polar angle and the azimuth, degrees, the parcels come from; far: the length, au; wide: the lane's half-width, degrees; k: its light)
export const STREAMERS = [
  { th: 58, ph: 205, far: 10500, wide: 7, land: 0.95, bend: 0.42, k: 1, n: 72 },
  { th: 124, ph: 42, far: 5200, wide: 7, land: 0.8, bend: -0.4, k: 0.8, n: 52 },
  { th: 71, ph: 312, far: 2600, wide: 7, land: 1.1, bend: 0.35, k: 0.6, n: 36 }
];
export const PATH_N = 56;
// A place (au) on the way of a parcel of the lane s that is to land at rc, at the distance R: gx, gy its place across the lane, w a wobble. Each
// point lies on the orbit that starts from there: the lane keeps much the same width far out, so its angle shrinks with the distance; and it
// is bent, as the gas of a turbulent core does not come from one direction: this bend is drawn by hand
export function onLane(s, rc, R, gx = 0, gy = 0, w = 0) {
  const D = Math.PI / 180, x = R / s.far, nu = Math.acos(Math.max(-1, 1 - rc / R)), c = Math.cos(nu), q = Math.sin(nu), a = s.wide * D / (1 + 3 * x);
  const th = s.th * D + a * gy + w + s.bend * 0.45 * x, ph = s.ph * D + a * gx + w - s.bend * x ** 0.7;
  const e = [Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph), Math.cos(th)], f = [-Math.sin(ph), Math.cos(ph), 0];
  return e.map((v, k) => R * (v * c + f[k] * q));
}
// the paths, for the disk's radius: [{ pts: Float32Array(4 PATH_N) of x, y, z (au) and the share of ln r done, k, seed }]
export function streamPaths(rOut) {
  const r = rng(9), g = () => (r() + r() + r() - 1.5) / 0.75, out = [];
  for (const [si, s] of STREAMERS.entries()) for (let i = 0; i < s.n; i++) {
    const gx = g(), gy = g(), rc = rOut * s.land * (1 + 0.16 * g()), far = s.far * (0.86 + 0.28 * r());
    const pts = new Float32Array(4 * PATH_N), l0 = Math.log(far), l1 = Math.log(rc), wob = r() * 6.28, wa = 0.012 * g();
    for (let j = 0; j < PATH_N; j++) {
      const u = j / (PATH_N - 1), R = Math.exp(l0 + (l1 - l0) * u);
      pts.set(onLane(s, rc, R, gx, gy, wa * Math.sin(3.1 * Math.log(R) + wob)), 4 * j);
      pts[4 * j + 3] = u;
    }
    out.push({ pts, k: s.k * Math.exp(-0.5 * (gx * gx + gy * gy)) * (0.6 + 0.8 * r()), seed: r(), l0, l1, si });
  }
  return out;
}
