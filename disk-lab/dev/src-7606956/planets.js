// The planets as the visitor sets them: up to four slots of [a (au), on (1 or 0), m (Jupiter masses)], and the rules the first
// Disk Lab's page kept them by (its app.js, rounds 8 and 22a): orbits from the magnetosphere's truncation radius, 0.05 au, to 20 au
// (since 2026-12-29 to two thirds of the disk's radius where that is more: orbitMax) and masses from 10 Earths to 3 Jupiters, each on a logarithmic slider of 1000 steps, rounded for reading; neighbours at least the
// model's mutual Hill rule apart (model/disk.js minRatio). A planet taken away keeps its slot, off, as the first page did (a slot's
// planet starts at its own azimuth, PLANETS.PHI0 of its place in the list: the others do not jump), and a new one takes the first
// free slot. Pure: the page's state goes through these, the model follows it.

import { minRatio } from './model/disk.js';
import { PLANETS_DEF, PL_A, PL_M } from './state.js';
import { parValue } from './params.js';

export { PL_A, PL_M };
export const PL_MAX = 4;
const M_EARTH = 1 / 317.83;

// The outermost orbit in a disk with the parameters par: the edge of its pebbles, two thirds of its radius (model/disk.js R_PEB: 20 au of
// the default's 30, the old page's limit), and never less than those 20 au, so that the default planet at 10 au stays free in a small disk.
export const orbitMax = (par) => Math.min(PL_A[1], Math.max(20, roundA(parValue(par, 'rOut') / 1.5)));
// an orbit rounded to two figures below 10 au (three below 0.1 au), to 0.5 au beyond, to 1 au beyond 50
const stepsA = (a) => (a < 0.1 ? 1000 : a < 1 ? 100 : a < 10 ? 10 : a < 50 ? 2 : 1);
export const roundA = (a) => { const k = stepsA(a); return Math.round(a * k) / k; };
export const aOf = (v, hi = 20) => roundA(PL_A[0] * Math.pow(hi / PL_A[0], Number(v) / 1000));
export const sliderOfA = (a, hi = 20) => Math.round(1000 * Math.log(a / PL_A[0]) / Math.log(hi / PL_A[0]));
// Keep the selectable half-au steps visible on the slider and the placement receipt.
export const fmtA = (a) => (a >= 1 && a < 10 ? a.toFixed(1) : String(a <= PL_A[1] ? roundA(a) : Math.round(a)));
// a mass in whole Earth masses below 0.1 M_J, else to two figures
export const roundM = (m) => (m < 0.1 ? Math.round(m / M_EARTH) * M_EARTH : +m.toPrecision(2));
export const mOf = (v) => roundM(PL_M[0] * Math.pow(PL_M[1] / PL_M[0], Number(v) / 1000));
export const sliderOfM = (m) => Math.round(1000 * Math.log(m / PL_M[0]) / Math.log(PL_M[1] / PL_M[0]));
// the mass for reading: [number, unit, its subscript] (M⊕, or M with J below)
export const fmtM = (m) => (m < 0.1 - 1e-9 ? [String(Math.round(m / M_EARTH)), 'M', '⊕'] : [String(+m.toPrecision(2)), 'M', 'J']);

const copy = (list) => list.map((p) => [...p]);
// (slots left off at the end are dropped)
const trimmed = (list) => { const out = copy(list); while (out.length && !out[out.length - 1][1]) out.pop(); return out; };

// is there room for a planet of mass m at a, apart from the planets on (but the one at `skip`)?
export const roomFor = (list, a, m = 1, skip = -1, hi = PL_A[1]) => a >= PL_A[0] && a <= hi
  && list.every((p, i) => i === skip || !p[1] || Math.max(a, p[0]) / Math.min(a, p[0]) >= minRatio(m, p[2] || 1));

// planet i moved to a: held between its neighbours and within hi
export function moved(list, i, a, hi = 20) {
  const out = copy(list);
  let lo = PL_A[0];
  out.forEach((p, j) => {
    if (j === i || !p[1]) return;
    const k = minRatio(out[i][2], p[2]), here = out[i][0];
    // A shared link may start two planets at the same radius. Let the visitor
    // separate them in either direction without crossing a distinct orbit.
    if (p[0] < here || (p[0] === here && a >= here)) lo = Math.max(lo, p[0] * k);
    else hi = Math.min(hi, p[0] / k);
  });
  // Some imported configurations leave no legal interval. Keep the original
  // slot until a neighbour is moved instead of losing its radius altogether.
  if (lo > hi) return out;
  const x = Math.min(hi, Math.max(lo, a)), k = stepsA(x);
  // (rounded for reading; where that steps past a neighbour's bound, rounded the other way, inside it)
  out[i][0] = [roundA(x), Math.floor(x * k) / k, Math.ceil(x * k) / k, x].find((v) => roomFor(out, v, out[i][2], i)) ?? out[i][0];
  return out;
}

// planet i made of mass m: as heavy as its neighbours leave room for, down the slider's steps one at a time (the first page's round
// 22a: stepping by a share and rounding again could hold a mass in place, and the loop never ended)
export function weighed(list, i, m) {
  const out = copy(list);
  if (!roomFor(out, out[i][0], PL_M[0], i)) return out; // the orbits must be separated first
  let mm = m;
  if (!roomFor(out, out[i][0], mm, i)) { let v = sliderOfM(m); do mm = mOf(--v); while (v > 0 && !roomFor(out, out[i][0], mm, i)); }
  out[i][2] = Math.max(PL_M[0], mm);
  return out;
}

// a planet of a Jupiter's mass placed at R (au), in the first free slot: the new list, or the reason placement failed
export function placed(list, R, hi = 20) {
  const free = list.findIndex((p) => !p[1]);
  if (free < 0 && list.length >= PL_MAX) return 'full';
  // A tap can fall well outside the disk. Check before rounding so a miss
  // never creates a planet on the innermost or outermost allowed orbit.
  if (!Number.isFinite(R) || R < PL_A[0] || R > hi) return 'orbitRange';
  const a = roundA(R);
  if (!roomFor(list, a, 1)) return 'noRoom';
  const out = copy(list);
  if (free >= 0) out[free] = [a, 1, 1]; else out.push([a, 1, 1]);
  return out;
}

// planet i taken away (its slot kept, off)
export function removed(list, i) {
  const out = copy(list);
  if (out[i]) out[i][1] = 0;
  return trimmed(out);
}

// The planets a place sets, or null where it leaves them: the planet's place and the millimetre place, whose words speak of one, the
// page's own (its Jupiter at 10 au) where none is on. The disk is otherwise the same at every place, with the planets the visitor, a
// link or a scene has given it: the planet picked in a picture is the one the eye goes to, and the disk seen whole again is the one
// seen at first. (The first page's placeStateNow, its rounds 8 and 15a, put a Jupiter at 3 au in the place of its own, whose gap was
// too dark at 10 au in the pictures of then.)
export function placePlanets(place, list) {
  return place && (place.id === 'planet' || place.id === 'mm') && !list.some((p) => p[1]) ? copy(PLANETS_DEF) : null;
}
