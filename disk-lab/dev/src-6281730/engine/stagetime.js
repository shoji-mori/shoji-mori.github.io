// The time of the stages of Learn (story.js): how planets form, and the physics of the disk. What moves over the disk (solids.js, processes.js),
// the magnifier (closeups.js, plasma.js), the graphs and the film all go by it.

import { M } from '../model/disk.js';
import { HOLE, T_DISK } from '../model/form.js';

const { ss } = M, TAU = 2 * Math.PI;

// The stages' times (s): `run`, over which the model's time goes from years[0] to years[1] (evenly in its logarithm), `hold`, how long
// the end stands before it begins again (none: once, story.js again). still: the time shown with reduced motion
export const TIMES = {
  birth: { still: 8 }, matter: { still: 0 }, drift: { run: 14, hold: 1.4, still: 6 }, trap: { still: 9 }, unstable: { wait: 0.6, run: 13, still: 9 }, worlds: { still: 4 }, end: { still: 12 }, course: { still: 0 },
  // (life: from where the stage of the protoplanets stops: the story's clock never goes back while the gas is there. at: the shares of its run at which it is so old,
  // evenly in the logarithm between them: the last hundred thousand years, in which the gas goes, take a third of it)
  life: { run: 13, hold: 3, years: [T_DISK, 1.2e7], at: [[0, T_DISK], [0.5, HOLE[0]], [0.83, HOLE[1]], [1, 1.2e7]], still: 4 },
  snow: { run: 17, hold: 4, years: [1e5, 1e7], still: 9 },
  pebble: { run: 13, hold: 5, years: [1.29e6, 2.1e6], still: 9 },   // (from when there is a body heavy enough for them, form.js seeded)
  moon: { run: 16.2, hold: 0.8, still: 9 },
  scatter: { run: 14, hold: 4, years: [1e5, 1e8], still: 11 },
  ages: { run: 19, hold: 4, from: 9.9, years: [4e4, 3e8], still: 17 },   // (from: when its years begin: the meteorite falls today, and tells of them once it is cut)
  settle: { run: 15, hold: 4, years: [30, 1e4], still: 9 },
  clump: { run: 11, hold: 6, still: 12 },
  oligarch: { run: 13, hold: 5, years: [3e4, T_DISK], still: 13 },   // (as long as the gas is there: the outer ones are not done by then)
  gas: { wait: 2.5, run: 7, still: 99 }, migrate: { wait: 2, run: 9, still: 99 },
  impact: { wait: 1.5, run: 18, hold: 6, years: [1e6, 2e8], still: 22.5 },
  // (the physics of the disk: two of them have an end, for what they follow has; the others go on)
  spin: { run: 15, hold: 3.2, still: 9 }, mri: { run: 14.5, hold: 3, still: 12.2 },
  eddy: { still: 9 }, sling: { still: 7 }, brake: { still: 7 }, ions: { still: 7 }, tied: { still: 6 }, ohm: { still: 6 }, hall: { still: 6 }, ambi: { still: 6 }, zones: { still: 6 }
};
// where a stage is at t: u, the share of its run done; years, the model's time; fade, how much of it is seen as it ends and begins again
export function clockOf(id, t) {
  const c = TIMES[id];
  if (!c || !c.run) return { s: t, u: 0, turn: 0, years: null, fade: 1 };
  const { wait = 0, hold = 0, from = 0 } = c, loop = c.run + hold, on = t - wait, turn = hold && on > 0 ? Math.floor(on / loop) : 0, s = on - turn * loop, u = Math.min(1, Math.max(0, (s - from) / (c.run - from)));
  // (its first beginning is there at once: the layer itself comes in)
  const at = c.at || (c.years && [[0, c.years[0]], [1, c.years[1]]]), i = at ? Math.max(1, at.findIndex(([v]) => u <= v)) : 0;
  return { s, u, turn, years: at && !(s < c.from) ? at[i - 1][1] * Math.pow(at[i][1] / at[i - 1][1], (u - at[i - 1][0]) / (at[i][0] - at[i - 1][0])) : null, fade: hold ? (turn ? ss(0, 0.6, s) : 1) * (1 - ss(loop - 0.7, loop, s)) : 1 };
}

// how fast a body at R goes round (rad s^-1): once in P seconds at R0, as Kepler has it, but not much faster close to the star, where
// the eye could not follow
export const turnRate = (R, R0, P) => TAU / P / (Math.pow(R / R0, 1.5) + 0.12);
// The way in from a to b in T seconds, at a speed that goes with v(R): [its radius, how far round it has gone (rad)] at a share of the time
export function wayIn(a, b, T, v, spin, n = 400) {
  const R = [a], t = [0], k = Math.pow(b / a, 1 / n);
  for (let i = 0; i < n; i++) { const r = R[i] * k; t.push(t[i] + (R[i] - r) / v(Math.sqrt(R[i] * r))); R.push(r); }
  const at = [];
  for (let j = 0, i = 0, ph = 0; j <= n; j++) {
    const s = j / n * t[n];
    while (i < n - 1 && t[i + 1] < s) i++;
    const r = R[i] + (R[i + 1] - R[i]) * Math.min(1, (s - t[i]) / (t[i + 1] - t[i]));
    at.push([r, ph]); ph += spin(r) * T / n;
  }
  return (u) => { const x = Math.min(1, Math.max(0, u)) * n, i = Math.min(n - 1, Math.floor(x)), f = x - i; return [at[i][0] + (at[i + 1][0] - at[i][0]) * f, at[i][1] + (at[i + 1][1] - at[i][1]) * f]; };
}
