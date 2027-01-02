// How planets form in this disk: the sizes, speeds and times that lectures on planet formation explain (the owner, 2026-12-26: "look for
// the slides on planet formation out there, and let the typical explanations and understanding in them be had here too"), worked out from
// this model's own gas and temperature, for the stages of "how planets form" (story.js), their graphs and what they draw (engine/solids.js).
//
// The disk is the model's without its planets: the gas 1700 g cm^-2 at 1 au, falling as 1/R (SigmaJS), its midplane's temperature, and
// the solids, 0.6 % of the gas inside the snow line and 1.2 % outside it, where water is ice (the pebbles' own shares, fields.js, without
// their pile-up). What it is measured against are disks that were observed (DISKS), and computed ones that cool with time (SNOW); not the
// minimum-mass solar nebula of older lectures (the owner, 2026-12-26: "the Hayashi model may be a little old").
//
//   the headwind     the gas, held up by its pressure too, goes round slower than Kepler by eta v_K, eta = -(1/2) (c_s / v_K)^2 dlnP/dlnR
//                    (the gas's own way in with the accretion, 0.4 m/s at 5 au, is left out: it matters for the finest dust alone)
//   the drag         the stopping time by Weidenschilling's (1977) laws, as Johansen et al. (2014, their section 3.1) give them: Epstein,
//                    Stokes, then a wake; St = Omega t_s
//   the fall         v_R = -2 eta v_K / (St + 1/St) (Weidenschilling 1977; Nakagawa et al. 1986): the fastest at St = 1
//   the settling     H_d = H sqrt(alpha / (alpha + St)) (Dubrulle et al. 1995; Youdin & Lithwick 2007)
//   the growth       of dust as it sticks: its size e-folds in (Sigma_g / Sigma_d) / Omega (Birnstiel et al. 2012)
//   protoplanets     Kokubo & Ida (2012, a review; arXiv 1212.1558): ten Hill radii apart, their isolation mass (their equation 4.7) and
//                    the time to grow (4.8)
//   the gas giant    the envelope over a core of M contracts in 1e7 yr (M / 10 M_E)^-3 (their 6.9, whose power is 2.3 to 4, for grains as
//                    in interstellar gas): the gas then runs away. The time goes with the opacity that the grains give the envelope (Ikoma
//                    et al. 2000), which falls as they stick together and grow (the stage of that): here a tenth of what interstellar
//                    grains give (GROWN, chosen)
//   the migration    type I, (6.7), after Tanaka et al. (2002), with the gas as thick as its temperature makes it (thick, as everywhere
//                    here); a gap thins the gas that pulls, and it takes 1 + 0.04 K times as long, K = q^2 (H / R)^-5 / alpha (Kanagawa
//                    et al. 2018): over the depth of the gap as it is drawn, disk3d-model.js gapK
//   the gas's end    the share of the stars that still have their disks falls as exp(-t / 2.5 Myr) (Mamajek 2009); of light stars nearby
//                    half have theirs for 5 to 10 Myr (Pfalzner et al. 2022)
//   the disk's birth gas that falls freely and keeps its spin: Ulrich (1976), parabolas that meet the plane at R_c sin^2 of the angle
//                    they come from
//   pebbles          onto a protoplanet at 2 (St / 0.1)^(2/3) R_H^2 Omega Sigma_p (Lambrechts et al. 2014; Drazkowska et al. 2023, their
//                    equation 11), out of a stream of 100 Earth masses in a million years (as their figure 6), until it is so heavy that
//                    it holds them off (Lambrechts et al. 2014): 25 Earth masses (H / R / 0.05)^3, with factors for the turbulence and for
//                    the pressure's slope (Bitsch et al. 2018), the mass from which a planet in the picture has a ring: disk3d-model.js isoQ
//   the disk's own gravity  Q = c_s Omega / (pi G Sigma) (Toomre 1964; Kratter & Lodato 2016): under about 1.5 it gathers into arms
//                    (Durisen et al. 2007, their section 2.1; at 1 it would into rings too), and where it falls to about 1 these
//                    break into clumps, but only if they cool within about a turn, beyond some 50 to 100 au (their section 5): a disk
//                    twice as dense as this model's and 100 au large, HEAVY, for this model's ends at 30
// All of these are estimates good to a factor of a few.

import { hGas, M, MODEL, rhoMid } from './disk.js';

