// What ionizes the gas, and where (the owner, 2026-12-24: "a mode that shows the sources of ionization, on the cut and in the model:
// where cosmic rays, X-rays, the FUV and short-lived radionuclides act should be seen at a glance").
//
// The rates per hydrogen molecule (s^-1), as the simulations of disks with a weakly ionized interior take them:
//   cosmic rays   Umebayashi & Nakano (1981, 2009): half of 1e-17 from each face, e^(-S/96) [1 + (S/96)^3/4]^-4/3 behind a column of
//                 S g cm^-2 (as Okuzumi et al. 2011 write it). A star's wind or its magnetic mirror may keep many of them out
//                 (Cleeves et al. 2013): this is the interstellar rate.
//   X-rays        Bai & Goodman's (2009) fit to Igea & Glassgold (1999), their equation 21, at 1e30 erg s^-1 and 3 keV: a part that
//                 comes straight from the star, soon stopped, and a part scattered down into the disk, which goes deeper; both by the
//                 columns above and below (so in Mori et al. 2019). The envelope's gas toward the star counts for the direct part too.
//                 (Until 2026-12-25 Bai's 2017 form of it, a fifth of the column along the ray for the direct part: the model's rays
//                 graze its disk at 17 to 40 times the vertical column, and that part came out up to 45 times weaker at 0.1 g cm^-2.)
//   radionuclides 26Al foremost: 7.6e-19, everywhere (Umebayashi & Nakano 2009; Mori et al. 2019). It halves every 0.7 Myr.
// The far ultraviolet ionizes carbon and sulfur rather than hydrogen, up to 1e-5 to 1e-4 of the gas, far more than the others do: a
// place it reaches is its own. It is stopped by some 0.03 g cm^-2 (Perez-Becker & Chiang 2011: 0.01 to 0.1; Mori et al. 2019 take
// 0.03 for the vertical column), here with the star's own rays behind 1 g cm^-2 as well, about what the same depth measures along
// rays that graze the surface at 0.03, so that the outer disk in the crest's shadow and the gas behind the envelope are left out.
// And where the gas is nearly as hot as the alkali metals need to ionize by its heat (the model's T_TI, 1000 K: the hot, turbulent inner
// disk) it needs no source: from 0.875 of it on, which was the midplane's temperature where the cut's regions begin that disk while it reached
// to R_TI. Since the accretion rate ends it farther in, at R_HOT (2026-12-30), the midplane is still at 1496 K at that edge, 0.213 au, and at
// 875 K at 0.251 au: the heat's own region reaches a little past the turbulence's.
//
// How ionized the gas is (electrons, below) follows from the rate, the density and the temperature: the owner, 2026-12-25, "calculate
// the distribution of the ionization degree properly, by the density model".
//
// The columns are those of the model's gas: 1700 g cm^-2 at 1 au, the gaps in it, the envelope's on the star's side of the point. The
// wind's own is left out (thin beside them).

import { M, gapLnAll, envLnRho0 } from './disk.js';

export const ION = { CR: 1e-17, S_CR: 96, SLR: 7.6e-19, X: [6.0e-11, 0.0035, 0.4, 1.0e-14, 1.64, 0.65], FUV: [0.03, 1], XE_FUV: 3e-5, HEAT: 0.875, SIG1: 1700 };
export const heatT = () => ION.HEAT * M.PAR.tTI;

const crOf = (S) => 0.5 * ION.CR * Math.exp(-S / ION.S_CR) * Math.pow(1 + Math.pow(S / ION.S_CR, 0.75), -4 / 3);
export const cosmicRays = (up, down) => crOf(up) + crOf(down);
// The radius (au) beyond which the cosmic rays ionize the midplane faster than the radionuclides do. Of the smooth disk, without a planet's gap: its column only falls outward, so
// that there is one such place, found by bisection between 1 and 30 au, which are on either side of it at every radius that the disk can have
export function raysBeyond() {
  let lo = 1, hi = 30;
  for (let i = 0; i < 40; i++) { const R = (lo + hi) / 2, S = 0.5 * ION.SIG1 * M.SigmaJS(R); if (cosmicRays(S, S) < ION.SLR) lo = R; else hi = R; }
  return (lo + hi) / 2;
}
// (over: the gas between the star and the disk, the envelope's, before the direct part. The columns of the fit, 1.5e21 and 7e23 hydrogen
// nuclei cm^-2, in g cm^-2 with 1.4 of their mass to each)
export function xRays(r, up, down, over = 0) {
  const [z1, s1, a, z2, s2, b] = ION.X;
  return Math.pow(r, -2.2) * (z1 * (Math.exp(-Math.pow((up + over) / s1, a)) + Math.exp(-Math.pow((down + over) / s1, a))) + z2 * (Math.exp(-Math.pow(up / s2, b)) + Math.exp(-Math.pow(down / s2, b))));
}
// ln of the gas between a place and the FUV over what stops it: below 0 the FUV reaches it (the two columns as a smooth larger-of)
export const fuvDepth = (up, along) => 0.5 * Math.log((up / ION.FUV[0]) ** 2 + (along / ION.FUV[1]) ** 2 + 1e-30);

