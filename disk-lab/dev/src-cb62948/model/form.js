// How planets form in this disk: the sizes, speeds and times that lectures on planet formation explain (the owner, 2026-12-26: "look for
// the slides on planet formation out there, and let the typical explanations and understanding in them be had here too"), worked out from
// this model's own gas and temperature, for the stages of "how planets form" (story.js), their graphs and what they draw (engine/solids.js).
//
// The disk is the model's without its planets: the gas 1700 g cm^-2 at 1 au, falling as 1/R (SigmaJS), its midplane's temperature, and
// the solids, 0.6 % of the gas inside the snow line and 1.2 % outside it, where water is ice (the pebbles' own shares, fields.js, without
// their pile-up). The lectures' disk, the minimum-mass solar nebula (Hayashi 1981), is given beside it (MMSN).
//
//   the headwind     the gas, held up by its pressure too, goes round slower than Kepler by eta v_K, eta = -(1/2) (c_s / v_K)^2 dlnP/dlnR
//   the drag         the stopping time by Weidenschilling's (1977) laws, as Johansen et al. (2014, their section 3.1) give them: Epstein,
//                    Stokes, then a wake; St = Omega t_s
//   the fall         v_R = -2 eta v_K / (St + 1/St) (Weidenschilling 1977; Nakagawa et al. 1986): the fastest at St = 1
//   the settling     H_d = H sqrt(alpha / (alpha + St)) (Dubrulle et al. 1995; Youdin & Lithwick 2007)
//   the growth       of dust as it sticks: its size e-folds in (Sigma_g / Sigma_d) / Omega (Birnstiel et al. 2012)
//   protoplanets     Kokubo & Ida (2012, a review; arXiv 1212.1558): ten Hill radii apart, their isolation mass (their equation 4.7) and
//                    the time to grow (4.8)
//   the gas giant    the envelope over a core of M contracts in 1e7 yr (M / 10 M_E)^-3 (their 6.9, whose power is 2.3 to 4, for grains as
//                    in interstellar gas): the gas then runs away
//   the migration    type I, (6.7), after Tanaka et al. (2002); a gap thins the gas that pulls, and it takes 1 + 0.04 K times as long
//                    (Kanagawa et al. 2018)
//   the gas's end    disks go away in some 2.5 Myr (Mamajek 2009)
// All of these are estimates good to a factor of a few.

import { M, MODEL } from './disk.js';

const { PROBE, ss } = M;
const AU = PROBE.au, YR = 3.156e7, MSUN = 1.989e33, ME = 5.972e27, G = 6.674e-8, S_H2 = 2e-15;   // (cgs; the hydrogen molecule's cross-section)
export const M_EARTH = ME / MSUN, T_DISK = 2.5e6, CORE = 10;   // (a solar mass; yr; Earth masses: the core that takes gas on, 5 to 20)
// the Solar System: [its orbit (au), its mass (Earth masses), its eccentricity]
export const SOLAR = { mercury: [0.387, 0.055, 0.206], venus: [0.723, 0.815, 0.007], earth: [1, 1, 0.017], mars: [1.524, 0.107, 0.093], jupiter: [5.203, 317.8, 0.048], saturn: [9.537, 95.2, 0.054], uranus: [19.19, 14.5, 0.047], neptune: [30.07, 17.1, 0.009] };

// The minimum-mass solar nebula at R (au), g cm^-2: the gas, and the solids, 4.2 times as many outside 2.7 au (Hayashi 1981)
export const MMSN = { gas: (R) => 1700 * Math.pow(R, -1.5), solid: (R) => 7.1 * (R < 2.7 ? 1 : 4.2) * Math.pow(R, -1.5), snow: 2.7 };

export const temp = (R) => M.tMidJS(R, M.lumBase);
export const gas = (R) => PROBE.SIG1 * M.SigmaJS(R);
export const icy = (R) => 1 - ss(MODEL.TICE - 6, MODEL.TICE + 6, temp(R));
export const solid = (R) => gas(R) * MODEL.SD0 * (0.5 + 0.5 * icy(R));

