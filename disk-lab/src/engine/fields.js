// The model sampled on the meridional grid: what each look needs, as plain arrays F[j * NR + i] (row j of the stretched
// latitude, column i of ln r). Every number comes from the old engine's own model (model/disk.js), in its own definitions:
//
//   rho    the gas with its small grains as the picture draws it (g cm^-3): Sigma (with its inner dust edge R_IN and the planets'
//          gaps) spread as a Gaussian of the drawn H = H0 R^1.25. Where something is worked out from a density it is denser(R) times
//          that (model/disk.js, the gas of the calculations: face.js, looks/ion.js)
//   x      ln tau*, the starlight's optical depth from the star (lnTauJS: the local formula, behind a gap's inner rim at least
//          the rim's, beyond the crest of the lit surface at least the crest's); tau = e^x
//   temp   the temperature (K), tempAt (the model's tempJS, with the gaps') at that depth
//   tauR   tau* traced along rays from the star through the drawn gas at the visible opacity K_OCC, with the gaps (where the
//          skin takes the light: the old engine's star table, which the gaps' shadows and lit walls come out of here), and
//          rhoS, tauS the same for the smooth disk (the gaps left out: what the skin's light is normalised to)
//   peb    the pebbles' layer (g cm^-3): their surface density, as the old sheet has it, spread as a Gaussian of PEB_H H
//   pebS   the pebbles' light per unit of their opacity, and pebC their colour's ice share, per column (at the node's R)
//   wind   the wind's gas (g cm^-3) as the old wind map and march have it: on the line through the point (from its foot), the
//          mass budget's density, faded toward the top and side of the marched cylinder, with the gaps at its base, the grains
//          gone where it leaves inside 2.5 R_IN, and the share of the place the envelope leaves it (the exclusion);
//          windRise, (rho / rho_base)^-WIND_RISE, the old display's slower fall with height
//   env    the envelope's gas (g cm^-3) as drawn (ENV_RHO e^envLnRho), times its share of the place; envN its column from 0.5 au
//          toward the star with that share (the model's units: what dims its own lit part in the model look), and envN0 the same
//          without the share (the old streamers' column, st.y: what dims it in the visible look)
//   wind0  the wind's gas as the cut's face shows it, the old face's (sliceQuantities: its wind map's gas, which has the disk's
//          inner edge where the line leaves the disk's base, ss(0.8 R_IN, 1.3 R_IN) at r0, and not the march's grains; the soft
//          part of the march's fades taken back out, their last 15 % at the cylinder's edge kept), without that inner edge and
//          without the exclusion's share: the face puts both back per pixel, from r0 and ex, smooth between the nodes where they
//          turn over within a node
//   foot   ln of the foot's radius (au) of the field line through the node, where the wind's lines reach (ln 0.05 inside the
//          innermost, 10 beyond the outermost and outside the cylinder): the face's field lines; and r0, the same for the radius
//          where the line leaves the disk's base (the disk's inner edge there goes with the line's gas, and the march's grains:
//          none where it leaves inside 2.5 R_IN)
//   wvR, wvP, wvZ  the wind's gas velocity (km/s: R, phi, z, z away from the midplane), as the old wind map's second output
//          (WINDMAP_FS fragVel: the line's solution, v_K(r0) (F dxi/dchi, G, F), above its base; below it, and where no line
//          reaches, Keplerian at R), for the gas line
//   ex     ln of the wind's pressure over the envelope's ram pressure (the exclusion, EXCL: the envelope holds the place where it is
//          negative; -30 where no wind line reaches; past the wind's cylinder too, out to the old wind map's 240 au and held along
//          the direction beyond, as the old maps had it: windLines' exOut), without the disk's inner edge at the line's base, which
//          takes the wind's pressure down with its gas (the face adds its ln back per pixel from r0): smooth between the nodes, where
//          the share it sets turns over within a node
//
// Near a massive star the disk has no envelope (the model's state.env): env, envN and envN0 are then 0, ex is infinite where a wind line
// reaches, and the wind has all its gas wherever its lines go.
//
// The old engine drew the wind's density into a map on the GPU, finding each texel's line by bisection on its foot. Here the
// lines are drawn once, a few hundred feet at a few hundred heights, and each node finds its pair of neighbouring lines at
// its height (R of a line at a height grows with its foot): the same density, interpolated between lines a fraction of a
// per cent apart in foot.
//
// The one-sided wind (the first Disk Lab's opt.asym: the field aligned with the rotation, Mori, Bai & Tomida 2025; the model's
// state.asym, model/disk.js). The grid holds one side, and with the symmetric wind the other is its mirror. With the asymmetry the
// two sides differ, as the old wind map's two hemispheres did (WINDMAP_FS, disk3d.js L1305-1386, drawn for uAsymS = ASYM_F times
// the share): the lines of each side bend by its own signed share s (+ above, - below: bendQ, r0Of, fieldRP), the mass budget gives
// the upper side 1 / (1 + WIND_LOW) of the flux (windLine's share), the lower side's gas is WIND_LOW of the upper's (the old
// uWindLow, where its map was read: the march L3057, the face L3931, the gas line L4214) and its pressure in the exclusion as much
// lower (L1375), so that the envelope holds more of the place below. The arrays above are then the upper side's, and F.low has the
// lower side's: wind, windRise, env, envN, ex, wind0, foot, r0, wvR, wvP, wvZ made for it, the rest the same arrays (the gas, the
// starlight, the temperature and the pebbles do not depend on the side). The looks' tables and the cut's face then hold both sides
// (tables.js, face.js). With the asymmetry off there is no F.low, and every number is the one of before.