const { PROBE, ss } = M;
const AU = PROBE.au, YR = 3.156e7, MSUN = 1.989e33, ME = 5.972e27, G = 6.674e-8, S_H2 = 2e-15;   // (cgs; the hydrogen molecule's cross-section)
export const M_EARTH = ME / MSUN, T_DISK = 2.5e6, CORE = 10;   // (a solar mass; yr; Earth masses: the core that takes gas on, 5 to 20)
// the Solar System: [its orbit (au), its mass (Earth masses), its eccentricity]
export const SOLAR_R = { mercury: 0.383, venus: 0.949, earth: 1 };   // (their radii, in the Earth's)
export const SOLAR = { mercury: [0.387, 0.055, 0.206], venus: [0.723, 0.815, 0.007], earth: [1, 1, 0.017], mars: [1.524, 0.107, 0.093], jupiter: [5.203, 317.8, 0.048], saturn: [9.537, 95.2, 0.054], uranus: [19.19, 14.5, 0.047], neptune: [30.07, 17.1, 0.009] };

// Disks around young stars, as fits to their pictures at 0.87 mm have them (Andrews et al. 2010, their Table 4: the twelve without a
// hole): [name, mass (solar, gas for a hundred times the dust), gamma, R_c (au)]. They tell the disk apart from about 20 au outward.
export const DISKS = [['AS 205', 0.029, 0.9, 46], ['Elias 24', 0.117, 0.9, 127], ['GSS 39', 0.143, 0.7, 198], ['AS 209', 0.028, 0.4, 126], ['DoAr 25', 0.136, 0.9, 80], ['WaOph 6', 0.077, 1.0, 153],
  ['VSSG 1', 0.029, 0.8, 33], ['SR 4', 0.004, 0.8, 20], ['SR 13', 0.012, 1.0, 26], ['WSB 52', 0.007, 1.1, 26], ['DoAr 33', 0.007, 1.1, 38], ['WL 18', 0.011, 0.8, 14]];
export const observed = ([, m, g, c], R) => (2 - g) * m * MSUN / (2 * Math.PI * (c * AU) ** 2) * Math.pow(R / c, -g) * Math.exp(-Math.pow(R / c, 2 - g));   // (g cm^-2)
// Where water freezes as the disk ages (Mori et al. 2021, their Figure 6, off the figure's own vector curves): [yr, au where magnetic fields carry the gas
// in, whose heat is set free high up; au where turbulence does, which heats the midplane]. In between, in the logarithms, a smooth curve
// through the values that never turns back between two of them (Fritsch & Carlson 1980)
export const SNOW = [[1e5, 2.197, 9.92], [2e5, 1.888, 7.17], [3e5, 1.443, 5.89], [6e5, 0.996, 4.23], [1e6, 0.791, 3.31], [2e6, 0.594, 2.38], [3e6, 0.506, 1.96], [5e6, 0.419, 1.54], [1e7, 0.338, 1.109]];
export function snowAt(years, turbulent = false) {
  const k = turbulent ? 2 : 1, t = Math.min(SNOW.at(-1)[0], Math.max(SNOW[0][0], years));
  let i = 0;
  while (i < SNOW.length - 2 && SNOW[i + 1][0] < t) i++;
  const lnT = (j) => Math.log(SNOW[j][0]), ln = (j) => Math.log(SNOW[j][k]), d = (j) => (ln(j + 1) - ln(j)) / (lnT(j + 1) - lnT(j)), last = SNOW.length - 1;
  // (the slope at a value: the harmonic mean of those on its two sides, all of one sign here)
  const m = (j) => (j === 0 ? d(0) : j === last ? d(last - 1) : 2 / (1 / d(j - 1) + 1 / d(j))), h = lnT(i + 1) - lnT(i), f = (Math.log(t) - lnT(i)) / h, g = 1 - f;
  return Math.exp((1 + 2 * f) * g * g * ln(i) + f * g * g * h * m(i) + f * f * (3 - 2 * f) * ln(i + 1) - f * f * g * h * m(i + 1));
}
// the share of the stars of an age (yr) that still have their disks
export const withDisk = (years) => Math.exp(-years / T_DISK);

export const temp = (R) => M.tMidJS(R, M.lumBase);
export const gas = (R) => PROBE.SIG1 * M.SigmaJS(R);
export const icy = (R) => 1 - ss(MODEL.TICE - 6, MODEL.TICE + 6, temp(R));
export const solid = (R) => gas(R) * MODEL.SD0 * (0.5 + 0.5 * icy(R));

