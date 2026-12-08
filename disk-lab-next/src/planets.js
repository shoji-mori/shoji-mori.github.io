// The planets as the visitor sets them: up to four slots of [a (au), on (1 or 0), m (Jupiter masses)], and the rules the first
// Disk Lab's page kept them by (its app.js, rounds 8 and 22a): orbits from the magnetosphere's truncation radius, 0.05 au, to 20 au
// and masses from 10 Earths to 3 Jupiters, each on a logarithmic slider of 1000 steps, rounded for reading; neighbours at least the
// model's mutual Hill rule apart (model/disk.js minRatio). A planet taken away keeps its slot, off, as the first page did (a slot's
// planet starts at its own azimuth, PLANETS.PHI0 of its place in the list: the others do not jump), and a new one takes the first
// free slot. Pure: the page's state goes through these, the model follows it.

import { minRatio } from './model/disk.js';
import { PLANETS_DEF, samePlanets, PL_A, PL_M } from './state.js';

export { PL_A, PL_M };
export const PL_MAX = 4;
const M_EARTH = 1 / 317.83;

// an orbit rounded to two figures below 10 au (three below 0.1 au), to 0.5 au beyond
export const roundA = (a) => { const k = a < 0.1 ? 1000 : a < 1 ? 100 : a < 10 ? 10 : 2; return Math.round(a * k) / k; };
export const aOf = (v) => roundA(PL_A[0] * Math.pow(PL_A[1] / PL_A[0], Number(v) / 1000));
export const sliderOfA = (a) => Math.round(1000 * Math.log(a / PL_A[0]) / Math.log(PL_A[1] / PL_A[0]));
export const fmtA = (a) => (a < 1 ? String(roundA(a)) : a < 10 ? a.toFixed(1) : String(Math.round(a)));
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
export const roomFor = (list, a, m = 1, skip = -1) => a >= PL_A[0] && a <= PL_A[1]
  && list.every((p, i) => i === skip || !p[1] || Math.max(a, p[0]) / Math.min(a, p[0]) >= minRatio(m, p[2] || 1));

// planet i moved to a: held between its neighbours
export function moved(list, i, a) {
  const out = copy(list);
  let lo = PL_A[0], hi = PL_A[1];
  out.forEach((p, j) => { if (j === i || !p[1]) return; const k = minRatio(out[i][2], p[2]); if (p[0] <= out[i][0]) lo = Math.max(lo, p[0] * k); else hi = Math.min(hi, p[0] / k); });
  const x = Math.min(hi, Math.max(lo, a)), k = x < 0.1 ? 1000 : x < 1 ? 100 : x < 10 ? 10 : 2;
  // (rounded for reading; where that steps past a neighbour's bound, rounded the other way, inside it)
  out[i][0] = [roundA(x), Math.floor(x * k) / k, Math.ceil(x * k) / k, x].find((v) => roomFor(out, v, out[i][2], i));
  return out;
}

// planet i made of mass m: as heavy as its neighbours leave room for, down the slider's steps one at a time (the first page's round
// 22a: stepping by a share and rounding again could hold a mass in place, and the loop never ended)
export function weighed(list, i, m) {
  const out = copy(list);
  let mm = m;
  if (!roomFor(out, out[i][0], mm, i)) { let v = sliderOfM(m); do mm = mOf(--v); while (v > 0 && !roomFor(out, out[i][0], mm, i)); }
  out[i][2] = Math.max(PL_M[0], mm);
  return out;
}

// a planet of a Jupiter's mass placed at R (au), in the first free slot: the new list, or why not ('full', 'noRoom')
export function placed(list, R) {
  const free = list.findIndex((p) => !p[1]);
  if (free < 0 && list.length >= PL_MAX) return 'full';
  const a = roundA(Math.min(PL_A[1], Math.max(PL_A[0], R)));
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

// The planets a place sets, or null where it leaves them (the first page's placeStateNow, its rounds 8 and 15a): the planet's place
// a Jupiter at 3 au, as its words say (the gap's outer wall behind it, lit by the star: a planet at 10 au has a tenth of that light
// on its wall, and its own disk alone sets the exposure); the millimetre place, whose words speak of the gap, one there first where
// none is on within its half-width, the others kept where there is room. Only the page's own planets are changed so (its Jupiter at
// 10 au, or none on): a visitor's, a link's or a scene's are kept, which the first page did not do (the owner's rule since: no
// setting of the visitor's lost), and the planet's place frames the first of them (places.js placeView).
export function placePlanets(place, list) {
  const J3 = [3, 1, 1];
  if (!place || !(!list.some((p) => p[1]) || samePlanets(list, PLANETS_DEF))) return null;
  if (place.id === 'planet') return [J3];
  if (place.id === 'mm' && !list.some((p) => p[1] && p[0] < place.fitW)) return [J3, ...copy(list.filter((p) => p[1] && roomFor([J3], p[0], p[2] || 1)))].slice(0, PL_MAX);
  return null;
}