// the columns (g cm^-2) above and below the place at R and height z (au) in the disk, which is a Gaussian of the height
export function columns(R, z) {
  const S = ION.SIG1 * M.SigmaJS(R) * Math.exp(gapLnAll(R)), up = 0.5 * S * (1 - M.erfJS(Math.abs(z) / M.Hof(R) * Math.SQRT1_2));
  return { up, down: S - up };
}
// the starlight's optical depth to grams, and the envelope's column in the model's units to grams
export const PER_TAU = ION.SIG1 / (Math.exp(M.MODEL.LNTAU1) * Math.sqrt(2 * Math.PI) * M.MODEL.H0);
export const perEnv = () => Math.exp(envLnRho0) * ION.SIG1;

// The rates at R and z: tauR, the starlight's optical depth there through the disk, envN, the envelope's column toward the star (both
// fields.js's; the model's units). The X-rays' radius is the fit's, the distance from the axis (Bai & Goodman 2009, under their equation 21: "the
// cylindrical radius to the central protostar"), at every height, not that from the star, which has the height of the picture in it.
// { cr, x, slr, sum, fuv (fuvDepth) }
export function ionization(R, z, tauR, envN, env = perEnv()) {
  const { up, down } = columns(R, z), along = tauR * PER_TAU + envN * env;
  const cr = cosmicRays(up, down), x = xRays(Math.max(R, 0.02), up, down, envN * env), slr = ION.SLR;
  return { cr, x, slr, sum: cr + x + slr, fuv: fuvDepth(up, along), up, down, along };
}