export const year = (R) => Math.pow(R, 1.5);                              // (an orbit, yr)
const Om = (R) => 2 * Math.PI / (year(R) * YR), vK = (R) => PROBE.vK1 * 1e5 / Math.sqrt(R);
const cs = (R) => Math.sqrt(PROBE.k * temp(R) / (PROBE.mu * PROBE.mH));
export const thick = (R) => cs(R) / vK(R);                                // (the gas's scale height over R, by its temperature)
const rhoG = (R) => gas(R) / (Math.sqrt(2 * Math.PI) * thick(R) * R * AU);
// (the pressure's slope over a tenth of the radius either way: the model's temperature steps where the inner disk's turbulence ends)
const lnP = (R) => Math.log(rhoG(R) * cs(R) ** 2);
export const eta = (R) => -0.5 * thick(R) ** 2 * (lnP(1.1 * R) - lnP(R / 1.1)) / (2 * Math.log(1.1));
export const headwind = (R) => eta(R) * vK(R) / 100;                       // (m s^-1)
export const grain = (R) => 3 - 2 * icy(R);                               // (g cm^-3: rock 3, ice 1)

// The stopping time over the orbit's own, St, of a body `size` cm in radius at R. Its wake's drag depends on its speed through the gas,
// which depends on St: between the two laws' ends, by halves
export function stokes(size, R) {
  const rho = rhoG(R), vth = Math.sqrt(8 / Math.PI) * cs(R), lam = PROBE.mu * PROBE.mH / (S_H2 * rho), w = Math.max(eta(R), 0) * vK(R), om = Om(R), rs = grain(R);
  const soft = rs * size / (rho * vth) * Math.max(1, 4 * size / (9 * lam));   // (Epstein, then Stokes)
  const wake = (St) => {
    const v = w * Math.hypot(2 * St, St * St) / (1 + St * St), Re = 2 * size * v / (0.5 * vth * lam);
    if (!(Re > 1)) return soft;
    return Math.min(soft, 8 * rs * size / (3 * (Re < 800 ? 24 * Math.pow(Re, -0.6) : 0.44) * rho * v));
  };
  let lo = -30, hi = Math.log(om * soft);
  if (!(om * wake(om * soft) < om * soft)) return om * soft;
  for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (om * wake(Math.exp(m)) > Math.exp(m)) lo = m; else hi = m; }
  return Math.exp((lo + hi) / 2);
}
// the fall toward the star (m s^-1), and the time to fall all the way at that speed (yr)
export const fall = (St, R) => 2 * headwind(R) / (St + 1 / St);
export const fallTime = (St, R) => R * AU / (100 * fall(St, R)) / YR;
// the size (cm) that falls the fastest at R
export function wall(R) { let lo = Math.log(1e-4), hi = Math.log(1e6); for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (stokes(Math.exp(m), R) < 1) lo = m; else hi = m; } return Math.exp((lo + hi) / 2); }

// Dust that sticks where it meets: its size e-folds in this time (yr); its size (cm) at the time t from a0, up to `end`
export const growTime = (R) => gas(R) / solid(R) / Om(R) / YR;
export const grown = (t, R, a0 = 1e-4, end = 1) => Math.min(end, a0 * Math.exp(Math.min(60, t / growTime(R))));
// how thick its layer is, over the gas's (alpha: the turbulence, the dead zone's)
export const settled = (St, alpha = 1e-4) => Math.sqrt(alpha / (alpha + St));

// The protoplanets: the mass (Earth masses) at which one has eaten all that is within its reach, and its mass at the time t (yr), from
// dM/dt = M / t_grow with t_grow as M^1/3, planetesimals of 1e18 g and 2 g cm^-3
export const hill2 = (m, R) => R * Math.cbrt(2 * m * M_EARTH / 3);        // (of two of the mass m)
export const isolation = (R, s = solid(R)) => 0.16 * Math.pow(s / 10 * R * R, 1.5);
export const oneEarth = (R) => { const k = Math.pow(R, 1.5); return 3 * 1.3e5 / (solid(R) * k / 10) * Math.pow(gas(R) * k / 2400, -0.4) * Math.pow(R, 2.7); };   // (yr, to one Earth mass)
export const embryo = (t, R) => Math.min(isolation(R), Math.pow(t / oneEarth(R), 3));
export const isolated = (R) => oneEarth(R) * Math.cbrt(isolation(R));      // (yr, to the isolation mass)
// Their orbits between two radii, each ten mutual Hill radii from the last: { a, m }
export function embryos(from, to) {
  const out = [];
  for (let a = from; a < to;) { const m = isolation(a); out.push({ a, m }); let b = a + 10 * hill2(m, a); for (let i = 0; i < 8; i++) b = a + 10 * hill2(isolation((a + b) / 2), (a + b) / 2); a = b; }
  return out;
}