import * as D from '../model/disk.js';

const M = D.M, AU = 1.496e13, SIG1 = 1700, RHO_U = SIG1 / AU;   // the model's unit of density (its Sigma(1 au) = 1 over an au), in g cm^-3
export const MODEL_UNITS = { AU, SIG1, RHO_U };
const ss = M.ss;
export const PEB_H = 0.1;                           // the pebbles' layer: H_peb / H (the old PEB_H)
// the radius (au) that all the pebbles lie within: the wind's cylinder's, the old RB, or for a disk of more than some 100 au where their
// own edge (pebEdge: e^-(R / R_PEB)^6 with the gas's) leaves e^-86 of them, the least a float holds; the planets' rings are inside it
export const pebReach = () => Math.max(M.RB_JS, 2.1 * M.MODEL.R_PEB);
// the old ENV_RHO: the envelope's density as drawn, per e^envLnRho (the old engine's product with r_c, so that it follows ENV.RC,
// the disk's radius: model/disk.js)
export const envRhoDrawn = () => 3.21e-3 / M.ENV.RC;
const WIND_RISE = 0.15;
// the rise as stored: a factor of the wind's light kept apart from its gas, which passes the largest float (Infinity) where a disk
// of small radius tapers a line's gas below about e^-590 of its base (feet beyond 40 au with a 10 au disk); there no gas is left to
// take it (the gas, a float too, is 0), and it is stored as 1. Elsewhere, at the old engine's radius everywhere, the factor itself.
const riseOf = (w) => { const x = Math.fround(w.rise); return x < Infinity ? x : 1; };

// At the directly heated surface the temperature law is T^5 = KDS5 L / r^2.
// This is the outer end of the cut's snow surface, in au.
export const surfaceIceRadius = lum => Math.sqrt(M.THERMO.KDS5 * lum / M.MODEL.TICE ** 5);

export function buildFields(grid, { lum = D.state.lum } = {}) {
  const { NR, NV, r, LAM } = grid, N = NR * NV;
  const F = {
    NR, NV, grid,
    rho: new Float32Array(N), x: new Float32Array(N), tau: new Float32Array(N), temp: new Float32Array(N),
    rhoS: new Float32Array(N), tauR: new Float32Array(N), tauS: new Float32Array(N),
    peb: new Float32Array(N), pebS: new Float32Array(N), pebC: new Float32Array(N),
    wind: new Float32Array(N), windRise: new Float32Array(N), env: new Float32Array(N), envN: new Float32Array(N), envN0: new Float32Array(N), ex: new Float32Array(N), wind0: new Float32Array(N), foot: new Float32Array(N), r0: new Float32Array(N),
    wvR: new Float32Array(N), wvP: new Float32Array(N), wvZ: new Float32Array(N)
  };
  const { MODEL } = M, H0 = MODEL.H0, rhoK = RHO_U / (Math.sqrt(2 * Math.PI) * H0);
  const snow = D.snowLine(), rPeb = pebReach();
  // (the wind's lines: the upper side's for the asymmetry's share, 0 with the symmetric wind; the lower side's below, lowerFields)
  const sA = D.asymS(), aA = sA / M.ASYM_F_JS;
  const { fine = 1 } = grid, W = windLines(sA, aA, 1, 0, fine);
  const t0 = performance.now();
  for (let j = 0; j < NV; j++) {
    for (let i = 0; i < NR; i++) {
      const k = j * NR + i, lam = LAM[k], R = Math.max(r[i] * Math.cos(lam), 1e-6), z = r[i] * Math.sin(lam), H = M.Hof(R), zh = z / H;
      // the gas and its small grains (the probe's rhoRel, with the dust's inner edge: SigmaJS)
      F.rhoS[k] = M.SigmaJS(R) * (H0 / H) * Math.exp(-0.5 * zh * zh) * rhoK;
      F.rho[k] = F.rhoS[k] * Math.exp(D.gapLnAll(R));
      const x = R > 1e-4 ? D.lnTauJS(R, z) : -80;
      F.x[k] = x;
      F.tau[k] = Math.exp(Math.min(x, 40));
      F.temp[k] = R > 0.01 && zh < 30 ? D.tempAt(R, zh, x, lum) : 0;
      // the pebbles (as the old pebLayer; from where the looks begin to draw them, pebInner)
      if (zh < 6 * PEB_H && R > PEB_IN[0] * MODEL.R_IN && R < rPeb) pebbles(F, k, R, z, H, snow);
      // the wind and the envelope
      const w = W.at(R, Math.abs(z), r[i]);
      F.wind[k] = w.rho * RHO_U;
      F.windRise[k] = riseOf(w);
      F.env[k] = w.env * RHO_U;
      F.ex[k] = w.exN;
      F.wind0[k] = w.rho0 * RHO_U;
      F.foot[k] = w.lnFoot;
      F.r0[k] = w.lnR0;
      F.wvR[k] = w.vR; F.wvP[k] = w.vP; F.wvZ[k] = w.vZ;
    }
  }
  envColumn(grid, F, W);
  starRays(grid, F);
  F.ms = { fields: Math.round(performance.now() - t0), lines: W.ms };
  if (sA > 0) lowerFields(grid, F, sA, aA);
  return F;
}

