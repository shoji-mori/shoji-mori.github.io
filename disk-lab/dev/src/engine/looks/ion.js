// The look of what ionizes the disk (model/ionize.js): the disk's volume in the colours of the sources, each place in that of the one
// that leads there, for the owner's "on the cut and in the model" (2026-12-24). It is the model look's march (mode 0) with tables of
// its own: the lit surface where the starlight lands, as there (skinColumns), so that the disk keeps its shape, and under it a glow
// that is the same for every scale height down to the midplane, not in proportion to the gas, which would leave the upper sources, in
// gas a thousandth as dense, unseen. The body dims as softly as the model look's. All its light is in the body's table, whose three
// channels carry the colour; the wind and the envelope, thin, shine in the far ultraviolet's, which reaches them. No pebbles, jet or
// field lines: they would hide what is shown.

import { makeTable, lin } from '../tables.js';
import { MODEL_LOOK, skinColumns } from './model.js';
import { M } from '../../model/disk.js';
import { ionization, ionShares, perEnv, SOURCES, ION_COLORS } from '../../model/ionize.js';

const AU = 1.496e13;
const ss = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };

export const ION_LOOK = {
  ...MODEL_LOOK,
  skin: 5, deep: 1.1,       // the lit surface's light and the glow under it, per scale height
  windGain: 0.5, envGain: 0.35,
  draws: ['gas', 'skin', 'wind', 'env', 'stars']
};

export function bakeIonLook(F, look = ION_LOOK) {
  const { grid } = F, { NR, NV, r, LAM } = grid, N = NR * NV;
  const { bt, bd } = skinColumns(F, look.kTrue, look.msC), env = perEnv(), cols = SOURCES.map((k) => lin(ION_COLORS[k])), fuv = cols[0];
  // the lit surface's light by the radius, as the model look eases it, without its steeper outer fall: the sources are the subject
  const Es = (R) => look.skin * M.betaIrrJS(R) * ss(0.08 * 0.85, 0.08 * 1.5, R) / Math.sqrt(Math.max(R, 0.1));
  const nodes = (F) => {
    const body = new Float32Array(4 * N), skin = new Float32Array(4 * N), flow = new Float32Array(4 * N);
    for (let i = 0; i < NR; i++) {
      const es = Es(r[i]), glow = look.deep * es;
      for (let j = 0; j < NV; j++) {
        const k = j * NR + i, k4 = 4 * k, lam = LAM[k], R = Math.max(r[i] * Math.cos(lam), 1e-6), z = r[i] * Math.sin(lam), H = M.Hof(R), zh = z / H;
        const kT = look.kTrue * F.rho[k] * AU, tau = F.tauR[k];
        const { shares, bright } = ionShares(ionization(R, z, tau, F.envN[k], env), F.temp[k]);
        const lit = (bt[i] > 0 ? es * kT * Math.exp(-tau) / bt[i] : 0) + (bd[i] > 0 ? look.diffuse * es * look.msC * kT * Math.exp(-look.msC * tau) / bd[i] : 0);
        // (the glow, three times as strong in the far ultraviolet's thin layer, which would else hardly show on the X-rays': even to 3 H, gone by 5 H, where the disk's gas ends, and where there is no disk: the hole, the outer edge)
        const under = zh < 5 && F.rho[k] > 0 ? glow * (1 - ss(3, 5, zh)) / H * ss(0, 0.02, M.SigmaJS(R) * R) : 0;
        for (let c = 0; c < 3; c++) { let s = 0; for (let q = 0; q < 5; q++) s += shares[q] * cols[q][c]; body[k4 + c] = (lit + under * (1 + 2 * shares[0])) * bright * s; }
        const kS = look.kSoft * F.rho[k] * AU, kW = look.kSoft * F.wind[k] * AU, kE = look.kSoft * F.env[k] * AU;
        body[k4 + 3] = kS + kW;
        skin[k4 + 3] = kT;
        skin[k4 + 2] = look.env[2] * look.envGain * kE;
        flow[k4] = kW > 0 ? look.windGain * look.wind * (1 + look.windSpread * (R / r[i]) ** 2) * kW / (1 + Math.pow(r[i] / 15, look.windSoft)) * Math.exp(-F.tau[k]) * F.windRise[k] : 0;
        flow[k4 + 1] = kE > 0 ? look.env[0] * look.envGain * ss(0.13, 0.2, Math.abs(z) / R) * Math.exp(-look.env[1] / M.ENV.RC * F.envN[k]) / (1 + (r[i] / look.env[3]) ** 2) * kE : 0;
        flow[k4 + 2] = kE;
      }
    }
    return { body, skin, flow };
  };
  const up = nodes(F), low = F.low ? nodes(F.low) : null;
  return {
    tables: Object.fromEntries(['body', 'skin', 'flow'].map((k) => [k, makeTable(grid, up[k], low && low[k])])),
    uniforms: { lit: look.lit, g: look.g, star: look.star, tint: [0, 0], envCol: fuv, windCol: fuv, jetCol: [0, 0, 0], jet: 0, ext: look.ext, occK: look.kTrue / look.kSoft - 1, own: true },
    apart: false,
    ...(low ? { sides: 2 } : {})
  };
}
