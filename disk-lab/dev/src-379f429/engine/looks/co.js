// The gas line's look: a rotational line of carbon monoxide at millimetre wavelengths, as a channel map or as the moments, as the
// first Disk Lab drew it (its look 4; the page has called it the gas line since its round 9, naming no molecule, the owner's choice;
// disk3d.js coGas and coAlpha L4136-4290, the march's transfer CO_BODY L1710-1810, coWindowK and coPicture L4325-4400), in tables.
//
// The gas emits in local thermodynamic equilibrium at its temperature (the brightness temperature in K, Rayleigh-Jeans): the
// intensity is the temperature where the line's optical depth along the ray, at the velocity looked at, reaches about one, high in
// the disk. What emits, at each node (the old coGas):
//   - the disk's gas down to the magnetosphere's edge (ss(0.95, 1.08 MAG_RT), not the dust's R_IN), with the planets' gaps, Keplerian
//     at its height and slowed by the pressure gradient, or sped up by it at a gap's outer wall (rotation, model/disk.js: with the gas's
//     own thickness), flowing inward in the accretion layers (the mass budget's thin sheets, MFLUX: 1e-3 to 1e-2 of K c_s at their
//     centres, and in a deep gap at the gas's own sound speed at the most: see nodes), at the model's temperature;
//   - the wind's gas, CO_WIND of it (the CO partly dissociated by the starlight), moving along its field lines (the solution's
//     velocity, fields.js wvR, wvP, wvZ), at the superheated grains' temperature in full starlight (tSurf);
//   - the envelope's gas beyond 3 au, where the disk's is under 1e3 times the envelope's most there: Ulrich's density at the infall
//     rate (EXCL.MDOT, envLnRho0; not the model look's picture) where the envelope holds the place, falling in along its parabolic
//     streamlines, at tSurf;
// the velocity and the temperature the means by mass over all of the gas there, whether it bears the molecule or not (see nodes).
//
// The disk's CO is where enough gas lies over it to shield it from the star's ultraviolet, and where it is not ice on the grains. The
// share of the gas that holds it is ss(ln 6e20, ln 2.4e21, ln N) ss(17, 21, T) (CO_COL, CO_ICE): N = Sigma(R) erfc(|z| / (sqrt(2) H)) /
// (2 1.4 m_H), the hydrogen nuclei per cm^2 over the point on its side of the midplane (Sigma with the gaps and the outer edge; 1.4 m_H of
// gas to each nucleus, the helium with it), and T the model's temperature in K, taken as the gas's and the grains' alike. The middles are
// Qi et al.'s (2011, arXiv:1107.5061): in HD 163296's disk the CO's upper boundary lies 0.79 +- 0.03 times 1.59e21 nuclei per cm^2 below
// the surface, which is 1.2e21, and its lower one where the gas is colder than 19.0 +- 0.3 K. That is one disk's fit; the factor of two
// each way and the 17 to 21 K are this page's choice of a soft edge. At 10 au the CO then reaches up to 4.0-4.3 H without a planet, and
// from the midplane to 2.4-2.9 H in the default planet's gap. Half of the midplane's is frozen at 34.8 au in the default disk and at 57.3
// au in one of 300 au (19 K there), and all of it from 37.7 and 81.9 au on (17 K); the warmer gas above keeps it.
// (Until 2026-12-30 the edge was the density's at the place, ln rho from -7 down to
// -10: 2.8-3.7 H at 10 au without a planet, higher than now only within 0.9 au of the star; and the default planet's gap kept half of
// the CO at its midplane and none from 2 H up, though 1.5e23 nuclei per cm^2 lie over that midplane. Nothing froze.) The wind's CO is
// dissociated by its density at the place, as before (CO_SH); the envelope's is not dissociated.
//
// The whole is faded over an ellipsoid inside the old observed looks' cylinder, the root of (R / 40)^2 + (z / 30)^2 from 0.75 to 0.98, its
// axes longer in proportion for a disk of more than 30 au (reachK). It is this that ends the line's disk outward, not the column, which
// alone would keep CO to about twice the disk's radius (60 au in the default disk).
//
// The line's width sigma^2 = kT / m_CO + alpha_t c_s^2 (CO_TH2, CO_CS2; alpha_t the model's own turbulence by region, coAlphaJS). The
// profile normalized by its area: K_CO is the line-centre opacity (per au, per unit of the model's density) of a line CO_WREF wide, a
// line sigma wide has K_CO CO_WREF / sigma at its centre. The pebbles at the midplane absorb the line from behind them as a sheet (the
// old's in this look: K_MM, the millimetre look's opacity, continuum subtracted: they add no light of their own). No line inside 0.9
// MAG_RT of the axis.
//
// The tables (the march's, shaders.js: uLook 4), the nodes' own values, read at the march's samples (the old sampled its coGas at
// points, along steps refined where the line asks; the other looks' tables are cumulative, for span means). body: r the log of the
// line-centre opacity per au (-80 where there is none: read linearly between the nodes, the log is exact for the Gaussian in
// height), g the source (the temperature, K), b the disk's share of the line's gas (the disk map's gas factor, and the planets' waves,
// act on the disk's gas alone), a the envelope's share (the march does not refine its steps where it is most, as the old). vel: the
// gas's velocity, v_R, v_phi and v_z (km/s; v_z away from the midplane), and the line's width sigma (km/s). skin, one row: the
// pebbles' vertical optical depth at 1.3 mm at each radius (the sheet's; times the disk map's pebble factor where it is crossed).
// What comes from the disk map the march takes per sample, as the old did: its gas factor on the disk's density, and the speed at which
// the planets' waves push the disk's gas (shaders.js coGas); the disk map's factor is left out of the column over the CO and of the mixture's
// weights (the CO's surface would move by 0.02 to 0.2 of a scale height with the map's 10-50 % fluctuations, in a deep gap by up to 0.4).
//
// The show panel's switches choose the components (the old uComp.x, uComp.w and the envelope's uCoEnv): the look is baked again
// when they change, the mixture's velocity and temperature with them, as the old's were.
//
// With the one-sided wind (the old opt.asym; fields.js: F.low) the two sides of the midplane differ, as in the old coGas, which
// took its point's height with its sign (L4202-4275): the upper side's accretion layer at z_acc with the weight and inflow of its
// side (uAcc.x, uAccV.x: none with the asymmetry), the lower side's at its raised height (zAccLow) with its own (uAcc.y, uAccV.y:
// twice the inflow), each acting on its own side of the midplane; the wind's gas, its velocity and the envelope's share of the
// place those of the side. The body and vel tables then hold both sides, the lower side's rows after the upper's (sides: 2),
// which the march reads by the sign of the point's height (shaders.js ASYM).

