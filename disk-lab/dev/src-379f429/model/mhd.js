// How the gas of the disk loses its angular momentum, for the stages of "the physics of the disk" (places.js PROCESSES; story.js), their graphs
// (plotphys.js) and what they draw (engine/processes.js, engine/plasma.js): numbers from the standard theory and from this model's own gas.
//
//   angular momentum  of a unit of mass on a round orbit, l = sqrt(G M R)
//   the magnetorotational instability (MRI)  of a vertical field, by two masses held together by a spring (Balbus & Hawley 1998, their
//                     section 4): x'' - 2 W y' = (3 W^2 - K) x, y'' + 2 W x' = -K y, x outward and y along the orbit, K = (k v_A)^2. It grows
//                     the fastest at K = 15/16 W^2, by e^(3/4) for each radian of the orbit, with y = -x. With Ohm's dissipation: growth
//   turbulence        moves the gas in as a viscosity does, nu = alpha c_s H (Shakura & Sunyaev 1973), in R^2 / nu (so alpha is 2/3 of the stress over
//                     the pressure, as Tabone et al. 2022 define it, their equation 4)
//   the wind          along a line that leans outward like a wire that goes round with its foot: gas on it is flung out where the line
//                     leans by more than 30 degrees from the axis (Blandford & Payne 1982)
//   the disk's size   grows where turbulence hands the angular momentum on within the disk (Lynden-Bell & Pringle 1974, for nu as R), and stays
//                     where a wind carries it away (Tabone et al. 2022)
//   the field's slip  coupling.js

import { M, lnTauJS, state, tempAt, turbEdge, zoneDrawn } from './disk.js';
import { gas, thick } from './form.js';
import { cosmicRays, heatT, ION, ionization, saha, xRays } from './ionize.js';
import { BETA0, betaSat, couplingAt, diffusivities, fieldAt, holdOf, omega, rhoMid } from './coupling.js';

const AU = 1.49598e13, YR = 3.15576e7, MSUN = 1.98847e33;

// The angular momentum of a unit of mass at R over that at 1 au; the share of it that gas has to lose on its way from a to b
export const spin = (R) => Math.sqrt(R);
export const lost = (a, b) => 1 - Math.sqrt(b / a);

