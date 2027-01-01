// What moves over the disk at each stage of "the physics of the disk" (places.js PROCESSES; story.js), as solids.js has it for "how planets form": drawn by
// its pen (solids.js Picture), each stage a function of its own time t (s) alone. From the wind on, the disk is cut open the whole way through, and
// what the cut shows changes: the regions, what ionizes the gas, how the magnetic field slips through it (face.js).
//
// The places are the model's: its field lines, its layer of accretion, its wind (model/disk3d-model.js), and the places that model/mhd.js AT names. For
// the eye, and said in the stages' words: the orbits and the flows are far quicker than in the time that goes by, the parcels that the MRI pulls apart far
// larger and farther apart than they are (its waves are shorter than the disk is thick), and the lines a few out of a field that fills the gas.

import { M } from '../model/disk.js';
import { AT, FASTEST, lost } from '../model/mhd.js';
import { rnd } from './marks.js';
import { clockOf, turnRate, wayIn } from './stagetime.js';

const { Hof, ss } = M, TAU = 2 * Math.PI, mix = (a, b, f) => a + (b - a) * f;
const TURN = [0.45, 0.95, 0.62], FLOW = [1, 0.7, 0.36], FIELD = [0.7, 0.83, 1];

// ---- angular momentum: a parcel of gas that loses it and goes in, beside one that keeps it
export const SPIN = { from: 10, to: 1 };
const spinWay = (pic, run) => pic.memo('way', () => wayIn(SPIN.from, SPIN.to, run, (R) => Math.pow(R, 0.8), (R) => turnRate(R, 10, 13)));

// ---- the MRI: how far apart the two parcels are (au) at the stage's time s: from too little to be seen, as fast as it grows at the most
// (model/mhd.js FASTEST: e^(3/4) for each radian of the orbit, 0.8 of a turn all in all), and then held. At 0.14 au, inside the hot, turbulent zone as the model
// has it by default (from the dust's edge, 0.08 au, to 0.21 au: disk3d-model.js R_HOT). Until 2026-12-30 at 0.42 au, when that zone went out to 0.66 au: every
// length of this stage and of the next is a third of what it was, and their views a third as far (places.js)
export const MRI = { R: 0.14, P: 13.5, wave: 0.0833, most: 0.04, full: 11.6 };
export const apart = (s) => MRI.most * Math.exp(-FASTEST.rate * TAU / MRI.P * Math.max(0, MRI.full - s));
// (a field line through the disk at the angle w about the star: straight, or bent by the two parcels it holds, one outward and behind, one inward and
// ahead; a: how far out; a place on it at the height z)
const bent = (pic, w, a, z) => { const d = a * Math.sin(TAU * z / MRI.wave) * (1 - ss(0.5, 0.95, Math.abs(z) / MRI.wave)), R = MRI.R + d; return pic.round(R, w - d / MRI.R, z); };