import { M, state, gapLnAll, rotation, envLnRho0, asymSm, accW, accK, reachK } from '../../model/disk.js';
import { MODEL_UNITS, envRhoDrawn } from '../fields.js';

const { AU, SIG1, RHO_U } = MODEL_UNITS;
const ss = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
const K_CO = 6000, CO_WIND = 0.3, CO_WREF = 0.251, CO_TH2 = 2.9684e-4;
export const CO_CS2 = 3.5255e-3;          // c_s^2 / T = k / (2.34 m_H), (km/s)^2 per K (the march's too: the waves' push)
// the disk's CO: ln of the hydrogen nuclei per cm^2 over it (none under the first, shielded from the second on) and its temperature (K: ice
// under the first, gas from the second on); CO_N1, ln of the nuclei over the midplane where the surface density is SIG1
const CO_COL = [6e20, 2.4e21].map(Math.log), CO_ICE = [17, 21], CO_N1 = Math.log(SIG1 / (2 * 1.4 * 1.6726e-24));
const CO_SH = [-7, -10];                  // the wind's CO: ln rho (the model's units), shielded above the first, dissociated below the second
const OBS = [40, 30];                     // the old observed looks' cylinder (RB_OBS, ZB_OBS): the ellipsoid's axes, times reachK
const K_MM = 40;                          // the pebbles' millimetre opacity (the model's units, as looks/mm.js)
const SQ2PI = Math.sqrt(2 * Math.PI);
// erfc(x), x >= 0: Abramowitz & Stegun 7.1.26, as the march's erf (shaders.js erfA); good to 1e-3 of itself up to 4.5 H, where the
// model's 1 - erfJS is 3 % low
const erfc = (x) => { const t = 1 / (1 + 0.3275911 * x); return ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); };

