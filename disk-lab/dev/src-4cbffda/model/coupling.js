// Which particles the magnetic field holds, and how it slips through the gas (Learn: "the physics of the disk", places.js PROCESSES).
//
// The gas is hardly ionized (ionize.js). A charged particle j turns about the field line and is knocked off it by the neutral gas. How many
// turns (in radians) it makes from one knock to the next is its Hall parameter, beta_j = |Z_j| e B / (m_j c gamma_j rho): well over 1 it is
// tied to the field, well under 1 it goes with the gas (Wardle 2007, his equation 21). Electrons are held a thousand times better than ions. So there are three
// ways for the field to slip, by which of them it holds: neither (Ohmic), the electrons alone (Hall), both (ambipolar: his equation 34).
//
// The diffusivities (cm^2 s^-1) are his equations 25 to 31, with the electrons, the ions (Mg+) and the small charged grains of ionize.js. How much
// they matter is told by the Elsasser number, v_A^2 / (eta Omega): below 1 the field slips away before the gas's rotation can wind it up.
//
// The field: as strong all the way up as at the midplane, by the gas's pressure there, which is beta times the field's.
//   Outside the hot, turbulent inner disk beta is BETA0 (the field that the wind and the rotation have wound up, not the net vertical one alone, which is weaker):
// 0.16 G at 1 au. It is an example for the coupling of the particles, the same number as the beta of 1e4 at the midplane that Mori, Bai & Tomida (2025) start
// with (there of the vertical field), and is not worked out from the accretion rate. Read as a vertical field of beta_z = 1e5 at the midplane with an azimuthal
// field three times as strong (|B_z B_phi| = 0.3 B^2), its stress at both surfaces would drive 2 R |B_z B_phi| / Omega = 1.9e-8 Msun a year at 1 au and 1.2e-8
// at 5 au: a fifth to an eighth of the accretion rate that the model has by default, 1e-7.
//   Inside it the field is the turbulence's own, as strong as the alpha there takes: beta = 1 / (3 alpha), 33 for the 0.01 by default, and 85 G at 0.1 au
// (Jankovic et al. 2021, arXiv:2102.12831, their equations 12 to 15 and the footnote there, for turbulence that has grown to its full strength). A magnetic
// stress is at most 1 / beta of the gas's pressure: the 1e4 of the disk outside could not carry the turbulence whose heat the temperature has here. Whether
// the gas is held well enough by this field to be turbulent is a test of its own: Ohm's Elsasser number of its vertical part, mhd.js elsasserZ.

import { M, rhoMid, state } from './disk.js';
import { chargesOf, saha } from './ionize.js';

const C = 2.99792e10, QE = 4.80320e-10, MH = 1.6726e-24, ME = 9.1094e-28, KB = 1.3807e-16, MU = 2.34, MI = 24, AU = 1.49598e13, GM = 1.32712e26;
export const BETA0 = 1e4;
// the rates (cm^3 s^-1) at which electrons and ions hand their momentum to the neutral gas, and grains of the radius a (cm), by their cross-section: Wardle &
// Ng (1999), their equations 19 to 21. (The ions' in Draine, Roberge & Dalgarno 1983 is 1.9e-9 at low speeds, not 1.6e-9)
const SV_E = (T) => 1e-15 * Math.sqrt(128 * KB * T / (9 * Math.PI * ME)), SV_I = 1.6e-9;
const GRAIN = { a: 1e-5, m: 4 / 3 * Math.PI * 1e-15 * 3 }, SV_G = (T) => Math.PI * GRAIN.a ** 2 * Math.sqrt(128 * KB * T / (9 * Math.PI * MU * MH));