// The lower side's fields with the one-sided wind (see the top): its own lines (the share -sA), its gas at WIND_LOW of the upper's
// and its pressure as much lower, and the envelope with the share of the place that leaves it, and with that share its column toward
// the star, along the lower side's own rays. (Until 2026-12-30 the column was the upper side's, or the whole column times the
// difference of the two shares at the place where that was more, as the old envLight took it below the midplane, L2440, whose
// envelope map kept the share of the column for the upper side alone: 0.0010 g cm^-2 at 100 au, 30 au below the midplane, for
// 0.0022.) The rest is the upper side's.
function lowerFields(grid, F, sA, aA) {
  const { NR, NV, r, LAM } = grid, N = NR * NV, t0 = performance.now();
  const W = windLines(-sA, aA, D.windLow(), Math.log(Math.max(1 - (1 - M.WIND_LOW_JS) * aA, 1e-6)), grid.fine);
  const L = { ...F };
  for (const n of ['wind', 'windRise', 'env', 'envN', 'ex', 'wind0', 'foot', 'r0', 'wvR', 'wvP', 'wvZ']) L[n] = new Float32Array(N);
  for (let j = 0; j < NV; j++) {
    for (let i = 0; i < NR; i++) {
      const k = j * NR + i, lam = LAM[k], R = Math.max(r[i] * Math.cos(lam), 1e-6), z = r[i] * Math.sin(lam);
      const w = W.at(R, Math.abs(z), r[i]);
      L.wind[k] = w.rho * RHO_U;
      L.windRise[k] = riseOf(w);
      L.env[k] = w.env * RHO_U;
      L.ex[k] = w.exN;
      L.wind0[k] = w.rho0 * RHO_U;
      L.foot[k] = w.lnFoot;
      L.r0[k] = w.lnR0;
      L.wvR[k] = w.vR; L.wvP[k] = w.vP; L.wvZ[k] = w.vZ;
    }
  }
  envColumn(grid, L, W);   // (envN0, which has no share of the wind's in it, comes out as the upper side's again)
  F.low = L;
  F.ms.low = Math.round(performance.now() - t0);
}