// ---- the wind: gas on the model's field lines, in the plane of the cut. x: to either side of the star; the way up is quicker the farther it has come
const FEET = [0.55, 0.9, 1.5, 2.4, 3.8, 6, 9.5];
const face = (o, x, z) => [o.across[0] * x, o.across[1] * x, z];
const line = (o, side, low, Rf, h) => face(o, side * M.fieldRP(Rf, h)[0], low * h);
function wind(pic, t, o, { n = 150, a = 0.9, far = 9, ink = 'flow', feet = FEET } = {}) {
  for (let i = 0; i < n; i++) {
    const Rf = feet[i % feet.length] * (0.88 + 0.26 * rnd(i, 1, 71)), T = 4.5 + 1.2 * Math.sqrt(Rf), go = rnd(i, 2, 71) + t / T, u = go - Math.floor(go), side = i & 1 ? 1 : -1, low = i & 2 ? -1 : 1, zb = M.zBase(Rf);
    const top = zb + Math.min(far, 1.6 + 3.2 * Rf), at = (v) => line(o, side, low, Rf, mix(0.92 * zb, top, Math.max(0, v) ** 1.9)), on = ss(0, 0.1, u) * (1 - ss(0.72, 1, u));
    pic.tail(Array.from({ length: 9 }, (_, j) => at(u - 0.013 * j)), ink, a * on, 1.6, true);
  }
}
// (some of the model's field lines on the cut, brighter than the others: feet)
const lines = (pic, o, feet, a = 0.8, far = 9) => { for (const Rf of feet) for (const side of [-1, 1]) for (const low of [-1, 1]) { const zb = M.zBase(Rf), top = zb + Math.min(far, 2 + 3 * Rf); pic.thread(Array.from({ length: 48 }, (_, j) => line(o, side, low, Rf, top * (j / 47) ** 1.4)), a, 1.1); } };
// ---- the layer that the wind's pull lets fall in, on both faces of the disk (M.zAccHJS)
function inflow(pic, t, o, { n = 240, a = 0.95, lo = 0.75, hi = 11 } = {}) {
  const go1 = pic.memo('inflow', () => wayIn(hi, lo, 1, (R) => Math.pow(R, 0.9), () => 0));
  for (let i = 0; i < n; i++) {
    const T = 11, go = rnd(i, 1, 72) + t / T, u = go - Math.floor(go), side = i & 1 ? 1 : -1, low = i & 2 ? -1 : 1, off = 0.55 * M.ACC.W * (2 * rnd(i, 3, 72) - 1);
    const at = (v) => { const [R] = go1(v); return face(o, side * R, low * (M.zAccHJS(R) + off) * Hof(R)); }, on = ss(0, 0.06, u) * (1 - ss(0.94, 1, u));
    pic.tail(Array.from({ length: 8 }, (_, j) => at(u - 0.007 * j)), 'flow', a * on, 1.9, true);
  }
}
// ---- turbulence on the cut: gas that is carried round and round, and by and by inward; where: from-to au, up to how many scale heights
function stirred(pic, t, o, { n = 70, lo, hi, high, a = 0.8, seed = 73, size = 1 }) {
  for (let i = 0; i < n; i++) {
    const T = 6 + 3 * rnd(i, 1, seed), go = rnd(i, 2, seed) + t / T, k = Math.floor(go), u = go - k, side = i & 1 ? 1 : -1, R0 = lo * Math.pow(hi / lo, rnd(i, k, seed + 1)), z0 = high * (2 * rnd(i, k, seed + 2) - 1), w = (i & 4 ? 1 : -1) * (1.6 + rnd(i, 3, seed)), r = (0.3 + 0.35 * rnd(i, 4, seed)) * size, ph = TAU * rnd(i, k, seed + 3);
    const at = (v) => { const s = v * T, R = R0 * (1 - 0.1 * v), H = Hof(R); return face(o, side * (R + r * H * Math.cos(w * s + ph)), (z0 + 0.8 * r * Math.sin(w * s + ph)) * H); };
    pic.tail(Array.from({ length: 9 }, (_, j) => at(u - 0.055 / T * j)), 'flow', a * ss(0, 0.15, u) * (1 - ss(0.85, 1, u)), 1.3, true);
  }
}
// which way is away from the eye, along the disk (the cut's face goes across it)
const behind = (pic, o) => { const n = [-o.across[1], o.across[0]], e = pic.eye.pos; return n[0] * e[0] + n[1] * e[1] > 0 ? [-n[0], -n[1]] : n; };
const spotAt = (id, o, side = 1) => { const [R, zh] = AT[id]; return face(o, side * R, zh * Hof(R)); };

const under = (pic, t, o) => { inflow(pic, t, o, { n: 180, a: 0.5 }); wind(pic, t, o, { n: 80, a: 0.45 }); };