// The gas on a core of m0 Earth masses: the mass at t (yr) after the core is there, dM/dt = M / t_c, up to `top`; and when it runs away
const T_ENV = 1e7;
export const runaway = (m0 = CORE) => T_ENV / 3 * Math.pow(m0 / 10, -3);
export const giant = (t, m0 = CORE, top = 317.8) => (t >= runaway(m0) ? top : Math.min(top, m0 * Math.pow(1 - t / runaway(m0), -1 / 3)));

// How long the gas takes to move a planet of m Earth masses at R to the star (yr); gap false: as if it opened none
export function migration(m, R, gap = true) {
  const h = MODEL.H0 * Math.pow(R, 0.25), q = m * M_EARTH, one = 0.23 / q * MSUN / (gas(R) * (R * AU) ** 2) * h * h / Om(R) / YR;
  return one * (gap ? 1 / M.gapK(R, q).smin : 1);
}

// How long a body of `size` cm takes from the radius `from` to `to` (yr), and how many times it goes round the star on its way
export function descent(size, from, to = 1.5 * MODEL.R_IN, n = 120) {
  let years = 0, turns = 0;
  for (let i = 0; i < n; i++) {
    const a = from * Math.pow(to / from, i / n), b = from * Math.pow(to / from, (i + 1) / n), R = Math.sqrt(a * b), v = fall(stokes(size, R), R);
    if (!(v > 0)) continue;   // (where the pressure rises outward nothing falls: a step of this model's own temperature may do that)
    const t = (a - b) * AU / (100 * v) / YR;
    years += t; turns += t / year(R);
  }
  return { years, turns };
}

// Giant impacts: a history of protoplanets once the gas is gone, drawn, not computed (a real one takes simulations of 1e8 years). The
// bodies meet two by two, neighbours first, at times even in ln t; mass and angular momentum are kept; the outcome is steered to
// Kokubo & Ida's (2012, section 5.2) average: the largest has half of all the mass, the next three tenths. A list of bodies: { m, a,
// t0, t1: its mass, orbit, and from when to when it is there, 0 to 1; into: the body it becomes, or -1; e, w, ph: at t1, its
// eccentricity, the longitude where it is nearest to the star, and its own }. turn(a): how far one goes round in all that time, rad.
// Seeded, so that everyone sees the same.
export function impacts({ from = 0.4, to = 1.6, left = 4, seed = 5, turn = () => 0 } = {}) {
  let s = seed;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const all = embryos(from, to).map((b) => ({ ...b, t0: 0, into: -1 })), start = all.length, live = all.map((_, i) => i), n = start - left, total = all.reduce((x, b) => x + b.m, 0);
  for (let k = 0; k < n; k++) {
    const t = 0.08 + 0.8 * Math.pow((k + 0.5 + 0.5 * (rnd() - 0.5)) / n, 0.9);
    let best = 0, low = Infinity;
    for (let i = 0; i + 1 < live.length; i++) {
      const p = all[live[i]], q = all[live[i + 1]], m = p.m + q.m;
      // (near in Hill radii; not to more than half of all the mass)
      const d = (q.a - p.a) / hill2(m / 2, (p.a + q.a) / 2) * (0.6 + 0.8 * rnd()) * (m > 0.52 * total ? 99 : 1);
      if (d < low) { low = d; best = i; }
    }
    const i = live[best], j = live[best + 1], p = all[i], q = all[j], m = p.m + q.m, a = ((p.m * Math.sqrt(p.a) + q.m * Math.sqrt(q.a)) / m) ** 2;
    p.t1 = q.t1 = t; p.into = q.into = all.length;
    live.splice(best, 2, all.length);
    all.push({ a, m, t0: t, into: -1 });
  }
  // (from the end back, so that two that meet are at one place then: the inner one at its farthest from the star, the outer at its nearest)
  for (let i = all.length - 1; i >= 0; i--) {
    const b = all[i], P = all[b.into];
    if (!P) { b.t1 = 1; b.ph = 2 * Math.PI * rnd(); b.w = 2 * Math.PI * rnd(); b.e = 0.03 + 0.04 * rnd(); continue; }
    b.ph = P.ph - turn(P.a) * (P.t1 - P.t0); b.e = Math.abs(P.a - b.a) / b.a; b.w = P.a > b.a ? b.ph + Math.PI : b.ph;
  }
  return all;
}