// ---- the pebbles, as the old pebLayer (model look) ----
const MAT_ROCK = lin('#232323'), MAT_ICE = lin('#7a7a7a').map((c) => 0.8 * c);
const G_DUST = 1.4, K_MM = 40, PILE = 0.5;
function pebbles(F, k, R, z, H, snow) {
  const { MODEL } = M;
  const Tm = D.tMidCut(R), ice = 1 - ss(MODEL.TICE - 6, MODEL.TICE + 6, Tm);
  const uP = (R - 1.15 * snow) / (0.13 * snow), pile = 1 + 1.2 * ice * Math.exp(-uP * uP);
  // their surface density (the model's units): SD0 Sigma, their own outer edge, the planets' filtering and rings, the pile-up
  // beyond the snow line, and the icy ones' larger share
  const sd = MODEL.SD0 * M.SigmaJS(R) * M.pebEdge(R) * D.pebbleAll(R) * pile * (0.5 + 0.5 * ice);
  if (!(sd > 0)) return;
  const Hp = PEB_H * H;
  F.peb[k] = sd / (Math.sqrt(2 * Math.PI) * Hp) * Math.exp(-0.5 * (z / Hp) * (z / Hp)) * RHO_U;
  // their light (the old srcG, with its millimetre-like saturation taken at mu = 0.5), per unit of their opacity K_D
  F.pebS[k] = G_DUST * eabs(R) * (1 - Math.exp(-K_MM * sd / 0.5)) * (1 + PILE * (pile - 1));
  F.pebC[k] = ice;
}
// How much of their layer is drawn about its inner end, where rock sublimates (MODEL.R_IN), of a layer whose vertical optical depth
// in the look is tau: it covers what is behind it by degrees, over the radii where the dust-free gas inside it fades (shaders.js
// magGasDisk). Ended at a radius, as the old pebLayer was, it showed as a circle cut out with a knife in every view from above close
// to the star.
export const PEB_IN = [0.85, 1.25];
export function pebInner(R, tau) {
  const s = ss(PEB_IN[0] * M.MODEL.R_IN, PEB_IN[1] * M.MODEL.R_IN, R);
  return s < 1 && tau > 0 ? -Math.log(1 - s * (1 - Math.exp(-tau))) / tau : 1;
}
// their layer's surface density at a midplane node's density, as pebbles() lays it (g cm^-2)
export const pebColumn = (R, rho0) => rho0 * Math.sqrt(2 * Math.PI) * PEB_H * M.Hof(R) * AU;
export const pebbleColour = (ice) => [0, 1, 2].map((c) => MAT_ROCK[c] * 0.25 * (1 - ice) + 0.9 * MAT_ICE[c] * ice);
// its two ends, the rock's colour and the ice's with their factors, for a rock and an ice of the colours given (linear; none: the
// model's): pebbleColour(ice) = rock (1 - ice) + ice ice. The colours a visitor chooses (the old MAT's 'rock' and 'ice', round 13a:
// the ice's material at 0.8 of its colour), where the look's tables keep the two apart (looks/model.js, apart)
export const pebbleEnds = (rock, ice) => ({ rock: (rock || MAT_ROCK).map((c) => 0.25 * c), ice: (ice ? ice.map((c) => 0.8 * c) : MAT_ICE).map((c) => 0.9 * c) });

// the starlight absorbed per unit area (the old Eabs, with its fall with R, litFall): for the pebbles' glow, and the observed looks'
// skin (looks/continuum.js)
export function eabs(R) {
  const litFall = Math.pow(1 + R, 0.9) / (0.66 * (R * R + 0.01)) * Math.pow(Math.max(R / 6, 1), 0.9);
  return M.betaIrrJS(R) / 0.022 * litFall * ss(M.MODEL.R_IN * 0.85, M.MODEL.R_IN * 1.5, R);
}

function lin(hex) { return [1, 3, 5].map((i) => Math.pow(parseInt(hex.slice(i, i + 2), 16) / 255, 2.2)); }