export const PROCESSES = {
  // two parcels of gas on one orbit: the one keeps its angular momentum and goes round for ever, the other hands it on, outward, and comes in
  spin(pic, t, o) {
    const { s, u, fade } = clockOf('spin', t), run = 15, way = spinWay(pic, run), w0 = 2.4, w1 = way(1)[1], own = (R) => turnRate(R, 10, 13);
    pic.ring(SPIN.from, 'orbit', 0.55, 1);
    const A = pic.round(SPIN.from, w0 + 2.3 + own(SPIN.from) * s);
    pic.tail(Array.from({ length: 22 }, (_, j) => pic.round(SPIN.from, w0 + 2.3 + own(SPIN.from) * s - 0.03 * j)), 'gas', 0.85 * fade, 2.2); pic.glow(A, 9, 0.9 * fade, 'gas'); pic.dot(A, 3.4, 'plain', fade);
    const [R, ph] = way(u), at = (v) => { const [r, p] = way(Math.max(0, v)); return pic.round(r, w0 + p); }, P = pic.round(R, w0 + ph + (s > run ? own(SPIN.to) * (s - run) : 0));
    pic.path(Array.from({ length: 160 }, (_, j) => at(u * (1 - j / 159))), 'flow', 0.34 * fade, 1);
    pic.tail(Array.from({ length: 26 }, (_, j) => at(u - 0.0052 * j)), 'flow', 0.95 * fade, 2.6); pic.glow(P, 11, fade, 'flow'); pic.dot(P, 3.8, 'plain', fade);
    // (what it loses goes out through the gas: arcs that set out from where it was)
    for (let k = 0; k < 11; k++) {
      const from = 0.6 + 1.35 * k, e = s - from; if (e < 0 || e > 3.6 || from > run) continue;
      const [r0, p0] = way(from / run), r = r0 * Math.pow(26 / r0, ss(0, 1, e / 3.6) ** 0.9), c = w0 + p0 + own(r) * e * 0.5;
      pic.band(Array.from({ length: 25 }, (_, j) => pic.round(r, c + 0.85 * (j / 24 - 0.5))), 1.5, TURN, 0.8 * fade * ss(0, 0.5, e) * (1 - ss(2, 3.6, e)));
    }
    pic.word(A, o.words.keeps, 13); if (R > 2.2) pic.word(P, o.words.loses, 13, 'flow');
    if (s > 2 && fade > 0.5) pic.middle(pic.round(19, 0.05), o.words.momentum, 'turn');
    pic.spot = P; pic.tell = { r: R, lost: lost(SPIN.from, R) };
  },
  // two parcels held together by a field line: the outer lags, the inner runs ahead, and the line between them pulls the one on and the other back
  mri(pic, t, o) {
    const { s, fade } = clockOf('mri', t), a = apart(s), spin = TAU / MRI.P, end = -0.3 - spin * MRI.full, n = 9;
    pic.ring(MRI.R, 'orbit', 0.4, 1, [4, 5]);
    for (let k = n - 1; k >= 0; k--) {
      const hero = !k, w = end + spin * s + TAU * k / n, A = hero ? a : a * (0.45 + 0.5 * rnd(k, 1, 74)), f = hero ? 1 : 0.42;
      pic.thread(Array.from({ length: 61 }, (_, j) => bent(pic, w, A, 0.12 * (j / 60 - 0.5) * 1.3)), (hero ? 1 : 0.5) * fade, hero ? 1.5 : 1, hero ? 1.6 : 1);
      for (const [g, ink] of [[1, 'gas'], [-1, 'flow']]) {
        const P = bent(pic, w, A, g * MRI.wave / 4), R = MRI.R + g * A;
        // (its way: at the rate that its orbit has, which it has left behind or run ahead of)
        if (hero) pic.tail(Array.from({ length: 24 }, (_, j) => { const b = apart(s - 0.07 * j), q = bent(pic, end + spin * (s - 0.07 * j), b, g * MRI.wave / 4); return q; }), ink, 0.8 * fade, 2.4, true);
        pic.glow(P, hero ? 12 : 7, (hero ? 0.95 : 0.4) * fade, ink); pic.dot(P, hero ? 4.4 : 2.4, ink, f * fade);
        if (hero && a > 0.015) { if (g > 0) pic.middle([P[0], P[1], P[2] - 0.0183], o.words.outer, ink); else pic.word(P, o.words.inner, 13, ink); }
        if (hero && a > 0.01) { const w1 = w - g * A / MRI.R, h = g * MRI.wave / 4, k1 = 0.35 * ss(0.01, 0.03, a); pic.arrow(pic.round(R, w1, h), pic.round(R, w1 + g * k1, h), 'field', 0.9 * fade); }
      }
      if (hero) pic.spot = pic.round(MRI.R, w, 0);
    }
    if (s > 1.2 && a < 0.0167) pic.word(bent(pic, end + spin * s, a, 0.0633), o.words.line, 9);
    pic.tell = { turns: s / MRI.P, a, x: apart(s) / apart(0) };
  },
  // the MRI full grown: the lines a tangle that never rests, the gas by and by in, its angular momentum out
  eddy(pic, t, o) {
    const on = ss(0.2, 4, t), own = (R) => turnRate(R, MRI.R, MRI.P);
    for (let k = 0; k < 26; k++) {
      const R0 = 0.0667 + 0.1733 * rnd(k, 1, 75), w0 = TAU * k / 26 + own(R0) * t, c = [1, 2, 3, 4].map((m) => [m, (0.6 + rnd(k, m, 76)) / m ** 0.8, TAU * rnd(k, m, 77), (0.5 + 0.5 * rnd(k, m, 78)) * (k & m ? 1 : -1)]);
      const q = (z, d) => c.reduce((x, [m, g, p, v]) => x + g * Math.sin(TAU * m * z / 0.1133 + p + d + v * t), 0), H = 0.0283;
      pic.thread(Array.from({ length: 49 }, (_, j) => { const z = H * (2 * j / 48 - 1), e = on * (1 - 0.65 * Math.abs(z / H)), R = R0 * (1 + 0.075 * e * q(z, 0)); return pic.round(R, w0 + 0.16 * e * q(z, 1.7), z); }), k % 4 ? 0.42 : 0.85, k % 4 ? 0.85 : 1.15);
    }
    // (the gas and the lines go round as fast as each other at one radius, and the faster the nearer to the star. In to 0.055 au: the gas goes on past the dust's edge to
    // the star's magnetosphere, 0.05 au)
    const go1 = pic.memo('in', () => wayIn(0.26, 0.055, 1, (R) => R, own));
    for (let i = 0; i < 130; i++) {
      const T = 13, go = rnd(i, 1, 79) + t / T, turn = Math.floor(go), u = go - turn, a0 = TAU * rnd(i, turn, 80), v1 = 1.5 + 2 * rnd(i, 2, 79), p = TAU * rnd(i, 3, 79);
      const at = (v) => { const [R, ph] = go1(v), e = 0.05 * on * Math.sin(v1 * v * T + p); return pic.round(R * (1 + e), a0 + ph * T + 0.6 * Math.cos(v1 * v * T + p) * on * 0.12, 0.35 * Hof(R) * Math.sin(1.3 * v1 * v * T + 2 * p)); };
      pic.tail(Array.from({ length: 10 }, (_, j) => at(Math.max(0, u - 0.0085 * j))), 'flow', (0.3 + 0.55 * on) * ss(0, 0.06, u) * (1 - ss(0.93, 1, u)), 1.9, true);
    }
    for (let k = 0; k < 6; k++) { const e = ((t / 5.4 + k / 6) % 1), r = 0.0733 * Math.pow(1.35 / 0.22, e), c = 2.4 * k + own(r) * t * 0.6; pic.band(Array.from({ length: 21 }, (_, j) => pic.round(r, c + 0.8 * (j / 20 - 0.5))), 1.5, TURN, 0.6 * on * ss(0, 0.15, e) * (1 - ss(0.7, 1, e))); }
    pic.spot = pic.round(MRI.R, -0.9 + own(MRI.R) * 0.2 * t);
    if (t > 2) { pic.middle(pic.round(0.1833, -1.15), o.words.inward, 'flow'); pic.middle(pic.round(0.3067, -0.36), o.words.outward, 'turn'); }
  },
  // gas on field lines that lean outward and go round with the disk: flung up and out
  sling(pic, t, o) {
    lines(pic, o, [0.8, 1.5, 2.4, 3.8], 0.85);
    wind(pic, t, o, { n: 210, a: 1 });
    const Rf = 2.4, zb = M.zBase(Rf), side = o.left ? 1 : -1; pic.spot = line(o, side, 1, Rf, 1.02 * zb);
    pic.middle(face(o, -side * 5.2, 5.6), o.words.wind, 'flow'); pic.word(line(o, side, 1, 1.5, 5.4), o.words.line, 11, 'field');
  },
  // the wind takes the angular momentum; the thin layer from which it does falls in, over gas that hardly moves. The field lines are the model's (its
  // rotation has wound them up), out of the upper face of the half that is left, and go round with it
  brake(pic, t, o) {
    const side = o.left ? 1 : -1, back = behind(pic, o), on = (a, r, z) => [r * (Math.cos(a) * o.across[0] + Math.sin(a) * back[0]), r * (Math.cos(a) * o.across[1] + Math.sin(a) * back[1]), z], way = back[1] * o.across[0] - back[0] * o.across[1] > 0 ? 1 : -1, seen = (a) => ss(0.02, 0.3, Math.sin(a));   // (a: from the cut's one side, about the star behind it, to its other; way: whether the disk goes round so)
    const RF = 3, zb = M.zBase(RF), z0 = M.zAccHJS(RF) * Hof(RF), rate = TAU / 34, N = 9;
    inflow(pic, t, o, { n: 240 }); wind(pic, t, o, { n: 70, a: 0.55, ink: 'turn' });
    // (the gas of that layer over the whole upper face: round, and in)
    const go1 = pic.memo('spiral', () => wayIn(9, 0.8, 1, (R) => Math.pow(R, 0.9), (R) => 11 * turnRate(R, RF, 17)));
    for (let i = 0; i < 260; i++) {
      const T = 11, go = rnd(i, 1, 82) + t / T, k = Math.floor(go), u = go - k, a0 = TAU * rnd(i, k, 83), at = (v) => { const [R, ph] = go1(Math.max(0, v)); return [a0 + way * ph, R]; }, [a, R] = at(u);
      if (Math.sin(a) < 0.03) continue;
      pic.tail(Array.from({ length: 9 }, (_, j) => { const [b, r] = at(u - 0.0055 * j); return on(b, r, M.zAccHJS(r) * Hof(r)); }), 'flow', 0.9 * seen(a) * ss(0, 0.06, u) * (1 - ss(0.92, 1, u)), 1.7, true);
    }
    for (let k = 0; k < N; k++) {
      const a0 = TAU * k / N + way * rate * t, top = zb + 2.1, at = (v) => { const h = mix(z0, top, v ** 1.5), [R, ph] = M.fieldRP(RF, h); return [a0 + way * ph, R, h]; };
      const Q = Array.from({ length: 44 }, (_, j) => at(j / 43)), lit = Q.map(([a]) => seen(a));
      // (piece by piece, for it is seen only where it stands over the half that is left)
      for (let j = 0; j < 43; j += 2) { const f = Math.min(lit[j], lit[Math.min(43, j + 2)]) * (1 - 0.75 * (j / 43) ** 2); if (f > 0.03) pic.thread(Q.slice(j, j + 3).map(([a, r, h]) => on(a, r, h)), 0.95 * f, 1.15, 1.4); }
      for (let m = 0; m < 3; m++) { const v = (t / 4.2 + m / 3 + 0.37 * k) % 1, [a] = at(v); pic.tail(Array.from({ length: 8 }, (_, j) => { const [b, r, h] = at(Math.max(0, v - 0.016 * j)); return on(b, r, h); }), 'turn', seen(a) * ss(0, 0.1, v) * (1 - ss(0.7, 1, v)), 2.6, true); }
      if (lit[0] > 0.05) { const P = on(a0, RF, z0); pic.glow(P, 7, 0.8 * lit[0], 'flow'); pic.dot(P, 2.6, 'plain', lit[0]); }
    }
    pic.spot = on(side > 0 ? 0.95 : Math.PI - 0.95, RF, z0);
    pic.middle(face(o, -side * 4.3, 4.4), o.words.carried, 'turn'); pic.middle(face(o, side * 4.3, -0.04), o.words.dead, 'plain'); pic.middle(face(o, side * 4.1, -(M.zAccHJS(4.1) + 2.4) * Hof(4.1)), o.words.layer, 'flow');
  },
  // where the few charged particles come from: the cut shows it, and the ionization's own marks move over it (marks.js)
  ions(pic, t, o) {
    const side = o.left ? 1 : -1; pic.spot = spotAt('ions', o, side);
    pic.middle(face(o, side * 6.4, 5.2), o.words.fuv, 'plain'); pic.middle(face(o, side * 4.4, 3.1 * Hof(4.4)), o.words.xray, 'plain'); pic.middle(face(o, side * 7.4, 0.35), o.words.cosmic, 'plain');
  },
  // how well the gas and the field are held together: the cut's face is bright where they are (SLIP)
  tied(pic, t, o) {
    const side = o.left ? 1 : -1; under(pic, t, o); pic.spot = spotAt('tied', o, side);
    pic.middle(face(o, side * 5, 3.75 * Hof(5)), o.words.firm, 'plain'); pic.middle(pic.spot, o.words.loose, 'plain', -21);   // (clear of the ring, however small the picture)
  },
  // the three ways in which the field slips: the cut's face brings out where each is the strongest (SLIP), under the wind and the layer that falls in
  ohm(pic, t, o) {
    const side = o.left ? 1 : -1; pic.spot = spotAt('ohm', o, side);
    pic.middle(face(o, side * 0.86, -0.2), o.words.ohm, 'plain'); pic.word(face(o, side * 0.2, 0.1), o.words.hot, 9, 'plain');
    stirred(pic, t, o, { n: 70, lo: 0.13, hi: 0.52, high: 1.8, size: 1.1 }); inflow(pic, t, o, { n: 150, a: 0.55, lo: 0.6, hi: 3 });
  },
  hall(pic, t, o) { const side = o.left ? 1 : -1; under(pic, t, o); pic.spot = spotAt('hall', o, side); pic.middle(face(o, side * 5, -1.7), o.words.hall, 'plain'); },
  ambi(pic, t, o) { const side = o.left ? 1 : -1; under(pic, t, o); pic.spot = spotAt('ambi', o, side); pic.middle(face(o, side * 5, 2.5), o.words.ambi, 'plain'); },
  // all of it: turbulence where the gas is coupled to the field, a wind and a layer under it where it is not
  zones(pic, t, o) {
    const side = o.left ? 1 : -1;
    inflow(pic, t, o, { n: 220, hi: 12, a: 0.8 }); wind(pic, t, o, { n: 130, a: 0.7, ink: 'turn' }); stirred(pic, t, o, { n: 60, lo: 0.13, hi: 0.52, high: 1.8 });
    pic.spot = spotAt('zones', o, side);
    pic.middle(face(o, -side * 5.2, 5.4), o.words.wind, 'turn'); pic.middle(face(o, side * 5.6, -(M.zAccHJS(5.6) + 2) * Hof(5.6)), o.words.layer, 'flow'); pic.middle(face(o, 0, -0.75), o.words.churn, 'flow');
  }
};

