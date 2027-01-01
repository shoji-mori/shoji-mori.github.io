// Where the disk lies: the plan of the cloud around it, to several parsecs. Two surroundings: 'cloud', a quiet cloud of low-mass
// stars as Taurus is, with the star's own dense core on a filament; 'massive', the inside of an H II region as the Orion Nebula is,
// a young star of about 40 solar masses near the disk. Positions in parsecs from the star, in the disk's frame (z its axis).
// What is taken from the observations:
// - filaments about 0.1 pc wide (their column density's FWHM, Arzoumanian et al. 2011, A&A 529, L6: median 0.10 +- 0.03 pc), up to 10 pc
//   long (L1495/B213 in Taurus: Tafalla & Hacar 2015, A&A 574, A104); its cores 0.05 to 0.1 pc in size, in chains some 0.5 pc long;
// - Taurus as a whole some 20 to 30 pc across, 140 pc from the Sun (Goldsmith et al. 2008, ApJ 680, 428: a map of 28 x 21 pc); here a cloud
//   of some 28 by 13 pc, thinner through than it is wide, its main filament 25 pc long with branches, twigs and thin ones that run into it.
// How it looks is after pictures of such clouds: dark, brown and reddened at the edges against the stars in visible light, with the cold
// dust's own light in orange along its filaments and cores (ESO's picture eso1209 of the clouds in Taurus, APEX's 870 micron map laid over the
// sky survey's red light; eso1303 of Lupus 3, with a blue reflection nebula about its young stars).
// The other clouds near the Sun are at their measured distances (where.js NEAR), a few thick filaments each (farCloud).
// The arrangement itself is of this page's making: no cloud on the sky lies like this. (Made with a fixed seed: the same each time.)

export const PC = 206265;                    // au in a parsec
// a length for reading, its unit with it: in au to a twentieth of a parsec, in parsecs from there, in kiloparsecs from a thousand
export const lengthText = (s) => (s >= 0.05 * PC ? `${s < PC ? (s / PC).toFixed(2) : s < 9.95 * PC ? (s / PC).toFixed(1) : s < 999.5 * PC ? Math.round(s / PC) : `${(s / PC / 1000).toFixed(s < 9.95e3 * PC ? 1 : 0)} k`} pc`.replace('k pc', 'kpc')
  : `${s >= 1000 ? Math.round(s / 100) * 100 : s >= 10 ? Math.round(s) : s >= 1 ? s.toFixed(1) : s >= 0.1 ? s.toFixed(2) : s.toFixed(3)} au`);
export const LEVELS = [1433.6, 358.4, 89.6, 22.4, 5.6, 1.4, 0.35, 0.0875];   // the half-widths (pc) of the nested boxes the clouds are held in (around.js)
export const FIL_R = 0.033;                  // a filament's flat radius (pc): with rho as 1/(1 + (r/R)^2) the FWHM of its column is 3.46 R / 1.2

const rng = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const add = (a, b, k = 1) => [a[0] + k * b[0], a[1] + k * b[1], a[2] + k * b[2]];
const len = (a) => Math.hypot(...a), unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// the direction of the filament the star's core lies on, across the first views' line of sight and a little out of the disk's plane
export const FIL_U = unit([-0.62, 0.66, 0.42]);
// from the disk to the massive star
export const MASSIVE_U = unit([0.30, 0.78, 0.55]);

// A filament's course: from `from` along dir, from L0 to L1 (pc), swaying by a few sines (bend), and by a long one (sway, pc, over 17 pc)
function wavy(r, from, dir, L0, L1, { step = 0.16, bend = 0.1, hold = null, size = 1, sway = 0 } = {}) {
  const v = unit(cross(dir, [0.31, 0.2, 0.93])), w = cross(dir, v), W = [0, 1, 2, 3].map(() => ({ k: 0.7 + 3.4 * r() ** 1.5, a: r() * 6.28, b: r() * 6.28, g: r() })), A = r() * 6.28, B = r() * 6.28;
  const off = (s) => { let x = sway * Math.sin(0.37 * s / size + A), y = sway * Math.sin(0.31 * s / size + B); for (const q of W) { const g = size * bend * (0.4 + q.g) / (0.6 + q.k); x += g * Math.sin(q.k * s / size + q.a) * 2.2; y += g * Math.sin(q.k * s / size * 1.13 + q.b) * 2.2; } return [x, y]; };
  const o0 = hold == null ? [0, 0] : off(hold), out = [];
  for (let s = L0; s <= L1 + 1e-6; s += step) { const o = off(s); out.push(add(add(add(from, dir, s), v, o[0] - o0[0]), w, o[1] - o0[1])); }
  return out;
}
// A filament as it is baked (around.js): its points p; R its flat radius and rho the density there (optical depths a parsec), Rs and rhoS the
// same of the thin gas about it. From m, how dense, and w, how wide, both over the main one's
const thread = (p, m, w = 1, more = {}) => ({ p, m, R: FIL_R * w, rho: 74 * m, Rs: 0.30 * w ** 0.7, rhoS: 1.5 * m ** 0.5, ...more });