// The maps' colours (the old page's, in display values): inferno (matplotlib's, at 11 points) for the channel map and moment 0, as
// the square root of the value's share of the top; for moment 1 from a middle grey to blue (toward the eye) and to red (away)
export const INFERNO = [[0.001, 0.000, 0.014], [0.087, 0.045, 0.225], [0.258, 0.039, 0.406], [0.416, 0.090, 0.433], [0.578, 0.148, 0.404],
  [0.736, 0.216, 0.330], [0.865, 0.317, 0.226], [0.955, 0.469, 0.100], [0.988, 0.645, 0.040], [0.964, 0.844, 0.273], [0.988, 0.998, 0.645]];
export const CO_DIV = { mid: [0.60, 0.61, 0.64], near: [0.20, 0.36, 0.92], far: [0.88, 0.16, 0.12] };
export const CO_LOOK = {
  mode: 4,
  tb: 220,          // CO_TB: the channel map's colours reach the top at 220 K (times the automatic range)
  m0: 730,          // CO_M0_JS: moment 0's, K km/s
  vmax: 24,         // the farthest channel, km/s either way (the page's slider spans half of it until a faster one is looked at)
  mask: 0.02,       // CO_MASK: moment 1 left out where moment 0 is under this share of its base
  rmax: 50,         // the sphere marched (times reachK): the ellipsoid of the line's gas lies inside it
  draws: ['gas', 'wind', 'env']   // the show panel's switches that act in this look: the line's components
};

// the superheated grains' temperature in full starlight (the old tSurf)
const tSurf = (r) => M.subCapJS(Math.pow(M.THERMO.KDS5 * state.lum / (r * r), 0.2));