// How fast the MRI grows, over the rate W of the orbit: q2 = (k v_A / W)^2, els the Ohmic Elsasser number v_A^2 / (eta W) (infinite: no dissipation).
// With s = gamma / W and S = s + q2 / els: (s S + q2)^2 + S^2 - 3 q2 = 0 (Sano & Miyama 1999, for a vertical wave); 0 where nothing grows
export function growth(q2, els = Infinity) {
  if (!Number.isFinite(els)) return Math.sqrt(Math.max(0, (Math.sqrt(1 + 16 * q2) - 1 - 2 * q2) / 2));
  const f = (s) => { const S = s + q2 / els; return (s * S + q2) ** 2 + S * S - 3 * q2; };
  if (f(0) >= 0) return 0;
  let lo = 0, hi = 1;
  for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (f(m) < 0) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
export const FASTEST = { K: 15 / 16, rate: 3 / 4 };
// Two masses of the disk, a spring K (over W^2) between them or none, from `start`, [x, y, their rates]: by default on the way of the fastest growth. How far apart they are, [x, y], after
// `turns` of the orbit (a fourth-order Runge-Kutta step of 1/200 of a turn)
export function pair(turns, K = FASTEST.K, start = [1, -1, 0.75, -0.75]) {
  let u = [...start]; const n = Math.max(1, Math.round(Math.abs(turns) * 200)), h = 2 * Math.PI * turns / n, f = ([x, y, p, q]) => [p, q, 2 * q + (3 - K) * x, -2 * p - K * y], add = (a, b, k) => a.map((v, i) => v + k * b[i]);
  for (let i = 0; i < n; i++) { const a = f(u), b = f(add(u, a, h / 2)), c = f(add(u, b, h / 2)), d = f(add(u, c, h)); u = u.map((v, j) => v + h / 6 * (a[j] + 2 * b[j] + 2 * c[j] + d[j])); }
  return [u[0], u[1]];
}

// How long the gas at R (au) takes to go in, by a turbulence of the strength alpha: R^2 / (alpha H^2 W), yr (H as the gas's own temperature has it: form.js thick)
export const inTime = (R, alpha) => 1 / (thick(R) ** 2 * alpha * omega(R)) / YR;
// The alpha with which turbulence alone takes in mdot (solar masses a year) at R (au): mdot = 3 pi nu Sigma with nu = alpha c_s H, so alpha = mdot / (3 pi Sigma c_s H), by the
// smooth disk's surface density and, for c_s H = H^2 W, its midplane's temperature there (form.js gas, thick). A local estimate: of a steady disk, far outside its inner edge,
// without a wind that would take out a part of the angular momentum
export const alphaFor = (R, mdot) => mdot * MSUN / YR / (3 * Math.PI * gas(R) * (thick(R) * R * AU) ** 2 * omega(R));

// The energy (over v_K^2 at its foot) of gas held on a straight line that leans by the angle a (rad) from the axis and goes round as its foot does, s along
// it from the foot over its radius: gravity's and the centrifugal one's (Blandford & Payne 1982, their section 1 and Figure 1)
export const energy = (s, a) => { const x = 1 + s * Math.sin(a); return -0.5 * x * x - 1 / Math.sqrt(1 + 2 * s * Math.sin(a) + s * s); };
export const LEAN = Math.PI / 6;   // (from here on it falls away from the foot: 1 - 4 sin^2 a = 0)
// a bead on that line, pushed off its foot at v0 (over v_K): where it is at each step of `dt` (over the foot's 1/W); it goes back and forth, or out
export function bead(a, { v0 = 0.05, n = 400, dt = 0.02, far = 3 } = {}) {
  const pull = (s) => { const e = 1e-4; return -(energy(s + e, a) - energy(s - e, a)) / (2 * e); }, at = [0];
  let s = 0, v = v0;
  for (let i = 1; i < n; i++) { v += pull(s) * dt / 2; s += v * dt; v += pull(s) * dt / 2; at.push(Math.min(far, s)); }
  return at;
}

// The radius within which most of the disk is, over the one it had, after t yr: turbulence alone, and a wind alone. R0: au, its size to begin with
export const SPREAD = { R0: 30, alpha: 1e-3 };
export const spreadTime = ({ R0, alpha } = SPREAD) => inTime(R0, alpha) / 3;
export const sizeAt = (t, turbulent) => (turbulent ? 1 + t / spreadTime() : 1);

// The gas at R (au) and zh scale heights over the midplane, as the cut's tables have it (engine/face.js), drawn at zh Hof(R) and as dense as the thickness that its
// temperature gives makes it (disk.js, the gas of the calculations): { rho (g cm^-3), T (K), q: ionize.js, xe: the electrons for each
// molecule, all of them, by: 'fuv' or 'heat' where the cut has the colour of these (shaders.js mhdFace), ...couplingAt }. The smooth disk's, without a planet's gap.
// hold: how well the gas and the field are held together, the Elsasser number L, and where the far ultraviolet reaches that with the many ions it makes (L has those of the other sources alone).
// (lnTauJS, as there: the local formula alone let the starlight onto the midplane beyond the disk's edge, 114 K at 60 au for the cut's 10, while the field was worked out for 10)
// Where the calculations have no gas, inside 0.064 au (the gas goes on in to the magnetosphere, 0.05 au, without its dust, and nothing is worked out for it there), rho is 0
// and by, xe and couplingAt's are null: not calculated
export function gasAt(R, zh, B = fieldAt(R)) {
  const z = zh * M.Hof(R), x = Math.min(lnTauJS(R, z), 40), rho = rhoMid(R) * Math.exp(-zh * zh / 2), T = tempAt(R, zh, x), q = ionization(R, z, Math.exp(x), 0), of = couplingAt(R, rho, T, q.sum, B), by = q.fuv < 0 ? 'fuv' : T > heatT() ? 'heat' : null;
  if (!(rho > 0)) return { rho, T, q, by: null, xe: null, hold: null, ...of };
  return { rho, T, q, by, xe: by === 'fuv' ? ION.XE_FUV : of.c.ne / of.c.n + saha(Math.max(rho, 1e-26), T), hold: by === 'fuv' ? holdOf(B, rho, diffusivities(B, rho, T, of.c, ION.XE_FUV), R) : of.L, ...of };
}
// The least share of electrons (for each molecule) with which Ohm's dissipation leaves the MRI alone: where the field's Elsasser number is 1
// (eta = 234 sqrt(T) / x_e cm^2 s^-1, Blaes & Balbus 1994). Ohm's alone, and with the whole field's Alfven speed: with the vertical field's alone the share would
// be ten times larger for B_phi = 3 B_z. Ambipolar diffusion adds its own condition (Bai & Stone 2011), and Hall's effect changes the outcome with the field's
// direction (Bai 2014). (null without a field: where there is no gas)
export const leastXe = (R, rho, T, B = fieldAt(R)) => (B > 0 ? 234 * Math.sqrt(T) * omega(R) * 4 * Math.PI * rho / (B * B) : null);
// How high over the midplane at R (scale heights) the gas and the field begin to be held together: where hold passes 1 for the first time (null: nowhere under 5)
export function heldFrom(R) {
  let was = null;
  for (let zh = 0; zh <= 5; zh += 0.05) { const { hold } = gasAt(R, zh); if (hold >= 1) return was === null ? 0 : was[0] + 0.05 * Math.log(1 / was[1]) / Math.log(hold / was[1]); was = [zh, hold]; }
  return null;
}
// Up to which height at R (scale heights) the grains take up more of the ions than the gas's own electrons do: 2 / (sqrt(1 + 2 g) + 1) of them (ionize.js balance), half at g = 4
export function dustUpTo(R) {
  let zh = 0; while (zh < 5 && gasAt(R, zh).c?.g < 4) zh += 0.05;
  return zh;
}
// Can the hot inner disk be turbulent, as the model has it? By the test of Jankovic et al. (2021, arXiv:2102.12831, their equations 12 to 15) it can where Ohm's Elsasser number of the
// vertical field alone, v_Az^2 / (eta_O Omega), is over 1 at the midplane; the vertical field of turbulence that has grown to its full strength is a fifth of the whole, B_z^2 = B^2 / 25.
// Of the smooth disk, as the zone and its field are (coupling.js); null where the calculations have no gas. By default it is over 1 from the dust's edge out to 0.2375 au, 2.2 at the least
// (at 0.086 au) and 12 at 0.2. It goes as alpha, as the field's pressure does: with alpha 0.001 it is under 1 inside 0.165 au, and the zone does not pass this test there
const BZ2 = 1 / 25;
export function elsasserZ(R) {
  const rho = rhoMid(R), S = 0.5 * ION.SIG1 * M.SigmaJS(R), { eta, B } = couplingAt(R, rho, M.tMidJS(R, state.lum), cosmicRays(S, S) + xRays(R, S, S) + ION.SLR);
  return eta && BZ2 * B * B / (4 * Math.PI * rho) / (eta.O * omega(R));
}
// The least of it in the turbulent zone that is drawn, from the dust's edge to the zone's (at 100 radii, both ends among them), and the radius (au) where it is: { L, R }; null where no
// such zone is drawn (disk.js zoneDrawn). The page asks for it with its other numbers, again and again (main.js numbers): it is kept until the parameters change
let leastZ = null;
export function leastElsasserZ() {
  if (leastZ?.gen === M.parGen && leastZ.lum === state.lum) return leastZ.of;
  let of = null;
  if (zoneDrawn()) for (let i = 0, a = M.MODEL.R_IN, k = Math.log(turbEdge() / a) / 99; i < 100; i++) { const R = a * Math.exp(k * i), L = elsasserZ(R); if (!of || L < of.L) of = { L, R }; }
  leastZ = { gen: M.parGen, lum: state.lum, of };
  return of;
}

// The places that the three stages on non-ideal MHD follow, [R (au), z (scale heights)], each where that effect is the strongest: engine/processes.js
// rings them, plotphys.js has them in the graph; and a radius over which all three lie, one over the other
export const AT = { ions: [5, 0], tied: [5, 0], ohm: [0.8, 0], hall: [5, 0], ambi: [5, 3.7], zones: [1, 1.8] };
export { BETA0, betaSat, fieldAt, omega, rhoMid };
