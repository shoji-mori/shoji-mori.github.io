// The look of what ionizes the disk (model/ionize.js): the disk's volume in the colours of the sources, each place in that of the one
// that leads there, for the owner's "on the cut and in the model" (2026-12-24). It is the model look's march (mode 0) with tables of
// its own. The disk's gas is drawn as deep as the logarithm of the gas over a place: DEPTH for each e-fold of 1 + S / 0.005 g cm^-2,
// S the column above. The sources give way to one another at 0.03, some 1 to 60 and over 100 g cm^-2, so that each has its share of the
// picture, where a depth in proportion to the gas would show the top one alone, or through a thin outer disk all of them and those of
// the far side. The light of a place is what its colour gives at that depth: so the picture is a mean of the layers' colours, the upper
// ones first, whatever the length of the way through them, and follows the model's gas alone, its gaps with it.
// (Until 2026-12-25 it was a glow alike for every scale height, in a body as thin as the model look's. One saw through the disk to the
// layers of its lower side, and where the two crossed there was an outline like a gap's; the owner: "there is a gap in the model
// without Jupiter too, something is wrong".)
// Over it the lit surface where the starlight lands (skinColumns), so that the disk keeps its shape. All the disk's light is in the
// body's table, whose three channels carry the colour. The wind and the envelope, thin, shine in the colour of the place too, by the
// same rule: the far ultraviolet's where it reaches them, in nearly all of the wind and along the envelope's cavity, and in the shadow
// that the disk throws outward, where more of its gas stands before the star than the far ultraviolet comes through, the X-rays'.
// (Until 2026-12-30 the far ultraviolet's everywhere.) How bright they are goes by the angle at which the eye sees them, its distance
// and what is shown, which the march knows: so their light stands in the tables twice, each one's alone and all of it together in the
// place's colour, in the channels that this look leaves free (the skin's scattered light, and the last of flow), and the march has a
// variant that takes its colour from there (shaders.js OWN).
// No pebbles, jet or field lines: they would hide what is shown.

import { makeTable, lin } from '../tables.js';
import { MODEL_LOOK, skinColumns } from './model.js';
import { diskShare } from '../face.js';
import { denser, envLnRho0, M } from '../../model/disk.js';
import { envRhoDrawn } from '../fields.js';
import { ionization, ionShares, electrons, perEnv, SOURCES, ION_COLORS } from '../../model/ionize.js';

const AU = 1.496e13;
const ss = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };

export const ION_LOOK = {
  ...MODEL_LOOK,
  skin: 5, even: 0.034, fall: 0.6, lit3: 0.7, deep: 12, ext: [1, 1, 1], depth: 0.16, top: 0.005,   // the lit surface's light and its share here; the layers' light, and their depth for each e-fold of the gas over them, from top g cm^-2 on
  windGain: 0.5, envGain: 0.35,
  draws: ['gas', 'skin', 'wind', 'env', 'stars'],
  own: true   // (its colours are its own: none of the visitor's, nor the field lines, and the march's variant for them: renderer.js marchNow)
};

export function bakeIonLook(F, look = ION_LOOK) {
  const { grid } = F, { NR, NV, r, LAM } = grid, N = NR * NV;
  const { bt, bd } = skinColumns(F, look.kTrue, look.msC), env = perEnv(), cols = SOURCES.map((k) => lin(ION_COLORS[k]));
  // the light by the radius: even in it, not by the angle at which the star's light lands, which halves from 10 to 17 au where the disk
  // begins to shade itself, and drew an edge there that no source of ionization has
  const envK = Math.exp(envLnRho0) / envRhoDrawn();   // F.env (as drawn) to the infall rate's density, which the calculations take (as the cut's, face.js)
  const Es = (R) => look.skin * look.even * ss(0.08 * 0.85, 0.08 * 1.5, R) / Math.pow(Math.max(R, 0.3), look.fall);
  const nodes = (F) => {
    const body = new Float32Array(4 * N), skin = new Float32Array(4 * N), flow = new Float32Array(4 * N), hue = [0, 0, 0];
    for (let i = 0; i < NR; i++) {
      const es = Es(r[i]), glow = look.deep * es;
      for (let j = 0; j < NV; j++) {
        const k = j * NR + i, k4 = 4 * k, lam = LAM[k], R = Math.max(r[i] * Math.cos(lam), 1e-6), z = r[i] * Math.sin(lam), share = diskShare(R, M.ENV.RC);
        const kT = look.kTrue * F.rho[k] * AU, tau = F.tauR[k];
        // (how ionized it is, by the density of the calculations: disk.js denser)
        const q = ionization(R, z, tau, F.envN[k], env), rho = (F.rho[k] && F.rho[k] * denser(R)) + F.wind[k] + F.env[k] * envK;
        const { shares, bright } = ionShares(q, F.temp[k], electrons(q.sum, rho, Math.max(F.temp[k], 10)));
        const lit = (bt[i] > 0 ? es * kT * Math.exp(-tau) / bt[i] : 0) + (bd[i] > 0 ? look.diffuse * es * look.msC * kT * Math.exp(-look.msC * tau) / bd[i] : 0);
        const kD = look.depth * F.rho[k] * AU / (look.top + q.up) * share;   // (the depth's change along the way, per au; it ends with the disk's gas, as on the cut)
        for (let c = 0; c < 3; c++) { let s = 0; for (let q = 0; q < 5; q++) s += shares[q] * cols[q][c]; body[k4 + c] = (look.lit3 * lit * share + glow * kD) * bright * s; hue[c] = bright * s; }
        const kW = look.kSoft * F.wind[k] * AU, kE = look.kSoft * F.env[k] * AU;
        body[k4 + 3] = kD + kW;
        skin[k4 + 3] = kT;
        skin[k4 + 2] = look.env[2] * look.envGain * kE;
        flow[k4] = kW > 0 ? look.windGain * look.wind * (1 + look.windSpread * (R / r[i]) ** 2) * kW / (1 + Math.pow(r[i] / 15, look.windSoft)) * Math.exp(-F.tau[k]) * F.windRise[k] : 0;
        flow[k4 + 1] = kE > 0 ? look.env[0] * look.envGain * ss(0.13, 0.2, Math.abs(z) / R) * Math.exp(-look.env[1] / M.ENV.RC * F.envN[k]) / (1 + (r[i] / look.env[3]) ** 2) * kE : 0;
        flow[k4 + 2] = kE;
        const all = flow[k4] + flow[k4 + 1] + skin[k4 + 2];   // (the wind's light, and the envelope's, lit and its own)
        skin[k4] = all * hue[0]; skin[k4 + 1] = all * hue[1]; flow[k4 + 3] = all * hue[2];
      }
    }
    return { body, skin, flow };
  };
  const up = nodes(F), low = F.low ? nodes(F.low) : null;
  return {
    tables: Object.fromEntries(['body', 'skin', 'flow'].map((k) => [k, makeTable(grid, up[k], low && low[k])])),
    uniforms: { lit: look.lit, g: look.g, star: look.star, tint: [0, 0], envCol: [0, 0, 0], windCol: [0, 0, 0], jetCol: [0, 0, 0], jet: 0, ext: look.ext, occK: 0, own: look.own },   // (envCol, windCol: not read, the tables have them)
    apart: false,
    ...(low ? { sides: 2 } : {})
  };
}