// The Hall parameters { e, i, g } in the field B (G), in gas of the density rho (g cm^-3) at the temperature T (K); g: for one charge
export function hall(B, rho, T) {
  const at = (m, sv) => QE * B / (m * C) * (m + MU * MH) / (sv * rho);
  return { e: at(ME, SV_E(T)), i: at(MI * MH, SV_I), g: at(GRAIN.m, SV_G(T)) };
}
// The three diffusivities there, for the charges c (ionize.js chargesOf) and as many more electrons and ions as the heat sets free (hot: for each
// molecule): { O, H, A }. (H has the sign for a field along the disk's rotation)
export function diffusivities(B, rho, T, c, hot = 0) {
  const b = hall(B, rho, T), z = Math.max(Math.abs(c.Z), 1e-9), all = [[c.ne + hot * c.n, -1, b.e], [c.ni + hot * c.n, 1, b.i], [c.nd, Math.sign(c.Z) * z, b.g * z]];
  let O = 0, H = 0, P = 0;
  for (const [n, Z, w] of all) { O += n * Math.abs(Z) * w; H -= n * Z * w * w / (1 + w * w); P += n * Math.abs(Z) * w / (1 + w * w); }
  const k = QE * C / B, c2 = C * C / (4 * Math.PI), S2 = (H * H + P * P) * k;
  const eO = c2 / (k * O);
  return { O: eO, H: c2 * H / S2, A: Math.max(c2 * P / S2 - eO, 0) };
}
// the midplane's density (g cm^-3) of the smooth disk, as thick as its temperature holds it up (disk.js, the gas of the calculations), and the field (G):
// by the pressure of the disk without planets. A gap leaves it as it is: the field is not taken away with the gas, and simulations find its flux gathered in
// the gaps (Zhu, Stone & Rafikov 2013; Aoyama & Bai 2023; Wafflard-Fernandez & Lesur 2023). In a gap the gas has then less than betaAt times its pressure.
// betaAt: beta by the radius, BETA0 outside the turbulent zone and betaSat inside it (see the top); across the zone's edge the pressures of the two fields are mixed
// by the turbulence's share (mriAmpJS), as the heats are. Where the calculations have no gas, inside 0.064 au (disk3d-model.js SigmaJS), there is no field: 0
export { rhoMid };
export const pressure = (rho, T) => rho * KB * T / (MU * MH);
export const { betaSat } = M;
export const betaAt = (R) => { const m = M.mriAmpJS(R); return 1 / (m / betaSat() + (1 - m) / BETA0); };
export const fieldAt = (R, beta = betaAt(R)) => Math.sqrt(8 * Math.PI * pressure(rhoMid(R), M.tMidJS(R, state.lum)) / beta);
// which of the three is the strongest, and how much stronger than the other two, for the cut's face (engine/face.js): log10 of Ohm's and of the ambipolar one
// over Hall's
export function against(eta) { const h = Math.max(Math.abs(eta.H), 1e-30); return [Math.log10(Math.max(eta.O, 1e-30) / h), Math.log10(Math.max(eta.A, 1e-30) / h)]; }
export const omega = (R) => Math.sqrt(GM / (R * AU) ** 3);
// How well the gas and the field are held together at R (au): the Elsasser number of the three ways of slipping together
export const holdOf = (B, rho, eta, R) => B * B / (4 * Math.PI * rho) / (Math.hypot(eta.O + eta.A, eta.H) * omega(R));
// All of it at a place: rho, T, the rate zeta there; the field of the radius R. law: which of the three is the strongest; L: the Elsasser number of all of them.
// Without gas (rho 0) none of it is calculated: null
export function couplingAt(R, rho, T, zeta, B = fieldAt(R)) {
  if (!(rho > 0)) return { e: null, i: null, g: null, eta: null, law: null, L: null, B, c: null };
  const c = chargesOf(zeta, Math.max(rho, 1e-26), T), eta = diffusivities(B, rho, T, c, saha(Math.max(rho, 1e-26), T));
  const law = eta.O >= Math.abs(eta.H) && eta.O >= eta.A ? 'ohm' : Math.abs(eta.H) >= eta.A ? 'hall' : 'ambi';
  return { ...hall(B, rho, T), eta, law, L: holdOf(B, rho, eta, R), B, c };
}
// What the field needs to have at both faces for a wind to take the angular momentum out of gas that comes in at mdot (Msun a year): sqrt(|B_z B_phi|) (G), from
// Mdot Omega R / 2 = R^2 |B_z B_phi| (Wardle 2007, his equation 19). That is the geometric mean of the two components, not the strength of a field: the whole
// field is at least sqrt(2) times as strong (where the two are alike), and 1.8 times with B_phi = 3 B_z
export const needed = (R, mdot) => Math.sqrt(mdot * 1.98847e33 / 3.15576e7 * omega(R) / (2 * R * AU));