// what the dust layer shows under each (solids.js BED), and how much it dims the disk
const SHEAR = { flux: 0.5, shade: [0.1, 0.32, 0.84, 0.4] }, CUT = { n: 0, shade: [0, 0, 0, 1] };
export const BEDS = {
  spin: { lo: 0.6, hi: 50, R0: 10, P: 13, ...SHEAR }, mri: { lo: 0.04, hi: 0.87, R0: MRI.R, P: MRI.P, ...SHEAR, flux: 0.4 }, eddy: { lo: 0.04, hi: 0.87, R0: MRI.R, P: MRI.P, ...SHEAR, flux: 0.3 },
  sling: CUT, brake: CUT, ions: CUT, tied: CUT, ohm: CUT, hall: CUT, ambi: CUT, zones: CUT
};
// what the cut's face brings out where a stage tells of one way in which the field slips (shaders.js mhdFace): Ohm's, Hall's, the ambipolar one, and where it hardly slips;
// or (the first below 0) how well the two are held together, by whichever way
export const SLIP = { tied: [-1, 0, 0, 0], ohm: [1, 0, 0, 0.75], hall: [0, 1, 0, 0], ambi: [0, 0, 1, 0] };
// how much of its paint over the wind the regions' face keeps (its flat colour stood before the lines and the gas that this stage is about, with a dark band along the axis)
export const VEIL = { brake: 0 };
export { FIELD, FLOW, TURN };