// how the main filament runs: from MAIN0 (pc along FIL_U) in steps of MAIN_D
const MAIN0 = -12, MAIN_D = 0.16;
export const mainAt = (s) => { const p = planOf('cloud').fil[0].p; return p[Math.max(0, Math.min(p.length - 1, Math.round((s - MAIN0) / MAIN_D)))]; };
function quietCloud() {
  const r = rng(41), fil = [], cores = [], stars = [], g = () => (r() + r() + r() - 1.5) / 0.75;
  const main = wavy(r, [0, 0, 0], FIL_U, MAIN0, 13, { bend: 0.34, hold: 0, step: MAIN_D, sway: 0.8 });
  fil.push(thread(main, 1, 1, { Rs: 0.62, rhoS: 1.1 }));
  // (fibres beside it: a filament of this kind is a bundle of them, Hacar et al. 2013)
  for (let i = 0; i < 4; i++) fil.push(thread(wavy(r, [0.05 * g(), 0.05 * g(), 0.05 * g()], unit(add(FIL_U, [0.12 * g(), 0.12 * g(), 0.12 * g()])), -1.5 + 0.5 * g(), 1.4 + 0.5 * g(), { bend: 0.12, step: 0.1 }), 0.4, 0.55));
  const on = (p, s, s0, d) => { const x = (s - s0) / d, i = Math.max(0, Math.min(p.length - 2, Math.floor(x))), f = Math.min(1, Math.max(0, x - i)); return p[i].map((c, k) => c + f * (p[i + 1][k] - c)); };
  const v = unit(cross(FIL_U, [0, 0, 1])), w = cross(FIL_U, v), aside = (a, along = 0) => unit(add(add(add([0, 0, 0], v, Math.cos(a)), w, Math.sin(a)), FIL_U, along));
  // (branches that leave it or run into it, some parsecs long, with twigs of their own; and others that run beside it: the whole some 28 by
  // 13 pc and thinner through than it is wide, as Taurus is)
  const branch = (from, dir, L, m, wd, twigs) => {
    const p = wavy(r, from, dir, 0, L, { bend: 0.3, step: 0.2, hold: 0, sway: 0.5 }); fil.push(thread(p, m, wd));
    for (let j = 0; j < twigs; j++) { const s = L * (0.2 + 0.65 * (j + r()) / twigs), at = on(p, s, 0, 0.2), u = unit(add(add(dir, FIL_U, 1.4 * (r() < 0.5 ? -1 : 1)), [0.7 * g(), 0.7 * g(), 0.7 * g()])); fil.push(thread(wavy(r, at, u, 0, 0.7 + 1.6 * r(), { bend: 0.16, step: 0.16, hold: 0 }), 0.24 + 0.2 * r(), 0.7)); }
  };
  for (const [s, side, L] of [[-10.6, 0, 3.4], [-8.7, 1, 4.6], [-6.4, 0, 5.8], [-4.6, 1, 4.0], [-2.7, 1, 2.6], [2.4, 0, 3.2], [4.2, 1, 5.6], [6.3, 0, 4.4], [8.4, 1, 3.6], [10.4, 0, 3.8]])
    branch(on(main, s, MAIN0, MAIN_D), aside((side ? 0.15 : 3.3) + 0.45 * g(), 0.7 * g()), L * (0.85 + 0.4 * r()), 0.42 + 0.4 * r(), 0.8 + 0.5 * r(), 1 + Math.floor(2.4 * r()));
  for (const [s, side, off, L] of [[-7.5, 1, 4.2, 6.5], [1.5, 0, 3.8, 5.2], [5.5, 1, 3.4, 6.0]])
    branch(add(add([0, 0, 0], FIL_U, s), aside(side ? 0.1 + 0.3 * g() : 3.2 + 0.3 * g()), off), unit(add(FIL_U, [0.35 * g(), 0.35 * g(), 0.35 * g()])), L, 0.5 + 0.3 * r(), 0.9, 2);
  // (thin ones that run into the main one from its sides near the disk)
  for (let i = 0; i < 8; i++) {
    const s = -2.3 + 4.6 * (i + r()) / 8, at = on(main, s, MAIN0, MAIN_D), dir = aside((i % 2 ? 0.25 : 3.4) + 0.7 * g(), 0.35 * g());
    if (Math.abs(s) > 0.18) fil.push(thread(wavy(r, at, dir, 0, 0.45 + 0.8 * r(), { bend: 0.1, step: 0.1, hold: 0 }), 0.22, 0.6));
  }
  // (the cores in chains along the main filament, 0.15 to 0.3 pc apart; about half hold a young star)
  for (const s of [-9.6, -9.35, -7.4, -7.12, -5.3, -3.1, -2.86, -2.62, -1.62, -1.41, -1.22, -0.78, -0.52, -0.27, 0.21, 0.44, 0.63, 1.24, 1.46, 1.71, 2.7, 2.93, 5.1, 5.34, 7.2, 7.5, 7.76, 9.5]) {
    const p = add(on(main, s, MAIN0, MAIN_D), [0.012 * g(), 0.012 * g(), 0.012 * g()]), k = 0.55 + 0.75 * r();
    cores.push({ p, r: 0.022 + 0.01 * r(), k });
    if (r() < 0.5) stars.push({ p: add(p, [0.006 * g(), 0.006 * g(), 0.006 * g()]), L: 0.5 + 1.2 * r(), c: 0 });
  }
  for (const f of fil.slice(5)) for (let i = 2; i < f.p.length - 2; i += 4 + Math.floor(6 * r())) if (r() < 0.45 && cores.length < 90) {
    cores.push({ p: f.p[i], r: 0.028 + 0.012 * r(), k: 0.4 + 0.5 * r() });
    if (r() < 0.4) stars.push({ p: add(f.p[i], [0.02 * g(), 0.02 * g(), 0.02 * g()]), L: 0.5 + 1.5 * r(), c: r() < 0.6 ? 0 : 1 });
  }
  // (older ones that have come out of their cores; a few of them hotter, whose blue light the dust beside them throws back)
  for (let i = 0; i < 26; i++) { const f = fil[Math.floor(r() * fil.length)], p = f.p[Math.floor(r() * f.p.length)]; stars.push({ p: add(p, [0.34 * g(), 0.34 * g(), 0.34 * g()]), L: 0.6 + 2.6 * r() ** 3, c: 1 + r() }); }
  return { kind: 'cloud', fil, cores, stars: stars.filter((s) => len(s.p) > 0.06 && len(s.p) < 15).slice(0, 96) };
}
// A cloud seen from afar, about the middle c (pc) and some r pc in radius, k how dense: a few thick filaments that cross near its middle
export function farCloud(c, R, k, seed) {
  const r = rng(seed), g = () => (r() + r() + r() - 1.5) / 0.75, u = unit([g(), g(), 0.45 * g()]), out = [], n = 5 + Math.floor(2.5 * r());
  for (let i = 0; i < n; i++) {
    const L = R * (i ? 0.45 + 0.8 * r() : 1.7), from = add(c, [0.32 * R * g() * (i ? 1 : 0.2), 0.32 * R * g() * (i ? 1 : 0.2), 0.2 * R * g() * (i ? 1 : 0.2)]), dir = unit(add(u, [0.9 * g(), 0.9 * g(), 0.6 * g()], i ? 1 : 0.2)), w = R * (0.022 + 0.026 * r());
    out.push({ p: wavy(r, from, dir, -L, L, { bend: 0.34, step: L / 5, size: 0.22 * R, sway: 0.12 * R }), R: w, rho: 3.0 * k / w, Rs: 0.09 * R * (0.7 + 0.8 * r()), rhoS: 4.4 * k / R });
  }
  return out;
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
    fil.push(thread(wavy(r, at, unit(add(u, [0.5 * g(), 0.5 * g(), 0.5 * g()])), -0.28, 1.4, { bend: 0.16 }), 0.7 + 0.5 * r(), 1.3));
    cores.push({ p: add(at, u, -0.3), r: 0.04, k: 0.9 });
  }
  // (the cloud it is the edge of: a dense filament that passes behind the nebula, bent there as Orion A's integral-shaped one is, with branches)
  const back = [-0.38, -0.52, -0.76].map((x) => 1.25 * x), u = unit([0.80, -0.55, 0.12]), v = unit(cross(u, [0, 0, 1])), w = cross(u, v), S = 0.16, L0 = -11;
  const main = wavy(r, back, u, L0, 16, { bend: 0.42, hold: 0, step: S, sway: 1.3 });
  fil.push(thread(main, 1.5, 1.4, { Rs: 0.7, rhoS: 2 }));
  for (let i = 0; i < 16; i++) {
    const s = -9.5 + 24 * (i + 0.8 * r()) / 16, at = main[Math.round((s - L0) / S)], a = r() * 6.28, dir = unit(add(add(add([0, 0, 0], v, Math.cos(a)), w, 0.6 * Math.sin(a)), u, 1.1 * g())), L = 1.8 + 3.2 * r();
    const p = wavy(r, at, dir, 0, L, { bend: 0.3, step: 0.2, hold: 0, sway: 0.5 });
    fil.push(thread(p, 0.7 + 0.7 * r(), 0.9 + 0.6 * r(), { Rs: 0.5, rhoS: 1.8 }));
    const t = p[Math.floor(p.length * (0.3 + 0.4 * r()))];
    fil.push(thread(wavy(r, t, unit(add(u, [0.9 * g(), 0.9 * g(), 0.7 * g()], 1)), 0, 1 + 1.8 * r(), { bend: 0.24, step: 0.2, hold: 0 }), 0.6, 0.8));
  }
  for (let i = 0; i < 24; i++) { const s = -9 + 23.5 * (i + r()) / 24; if (Math.abs(s) > 1.5) cores.push({ p: add(main[Math.round((s - L0) / S)], [0.03 * g(), 0.03 * g(), 0.03 * g()]), r: 0.04 + 0.02 * r(), k: 0.6 + 0.6 * r() }); }
  return { kind: 'massive', fil, cores, stars };
}