export const year = (R) => Math.pow(R, 1.5);                              // (an orbit, yr)
const Om = (R) => 2 * Math.PI / (year(R) * YR), vK = (R) => PROBE.vK1 * 1e5 / Math.sqrt(R);
const cs = (R) => Math.sqrt(PROBE.k * temp(R) / (PROBE.mu * PROBE.mH));
export const thick = hGas;                                                // (the gas's scale height over R, by its temperature: c_s / v_K)
// (the slope of the one pressure, pressSlopeJS, of the disk without planets: over a scale height either way, for the model's temperature steps where the inner
// disk's turbulence ends. Until 2026-12-30 over a tenth of the radius. From 0.12 to 45 au the headwind is within 1 % of what it was, but where the temperature falls
// within less than that: by up to 61 % more or 47 % less from 0.62 to 0.87 au, and by up to 4.5 % from 15 to 18 au)
export const eta = (R) => -0.5 * thick(R) ** 2 * M.pressSlopeJS(R);
export const headwind = (R) => eta(R) * vK(R) / 100;                       // (m s^-1)
export const grain = (R) => 3 - 2 * icy(R);                               // (g cm^-3: rock 3, ice 1)

// The stopping time over the orbit's own, St, of a body `size` cm in radius at R. Its wake's drag depends on its speed through the gas,
// which depends on St: between the two laws' ends, by halves
// (rs: what it is made of, g cm^-3; dust and pebbles are of ice too where that freezes)
export const ROCK = 3;
export function stokes(size, R, rs = grain(R)) {
  const rho = rhoMid(R), vth = Math.sqrt(8 / Math.PI) * cs(R), lam = PROBE.mu * PROBE.mH / (S_H2 * rho), w = Math.max(eta(R), 0) * vK(R), om = Om(R);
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
// how thick it is at the time t (yr), as the grains grow (St: of a grain 1 cm in radius at R; end: where they stop, cm): sinking takes about
// 1 / (St Omega), so that small ones are still high up when a layer in balance would be thin. In closed form, to 0.015 of
// dh^2/dt = 2 alpha Omega (1 - h^2) - 2 St Omega h^2 with that growth
export function sunk(t, R, St, alpha, end = 1) {
  const a = grown(t, R, 1e-4, end), q = settled(St * a, alpha), tau = growTime(R), full = tau * Math.log(end / 1e-4), wait = 2 * St * a * 2 * Math.PI / year(R) * (tau + Math.max(0, t - full));
  return Math.sqrt(q * q + (1 - q * q) * Math.exp(-wait));
}

// The protoplanets: the mass (Earth masses) at which one has eaten all that is within its reach, and its mass at the time t (yr), from
// dM/dt = M / t_grow with t_grow as M^1/3, planetesimals of 1e18 g and 2 g cm^-3
export const hill2 = (m, R) => R * Math.cbrt(2 * m * M_EARTH / 3);        // (of two of the mass m)
export const isolation = (R, s = solid(R)) => 0.16 * Math.pow(s / 10 * R * R, 1.5);
export const oneEarth = (R) => { const k = Math.pow(R, 1.5); return 3 * 1.3e5 / (solid(R) * k / 10) * Math.pow(gas(R) * k / 2400, -0.4) * Math.pow(R, 2.7); };   // (yr, to one Earth mass)
export const embryo = (t, R) => Math.min(isolation(R), Math.pow(t / oneEarth(R), 3));
export const isolated = (R) => oneEarth(R) * Math.cbrt(isolation(R));      // (yr, to the isolation mass)
// Their orbits between two radii, each ten mutual Hill radii from the last: { a, m }
// (s: the solids they are made of)
export function embryos(from, to, s = solid) {
  const out = [], iso = (a) => isolation(a, s(a));
  for (let a = from; a < to;) { const m = iso(a); out.push({ a, m }); let b = a + 10 * hill2(m, a); for (let i = 0; i < 8; i++) b = a + 10 * hill2(iso((a + b) / 2), (a + b) / 2); a = b; }
  return out;
}

// The gas on a core of m0 Earth masses: the mass at t (yr) after the core is there, dM/dt = M / t_c, up to `top`; and when it runs away.
// grains: the opacity that the grains give its envelope, over that of interstellar grains (GROWN: of grains that have grown; not the share of
// the dust that is left)
const T_ENV = 1e7;
export const GROWN = 0.1;
export const runaway = (m0 = CORE, grains = GROWN) => T_ENV * grains / 3 * Math.pow(m0 / 10, -3);
export const giant = (t, m0 = CORE, top = 317.8, grains = GROWN) => (t >= runaway(m0, grains) ? top : Math.min(top, m0 * Math.pow(1 - t / runaway(m0, grains), -1 / 3)));

// The share of pebbles: the mass (Earth masses) at the time t (yr) of a protoplanet that grows on planetesimals alone up to m0 (seeded:
// when), for lighter ones hardly catch any (Drazkowska et al. 2023, their section 4), and from then on eats pebbles out of a stream of
// `flux` Earth masses a year, till it holds them off (hold). In closed form: dM/dt goes as M^(2/3)
export const hold = (R) => M.isoQ(R) / M.MASS.ME;
export const seeded = (R = 5.2, m0 = 0.01) => oneEarth(R) * Math.cbrt(m0);
export function onPebbles(time, R = 5.2, { St = 0.05, flux = 1e-4, m0 = 0.01 } = {}) {
  const t = time - seeded(R, m0);
  return t < 0 ? embryo(time, R) : Math.min(hold(R), Math.pow(Math.cbrt(m0) + eats(R, St, flux) * t / 3, 3));
}
// (dM/dt over M^(2/3), in Earth masses and years; and when it holds them off)
function eats(R, St, flux) {
  const sig = flux * ME / YR / (2 * Math.PI * R * AU * 100 * fall(St, R)), rh = R * AU * Math.cbrt(M_EARTH / 3);
  return 2 * Math.pow(St / 0.1, 2 / 3) * rh * rh * Om(R) * sig * YR / ME;
}
export const heldAt = (R = 5.2, { St = 0.05, flux = 1e-4, m0 = 0.01 } = {}) => seeded(R, m0) + 3 * (Math.cbrt(hold(R)) - Math.cbrt(m0)) / eats(R, St, flux);
// The disk's own gravity against its gas's pressure and spin: this model's, and that of a disk `many` times as dense that ends at `edge`
// (au; as cold as the model's at 20 au, and outside it as starlight alone has it, T as R^-1/2, down to its clouds' 10 K)
export const toomre = (R) => cs(R) * Om(R) / (Math.PI * G * gas(R));
// The mass of the disk's gas (solar masses), and where its own gravity counts the most: the least of Toomre's Q and its radius, { Q, R }
// (within the disk's radius and a half: farther out the taper has taken the gas away)
export const diskMass = () => { let m = 0; const n = 400, a = Math.log(MODEL.R_IN), b = Math.log(4 * MODEL.R_OUT); for (let i = 0; i < n; i++) { const R = Math.exp(a + (b - a) * (i + 0.5) / n); m += 2 * Math.PI * R * R * gas(R) * (b - a) / n; } return m * AU ** 2 / MSUN; };
export const toomreLeast = () => { let at = { Q: Infinity, R: 0 }; for (let i = 0; i <= 120; i++) { const R = 1.5 * MODEL.R_OUT * (0.02 / 1.5) ** (i / 120), Q = toomre(R); if (Q < at.Q) at = { Q, R }; } return at; };
// How fast the gas at the disk's edge moves in, on the mean over its column, to carry the accretion rate there: v = Mdot / (2 pi R Sigma) (km/s), of
// the disk without its planets as the two above, and how that compares with the speed of sound at the midplane there (mach). The rate follows from the
// wind (mdotAccJS): the smaller its lever arms, the more gas it takes on the way, and the more has to come in at the edge for the same
// rate further in, without a bound. By default 0.0046 km/s, 0.016 of the speed of sound. Past that speed the gas would be gone
// within R / c_s = 1 / (h Omega), three turns at 30 au: gas that falls in, not a disk that goes round. The page says so (ui.js modelShown), and leaves the numbers as they are.
export const edgeInflow = () => { const R = MODEL.R_OUT, v = M.mdotAccJS(R) * MSUN / YR / (2 * Math.PI * R * AU * gas(R)); return { v: v / 1e5, mach: v / cs(R) }; };
export const HEAVY = { many: 2, edge: 100, cools: 50 };   // (cools, au: from about there on the arms cool fast enough to break)
export const toomreHeavy = (R) => { const T = R < 20 ? temp(R) : Math.max(10, temp(20) * Math.sqrt(20 / R)); return Math.sqrt(PROBE.k * T / (PROBE.mu * PROBE.mH)) * Om(R) / (Math.PI * G * HEAVY.many * PROBE.SIG1 / R); };

// Gas that falls in from far off, from the angle th0 to the axis and ph0 round it, each part with the spin that has it meet the plane at
// Rc sin^2 th0 (Ulrich 1976): its place (au) `left` years before it meets the plane, on its parabola round a star of one solar mass
export function infall(th0, ph0, left, Rc) {
  const s0 = Math.sin(th0), p = Rc * s0 * s0, w = Math.sqrt(p * p * p) / (2 * Math.PI) / 2;   // (yr: half of sqrt(p^3 / GM))
  // Barker's equation: the time from the nearest point goes as D + D^3 / 3, D the tangent of half the angle from it; -4/3 at the plane
  const m = -(4 / 3 + left / w), q = Math.sqrt(1 + 2.25 * m * m), D = Math.cbrt(1.5 * m + q) + Math.cbrt(1.5 * m - q), xi = Math.PI + 2 * Math.atan(D);
  const r = p * (1 + D * D) / 2, c = Math.cos(xi), s = Math.sin(xi), a = Math.cos(ph0), b = Math.sin(ph0);
  return [r * (c * s0 * a - s * b), r * (c * s0 * b + s * a), r * c * Math.cos(th0)];
}

// What meteorites and rocks date (million years after the oldest solids, the white inclusions CAIs, 4567.30 +- 0.16 million years ago by
// their lead (Connelly et al. 2012), 4568.4 +- 0.2 where several clocks are made to agree (Desch et al. 2023)):
// [what, from, to, dated (or inferred)]. The parent bodies of iron meteorites, gathered within 0.5 (those of the inner disk) and by 0.5 to
// 1 (of the outer: Kruijer et al. 2017; Schoenbaechler et al. 2025, a review); Jupiter's core of 20 Earth masses within 1, from those two
// families of meteorites, which stayed apart (Kruijer et al. 2017; others have a pressure peak keep them apart: Brasser & Mojzsis 2020);
// chondrules, from the first (by their lead: Connelly et al. 2012) or only from 1.8 on (by their aluminium: Pape et al. 2019), to 3.7, the
// CR chondrites' (Kruijer et al. 2020, a review); Mars, half of its mass at 1.8 (+0.9, -1.0) (Dauphas & Pourmand 2011; it may have taken
// up to 15: Marchi et al. 2020); the Moon's impact at 50-150 (Canup et al. 2021, their section 2.5)
// (last: until when it is disputed)
export const AGES = [['cai', 0, 0.04, true], ['iron', 0, 1, true], ['jupiter', 0, 1, false], ['chondrule', 0, 3.7, true, 1.8], ['mars', 0.8, 2.7, true], ['moon', 50, 150, true]];
// The planets of Kepler-11: [orbit (au), radius (Earth radii), name, mass (Earth masses; of g only that it is under 27)]. Orbits: Lissauer
// et al. (2013, arXiv:1303.0227, table 4). Masses and radii: Bedell et al. (2017, arXiv:1611.06239, table 2, their fit N_SI, with the
// radii times 0.95 as they recommend), who found the star younger and denser and so the planets 20 to 95 % denser than before
export const KEPLER11 = [[0.091, 1.74, 'b', 2.78], [0.107, 2.75, 'c', 5], [0.155, 3.05, 'd', 8.13], [0.195, 4.05, 'e', 9.48], [0.25, 2.41, 'f', 2.53], [0.466, 3.16, 'g', null]];

// The giant planets of the Solar System after the gas: from a compact row (5.4, 8.7, 15 and 20 au, the example of Nesvorny 2018, his
// Figure 1) to where they are, as they throw the small icy bodies outside them about; Neptune's way e-folds in 1e7 yr (his section 11:
// at least that). Drawn, not computed: the violent part in between, when they pulled at each other, is left out
export const GIANTS = { jupiter: 5.4, saturn: 8.7, uranus: 15, neptune: 20 };
// How far out the gas is gone (au) at an age, where it goes: thinned for millions of years as it falls onto the star, until less of it comes
// in than the star's light drives off at about an au; then the inner disk, fed no more, is gone, and the hole's edge runs outward
// (Alexander et al. 2014, sect. 3 and fig. 6: some 10^5 years in all). HOLE: the ages at which it does so here; the stage's clock goes slowly over
// them (engine/stagetime.js), so that it is seen
export const HOLE = [8.9e6, 9e6];
export const holeAt = (years) => { const u = Math.log(years / HOLE[0]) / Math.log(HOLE[1] / HOLE[0]); return u <= 0 ? 0 : 0.6 * Math.pow(45 / 0.6, Math.min(1, u)); };
export const giantAt = (id, years) => SOLAR[id][0] + (GIANTS[id] - SOLAR[id][0]) * Math.exp(-years / 1e7);
// The Moon's share of its mass by the time (yr) after the impact: two fifths in some months, the rest from the tenth to the hundredth
// year (Canup et al. 2021, their Figure 6, a sample run in words: a line through these)
export const moonAt = (years) => { const u = (a, b) => ss(Math.log(a), Math.log(b), Math.log(years)); return 0.4 * u(0.01, 0.4) + 0.6 * u(8, 100); };

// The pace at which the gas moves a planet of m Earth masses at R towards the star, R / |dR/dt| (yr); gap false: as if it opened none
// (1 / smin is the 1 + 0.04 K)
export function migration(m, R, gap = true) {
  const h = thick(R), q = m * M_EARTH, one = 0.23 / q * MSUN / (gas(R) * (R * AU) ** 2) * h * h / Om(R) / YR;
  return one / (gap ? M.gapK(R, q).smin : 1);
}

// How long it takes from R to the disk's inner edge (yr). The rate above is R / |dR/dt| where the planet is, the time in which its orbit
// shrinks by e there (Kanagawa et al. 2018, their equation 28); it changes on the way, so the time to arrive is summed over ln R
export function arrival(m, R, gap = true, to = MODEL.R_IN, n = 60) {
  const d = Math.log(R / to) / n;
  let y = 0;
  for (let i = 0; i < n; i++) y += migration(m, R * Math.exp(-(i + 0.5) * d), gap) * d;
  return y;
}

// How long a body of `size` cm takes from the radius `from` to `to` (yr), and how many times it goes round the star on its way: one body all the way, a rock (with
// ice's density outside the snow line and rock's inside it, as until build 36, it had three times its mass from there on). Not as far as the star: by the disk's
// inner edge the pressure falls inward, and nothing is blown on (`to`: 0.12 au)
export const NEAR = 1.5, BOULDER = 50;   // (over the radius of the inner edge; cm in radius: the rock of the stage, a metre across, about the size that falls the fastest)
export function descent(size, from, to = NEAR * MODEL.R_IN, n = 120) {
  let years = 0, turns = 0;
  for (let i = 0; i < n; i++) {
    const a = from * Math.pow(to / from, i / n), b = from * Math.pow(to / from, (i + 1) / n), R = Math.sqrt(a * b), v = fall(stokes(size, R, ROCK), R);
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
// Seeded, so that everyone sees the same. (They are of rock alone, as the Earth and its neighbours are, also outside the line where this
// model's water freezes: how so little ice came to them is the open question of the stage of the snow line)
const rocky = (R) => gas(R) * MODEL.SD0 * 0.5;
export function impacts({ from = 0.4, to = 1.6, left = 4, seed = 5, turn = () => 0 } = {}) {
  let s = seed;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const all = embryos(from, to, rocky).map((b) => ({ ...b, t0: 0, into: -1 })), start = all.length, live = all.map((_, i) => i), n = start - left, total = all.reduce((x, b) => x + b.m, 0);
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
  // (from the end back, so that two that meet are at one place then. Their orbits have been drawn out by each other's pull, to an e of a
  // tenth or two, by then: they cross where these two meet)
  for (let i = all.length - 1; i >= 0; i--) {
    const b = all[i], P = all[b.into];
    if (!P) { b.t1 = 1; b.ph = 2 * Math.PI * rnd(); b.w = 2 * Math.PI * rnd(); b.e = 0.03 + 0.04 * rnd(); continue; }
    const off = 1 - P.a / b.a;
    b.ph = P.ph - turn(P.a) * (P.t1 - P.t0); b.e = Math.max(1.15 * Math.abs(off), 0.08 + 0.09 * rnd()); b.w = b.ph - (rnd() < 0.5 ? -1 : 1) * Math.acos(off / b.e);
  }
  return all;
}
