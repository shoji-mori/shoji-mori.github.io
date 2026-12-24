// What ionizes the gas, and where (the owner, 2026-12-24: "a mode that shows the sources of ionization, on the cut and in the model:
// where cosmic rays, X-rays, the FUV and short-lived radionuclides act should be seen at a glance").
//
// The rates per hydrogen molecule (s^-1), as the simulations of disks with a weakly ionized interior take them:
//   cosmic rays   Umebayashi & Nakano (1981, 2009): half of 1e-17 from each face, e^(-S/96) [1 + (S/96)^3/4]^-4/3 behind a column of
//                 S g cm^-2 (as Okuzumi et al. 2011 write it). A star's wind or its magnetic mirror may keep many of them out
//                 (Cleeves et al. 2013): this is the interstellar rate.
//   X-rays        Bai & Goodman's (2009) fit to Igea & Glassgold (1999), at 1e30 erg s^-1 and 3 keV, as Bai (2017) gives it: a part
//                 that comes straight from the star, stopped by the column S_r along its rays (grazing: a fifth of it counts), and
//                 a part scattered down into the disk, stopped by the column S above and below.
//   radionuclides 26Al foremost: 7.6e-19, everywhere (Umebayashi & Nakano 2009; Mori et al. 2019). It halves every 0.7 Myr.
// The far ultraviolet ionizes carbon and sulfur rather than hydrogen, up to 1e-5 to 1e-4 of the gas, far more than the others do: a
// place it reaches is its own. It is stopped by some 0.03 g cm^-2 (Perez-Becker & Chiang 2011: 0.01 to 0.1; Mori et al. 2019 take
// 0.03 for the vertical column), here with the star's own rays behind 1 g cm^-2 as well, about what the same depth measures along
// rays that graze the surface at 0.03, so that the outer disk in the crest's shadow and the gas behind the envelope are left out.
// And where the gas is nearly as hot as the alkali metals need to ionize by its heat (the model's T_TI, 1000 K: the turbulent inner
// disk inside R_TI) it needs no source: from 0.875 of it on, the midplane's temperature where the cut's regions begin that disk.
//
// The columns are those of the model's gas: 1700 g cm^-2 at 1 au, the gaps in it, the envelope's on the star's side of the point. The
// wind's own is left out (thin beside them).

import { M, gapLnAll, envLnRho0, exclOn } from './disk.js';

export const ION = { CR: 1e-17, S_CR: 96, SLR: 7.6e-19, X: [6.0e-11, 5 * 3.6e-3, 0.4, 1.0e-14, 1.7, 0.65], FUV: [0.03, 1], HEAT: 0.875, SIG1: 1700 };
export const heatT = () => ION.HEAT * M.PAR.tTI;

const crOf = (S) => 0.5 * ION.CR * Math.exp(-S / ION.S_CR) * Math.pow(1 + Math.pow(S / ION.S_CR, 0.75), -4 / 3);
export const cosmicRays = (up, down) => crOf(up) + crOf(down);
export function xRays(r, along, up, down) {
  const [z1, s1, a, z2, s2, b] = ION.X;
  return Math.pow(r, -2.2) * (z1 * Math.exp(-Math.pow(along / s1, a)) + z2 * (Math.exp(-Math.pow(up / s2, b)) + Math.exp(-Math.pow(down / s2, b))));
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
export const perEnv = () => (exclOn ? Math.exp(envLnRho0) * ION.SIG1 : 0);

// The rates at R and z: tauR, the starlight's optical depth there through the disk, envN, the envelope's column toward the star (both
// fields.js's; the model's units). { cr, x, slr, sum, fuv (fuvDepth) }
export function ionization(R, z, tauR, envN, env = perEnv()) {
  const { up, down } = columns(R, z), along = tauR * PER_TAU + envN * env;
  const cr = cosmicRays(up, down), x = xRays(Math.max(Math.hypot(R, z), 0.02), along, up, down), slr = ION.SLR;
  return { cr, x, slr, sum: cr + x + slr, fuv: fuvDepth(up, along), up, down, along };
}

// the sources in the order of the key and of the shader's colours; the one that leads at a place of these rates and temperature
export const SOURCES = ['fuv', 'x', 'cr', 'slr', 'heat'];
export const leading = (q, T) => (q.fuv < 0 ? 'fuv' : T > heatT() ? 'heat' : q.x > q.cr && q.x > q.slr ? 'x' : q.cr > q.slr ? 'cr' : 'slr');
// their colours (display values), from the top of the disk down: violet, blue, green, amber, and the heat's red
export const ION_COLORS = { fuv: '#b98cff', x: '#43b7ea', cr: '#74c98a', slr: '#f0b04a', heat: '#dc5a3e' };
// How a place is coloured: the shares of X-rays, cosmic rays and radionuclides, by the squares of their rates so that the one that
// leads shows clearly and the change is still gradual, under the heat's and, over all, the FUV's (the thin gas over the inner disk is hot
// too, but the FUV ionizes it first); and how bright (0 to 1), by the whole rate: 0.66 at the radionuclides' floor, 1 from 1e-13 on. The display pass does the same per pixel (shaders.js ionColor).
const ss = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
export function ionShares(q, T) {
  const m = Math.max(q.x, q.cr, q.slr), w = [q.x, q.cr, q.slr].map((v) => (v / m) ** 2), n = w[0] + w[1] + w[2];
  const f = 1 - ss(-0.25, 0.25, q.fuv), h = (1 - f) * ss(0.95 * heatT(), 1.05 * heatT(), T), k = (1 - f - h) / n;
  return { shares: [f, w[0] * k, w[1] * k, w[2] * k, h], bright: Math.max(0.66 + 0.34 * ss(-18.2, -13, Math.log10(q.sum)), f, h) };
}