// ---- the wind's lines ----
// NF feet from 0.05 au (the old bisection's lower end) to the cylinder's radius, NH heights from 1e-4 au to its top. For each
// foot and height: the line's radius there, and its density and pressure (ln, the model's units) without the fades.
// For a side of the one-sided wind: s, the asymmetry's signed share of the dead zone's field (the old WINDMAP_FS's s: + above the
// midplane, - below, 0 the symmetric wind) and a, the share from 0 to 1 (uAsymS / ASYM_F: the mass budget's split, windLine); for
// the lower side, lowK, its gas relative to the map's (the old uWindLow), and lowP, the ln that its pressure in the exclusion is
// lower by (L1375). For the upper side and the symmetric wind 1 and 0, which change no number. (fine: 1, or a draft's share of the
// lines and heights, grid.js DRAFT_DEF)
function windLines(s = 0, a = 0, lowK = 1, lowP = 0, fine = 1) {
  const t0 = performance.now();
  const NF = Math.round(640 * fine), NHt = Math.round(420 * fine), RB = M.RB_JS, ZB = M.ZB_JS, F0 = Math.log(0.05), F1 = Math.log(RB), H0l = Math.log(1e-4), H1l = Math.log(ZB);
  const dF = (F1 - F0) / (NF - 1), dH = (H1l - H0l) / (NHt - 1);
  // (the lines' radius and pressure go on above the cylinder's top, at the same spacing of heights, to the old wind map's reach,
  // REACH: what the envelope's share of the place there takes, exOut below; their gas and velocities stop at the top)
  const REACH = M.WIND_EXT.NEW[2], NHa = NHt + Math.ceil(Math.log(REACH / ZB) / dH);
  const Rk = new Float64Array(NF * NHa), lnRho = new Float32Array(NF * NHt), lnP = new Float32Array(NF * NHa);
  const vRa = new Float32Array(NF * NHt), vPa = new Float32Array(NF * NHt), vZa = new Float32Array(NF * NHt);
  const foot = [];
  for (let f = 0; f < NF; f++) {
    const Rf = Math.exp(F0 + f * dF), L = M.windLine(Rf, s, a), zb = M.zBase(Rf), r0 = L.r0;
    // what goes on the line's gas from its base: the gaps there, and the grains (none where it leaves inside 2.5 R_IN); inner, ln
    // of the disk's inner edge there, which the line's density and pressure have in them (windLine's base)
    const gap = D.gapLnAll(r0), grains = ss(M.MODEL.R_IN, 2.5 * M.MODEL.R_IN, r0), inner = Math.log(Math.max(ss(M.MODEL.R_IN * 0.8, M.MODEL.R_IN * 1.3, r0), 1e-30));
    foot.push({ Rf, zb, r0, gap, grains, inner, lnBase: Math.log(M.RHO_B_JS) - 1.5 * Math.log(r0) });
    for (let k = 0; k < NHa; k++) {
      const h = Math.exp(H0l + k * dH), q = f * NHt + k, qa = f * NHa + k;
      Rk[qa] = M.fieldRP(Rf, h, s)[0];
      const chi = (h - zb) / r0;
      lnP[qa] = M.windLnP(L, chi);
      if (k >= NHt) continue;
      lnRho[q] = M.windLnRho(L, chi);
      // the gas's velocity: the solution's above the base, v_K(r0) (F dxi/dchi, G, F) (WINDMAP_FS: tabVAt at max(chi, 0)); below
      // it Keplerian at the line's radius there
      if (chi > 0) {
        const T = L.T, fs = M.tabS(chi), Fv = M.tabF(T.F, fs), vk0 = 29.78 / Math.sqrt(r0);
        vRa[q] = Fv * M.tabF(T.XIP, fs) * vk0; vPa[q] = M.tabF(T.G, fs) * vk0; vZa[q] = Fv * vk0;
      } else vPa[q] = 29.78 / Math.sqrt(Math.max(Rk[qa], 1e-3));
    }
  }
  // The lines in the plane (the face's field lines: foot) where neighbouring lines cross. At a height the lines' radius does not
  // grow with the foot everywhere: beyond the hot inner disk's edge the disk is half as thick, the lines leave it lower, and those
  // of feet some 0.96 to 1.08 of that edge's radius come to lie inside those of smaller feet, by 4 to 9 % of the radius (the
  // default: feet 0.215 to 0.241 au; before the hot disk ended at R_HOT, 0.689 to 0.745 au). Three lines pass through a point
  // there, and the pair found by halving is one of the three: the gas is that line's. But the table of feet, whose contours the
  // face draws as lines, then stepped within a node from one family to the other, from the foot 0.20 au to 0.26 au near the disk
  // and to 0.37 au far up, and a line of a foot just under the step (0.195 au is one of the twelve) stood dotted along it.
  //   So for the foot alone the two families are joined across each such crossing. Between the least radius of the fold (Rlo)
  // and the greatest before it (Rhi) both the inner family (feet up to the fold's first) and the outer one (from its last) have
  // a line through every point, and the foot taken goes over from the inner one's to the outer one's as the radius goes from Rlo
  // to Rhi (a smoothstep: at either end the table has the family's own foot and its own slope, so that no corner is left; a
  // line of a foot at the band's edge, drawn from a table with a corner there, wavered from node to node). Outside that band
  // every line is where the model has it; within it the lines keep their order and go over from the one family's places to the
  // other's. Rj: Rk so joined (the radius at which each foot is then found; null where no height has a crossing), folded: the
  // heights that have one.
  let Rj = null;
  const folded = new Uint8Array(NHa);
  for (let k = 0; k < NHt; k++) {
    const R = (f) => (Rj || Rk)[f * NHa + k];
    let top = -Infinity, fTop = 0;
    for (let f = 0; f < NF; f++) {
      const Rf = Rk[f * NHa + k];
      if (Rf >= top) { top = Rf; fTop = f; continue; }
      // (a fold: from the greatest radius so far, at fTop, the radius falls, to low, and passes it again at e)
      let e = f, low = Rf;
      while (e < NF && Rk[e * NHa + k] < top) { low = Math.min(low, Rk[e * NHa + k]); e++; }
      // (a fold that the outermost line ends in is left as it is)
      if (e === NF) break;
      if (!Rj) Rj = Float64Array.from(Rk);
      folded[k] = 1;
      let s = fTop; while (s > 0 && R(s) > low) s--;
      low = Math.max(low, R(s));
      let m = e - 1; while (Rk[m * NHa + k] > low && m > fTop + 1) m--;
      // the foot (as an index, with its fraction) at which a family has the radius x: the inner one between s and fTop, the
      // outer one between m, the fold's least, and e
      const inv = (x, a, b, Rof) => { while (b - a > 1) { const c = (a + b) >> 1; if (Rof(c) > x) b = c; else a = c; } return a + Math.min(Math.max((x - Rof(a)) / Math.max(Rof(b) - Rof(a), 1e-300), 0), 1); };
      const Ro = (g) => Rk[g * NHa + k], foot = (x) => { const a = inv(x, s, fTop, R), b = inv(x, m, e, Ro); return a + (b - a) * ss(low, top, x); };
      const fs = foot(low), fe = foot(top), row = [];
      for (let g = Math.ceil(fs); g <= fe; g++) { let a = low, b = top; for (let it = 0; it < 48; it++) { const c = 0.5 * (a + b); if (foot(c) > g) b = c; else a = c; } row.push(0.5 * (a + b)); }
      row.forEach((x, i) => { Rj[(Math.ceil(fs) + i) * NHa + k] = x; });
      f = e - 1;
    }
  }
  // (without an envelope nothing is drawn of it, and with ln 0 for its density the wind's pressure is infinitely the greater)
  const { EXCL } = M, lnRho0 = D.envLnRho0, ENV_RHO = D.state.env ? envRhoDrawn() : 0;
  // The exclusion past the cylinder. The wind is drawn inside its cylinder alone (its gas fades out toward the top and the side, so
  // that the edge does not show), but the place it clears in the envelope does not end there: the old wind map took the exclusion
  // from the lines' own pressure, without those fades, at every texel out to r = REACH (WINDMAP_FS: lnSol, which past the cylinder
  // has no inner edge of the disk either: the two clamped logs cancel), and the envelope map held the share at REACH beyond it,
  // along the same direction (ENVX_FS: the wind map read past its end). So the cavity goes on above and beside the cylinder, a bowl
  // that opens outward. Taken as none outside the cylinder, the envelope filled everything above 102 au and beyond 136 au, and the
  // cavity showed the cylinder's flat top and straight side: a cup with a rim. ln of the two pressures' ratio, -30 where no line
  // reaches (beyond the outermost line at that height).
  const exOut = (R, h, rr, mu) => {
    if (rr >= REACH) { const c = REACH * (1 - 1e-9) / rr; R *= c; h *= c; rr *= c; }
    const kh = Math.min(Math.max((Math.log(Math.max(h, 1e-4)) - H0l) / dH, 0), NHa - 1.001), k0 = Math.floor(kh), u = kh - k0;
    const Rat = (f) => Rk[f * NHa + k0] * (1 - u) + Rk[f * NHa + k0 + 1] * u;
    if (R >= Rat(NF - 1)) return -30;
    let f0 = 0;
    if (R > Rat(0)) { let lo = 0, hi = NF - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (Rat(m) > R) hi = m; else lo = m; } f0 = lo; }
    const f1 = Math.min(f0 + 1, NF - 1), Ra = Rat(f0), Rb = Rat(f1), t = R <= Ra ? 0 : Math.min((R - Ra) / Math.max(Rb - Ra, 1e-12), 1);
    const v = (f) => lnP[f * NHa + k0] * (1 - u) + lnP[f * NHa + k0 + 1] * u - foot[f].inner;
    return v(f0) + (v(f1) - v(f0)) * t + lowP - (lnRho0 + M.envLnRhoJS(rr, mu) + Math.log(2 / rr));
  };
  // a point: its line (the pair of neighbouring feet, at its height), the wind's density there with the old map's fades,
  // and the envelope's share and density
  const at = (R, h, r) => {
    const out = { rho: 0, rise: 1, env: 0, env0: 0, ex: -30, exN: -30, rho0: 0, lnFoot: 10, lnR0: 10, vR: 0, vP: 29.78 / Math.sqrt(Math.max(R, 1e-3)), vZ: 0, wS: 0 };
    const rr = Math.max(r, 1e-6), mu = h / rr;
    const envLn = M.envLnRhoJS(Math.max(rr, 0.5), mu);
    let wS = 0;
    if (R < RB && h < ZB && rr < REACH) {
      const kh = Math.min(Math.max((Math.log(Math.max(h, 1e-4)) - H0l) / dH, 0), NHt - 1.001), k0 = Math.floor(kh), u = kh - k0;
      const Rat = (f) => Rk[f * NHa + k0] * (1 - u) + Rk[f * NHa + k0 + 1] * u;
      let f0;
      if (R <= Rat(0)) f0 = 0;
      else if (R >= Rat(NF - 1)) f0 = -1;
      else { let lo = 0, hi = NF - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (Rat(m) > R) hi = m; else lo = m; } f0 = lo; }
      if (f0 >= 0) {
        const f1 = Math.min(f0 + 1, NF - 1), Ra = Rat(f0), Rb = Rat(f1), t = R <= Ra ? 0 : Math.min((R - Ra) / Math.max(Rb - Ra, 1e-12), 1);
        const v = (arr, f) => arr[f * NHt + k0] * (1 - u) + arr[f * NHt + k0 + 1] * u, vP = (f) => lnP[f * NHa + k0] * (1 - u) + lnP[f * NHa + k0 + 1] * u;
        const A = foot[f0], B = foot[f1], mix = (x, y) => x + (y - x) * t;
        const lr = mix(v(lnRho, f0), v(lnRho, f1)), lp = mix(vP(f0), vP(f1));
        // (the same without the disk's inner edge at the lines' bases, for the face)
        const lrN = mix(v(lnRho, f0) - A.inner, v(lnRho, f1) - B.inner), lpN = mix(vP(f0) - A.inner, vP(f1) - B.inner);
        // the fades toward the cylinder's top and side (WINDMAP_FS)
        const hard = Math.log(Math.max((1 - ss(0.85 * ZB, ZB, h)) * (1 - ss(0.85 * RB, RB, R)), 1e-30)), fade = -9 * ss(0.55 * ZB, ZB, h) - 9 * ss(0.55 * RB, RB, R) + hard;
        // the exclusion: the wind's pressure against the envelope's infall (the lower side's lower by lowP)
        out.ex = lp + lowP - (lnRho0 + envLn + Math.log(2 / rr));
        out.exN = lpN + lowP - (lnRho0 + envLn + Math.log(2 / rr));
        wS = ss(-EXCL.W, EXCL.W, out.ex);
        // (lnMap, the old map's ln density: the lower side's gas takes lowK where the old read the map; the rise below does not,
        // as the old march's, which took it from the map's own density over its base's, L3087)
        const lnMap = lr + fade + Math.log(Math.max(wS, 1e-30));
        const g = Math.exp(mix(A.gap, B.gap)), grains = mix(A.grains, B.grains);
        out.rho = Math.exp(lnMap) * g * grains * lowK;
        out.rho0 = Math.exp(lrN + hard) * g * lowK;
        out.lr = lr; out.lnFoot = F0 + (f0 + t) * dF; out.foot = Math.exp(out.lnFoot); out.lnR0 = Math.log(mix(A.r0, B.r0));
        // (the foot for the face's lines where lines cross at this height: from the radii joined across the crossing, Rj above)
        if (folded[k0] || folded[k0 + 1]) {
          const Jat = (f) => Rj[f * NHa + k0] * (1 - u) + Rj[f * NHa + k0 + 1] * u;
          let lo = 0, hi = NF - 1;
          while (hi - lo > 1) { const m = (lo + hi) >> 1; if (Jat(m) > R) hi = m; else lo = m; }
          out.lnFoot = F0 + (lo + Math.min(Math.max((R - Jat(lo)) / Math.max(Jat(hi) - Jat(lo), 1e-12), 0), 1)) * dF;
        }
        out.rise = Math.exp(-WIND_RISE * Math.min(lnMap - mix(A.lnBase, B.lnBase), 0));
        out.vR = mix(v(vRa, f0), v(vRa, f1)); out.vP = mix(v(vPa, f0), v(vPa, f1)); out.vZ = mix(v(vZa, f0), v(vZa, f1));
      }
    } else {
      // (past the cylinder: no wind drawn, but its share of the place, and ex for the face, which has no inner edge to add here)
      out.ex = out.exN = exOut(R, h, rr, mu);
      wS = ss(-EXCL.W, EXCL.W, out.ex);
    }
    // the envelope: its own density as drawn, times its share of the place (and without it, env0; wS, the wind's share)
    out.env0 = rr >= 0.5 ? ENV_RHO * Math.exp(envLn) : 0;
    out.env = out.env0 * (1 - wS);
    out.wS = wS;
    return out;
  };
  return { at, ms: Math.round(performance.now() - t0) };
}

