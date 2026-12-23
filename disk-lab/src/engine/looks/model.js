// The model look: the disk lit by its star, as the first Disk Lab drew it (notes/look-model.md), in tables.
//
// Three tables, each four numbers per node (per au of path), integrated by tables.js:
//
//   body  rgb: the gas's own faint light and the pebbles';  a: the extinction at the SOFT opacity (the gas, the pebbles, the wind)
//   skin  r:   starlight scattered once where it is absorbed (the irradiated skin; the phase function is the march's)
//         g:   the same light scattered again, deeper (isotropic);  b: the envelope's own glow (its colour and fade the march's)
//         a:   the extinction at the TRUE visible opacity
//   flow  r: the wind's scattered light;  g: the envelope's;  (both before their phase function, colour and the march's factors)
//         b: the envelope's extinction at the soft opacity (faded with it by the march)
//
// With `apart`, the parts kept apart, for the march's variant that draws them seen through or in colours of the visitor's choice
// (shaders.js SEE; the first Disk Lab's rounds 13a and 20n, its uMat and uOpac): body r the gas's glow (its colour the march's), g
// and b the pebbles' light by their rock's share and their ice's (pebbleEnds their colours, pebK the levels they are held at), a
// the pebbles' opacity alone; skin a the gas's true opacity alone (its soft one is softK of it); flow a the wind's soft opacity.
// Twelve numbers a node as before.
//
// The two opacities are the first Disk Lab's: the picture's body is drawn 462 times more transparent than the gas really is, so
// that the disk reads as a translucent solid, while the scattered light is dimmed at the true opacity, so that the far side's lit
// surface does not shine through the disk and the disk is a black lane edge-on (its section 2.5). All in the old engine's units:
// an opacity K per unit of the model's density (Sigma(1 au) = 1 over an au) gives K rho per au; here K / 1700 cm^2 g^-1 times
// rho in g cm^-3 and the au in cm.
//
// The skin: the starlight's own optical depth (the model's, fields.js) puts the absorbed light where it lands, with the display's
// compression of the flux with radius (R^-0.5 instead of R^-2; steeper beyond 6 au) kept from the old engine. The wind and the
// envelope: the old march's expressions (G_WIND, ENV_M), the parts that do not depend on the ray.
//
// With the one-sided wind (fields.js: F.low) the tables hold both sides of the midplane (tables.js; sides: 2): the lower side's
// from its own wind and envelope (the wind's opacity and light, the envelope's glow, light and opacity), the gas, the pebbles and
// the skin the same on both.

import { makeTable, lin } from '../tables.js';
import { pebbleColour, pebbleEnds, pebColumn, pebInner, surfaceIceRadius } from '../fields.js';
import { M, snowLine, state } from '../../model/disk.js';
import { COL_DEF } from '../../palette.js';

const betaIrr = (R) => M.betaIrrJS(R);

const AU = 1.496e13;
const ss = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };

const SIG1 = 1700;
export const MODEL_LOOK = {
  kSoft: 0.8 / SIG1,    // cm^2 g^-1: the body's opacity as drawn (K_G = 0.8 in the old engine's units)
  kTrue: 369.6 / SIG1,  // cm^2 g^-1: the visible opacity of the gas (K_OCC = e^LNTAU1 sqrt(2 pi) H0 = 369.6)
  glow: 0.16,       // the body's own light per unit soft extinction
  dark: [0.6, 0.4, 0.04],   // the glow lost where the direct light (0.6) and the diffuse light (0.4, at 0.04 of the opacity) are gone
  star: 5,          // make the unresolved star visible against the brighter dust (renderer.js starOn)
  skin: 6.0,        // the skin's brightness per unit grazing angle beta
  diffuse: 0.25,    // the diffuse light's share of the skin's
  scatter: [0.68, 1.32], // relative brightness of warm and icy grains in the illustration
  msC: 0.04,        // ... and its opacity's share
  outerQ: 0.48,     // beyond 6 au (fully from 12 au) the skin's brightness goes as beta^outerP R^-(0.5 + outerQ), normalised at 6 au,
  outerP: 0.6,      // where beta is the share of the star's light the column takes (the old engine's LIT_P and its round 18c knee)
  kPeb: 1200 / SIG1,    // cm^2 g^-1 of pebbles (K_D: opaque out to the edge of the disk)
  pebOuter: 32,     // boost the light of existing concentrations of pebbles as the starlight falls off
  wind: 570,        // G_WIND: the wind's light per unit of its soft extinction and of the starlight reaching it
  windSpread: 0.75, // extra light away from the axis, weighted by sin² of the polar angle
  windSoft: 1.5,    // ... falling with distance as 1 / (1 + (r / 15 au)^windSoft) (WIND_SOFT)
  env: [64, 8, 1.45, 110],      // ENV_M: the envelope's lit light, its dimming by its own column (8 / r_c per au of it, r_c the
                                // disk's radius: model/disk.js), its own glow, its fall (au)
  envGain: 0.7,                 // the envelope's overall brightness. (0.5, half the first, was the owner's choice; the finish's darker dark
                                // tones, shaders.js TONED, took the cavity's walls below it, and 0.7 shows them as bright as they were)
  ext: [0.90, 0.97, 1.08],      // EXT: the small grains' extinction by colour (the march's)
  colors: { gas: COL_DEF.disk, wind: COL_DEF.wind, env: COL_DEF.env, jet: COL_DEF.jet },
  lit: [1.0, 0.935, 0.86],      // the scattered light's colour (the gas's, half way to the 4300 K star's)
  g: 0.48                        // Henyey-Greenstein asymmetry of the skin's scattering
};

