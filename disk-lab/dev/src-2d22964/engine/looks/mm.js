// The millimetre look: the pebbles' own thermal light at the midplane, as the first Disk Lab drew it (its look 3; disk3d.js pebSlab,
// sheet and planetLight, L3330-3398 and L3876-3902), in tables.
//
// At a millimetre the gas and its small grains neither shine nor absorb: what is seen is the settled pebbles' thermal emission,
// nearly thin, in the old engine's law: a source G_MM T_mid / 100 (Rayleigh-Jeans, the midplane's temperature at the pebbles'
// radius) in MM_COL, through their own opacity K_MM = 40 per unit of their surface density in the model's units (Sigma(1 au) = 1
// over an au). Their layer is the one the model look has (fields.js: peb, a Gaussian of H_peb = 0.1 H about the midplane, the old
// pebble layer as a volume, its uPebH), with the pile-up beyond the snow line and the planets' filtering and rings; the march takes
// the disk map's pebble factor on it (the old pebLayer's dm.b). The march's formal solution, the light S (1 - e^-tau) of each step,
// is the old pebSlab's G_MM (T_mid / 100) absorptionFraction(tm) MM_COL.
//
// One table: body rgb the light per au (source times opacity), a the opacity per au; the skin and flow tables are empty (the march
// does not read them in this look, see uLook), and the pebbles' opacity also dims the star and what lies behind (the march's true
// transmission). The rest of the picture as the old look: the star's glow at LOOK_STAR 0.05 (its disk, resolved close by, as in the
// model look), no jet (JET.LOOK.mm 0), no stars behind (its
// round 22u), no wind or envelope; the exposure by the eye's distance and 0.6 of the finish, as the other continuum looks
// (looks/continuum.js; the old engine's gain from afar was LOOK_GAIN 12).

import { makeTable } from '../tables.js';
import { pebColumn, pebInner } from '../fields.js';
import { tMidCut } from '../../model/disk.js';

const AU = 1.496e13, SIG1 = 1700;
export const MM_LOOK = {
  kMM: 40 / SIG1,               // cm^2 g^-1 of pebbles (K_MM = 40 in the old engine's units)
  g: 0.3,                       // G_MM: the light per unit opacity at 100 K
  col: [1.0, 0.42, 0.12],       // MM_COL (linear)
  star: 0.05,                   // LOOK_STAR.mm: the star's light
  // the exposure by the eye's distance (au) from the star (engine.js gain)
  expo: [[0.1, 0.16], [0.6, 0.115], [1.2, 0.17], [2.4, 0.7], [4.8, 1], [9, 1], [16, 1.1], [30, 2.6], [54, 10.9], [100, 12],
    [160, 17], [340, 30], [700, 45], [1200, 80]],
  finish: 0.6,                  // the finish's share (renderer.js present)
  jet: 0,                       // JET.LOOK.mm
  cpd: [1, 2],                  // from which radius in the picture a planet's own disk is drawn (engine.js CPD_PX): it is what shines here,
                                // the planet itself does not
  draws: []                     // what of the show panel it draws: none of the switches' things
};

const empty = () => ({ data: new Float32Array(4), norm: [0, 0, 0, 0], w: 1, h: 1 });

export function bakeMmLook(F, look = MM_LOOK) {
  const { grid } = F, { NR, NV, r, LAM } = grid, N = NR * NV;
  const body = new Float32Array(4 * N), kStar = new Float32Array(N);
  const inner = r.map((R, i) => pebInner(R, look.kMM * pebColumn(R, F.peb[i])));
  for (let j = 0; j < NV; j++) {
    for (let i = 0; i < NR; i++) {
      const k = j * NR + i, p = F.peb[k] * inner[i];
      if (!(p > 0)) continue;
      // (T_mid at the node's own radius: the layer is thin, its R that of the midplane below it. With the starlight that comes down to it where a
      // gap is empty enough, tMidCut, as their ice is decided and the cut is painted: until 2026-12-30 without it, 190 K for 587 at 1 au in the gap
      // of three Jupiters there with alphaGap 1e-5. About the default planet none does, and the two are the same)
      const kP = look.kMM * p * AU, S = look.g * tMidCut(r[i] * Math.cos(LAM[k])) / 100;
      for (let c = 0; c < 3; c++) body[4 * k + c] = S * look.col[c] * kP;
      body[4 * k + 3] = kP;
      kStar[k] = kP;
    }
  }
  return {
    tables: { body: makeTable(grid, body), skin: empty(), flow: empty() },
    uniforms: { mode: 3, lit: [0, 0, 0], g: 0, envCol: [0, 0, 0], windCol: [0, 0, 0], jetCol: [1, 0.22, 0.28], ext: [1, 1, 1], occK: 0,
      star: look.star, expo: look.expo, jet: look.jet, sky: 0, haze: 0, finish: look.finish, cpd: look.cpd },
    kStar   // the opacity per au at the nodes: what dims the star's glow seen through the pebbles (the renderer's sceneFor)
  };
}
