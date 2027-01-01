// The continuum looks: visible light (scattered starlight; the first Disk Lab's look 1) and the mid-infrared (the warm surface's own
// light; its look 2), as the old engine drew them (disk3d.js: sampleDisk's skin L2899-2925 and the gas's extinction L3006-3012, the
// wind L3040-3100, envLight L2427-2450, the pebbles' sheet L3323-3336, the cylinder OBS_CT L843-854), in tables.
//
// What is seen is the small grains at the irradiated surface: in visible light the starlight they scatter (and the light scattered
// again, deeper: MS_A of it, absorbed MS_C as strongly), in the mid-infrared their own light at the temperature of the superheated
// grains in full starlight (tSurf). Both are laid where the gas takes the starlight, as the model look lays its skin (looks/model.js,
// skinColumns), but with the old observed looks' starlight on the skin, Eabs (the true R^-2 inside 1 au, easing to R^-1.1 and to
// R^-0.2 beyond 6 au: fields.js eabs) at the node's R, instead of the model look's Es. The gas absorbs at its small grains' own
// opacity: in visible light K_OCC (the old OPT_K K_G), in the mid-infrared 17 times less (MIR_K: MIR_V, tau_V / tau_9.7 of the
// interstellar grains); its extinction and the skin fade out over the last 20 % toward the walls of the old cylinder, 64 au by 40 au
// (OBS_CT, fitted to the lit tail; with another disk's radius in proportion to it, obsCt). The pebbles at the midplane absorb (K_D,
// opaque), as the old sheet in these looks; neither the gas nor the pebbles shine.
//
// In visible light the wind and the envelope scatter starlight as the old observed looks drew them: the wind at G_WIND_OBS, faded
// toward the top and side of their own cylinder (40 by 30 au), falling as 1 / (1 + r^2 / 225), in WIND_COL; the envelope at G_ENV
// outside the disk's shadow cone, dimmed by its whole column toward the star (ENV_KSTAR; the model look dims it by the column of
// its own share of the place), falling as 1 / (1 + r^2 / 3164), in ENV_COL; both absorbing at the visible opacity (OPT_W: the same
// per mass as the disk's). In the mid-infrared neither is drawn (the old windOn and envOn). The rest as the old: the star's glow
// (LOOK_STAR 1 and 0.4), the jet (JET.LOOK 0.3, in its red; none), the stars behind.
//
// The exposure is each look's own by the eye's distance (expo; engine.js gain). The old engine's fixed gain, reached between 8 and 60 au
// from the star and let go again from 120 au (LOOK_GAIN 4 and 32), left the disk 10 to 100 times too bright from 0.2 to 3 au, all of it
// white, and nearly black from afar. The table is set from the exposures at which the picture is well filled at its distance with its
// bright parts not yet white, measured at elevations of 14 to 45 degrees with the default star; around the whole disk (54 to 100 au) it
// is the old gain. With it goes 0.6 of the finish, where the old engine kept a plain stretch: the waves and the gaps read better.
// In visible light a disk larger than the default one is exposed as the default one at the same share of its radius (reach; engine.js
// gain): its skin's light at 0.3 to 1 of its radius is 0.5 to 1.3 times the default disk's there (the old Eabs falls slowly beyond 6 au).
// The mid-infrared's light is where the default disk's is, whatever the radius, and keeps the table as it is.
//
// The tables (the march's, shaders.js). Visible light, body a: the extinction (the gas, the wind, the pebbles); skin r, g: the
// single and the diffuse scattered light (the phase function and SCAT_COL the march's), a: the same extinction (what dims the star,
// the jet and the planet); flow r: the wind's light, g: the envelope's (their phase function the march's), b: the envelope's
// extinction. The mid-infrared, body rgb: the skin's light in its colour, a: the extinction; the other tables empty (the march
// reads none in this look).
//
// With `apart`, the extinction's parts kept apart for the march's variant that draws them seen through (shaders.js SEE; the first
// Disk Lab's round 20n, its uOpac): body a the pebbles', skin a the gas's (in the mid-infrared too, its table then made for it),
// flow a the wind's; and kParts, each one's opacity at the nodes for the star seen through them (the renderer's sceneFor).
//
// With the one-sided wind (fields.js: F.low), in visible light, which draws the wind and the envelope, the tables hold both sides of
// the midplane (tables.js; sides: 2) and kStar and kParts the lower side's nodes after the upper side's. The mid-infrared draws
// neither: its tables are the same with it.

import { makeTable } from '../tables.js';
import { skinColumns } from './model.js';
import { eabs } from '../fields.js';
import { M, state, R_OUT_SPEC, reachK } from '../../model/disk.js';

const AU = 1.496e13, SIG1 = 1700;
const ss = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
const K_OCC = 369.6, K_G = 0.8, K_D = 1200, MIR_V = 17;
const G_SKIN = 0.04, MS_A = 0.5, MS_C = 0.04;
const OBS_CT = [64, 40], OBS_FADE = 0.8;   // the continuum's cylinder: its radius and half height (au), its fade's start
const OBS_W = [40, 30];                    // the wind's in the observed looks (RB_OBS, ZB_OBS)
const EXT = [0.90, 0.97, 1.08];