// The electrons for each molecule of the gas (n_e / n_n) at the rate zeta (s^-1), the density rho (g cm^-3) and the temperature T (K).
// As many are set free as are taken up by the ions of the gas and by its small grains: Okuzumi's (2009) equations 28 to 31, solved for the grains'
// charge G (his Gamma, -Z e^2 / a kT). How fast the ions take them up goes by which they are: a molecule's takes one up a hundred thousand times as
// fast as a metal atom's, and there are only so many metal atoms in the gas (METAL for each molecule) to take the charge over from the molecules
// (the four reactions and their rates of Fromang et al. 2002, as Lesur 2021 has them, his section 2.5). With metal ions alone, as here until
// 2026-12-29, the X-rays' layer had some hundred times too many electrons. One mass for all ions, magnesium's; the grains 0.1 micron, 1e-4 of the gas by mass (most of the
// small ones have grown), as Mori et al. (2019) take them. And by the heat, potassium's by Saha's law (a ten-millionth of the hydrogen;
// 4.34 eV; the grains left out, as they are thought to give electrons back when so hot).
const E = { MH: 1.6726e-24, ME: 9.1094e-28, KB: 1.3807e-16, E2: 2.3071e-19, MU: 2.34, MI: 24, SE: 0.3, A: 1e-5, DUST: 1e-4, SOLID: 3, K: 1e-7, METAL: 1e-8, MOL: 3e-6, RAD: 3e-11, SWAP: 3e-9 };
const RATIO = Math.sqrt(E.ME / (E.MI * E.MH)) / E.SE;   // (s_i u_i / s_e u_e)
export function saha(rho, T) {
  const S = 2.4146e15 * Math.pow(T, 1.5) * Math.exp(-50372 / T), nK = E.K * rho / (1.4 * E.MH);
  return S > 0 ? 2 * nK / (1 + Math.sqrt(1 + 4 * nK / S)) / (rho / (E.MU * E.MH)) : 0;
}
export function chargesOf(zeta, rho, T) {
  // (molecules' ions first; where the grains take most of the electrons it makes no difference which they are)
  const root = 1 / Math.sqrt(T), of = (metal) => ((1 - metal) * E.MOL + metal * E.RAD) * root;
  let c = balance(zeta, rho, T, of(0));
  if (c.g < 1e-3) return c;
  let ln = 0;   // (ln of the molecules' share)
  for (let i = 0; i < 14; i++) {
    const a = E.METAL * c.n, b = E.SWAP * (c.ni + a) + E.RAD * root * c.ne + c.lost, metal = 2 * a * E.SWAP * c.ni / (b + Math.sqrt(Math.max(0, b * b - 4 * E.SWAP * E.SWAP * a * c.ni))) / c.ni, next = 0.5 * (ln + Math.log(Math.max(1 - metal, 1e-9)));
    const done = Math.abs(next - ln) < 0.01; ln = next;
    if (done) break;
    c = balance(zeta, rho, T, of(1 - Math.exp(ln)), c.G);
  }
  return c;
}
// (for ions that take the electrons up at the rate beta, cm^3 s^-1. g: how much more of them these take than the grains; lost: how fast an ion ends on a grain, s^-1)
function balance(zeta, rho, T, beta, near = 2.5) {
  const n = rho / (E.MU * E.MH), ui = Math.sqrt(8 * E.KB * T / (Math.PI * E.MI * E.MH)), ue = ui * RATIO ** -1 / E.SE;
  const sn = 0.75 * E.DUST * rho / (E.SOLID * E.A), nd = sn / (Math.PI * E.A * E.A);
  const theta = zeta * n * E.E2 / (ui * sn * E.A * nd * E.KB * T), g0 = 2 * beta * zeta * n / (ui * E.SE * ue * sn * sn);
  // (what the ions bring less what the electrons do, falling with G: 1 / (1 + G) - (s_i u_i / s_e u_e) e^G - G (sqrt(1 + 2 g) + 1) / 2 Theta)
  let lo = 0, hi = 2.9, G = Math.min(theta, near), root = 1;
  for (let i = 0; i < 40; i++) {
    const e = Math.exp(G), g = g0 * e / (1 + G);
    root = Math.sqrt(1 + 2 * g);
    const f = 1 / (1 + G) - RATIO * e - G * (root + 1) / (2 * theta), d = -1 / (1 + G) ** 2 - RATIO * e - ((root + 1) + G * g * G / ((1 + G) * root)) / (2 * theta);
    if (f > 0) lo = G; else hi = G;
    let next = G - f / d;
    if (!(next > lo && next < hi)) next = (lo + hi) / 2;
    if (Math.abs(next - G) < 1e-7 * (1e-6 + G)) { G = next; break; }
    G = next;
  }
  const ne = zeta * n * Math.exp(G) / (E.SE * ue * sn) * 2 / (root + 1), ni = zeta * n / (ui * sn * (1 + G)) * 2 / (root + 1);
  return { ne, ni, nd, G, Z: -G * E.A * E.KB * T / E.E2, n, g: g0 * Math.exp(G) / (1 + G), lost: ui * sn * (1 + G) };
}
export const electrons = (zeta, rho, T) => { const c = chargesOf(zeta, Math.max(rho, 1e-26), T); return c.ne / c.n + saha(Math.max(rho, 1e-26), T); };

// the sources in the order of the key and of the shader's colours; the one that leads at a place of these rates and temperature
export const SOURCES = ['fuv', 'x', 'cr', 'slr', 'heat'];
export const leading = (q, T) => (q.fuv < 0 ? 'fuv' : T > heatT() ? 'heat' : q.x > q.cr && q.x > q.slr ? 'x' : q.cr > q.slr ? 'cr' : 'slr');
// their colours (display values), from the top of the disk down: violet, blue, green, amber, and the heat's red
export const ION_COLORS = { fuv: '#b98cff', x: '#43b7ea', cr: '#74c98a', slr: '#f0b04a', heat: '#dc5a3e' };
// How a place is coloured: the shares of X-rays, cosmic rays and radionuclides, by the squares of their rates so that the one that
// leads shows clearly and the change is still gradual, under the heat's and, over all, the FUV's (the thin gas over the inner disk is hot
// too, but the FUV ionizes it first); and how bright (0 to 1), by how
// ionized the gas is there: 0.6 at an electron in 1e16 molecules, 1 from 1e-6 on. The display pass does the same per pixel (shaders.js ionColor).
export const XE_SHOWN = [-16, -6];   // (log10 of the electrons for each molecule)
const ss = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
export function ionShares(q, T, xe) {
  const m = Math.max(q.x, q.cr, q.slr), w = [q.x, q.cr, q.slr].map((v) => (v / m) ** 2), n = w[0] + w[1] + w[2];
  const f = 1 - ss(-0.25, 0.25, q.fuv), h = (1 - f) * ss(0.95 * heatT(), 1.05 * heatT(), T), k = (1 - f - h) / n;
  return { shares: [f, w[0] * k, w[1] * k, w[2] * k, h], bright: Math.max(0.6 + 0.4 * ss(XE_SHOWN[0], XE_SHOWN[1], Math.log10(xe)), f, h) };
}