// tau* on rays from the star, with the gaps and without: a helper set of rays (constant latitude, crowded toward the midplane),
// each summed outward in ln r (the trapezoid) through the drawn gas at K_OCC, then read back at the nodes' latitudes (ln tau is
// nearly linear between neighbouring rays).
const K_OCC_CGS = 369.6 / SIG1;
function starRays(grid, F) {
  const { NR, NV, r, LAM, fine = 1 } = grid, NA = Math.round(512 * fine), HALF_PI = Math.PI / 2, dl = (grid.L1 - grid.L0) / (NR - 1);
  const H0 = M.MODEL.H0, rhoK = RHO_U / (Math.sqrt(2 * Math.PI) * H0), kA = K_OCC_CGS * AU * dl;
  const lnR = new Float32Array(NA * NR), lnS = new Float32Array(NA * NR);
  for (let a = 0; a < NA; a++) {
    const s = a / (NA - 1), lam = HALF_PI * s * s, c = Math.cos(lam), sn = Math.sin(lam);
    let tr = 0, ts = 0, pr = 0, ps = 0;
    for (let i = 0; i < NR; i++) {
      const R = Math.max(r[i] * c, 1e-6), z = r[i] * sn, H = M.Hof(R), zh = z / H;
      const rs = zh < 40 ? M.SigmaJS(R) * (H0 / H) * Math.exp(-0.5 * zh * zh) * rhoK * r[i] : 0, rr = rs * Math.exp(D.gapLnAll(R));
      if (i) { tr += 0.5 * (rr + pr) * kA; ts += 0.5 * (rs + ps) * kA; }
      pr = rr; ps = rs;
      lnR[a * NR + i] = Math.log(tr + 1e-30);
      lnS[a * NR + i] = Math.log(ts + 1e-30);
    }
  }
  for (let j = 0; j < NV; j++) {
    for (let i = 0; i < NR; i++) {
      const k = j * NR + i, s = Math.sqrt(LAM[k] / HALF_PI) * (NA - 1), a = Math.min(Math.floor(s), NA - 2), t = s - a;
      F.tauR[k] = Math.exp(lnR[a * NR + i] * (1 - t) + lnR[(a + 1) * NR + i] * t);
      F.tauS[k] = Math.exp(lnS[a * NR + i] * (1 - t) + lnS[(a + 1) * NR + i] * t);
    }
  }
}