export const OPTICAL_LOOK = {
  mode: 1,
  kGas: K_OCC / SIG1,        // cm^2 g^-1: the visible opacity of the gas's small grains (OPT_K K_G), the wind's and the envelope's (OPT_W)
  kSoft: K_G / SIG1,         // the opacity the wind's and the envelope's light goes with (the old G_WIND_OBS K_G rho, G_ENV K_G rho)
  kPeb: K_D / SIG1,
  skin: G_SKIN,              // the scattered light per unit of Eabs (G_SKIN G_OPT, G_OPT 1)
  lit: [1.0, 0.94, 0.86],    // SCAT_COL (the old uLstar, the star's luminosity over its default, is in the tables: bakeContinuumLook)
  g: 0.55,                   // G_OPT_HG
  wind: 200,                 // G_WIND_OBS
  windCol: [0.30, 0.56, 1.0],
  env: 70, envK: 3.99, envCol: [0.55, 0.66, 0.95],   // G_ENV, ENV_KSTAR (envK / r_c, r_c the disk's radius: model/disk.js), ENV_COL
  jetCol: [1.0, 0.22, 0.28],
  star: 1, jet: 0.3,
  expo: [[0.1, 0.06], [0.2, 0.037], [0.35, 0.034], [0.7, 0.04], [1.4, 0.105], [2.8, 0.31], [6, 0.9], [10, 1.05], [16, 1.2], [30, 1.8], [54, 3.8],
    [100, 4.5], [160, 7], [340, 18], [700, 35], [1200, 60]],
  finish: 0.6,
  draws: ['skin', 'wind', 'jet', 'env', 'stars']   // what of the show panel it draws (the gas's own light and the field lines not)
};
export const MIR_LOOK = {
  mode: 2,
  kGas: K_OCC / MIR_V / SIG1,   // MIR_K K_G
  kPeb: K_D / SIG1,
  skin: G_SKIN * 2.5,           // G_SKIN G_MIR
  star: 0.4, jet: 0,
  expo: [[0.1, 0.01], [0.2, 0.0075], [0.35, 0.005], [0.7, 0.0047], [1.2, 0.0098], [1.8, 0.021], [2.8, 0.04], [5, 0.1], [9, 0.36], [16, 1], [30, 3.8],
    [54, 28], [160, 32], [340, 46], [700, 70], [1200, 100]],
  finish: 0.6,
  draws: ['skin', 'stars']
};

// the superheated grains' temperature in full starlight (the old tSurf), and the mid-infrared's light at it: B_nu at 10 microns
// relative to 300 K, softly capped (mirPlanck), in a colour from deep red to gold between 150 and 700 K (mirColor; the old engine's
// hottest was a pale yellow, which at the middle tones of this exposure goes khaki)
const tSurf = (R) => M.subCapJS(Math.pow(M.THERMO.KDS5 * state.lum / (R * R), 0.2));
const mirPlanck = (T) => { const b = (Math.exp(1439 / 300) - 1) / (Math.exp(1439 / Math.max(T, 20)) - 1); return b / (1 + b / 6); };
const mirColor = (T) => { const u = ss(150, 700, T); return [0.85 + 0.15 * u, 0.16 + 0.48 * u, 0.06 + 0.20 * u]; };
// the cylinder for the disk's radius: the lit tail it was fitted to is the taper's, whose shape goes with R_c = R_OUT (model/disk.js),
// so in proportion to R_OUT over the old engine's 30 au, not under the least the old page allowed (its ?obscyl=, OBS_CT_DEF: 30 by 20
// au); at 30 au the old's. (Until 2026-12-30 not over the old page's most either, the wind's cylinder of 136 by 102 au, which cut off
// the outer part of a disk of more than 64 au)
const obsCt = () => OBS_CT.map((x, i) => Math.max(x * M.MODEL.R_OUT / R_OUT_SPEC.def, M.OBS_CT_DEF.MIN[i]));
const fade = (R, z, ct) => (1 - ss(OBS_FADE * ct[0], ct[0], R)) * (1 - ss(OBS_FADE * ct[1], ct[1], Math.abs(z)));
const empty = () => ({ data: new Float32Array(4), norm: [0, 0, 0, 0], w: 1, h: 1 });

