// Where the disk is in the Galaxy, for the views from beyond its own cloud: the quiet cloud stands for the one about TMC-1 in Taurus,
// 140 pc from the Sun, where the opening's flight ends (opening/path.js); the massive star's surroundings for the Orion Nebula, some 400 pc
// away. The disk's axis then lies within a degree of the Galaxy's, as the opening turns it: a view from 30 degrees above the disk looks
// down on the Galaxy from 30 degrees. Positions here in the disk's frame, au, in double precision; what is drawn takes them relative to
// its own origin (world.js, around.js). Pure: no DOM, no GL.

import { SUN_G, CORE_G, R_PG, R_SG, M, PLANETS } from '../opening/path.js';
import { ARM_PSI, TANP } from '../opening/galaxy.js';
import { PC } from './surroundings.js';

const RAD = Math.PI / 180;
const add = (a, b, k = 1) => [a[0] + k * b[0], a[1] + k * b[1], a[2] + k * b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const mv = (c, v) => add(add(c[0].map((x) => x * v[0]), c[1], v[1]), c[2], v[2]), mtv = (c, v) => [dot(c[0], v), dot(c[1], v), dot(c[2], v)];
const lb = (l, b) => [Math.cos(b * RAD) * Math.cos(l * RAD), Math.cos(b * RAD) * Math.sin(l * RAD), Math.sin(b * RAD)];
export const KPC = 1e3 * PC;                          // au in a kiloparsec
export const TAN = Math.tan(16 * RAD);                // (camera.js FOV)
// the disk's place (kpc, Galactic axes about the Galaxy's centre)
export const SITE = { cloud: CORE_G, massive: add(SUN_G, lb(209.0, -19.4), 0.4) };
const at = (kind) => SITE[kind] || SITE.cloud;
// a place in the Galaxy (kpc) in the disk's frame (au), and back; directions
export const toDisk = (g, kind) => mtv(R_PG, add(g, at(kind), -1)).map((x) => x * KPC);
export const toGalaxy = (p, kind) => add(at(kind), mv(R_PG, p), 1 / KPC);
export const dirGalaxy = (v) => mv(R_PG, v);
export const dirDisk = (v) => mtv(R_PG, v);
// the Sun's frame (au, ecliptic axes)
export const dirSolar = (v) => mtv(R_SG, dirGalaxy(v));
export const fromSolar = (s) => mtv(R_PG, mv(R_SG, s));
export const sunAt = (kind) => toDisk(SUN_G, kind);
export const centreAt = (kind) => toDisk([0, 0, 0], kind);
// The planets on their mean longitudes at a date (ms), on circles in the ecliptic (opening/path.js PLANETS, whose day is another): within
// some 23 degrees for Mercury, 11 for Mars and 6 for the others of where they are, the part of their ellipses left out
const J2000 = Date.UTC(2000, 0, 1, 12);
const MEAN = { mercury: [252.25, 4.09233], venus: [181.98, 1.60213], earth: [100.46, 0.98561], mars: [355.43, 0.52403], jupiter: [34.35, 0.08309], saturn: [50.08, 0.03346], uranus: [314.05, 0.01173], neptune: [304.35, 0.00598] };
export const planetsOn = (ms) => PLANETS.map(({ id, a }) => { const [L0, n] = MEAN[id], L = (L0 + n * (ms - J2000) / 864e5) * RAD; return { id, a, pos: [a * Math.cos(L), a * Math.sin(L), 0] }; });
export const today = planetsOn(Date.now());           // (one day for the picture and its names)
// The spiral arms' names stand on their middles (kpc), as the opening's Galaxy has them (opening/galaxy.js): the k-th arm where it is nearest to
// the radius R0 at the azimuth phi (degrees, the Sun's 180, counterclockwise seen from the north); the Local arm beside the Sun
const armAt = (k, phi, R0) => { const F = phi * RAD; let best = null; for (let n = -3; n <= 3; n++) { const R = Math.exp((F - ARM_PSI[k] + 2 * Math.PI * n) * TANP); if (!best || Math.abs(R - R0) < Math.abs(best - R0)) best = R; } return [best * Math.cos(F), best * Math.sin(F), 0]; };
export const ARMS = [['per', 0, 128, 10.5], ['sgr', 1, 232, 7.5], ['cen', 2, 285, 6.5], ['nor', 3, 28, 9]].map(([id, k, phi, R0]) => ({ id, g: armAt(k, phi, R0) }));
export const LOCAL = [8.45 * Math.cos(166 * RAD), 8.45 * Math.sin(166 * RAD), 0].map((x) => x * Math.exp((166 - 180) * RAD * 0.19438));

// Farther out than the picture's half-height of some 1.5 kpc the Galaxy's own centre comes into the picture's middle, by 12 kpc all the way
// (as in the opening): how far the eye and the point it looks at are shifted (au) for the point t looked at from the distance d. A thing at X
// is then seen where it would be at X - shift.
const ss = (a, b, x) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
export const centred = (d) => ss(Math.log(1.45), Math.log(11.8), Math.log(d * TAN / KPC));
export function shiftOf(d, t, kind) { const w = centred(d); return w > 0 ? add(centreAt(kind), t, -1).map((x) => x * w) : [0, 0, 0]; }

// The dark clouds near the Sun, for the picture between some 10 pc and 1 kpc: Galactic longitude and latitude, a distance (pc) that stands for
// those of the cloud's sightlines in Zucker et al. 2020 (A&A 633, A51, table A.1; not their median: Taurus's ten have 148 pc, here 141), and a radius (pc) that is this page's, about the cloud's extent on
// the sky. k: how much dust, the page's too. id: named in the picture (words.js)
// (Cygnus X is the cloud at l = 80, 1214 pc: the table's CygnusX; the one at 84.5, 800 pc is the table's North America, unnamed here.
// Until 2026-12-30 the name stood on the latter)
export const NEAR = [
  ['taurus', 170.5, -15.5, 141, 13, 1], ['perseus', 159.5, -20, 285, 17, 1.2], ['california', 162.5, -8.8, 454, 26, 1.1],
  ['orion', 209.5, -19.4, 405, 20, 1.6], ['', 213.5, -18.6, 432, 20, 1.2], ['', 205.5, -14.8, 410, 20, 1.3], ['', 195.5, -12.0, 406, 24, 0.5],
  ['oph', 354.0, 16.0, 139, 12, 1.4], ['lupus', 341, 12, 160, 16, 0.8], ['cha', 300, -15.5, 190, 14, 0.8], ['cra', 0.5, -19.0, 155, 8, 0.8],
  ['', 301.5, 0, 188, 12, 1], ['aquila', 19, 12, 254, 30, 1], ['serpens', 29, 3.5, 480, 32, 1.5], ['cepheus', 110, 17, 346, 30, 1],
  ['', 125, 28, 343, 26, 0.5], ['', 150, 38, 352, 28, 0.4], ['', 97, -36, 257, 22, 0.4], ['', 38.5, -17, 133, 10, 0.4], ['', 44, 8.5, 223, 14, 0.5],
  ['', 147, 17.5, 235, 16, 0.5], ['', 96, -11, 504, 22, 0.6], ['', 84.5, -1, 800, 46, 1.4], ['cygnus', 80, 1, 1214, 80, 1.8],
  ['', 108, 8, 900, 60, 1.2], ['', 265, 1.5, 931, 40, 1.3], ['', 317.5, -3.5, 683, 30, 0.8], ['', 214, -12.5, 850, 34, 1]
].map(([id, l, b, d, r, k]) => ({ id, g: add(SUN_G, lb(l, b), d / 1000), r, k, d }));
// The Local Bubble, the space about the Sun that supernovae have emptied: its shell's radius 165 pc (Zucker et al. 2022, Nature 601, 334)
export const BUBBLE = 165;