// The envelope's column from 0.5 au toward the star with its share of the place (the old map's N times its share, cf), and without
// it (envN0), along rays of constant latitude (crowded toward the midplane), read back at the nodes.
function envColumn(grid, F, W) {
  const { NR, NV, r, LAM, fine = 1 } = grid, NA = Math.round(192 * fine), HALF_PI = Math.PI / 2, dl = (grid.L1 - grid.L0) / (NR - 1), ENV_RHO = envRhoDrawn();
  const col = new Float32Array(NA * NR), col0 = new Float32Array(NA * NR);
  for (let a = 0; a < NA; a++) {
    const s = a / (NA - 1), lam = HALF_PI * s * s, c = Math.cos(lam), sn = Math.sin(lam);
    let n = 0, prev = 0, n0 = 0, prev0 = 0;
    for (let i = 0; i < NR; i++) {
      const ri = r[i], w = ri >= 0.5 ? W.at(ri * c, ri * sn, ri) : null;
      const e = w ? w.env / (ENV_RHO) * ri : 0, e0 = w ? w.env0 / ENV_RHO * ri : 0;   // e^envLnRho (1 - wS) r: the integrand in ln r
      if (i) { n += 0.5 * (e + prev) * dl; n0 += 0.5 * (e0 + prev0) * dl; }
      prev = e; prev0 = e0;
      col[a * NR + i] = n; col0[a * NR + i] = n0;
    }
  }
  for (let j = 0; j < NV; j++) {
    for (let i = 0; i < NR; i++) {
      const k = j * NR + i, s = Math.sqrt(LAM[k] / HALF_PI) * (NA - 1), a = Math.min(Math.floor(s), NA - 2), t = s - a;
      F.envN[k] = col[a * NR + i] * (1 - t) + col[(a + 1) * NR + i] * t;
      F.envN0[k] = col0[a * NR + i] * (1 - t) + col0[(a + 1) * NR + i] * t;
    }
  }
}

// (for the checks: the lines' own density at a point, without the fades, against the old probe's)
export const windLinesForCheck = windLines;