const made = {};
export const planOf = (kind) => made[kind] || (made[kind] = kind === 'massive' ? massiveCloud() : quietCloud());

// ---- the disk near a massive star ----
// The far ultraviolet light heats the disk's surface and drives gas off its edge; at the radius R_IF, where the ionizing photons that
// arrive are all taken up by the gas flowing out, it is ionized and shines: the bright front of a proplyd. In ionization equilibrium
//   Mdot / 1e-8 = (1/1200)^(3/2) (R_IF / au)^(3/2) (d / pc)^(-1) (Phi / 1e45 s^-1)^(1/2)
// (Winter & Haworth 2022, EPJ Plus 137, 1132, equation 14; Johnstone et al. 1998). Phi: theta1 Orionis C's, 1.6e49 s^-1 (as in Aru et
// al. 2024, A&A 687, A93). Of their twelve disks in Orion, eleven have fronts of 40 to 92 au in radius (four of these are lower limits), at
// projected distances of 0.009 to 0.11 pc, with mass-loss rates of 1e-7 to 9e-7 solar masses a year. The twelfth, 244-440, has the largest
// front, 800 au, and the largest rate, 9e-6, worked out for its 0.06 pc from theta2 Orionis A (1.08e49 s^-1). The farthest distance of the
// sample, 0.31 pc, is the same disk's from theta1 Orionis C: this distance and that rate do not belong to the same massive star.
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
// How far this front stands apart from a disk of rOut au, 0 to 1: the equation is that of a flow that has left the disk, so from 1.5 to 1 times the
// disk's radius the front goes out of the picture (around.js), and its name with it (names.js). Within the disk there is none, and the panel says so
// (words.js around.inside). o: { dist, loss }
export const frontApart = (o, rOut) => { const x = Math.min(1, Math.max(0, 2 * (frontOf(o.dist, o.loss) / rOut - 1))); return x * x * (3 - 2 * x); };
// Its radius over the 99 au of the sliders' first values, where it is the larger: the proplyd's place and its mark on the rail are framed for it (places.js)
export const frontK = (o) => Math.max(1, frontOf(o.dist, o.loss) / frontOf(DIST_SPEC.def, LOSS_SPEC.def));
// Whether the disk has its envelope, in every look: where its switch is on (env, the renderer's opt.env: 0 off, null by the eye's distance, or what
// a stage of "how planets form" sets), but not near a massive star (around, the renderer's opt.around, or null), where the gas about the disk is
// what the star's light drives off it. The one answer for the picture (renderer.js sceneFor), its names (names.js) and the gas line (engine.js coComp),
// and, whatever the switch says (env null), for the model (engine.js setAround).
export const hasEnvelope = (env, around) => env !== 0 && around?.kind !== 'massive';