export function bakeContinuumLook(F, look, comp = null, apart = false) {
  const { grid } = F, { NR, NV, r, LAM } = grid, N = NR * NV, vis = look.mode === 1;
  const two = vis && !!F.low, S = two ? 2 : 1;   // (both sides: see the top)
  const body = new Float32Array(4 * N), skin = vis || apart ? new Float32Array(4 * N) : null, flow = vis ? new Float32Array(4 * N) : null;
  const kStar = new Float32Array(S * N);
  const kParts = apart ? [new Float32Array(S * N), new Float32Array(S * N), vis ? new Float32Array(S * N) : null] : null;   // (the gas's, the pebbles', the wind's)
  // (round 15b, the owner: "changing L* should change every observed look": in visible light the scattered starlight as bright as
  // the star, the old uLstar, lumBase; in the mid-infrared through the grains' temperature, tSurf, as the old uLum)
  const Ls = vis ? M.lumBase : 1;
  // (the skin is laid where the gas takes the starlight, at the visible opacity in both looks: the light is the star's)
  const kV = OPTICAL_LOOK.kGas, { bt, bd } = skinColumns(F, kV, MS_C), ct = obsCt();
  // (a side's nodes into its arrays, its opacities at the nodes from o on: the grid's, or the upper side's and then the lower side's)
  const nodes = (F, body, skin, flow, o) => {
    for (let j = 0; j < NV; j++) {
      for (let i = 0; i < NR; i++) {
        const k = j * NR + i, k4 = 4 * k, lam = LAM[k], R = Math.max(r[i] * Math.cos(lam), 1e-6), z = r[i] * Math.sin(lam), rr = r[i];
        const rho = F.rho[k], fo = fade(R, z, ct), E = look.skin * eabs(R) * fo * Ls;
        const kT = kV * rho * AU, single = bt[i] > 0 ? E * kT * Math.exp(-F.tauR[k]) / bt[i] : 0;
        const ext = look.kGas * rho * AU * fo + (vis ? look.kGas * F.wind[k] * AU : 0) + look.kPeb * F.peb[k] * AU;
        body[k4 + 3] = ext;
        kStar[o + k] = ext;
        if (apart) {
          const kG = look.kGas * rho * AU * fo, kP = look.kPeb * F.peb[k] * AU, kW = vis ? look.kGas * F.wind[k] * AU : 0;
          body[k4 + 3] = kP; skin[k4 + 3] = kG;
          kParts[0][o + k] = kG; kParts[1][o + k] = kP;
          if (vis) { flow[k4 + 3] = kW; kParts[2][o + k] = kW; }
        }
        if (vis) {
          skin[k4] = single;
          skin[k4 + 1] = bd[i] > 0 ? MS_A * E * MS_C * kT * Math.exp(-MS_C * F.tauR[k]) / bd[i] : 0;
          if (!apart) skin[k4 + 3] = ext;
          // the wind: G_WIND_OBS K_G rho, faded toward the top and side of the observed looks' cylinder, falling with the distance,
          // by the starlight reaching it (the march: its phase function, colour, and the old gWindNear)
          const kW = look.kSoft * F.wind[k] * AU;
          flow[k4] = kW > 0 ? look.wind * Ls * kW * Math.exp(-9 * ss(0.55 * OBS_W[1], OBS_W[1], Math.abs(z)) - 9 * ss(0.55 * OBS_W[0], OBS_W[0], R))
            / (1 + rr * rr / 225) * Math.exp(-F.tau[k]) : 0;
          // the envelope: G_ENV K_G rho outside the disk's shadow cone, dimmed by its whole column toward the star, falling with the
          // distance (the march: its phase function, colour and its share with the eye's distance, uEnv)
          const kE = look.kSoft * F.env[k] * AU;
          flow[k4 + 1] = kE > 0 ? look.env * Ls * kE * ss(0.13, 0.2, Math.abs(z) / R) * Math.exp(-look.envK / M.ENV.RC * F.envN0[k]) / (1 + rr * rr / 3164) : 0;
          flow[k4 + 2] = look.kGas * F.env[k] * AU;
        } else if (single > 0) {
          const T = tSurf(R), b = mirPlanck(T), c = mirColor(T);
          for (let n = 0; n < 3; n++) body[k4 + n] = single * b * c[n];
        }
      }
    }
  };
  nodes(F, body, skin, flow, 0);
  const low = two ? [0, 1, 2].map(() => new Float32Array(4 * N)) : null;
  if (low) nodes(F.low, ...low, N);
  const uniforms = vis
    ? { mode: 1, lit: look.lit, g: look.g, envCol: look.envCol, windCol: look.windCol, jetCol: look.jetCol, ext: EXT, occK: 0,
      star: look.star, expo: look.expo, reach: reachK(), jet: look.jet, haze: 0, finish: look.finish }
    : { mode: 2, lit: [0, 0, 0], g: 0, envCol: [0, 0, 0], windCol: [0, 0, 0], jetCol: [1, 0.22, 0.28], ext: EXT, occK: 0,
      star: look.star, expo: look.expo, jet: look.jet, haze: 0, finish: look.finish };
  return {
    tables: { body: makeTable(grid, body, low && low[0]), skin: skin ? makeTable(grid, skin, low && low[1]) : empty(), flow: vis ? makeTable(grid, flow, low && low[2]) : empty() },
    uniforms,
    kStar,   // the extinction per au at the nodes: what hides the star's glow (the renderer's sceneFor)
    ...(apart ? { kParts, apart } : {}),
    ...(low ? { sides: 2 } : {})
  };
}