export function bakeCoLook(F, look = CO_LOOK, comp = { gas: true, wind: true, env: true }) {
  const t0 = performance.now();
  const { grid } = F, { NR, NV, r, LAM } = grid, N = NR * NV, S = F.low ? 2 : 1;
  const reach = reachK(), [aR, aZ] = OBS.map((x) => x * reach);
  const body = new Float32Array(4 * N * S), vel = new Float32Array(4 * N * S), mass = new Float32Array(4 * N * S), sheet = new Float32Array(4 * NR);
  // (the accretion layers' weights times their inflow, upper and lower, and their sum: the old uAcc, uAccV and ks, L4230; 2, 2
  // and 4 with the symmetric wind, 0, 4 and 4 with the asymmetry; fA, the asymmetry's share, the old asymF())
  const fA = asymSm(), wA = accW(), kA = accK(), wu = wA[0] * kA[0], wl = wA[1] * kA[1], ks = wu + wl;
  const { MAG, ACC, MF, MFLUX, ENV, THERMO, NONIDEAL } = M, RT = MAG.RT;
  const aA = THERMO.ALPHA, aD = aA * NONIDEAL.DZ * NONIDEAL.DZ, aO = aA * NONIDEAL.OUTER * NONIDEAL.OUTER;
  const envK = Math.exp(envLnRho0) / envRhoDrawn() / RHO_U;   // F.env (g cm^-3, as drawn) to the infall rate's density (the model's units)
  const lnEnvTop = envLnRho0 + Math.log(20) + 6.9;              // the disk's gas under 1e3 x 20 rho0 (r / r_c)^-3/2: the envelope's gas counts
  // What depends on the cylinder's radius alone, in a table over ln R (4096 nodes 0.3 % apart, read linearly): the gaps' ln factor,
  // the outer taper's, the gas's speed over Kepler's by the pressure gradient (rotation, model/disk.js), the
  // accretion layers' strength and heights (z/H) and their sheets (MFLUX, P-B': Sigma_s over the gas's density there, its
  // density applied per node), the gas's inner edge at the magnetosphere, and the radial parts of the model's turbulence by
  // region (coAlphaJS: the thermally ionized share, the dead zone's top and the disk's base in H, the outer disk's turbulence)
  const NQ = 4096, Q0 = Math.log(0.004), Q1 = Math.log(2500), dQ = (Q1 - Q0) / (NQ - 1);
  const tab = {};
  for (const n of ['gl', 'cut', 'pg', 'acc', 'zu', 'zl', 'sheet', 'edge', 'm', 'zk', 'zb', 'ot']) tab[n] = new Float64Array(NQ);
  for (let q = 0; q < NQ; q++) {
    const R = Math.exp(Q0 + q * dQ), H = M.Hof(R), h = H / R;
    tab.gl[q] = gapLnAll(R); tab.cut[q] = M.cutOut(R);
    tab.pg[q] = rotation(R);
    tab.acc[q] = M.accAmpJS(R); tab.zu[q] = M.zAccHJS(R); tab.zl[q] = M.zAccLowJS(R, fA);
    tab.sheet[q] = MF.on ? MFLUX.K * M.mdotAccJS(R) / (39.478418 * Math.max(ks, 1e-3) * h * Math.sqrt(R)) / (2.5066 * ACC.W * H) : 0;
    tab.edge[q] = ss(0.95 * RT, 1.08 * RT, R);
    tab.m[q] = M.mriAmpJS(R); tab.zk[q] = M.zKinkHJS(R); tab.zb[q] = M.zBase(R) / H; tab.ot[q] = ss(NONIDEAL.R_OT[0], NONIDEAL.R_OT[1], R);
  }
  let q0 = 0, qf = 0;
  const at = (a) => a[q0] + (a[q0 + 1] - a[q0]) * qf;
  const perR = (R) => {
    const x = Math.min(Math.max((Math.log(R) - Q0) / dQ, 0), NQ - 1.001);
    q0 = x | 0; qf = x - q0;
    const lnR = Math.log(R), H = M.Hof(R), h = H / R, vk = 29.78 / Math.sqrt(R);
    return { lnR, H, h, vk, cs: h * vk, gl: at(tab.gl), cut: at(tab.cut), pg: at(tab.pg), acc: at(tab.acc), zu: at(tab.zu), zl: at(tab.zl),
      sheet: at(tab.sheet), edge: at(tab.edge), m: at(tab.m), zk: at(tab.zk), zb: at(tab.zb), ot: at(tab.ot) };
  };
  // alpha_t at z/H zh (coAlphaJS's: the inner disk's where the MRI stirs the whole column; elsewhere the dead zone's below its top
  // and the outer disk's above it; none in the accretion layers nor above the disk's base)
  // (zh with its sign, negative below the midplane: the layers' offsets take it so, the rest its size, the old az)
  const alphaOf = (c, zh) => {
    const az = Math.abs(zh), dead = ss(0, 0.5, c.zk) * (1 - ss(c.zk - 0.25, c.zk + 0.25, az));
    const zu = (zh - c.zu) / ACC.W, zl = (zh + c.zl) / ACC.W, acc = c.acc * Math.exp(-0.5 * Math.min(zu * zu, zl * zl));
    const disk = 1 - ss(c.zb - 0.25, c.zb + 0.25, az);
    return disk * (c.m * aA + (1 - c.m) * (dead * aD + (1 - dead) * c.ot * aO) * (1 - acc));
  };
  // A side's nodes, its rows from o on in the tables (F: its fields; low: below the midplane, where the height the accretion layers
  // are reckoned from, zs, is negative; z, zh and the velocities' v_z stay those of the mirrored point above, away from the midplane)
  const nodes = (F, o, low) => {
    for (let j = 0; j < NV; j++) {
      for (let i = 0; i < NR; i++) {
        const k = j * NR + i, k4 = 4 * (o + k), lam = LAM[k], rr = r[i], R = Math.max(rr * Math.cos(lam), 1e-6), z = rr * Math.sin(lam);
        const c = perR(R), zh = z / c.H, zs = low ? -zh : zh;
        // the disk's gas (the model's units), ln of the hydrogen nuclei per cm^2 over the point, and the gas whose CO is shielded and not ice
        const rhoD = zh < 40 ? Math.exp(-c.lnR - c.cut + c.gl - 0.5 * zh * zh) / (SQ2PI * c.H) * c.edge : 0;
        const lnN = CO_N1 - c.lnR - c.cut + c.gl + Math.log(c.edge * erfc(zh * Math.SQRT1_2));
        const rD = comp.gas && rhoD > 0 ? rhoD * ss(CO_COL[0], CO_COL[1], lnN) * ss(CO_ICE[0], CO_ICE[1], F.temp[k]) : 0;
        // the wind's
        const rhoW = F.wind[k] / RHO_U;
        const rW = comp.wind && rhoW > 0 ? CO_WIND * rhoW * ss(CO_SH[1], CO_SH[0], Math.log(rhoW)) : 0;
        // the envelope's, beyond 3 au where the disk's gas is thin enough
        let rE = 0;
        if (comp.env && rr > 3 && F.env[k] > 0 && Math.log(Math.max(rhoD, 1e-30)) < lnEnvTop - 1.5 * Math.log(rr / ENV.RC)) rE = F.env[k] * envK;
        // the disk's velocity: Keplerian at the height, the pressure gradient; the accretion layers' inflow (the planets' waves: the march).
        // The two layers together flow in at the gas's own sound speed at the most, sqrt(CO_CS2 T). They have the rate that the mass budget
        // sets to carry through what gas there is, and where that is little it would take them past it: in a deep gap (2.5 times it at the
        // default planet's orbit, 22 times at that of three Jupiters at 15 au), and in the layer of the one-sided wind, which lies high on the
        // lower side, inside some 6 au (3.4 times at 1 au). Where this holds them the layers do not carry that rate, but 0.60, 0.09 and 0.59 of
        // it at those three places, and the model does not say what else does. (Until 2026-12-30 each layer was held at K times the drawn
        // thickness's h v_K: together they reached 2.5, 6.3 and 3.4 times the sound speed there)
        const vP = c.vk * Math.pow(1 + zh * zh * c.h * c.h, -0.75) * c.pg;
        let vR = 0;
        if (c.acc > 0) {
          const zu = (zs - c.zu) / ACC.W, zl = (zs + c.zl) / ACC.W, eu = Math.exp(-0.5 * zu * zu), el = Math.exp(-0.5 * zl * zl);
          const sh = MF.on ? c.sheet / Math.max(rhoD, 1e-30) : 1;
          vR = -Math.min(c.acc * c.cs * (wu * (sh * eu) + wl * (sh * el)), Math.sqrt(CO_CS2 * F.temp[k]));
        }
        let v = [vR, vP, 0], T = F.temp[k], sD = 1;
        // One fluid at each place, by assumption: streams that meet share their momentum, and the line's gas goes, and is as warm, as all the gas
        // there in the mean by mass, that of each component shown. What its CO does is no matter here, but for the opacity: the disk's gas
        // counts whole where its CO is ice or broken up too, and the wind's whole, not the share of it that bears CO. Neither a shock between
        // the streams nor the heat of one is in it. So a trace stays one: the envelope's is 5e-5 of the gas at the midplane at 200 au in a disk of
        // 300, and gives the frozen midplane there 1e-4 km/s of its fall and 3e-3 K of its warmth. (Until 2026-12-30 the disk's gas without
        // CO by the ultraviolet was left out: with 11 times as much of it as of the envelope's, the line fell in freely, at 9 km/s)
        const mD = comp.gas ? rhoD : 0, mW = comp.wind ? rhoW : 0;
        if (mW + rE > 0) {
          let vE = [0, 0, 0];
          if (rE > 0) {
            const mu = z / rr, sn = Math.max(R / rr, 1e-3), m0 = M.envMu0JS(rr, mu), vkE = 29.78 / Math.sqrt(rr), y = M.envYJS(rr, m0);   // (y: mu / m0, with its limit on the plane)
            const vr = -vkE * Math.sqrt(1 + y), vt = vkE * (m0 - mu) * Math.sqrt(1 + y) / sn, vp = vkE * Math.sqrt(1 - m0 * m0) / sn * Math.sqrt(1 - y);
            vE = [vr * sn + vt * mu, vp, vr * mu - vt * sn];
          }
          const vW = [F.wvR[k], F.wvP[k], F.wvZ[k]], m = mD + mW + rE;
          v = v.map((x, n) => (mD * x + mW * vW[n] + rE * vE[n]) / m);
          T = (mD * T + (mW + rE) * tSurf(rr)) / m;
          sD = mD / m;
        }
        // the line's width, and the line-centre opacity of the CO (faded over the ellipsoid; none inside 0.9 MAG_RT of the axis)
        const w = Math.sqrt((CO_TH2 + CO_CS2 * alphaOf(c, zs)) * Math.max(T, 5));
        const fE = R > 0.9 * RT ? 1 - ss(0.75, 0.98, Math.hypot(R / aR, z / aZ)) : 0;
        const rS = rD + rW + rE, kL = K_CO * fE * CO_WREF / w * rS;
        body[k4] = kL > 1e-35 ? Math.log(kL) : -80;
        body[k4 + 1] = T;
        body[k4 + 2] = rS > 0 ? rD / rS : 1;
        body[k4 + 3] = rS > 0 ? rE / rS : 0;
        vel[k4] = v[0]; vel[k4 + 1] = v[1]; vel[k4 + 2] = v[2]; vel[k4 + 3] = w;
        // (the disk's share of the gas by mass, by which the planets' waves count in the one velocity: the march's coGas. The CO's share, body's
        // third, is the opacity's: by it a wave did not move gas whose CO is ice or broken up, mixed as it is with gas that has some)
        mass[k4] = sD;
      }
    }
  };
  nodes(F, 0, false);
  if (F.low) nodes(F.low, N, true);
  // the pebbles' vertical optical depth at each radius, both halves (the trapezoid over the rows: their layer, 0.1 H thick, spans
  // some ten rows)
  for (let i = 0; i < NR; i++) {
    let tau = 0;
    for (let j = 1; j < NV; j++) {
      const a = (j - 1) * NR + i, b = j * NR + i;
      tau += 0.5 * (F.peb[a] + F.peb[b]) * r[i] * (LAM[b] - LAM[a]);
    }
    sheet[4 * i] = 2 * K_MM / SIG1 * AU * tau;
  }
  return {
    tables: { body: { data: body, norm: [0, 0, 0, 0], w: NR, h: NV * S }, vel: { data: vel, norm: [0, 0, 0, 0], w: NR, h: NV * S },
      skin: { data: sheet, norm: [0, 0, 0, 0], w: NR, h: 1 },
      flow: { data: mass, norm: [0, 0, 0, 0], w: NR, h: NV * S } },
    uniforms: { mode: 4, lit: [0, 0, 0], g: 0, envCol: [0, 0, 0], windCol: [0, 0, 0], jetCol: [1, 0.22, 0.28], ext: [1, 1, 1], occK: 0,
      star: 0, jet: 0, sky: 0, haze: 0, finish: 0, rmax: look.rmax * reach, reach },
    comp,
    ...(S === 2 ? { sides: 2 } : {}),
    ms: Math.round(performance.now() - t0)
  };
}