// ---- streamers ----
// Gas that falls in along a lane rather than from all sides. As they are observed: a bent ribbon, wide for its length and uneven along it,
// that ends on the disk; mostly one to a star, sometimes several from different sides. Per-emb-2's: 10,500 au long and some 2000 au wide in
// HC3N, with a short second one on the other side (Pineda et al. 2020, Nature Astronomy 4, 1158, figure 1); M512's: an arc of some 4000 au
// in the millimetre continuum (Cacciapuoti et al. 2024, A&A 682, A61, figure 1); Per-emb-50's: 3000 au in H2CO (Valdivia-Mena et al. 2022,
// A&A 667, A12, figure 1); SU Aur's: several tails of dust that split into strands, in scattered light (Ginski et al. 2021, ApJL 908, L25,
// figure 1). Here two: a long one and a shorter.
// Their course: orbits of parcels in the star's gravity alone, the pressure neglected, as in Ulrich (1976) and Mendoza, Tejeda & Nagel
// (2009, MNRAS 393, 579): parabolas from rest far away, whose plane holds the direction they come from and the disk's rotation there. With
// the angle nu turned since the start, r = rc / (1 - cos nu), and a parcel meets the disk's plane at nu = 90 degrees, at r = rc; rc goes
// as the square of its angular momentum.
// (th, ph: the polar angle and the azimuth, degrees, the parcels come from; far: the length, au; wide: the lane's half-width, degrees; land:
// where it meets the disk's plane, over the disk's radius; bend, lift: how far its far end is turned about the axis and from it, radians; k: its light)
export const STREAMERS = [
  { th: 74, ph: 262, far: 10500, wide: 12.5, land: 0.95, bend: 0.5, lift: -0.62, k: 1 },
  { th: 108, ph: 70, far: 4200, wide: 11, land: 0.85, bend: -0.45, lift: 0.3, k: 0.7 }
];
// A place (au) on the way of a parcel of the lane s that is to land at rc, at the distance R. Each point lies on the orbit that starts from
// there; and the lane is bent, as the gas of a turbulent core does not come from one direction: this bend is drawn by hand
export function onLane(s, rc, R) {
  const D = Math.PI / 180, x = R / s.far, nu = Math.acos(Math.max(-1, 1 - rc / R)), c = Math.cos(nu), q = Math.sin(nu);
  const th = s.th * D + s.lift * x, ph = s.ph * D - s.bend * x ** 0.7;
  const e = [Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph), Math.cos(th)], f = [-Math.sin(ph), Math.cos(ph), 0];
  return e.map((v, k) => R * (v * c + f[k] * q));
}
// the lanes for the disk's radius, for the march (around.js): a row each, over ln r from where it lands to its start: the direction of its
// middle from the star and its half-width as an angle (the lane keeps much the same width far out, so its angle shrinks with the distance);
// and of each its ln r there and there, its light, a seed
export const LANE_N = 96;
export function laneTable(rOut) {
  const data = new Float32Array(4 * LANE_N * STREAMERS.length), rows = STREAMERS.map((s, i) => {
    const rc = rOut * s.land, l0 = Math.log(rc), l1 = Math.log(s.far);
    for (let j = 0; j < LANE_N; j++) { const R = Math.exp(l0 + (l1 - l0) * j / (LANE_N - 1)); data.set([...onLane(s, rc, R).map((v) => v / R), s.wide * Math.PI / 180 / (1 + 0.9 * R / s.far)], 4 * (i * LANE_N + j)); }
    return [l0, l1, s.k, 3.7 + 11.3 * i];
  });
  return { data, rows };
}