// What the smooth disk's column at each radius (constant r, over its latitude) takes of the starlight, kappa rho e^-tau at the true
// opacity, and of the diffuse light, msC as strongly: the skin's light, laid where the gas takes it, is normalised by these (here
// and in the observed looks, looks/continuum.js)
export function skinColumns(F, kTrue, msC) {
  const { NR, NV, r, LAM } = F.grid;
  const bt = new Float64Array(NR), bd = new Float64Array(NR);
  for (let i = 0; i < NR; i++) {
    let st = 0, sd = 0;
    for (let j = 0; j < NV - 1; j++) {
      const a = j * NR + i, b = a + NR, dz = r[i] * (LAM[b] - LAM[a]) * kTrue * AU;
      st += 0.5 * dz * (F.rhoS[a] * Math.exp(-F.tauS[a]) + F.rhoS[b] * Math.exp(-F.tauS[b]));
      sd += 0.5 * dz * msC * (F.rhoS[a] * Math.exp(-msC * F.tauS[a]) + F.rhoS[b] * Math.exp(-msC * F.tauS[b]));
    }
    bt[i] = st; bd[i] = sd;
  }
  return { bt, bd };
}

export function bakeModelLook(F, look = MODEL_LOOK, comp = null, apart = false) {
  const { grid } = F, { NR, NV, r, LAM } = grid, N = NR * NV;
  const cGas = lin(look.colors.gas);
  const body = new Float32Array(4 * N), skin = new Float32Array(4 * N), flow = new Float32Array(4 * N);
  const [d1, d2, dc] = look.dark;
  // The skin's light, as the old engine's star table lays it: at each radius the starlight on the skin per unit area, Es(R)
  // (round 8's R^-1/2 eased fall inside 6 au and a separate outer slope for the illustration, reached by
  // 12 au; beta the irradiated surface's grazing angle, betaIrrJS), spread over the column where the gas takes the light,
  // kappa rho e^-tau, normalised so that the smooth disk's column takes Es exactly (skinColumns). With a gap the traced depth puts
  // the light where it lands (the gap in the rim's shadow, the far wall lit) and the column takes more or less than Es: the old
  // gapLit. The diffuse light likewise, MS_A of it, absorbed MS_C as strongly (the old table's a).
  const { bt, bd } = skinColumns(F, look.kTrue, look.msC);
  const bn = betaIrr(6);
  const Es = (R) => {
    const beta = betaIrr(R), sR = ss(0.08 * 0.85, 0.08 * 1.5, R);
    let lnEs = Math.log(look.skin * beta * Math.max(sR, 1e-30)) - 0.5 * Math.log(Math.max(R, 0.1));
    if (R > 6) lnEs += ss(Math.log(6), Math.log(12), Math.log(R)) * ((look.outerP - 1) * Math.log(beta * sR / bn) - look.outerQ * Math.log(R / 6));
    return Math.exp(lnEs);
  };
  const esCol = new Float64Array(NR), pebGain = new Float64Array(NR), pebIn = new Float64Array(NR), [warm, icy] = look.scatter;
  for (let i = 0; i < NR; i++) {
    esCol[i] = Es(r[i]);
    // Compress the radial contrast out to the skin's outer slope. Only the model's pebble light
    // changes here. Fields still determines the location of any pile-up, including when a planet moves.
    pebGain[i] = 1 + (look.pebOuter - 1) * ss(0, 12, r[i]);
    pebIn[i] = pebInner(r[i], look.kPeb * pebColumn(r[i], F.peb[i]));
  }
  const [eLit0, eDimC, eSelf0, eFall] = look.env, eK = look.envGain ?? 1, eLit = eLit0 * eK, eSelf = eSelf0 * eK, eDim = eDimC / M.ENV.RC;
  // (apart: the pebbles' two lights are held at the levels of their own colours' ends, pebK, which the march takes back out of the
  // colours it draws them in. Held per unit colour they were some 300 times the plain table's, and the three channels share one law
  // (tables.js): the gas's glow beside them fell to the half floats' last steps inside 1 au, 2 of them for a column at 0.1 au
  // where the plain table has 400)
  const pebEnd = pebbleEnds(), pebK = [Math.max(...pebEnd.rock), Math.max(...pebEnd.ice)];
  // (a side's nodes into its three arrays: the grid's, or with the one-sided wind the upper side's and then the lower side's)
  const nodes = (F, body, skin, flow) => {
    for (let j = 0; j < NV; j++) {
      for (let i = 0; i < NR; i++) {
        const k = j * NR + i, k4 = 4 * k, lam = LAM[k], R = Math.max(r[i] * Math.cos(lam), 1e-6), z = r[i] * Math.sin(lam);
        const rho = F.rho[k], tau = F.tauR[k], lit = Math.exp(-tau), litW = Math.exp(-F.tau[k]);
        // body: the glow, darkened where the starlight does not reach; the pebbles' light (per unit of their opacity, in their colour)
        const kS = look.kSoft * rho * AU;
        const glow = look.glow * kS * (1 - d1 * (1 - lit) - d2 * (1 - Math.exp(-dc * tau)));
        const kP = look.kPeb * F.peb[k] * pebIn[i] * AU, pl = kP * F.pebS[k] * pebGain[i], pc = pebbleColour(F.pebC[k]);
        const kW = look.kSoft * F.wind[k] * AU;
        for (let c = 0; c < 3; c++) body[k4 + c] = glow * cGas[c] + pl * pc[c];
        body[k4 + 3] = kS + kP + kW;
        if (apart) { body[k4] = glow; body[k4 + 1] = pl * (1 - F.pebC[k]) * pebK[0]; body[k4 + 2] = pl * F.pebC[k] * pebK[1]; body[k4 + 3] = kP; }
        // Weight the skin by the grains' local temperature. The illuminated surface can be warm above icy
        // pebbles. These display weights leave the physical optical depths and all observed looks alone.
        const ice = 1 - ss(M.MODEL.TICE - 12, M.MODEL.TICE + 12, F.temp[k]);
        const light = esCol[i] * (warm + (icy - warm) * ice);
        const kT = look.kTrue * rho * AU;
        skin[k4] = bt[i] > 0 ? light * kT * lit / bt[i] : 0;
        skin[k4 + 1] = bd[i] > 0 ? look.diffuse * light * look.msC * kT * Math.exp(-look.msC * tau) / bd[i] : 0;
        const kE = look.kSoft * F.env[k] * AU;
        skin[k4 + 2] = eSelf * kE;
        skin[k4 + 3] = apart ? kT : kT + kP;
        // flow: the wind (G_WIND K_G rho, its softened fall with distance, the starlight reaching it, its slower fall with height)
        const wind = look.wind * (1 + look.windSpread * (R / r[i]) ** 2);
        flow[k4] = kW > 0 ? wind * kW / (1 + Math.pow(r[i] / 15, look.windSoft)) * litW * F.windRise[k] : 0;
        // the envelope's lit part: outside the disk's shadow cone, dimmed by its own column toward the star, falling with distance
        flow[k4 + 1] = kE > 0 ? eLit * ss(0.13, 0.2, Math.abs(z) / R) * Math.exp(-eDim * F.envN[k]) / (1 + (r[i] / eFall) * (r[i] / eFall)) * kE : 0;
        flow[k4 + 2] = kE;
        if (apart) flow[k4 + 3] = kW;
      }
    }
  };
  nodes(F, body, skin, flow);
  const low = F.low ? [0, 1, 2].map(() => new Float32Array(4 * N)) : null;
  if (low) nodes(F.low, ...low);
  return {
    tables: { body: makeTable(grid, body, low && low[0]), skin: makeTable(grid, skin, low && low[1]), flow: makeTable(grid, flow, low && low[2]) },
    // Warm-to-cool illustration between the model's two ice radii, in ln au.
    // Only the scatter weight above uses the local temperature. The tint is
    // a broad cue for distance, never a contour of the ice surface.
    uniforms: { lit: look.lit, g: look.g, star: look.star, tint: [Math.log(snowLine()), Math.log(surfaceIceRadius(state.lum))],
      envCol: lin(look.colors.env), windCol: lin(look.colors.wind), jetCol: lin(look.colors.jet), ext: look.ext,
      occK: look.kTrue / look.kSoft - 1,
      // (apart: the gas's soft opacity over its true one, and the colours the march puts back: the gas's, the pebbles' two ends,
      // and the levels their lights are held at)
      ...(apart ? { softK: look.kSoft / look.kTrue, gasCol: cGas, peb: pebEnd, pebK } : {}) },
    apart,
    ...(low ? { sides: 2 } : {})
  };
}

const gridAt = (g, T, lnr, lam) => {
  const x = (lnr - g.L0) / (g.L1 - g.L0) * (g.NR - 1), i = Math.min(Math.max(Math.floor(x), 0), g.NR - 2), fx = x - i;
  const y = g.v(lnr, lam) * (g.NV - 1), j = Math.min(Math.floor(y), g.NV - 2), fy = y - j;
  const NR = g.NR, k = j * NR + i;
  return (T[k] * (1 - fx) + T[k + 1] * fx) * (1 - fy) + (T[k + NR] * (1 - fx) + T[k + NR + 1] * fx) * fy;
};

// The opening's newborn-star pass (opening/shaders.js PROTO_FS): the live model's envelope and wind on a 128 x 128 table over
// (ln r, signed sqrt|mu|), r from 1.5 to 560 au, in 1000x per-au units so half floats hold every level cleanly.
export function bakeProtoEnv(F, look = MODEL_LOOK) {
  const g = F.grid, W = 128, H = 128, L0 = Math.log(1.5), LS = Math.log(560 / 1.5), data = new Float32Array(W * H * 4);
  const eLit = look.env[0] * (look.envGain ?? 1), eFall = look.env[3], eDim = look.env[1] / M.ENV.RC;
  const kSoft = look.kSoft * AU, wSoft = look.windSoft;
  for (let j = 0; j < H; j++) {
    const s = (j / (H - 1)) * 2 - 1, mu = s * Math.abs(s), amu = Math.abs(mu), lam = Math.asin(Math.min(amu, 1));
    const S = mu < 0 && F.low ? F.low : F;
    const wGain = look.wind * (1 + look.windSpread * (1 - mu * mu));
    const zr = amu / Math.sqrt(Math.max(1 - amu * amu, 1e-6)), cone = ss(0.13, 0.2, zr);
    for (let i = 0; i < W; i++) {
      const lnr = L0 + (i / (W - 1)) * LS, r = Math.exp(lnr), k4 = (j * W + i) * 4;
      const env = gridAt(g, S.env, lnr, lam), envN = gridAt(g, S.envN, lnr, lam);
      const wind = gridAt(g, S.wind, lnr, lam), rise = gridAt(g, S.windRise, lnr, lam), tau = gridAt(g, S.tau, lnr, lam);
      const kE = kSoft * env, kW = kSoft * wind;
      const cEnv = kE > 0 ? eLit * cone * Math.exp(-eDim * envN) / (1 + (r / eFall) * (r / eFall)) * kE : 0;
      const cWind = kW > 0 ? wGain * kW / (1 + Math.pow(r / 15, wSoft)) * Math.exp(-tau) * rise : 0;
      data[k4] = Math.min(60000, Math.max(0, 1000 * cEnv));
      data[k4 + 1] = Math.min(60000, Math.max(0, 1000 * kE));
      data[k4 + 2] = Math.min(60000, Math.max(0, 1000 * cWind));
      data[k4 + 3] = Math.min(60000, Math.max(0, 1000 * kW));
    }
  }
  return { data, w: W, h: H };
}
