// The small graphs of "the physics of the disk" (places.js PROCESSES), one to a stage, as plot.js has them for "how planets form": curves of the standard
// theory and of this model's own gas (model/mhd.js, model/coupling.js). What they are measured against is grey.

import { M } from './model/disk.js';
import { hall } from './model/coupling.js';
import { MHD } from './engine/face.js';
import { slung } from './engine/plasma.js';
import { AT, energy, fieldAt, gasAt, inTime, lost, pair, rhoMid, sizeAt, spreadTime, SPREAD } from './model/mhd.js';
import { AU, B, decades, f1, Frame, GAS, H, L, R, REF, SOLID, T, W, wide, years } from './plotframe.js';
import { SPIN } from './engine/processes.js';

const M_H = 1.6726e-24, X = 1.4;   // (g to each hydrogen nucleus, helium with it)
const nuclei = (rho) => rho / (X * M_H);
const keep = new Map(), once = (k, make) => { if (!keep.has(k)) keep.set(k, make()); return keep.get(k); };
// the heights over the midplane, scale heights; from a little below 0, so that the ring about what is followed there leaves the axis' numbers free
const HEIGHTS = { lo: -0.15, hi: 5, at: [0, 1, 2, 3, 4, 5].map((v) => [v, String(v)]), log: false };
const line = (d, col, w = 1, dash = '') => `<path d="${d}" stroke="${col}" stroke-width="${w}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;

// Which of the three effects rules, by the gas's density and the field: the lines where an electron and where an ion turns once (a radian) between two knocks. The colours
// are the cut's own (engine/face.js MHD)
function regimes(w, id) {
  // (the model's midplane, from 0.3 to 60 au. Its field is under 10 G there but where the hot, turbulent zone, whose own field is stronger, reaches past 0.3 au, with more than 1.7e-7
  // solar masses a year: 22 G at 1e-6, 69 with alpha 0.1, and the axis goes a decade higher)
  const mid = (r) => [nuclei(rhoMid(r)), fieldAt(r)], rs = Array.from({ length: 60 }, (_, j) => 0.3 * Math.pow(200, j / 59)), top = rs.some((r) => fieldAt(r) > 10) ? 2 : 1;
  const f = new Frame({ lo: 1e8, hi: 1e16, at: decades(8, 16, 2) }, { lo: 1e-3, hi: Math.pow(10, top), at: decades(-3, top) }, w.density, w.field), T0 = 100;
  const at = (k) => { const h = hall(1, X * M_H, T0)[k]; return (n) => n / h; }, [e, i] = [at('e'), at('i')], area = (lo, hi, col) => {
    const N = 60, xs = Array.from({ length: N + 1 }, (_, j) => 1e8 * Math.pow(1e8, j / N)), y = (fn, n) => Math.min(H - B, Math.max(T, f.Y(fn(n))));
    return `<path d="M${xs.map((n) => `${f1(f.X(n))} ${f1(y(hi, n))}`).join('L')}L${[...xs].reverse().map((n) => `${f1(f.X(n))} ${f1(y(lo, n))}`).join('L')}Z" style="fill:${col};fill-opacity:.3;stroke:none"/>`;
  };
  f.out.unshift(area(i, () => 1e9, MHD.ambi), area(e, i, MHD.hall), area(() => 1e-9, e, MHD.ohm));
  for (const fn of [e, i]) f.curve(fn, REF, { w: 1 });
  f.out.push(line(f.path(rs.map(mid)), '#fff', 1.6));
  for (const r of [1, 10]) { const [n, b] = mid(r); f.out.push(f.dot(n, b, '#fff', 2.2), f.word(f.X(n) + 5, f.Y(b) + 11, `${r} au`)); }
  f.say(f.X(1.6e8), f.Y(2.6), w.ambi); f.say(f.X(2.6e14), f.Y(2), w.hall, 'middle'); f.say(W - R - 3, f.Y(1.7e-3), w.ohm, 'end');
  const [r, zh] = AT[id], g = gasAt(r, zh); f.out.push(f.followed(nuclei(g.rho), g.B));
  return f;
}

export const PHYSICS = {
  // the angular momentum of an orbit, and the parcel that comes in along it; one that keeps its own stays where it is
  spin(w) {
    const l = (r) => Math.sqrt(r), f = new Frame({ lo: 0.6, hi: 20, at: AU.slice(1, 4) }, { lo: 0, hi: 4.6, at: [[1, '1'], [2, '2'], [3, '3'], [4, '4']], log: false }, w.orbit, w.momentum), { from, to } = SPIN;
    f.out.push(line(`M${f1(f.X(to))} ${f1(f.Y(l(to)))}V${f1(f.Y(l(from)))}`, SOLID, 1.4), line(`M${f1(f.X(to))} ${f1(f.Y(l(from)))}H${f1(f.X(from))}`, REF, 1, '2 3'), f.word(f.X(to) + 6, f.Y(2.35), w.lose(Math.round(100 * lost(from, to)))), f.word(f.X(2.2), f.Y(l(from)) - 5, w.keep, 'start', 'ref'));
    f.curve(l, GAS); f.out.push(f.dot(from, l(from), GAS, 3.2));
    f.now = ({ r }) => (r ? f.followed(r, l(r), SOLID) : '');
    return f;
  },
  // how far apart the two parcels are, over what they were: with the field between them, and without
  mri(w) {
    const f = new Frame({ lo: 0, hi: 1.1, at: [[0, '0'], [0.25, '¼'], [0.5, '½'], [0.75, '¾'], [1, '1']], log: false }, { lo: 0.4, hi: 300, at: [[1, '1'], [10, '10'], [100, '100']] }, w.turns, w.apart), far = (K, start) => (u) => Math.abs(pair(u, K, start)[0]);   // (away from the star: along the orbit two free ones part too, for the outer goes round slower)
    f.curve(far(0, [1, -1, 0, -1.5]), REF, { dash: true, w: 1.4 }); f.curve(far(), GAS);
    f.say(f.X(0.62), f.Y(35), w.tied, 'end'); f.say(f.X(1.08), f.Y(far(0, [1, -1, 0, -1.5])(1.08)) + 13, w.free, 'end', 'ref');
    f.now = ({ turns, x }) => (x ? f.followed(Math.min(turns, 0.86), x, SOLID) : '');
    return f;
  },
  // how long the gas at 10 au takes to go in, R^2 / nu, by how strong the turbulence is; and how long disks live. (Until build 36 with a band for `most observations`, at
  // alpha below 1e-3: the widths of lines that it was from tell of the gas beyond 30 au and high up, and of alpha below 1e-2 or so: Flaherty et al. 2020)
  eddy(w) {
    const f = new Frame({ lo: 1e-5, hi: 1e-1, at: decades(-5, -1) }, { lo: 1e4, hi: 1e9, at: years(w, 4, 9).filter((_, i) => i % 2 === 0 || w.ticks == null) }, w.alpha, w.time), box = (x0, x1, y0, y1, cls) => `<rect x="${f1(f.X(x0))}" y="${f1(f.Y(y1))}" width="${f1(f.X(x1) - f.X(x0))}" height="${f1(f.Y(y0) - f.Y(y1))}" class="${cls}"/>`;
    f.out.unshift(box(1e-5, 1e-1, 1e6, 1e7, 'late'));
    f.say(W - R - 3, f.Y(1e7) + 10, w.life, 'end', 'ref');
    f.curve((a) => inTime(10, a), GAS); for (const a of [1e-4, 1e-2]) f.out.push(f.dot(a, inTime(10, a), GAS, 3)); f.out.push(f.followed(1e-3, inTime(10, 1e-3), SOLID)); f.say(f.X(1e-3) - 8, f.Y(inTime(10, 1e-3)) + 16, w.need, 'end');
    return f;
  },
  // the energy of gas on a straight line, along it: it falls away from the foot only where the line leans by more than 30 degrees
  sling(w) {
    const f = new Frame({ lo: 0, hi: 1.5, at: [[0, '0'], [0.5, '0.5'], [1, '1'], [1.5, '1.5']], log: false }, { lo: -1.1, hi: 0.25, at: [[-1, '−1'], [-0.5, '−0.5'], [0, '0']], log: false }, w.along, w.energy), rel = (d) => (s) => energy(s, d * Math.PI / 180) - energy(0, d * Math.PI / 180);
    f.curve(rel(15), GAS); f.curve(rel(30), REF, { w: 1.6 }); f.curve(rel(45), SOLID);
    f.say(f.X(0.92), f.Y(rel(15)(0.92)) - 7, w.back, 'middle'); f.say(f.X(1.46), f.Y(rel(30)(1.46)) - 6, w.edge, 'end', 'ref'); f.say(f.X(0.86), f.Y(rel(45)(0.86)) + 14, w.out, 'end');
    // (the gas on the steeper one, on its way: one of the magnifier's)
    f.now = ({ s }) => { const x = slung(s); return x == null ? '' : f.followed(x, rel(45)(x), SOLID); };
    return f;
  },
  // the size of the disk as its gas goes in: turbulence hands the angular momentum on within it, a wind takes it away
  brake(w) {
    const f = new Frame({ lo: 0, hi: 10, at: [[0, '0'], [2.5, '2.5'], [5, '5'], [7.5, '7.5'], [10, '10']], log: false }, { lo: 0, hi: 130, at: [[0, '0'], [30, '30'], [60, '60'], [90, '90'], [120, '120']], log: false }, w.year, w.size), size = (turbulent) => (t) => SPREAD.R0 * sizeAt(t * 1e6, turbulent);
    f.curve(size(true), GAS, { n: 40 }); f.curve(size(false), SOLID, { n: 4 });
    f.say(f.X(5.4), f.Y(size(true)(5.4)) - 9, w.turbulent, 'end'); f.say(f.X(9.9), f.Y(SPREAD.R0) + 15, w.wind, 'end');
    f.now = ({ s }) => { const t = 10 * (s % 12) / 12; return f.dot(t, size(true)(t), GAS, 3.2) + f.followed(t, SPREAD.R0, SOLID); };
    return f;
  },
  // how many electrons there are for each molecule at 5 au, by the height
  ions(w) {
    const [r] = AT.ions, f = new Frame(HEIGHTS, { lo: 1e-15, hi: 1e-4, at: decades(-15, -5, 2) }, w.height, w.share), g = (zh) => gasAt(r, zh), xe = (zh) => g(zh).xe;
    f.curve(xe, GAS, { from: 0, n: 200 });
    f.say(f.X(0.2), f.Y(xe(0)) - 9, w.slr); f.say(f.X(1.2), f.Y(xe(1.2)) + 15, w.cosmic); f.say(f.X(3.75), f.Y(3e-5) + 11, w.fuv, 'end'); f.say(f.X(2.85), f.Y(xe(2.85)) - 9, w.xray, 'end');
    f.out.push(f.followed(0, xe(0), SOLID));
    return f;
  },
  // how well the gas and the field are held together there: the Elsasser number of the three ways of slipping together, by the height, and 1
  tied(w) {
    const [r] = AT.tied, f = new Frame(HEIGHTS, { lo: 1e-4, hi: 1e5, at: decades(-4, 4, 2) }, w.height, w.hold), hold = (zh) => gasAt(r, zh).hold;
    f.out.unshift(`<rect x="${L}" y="${f1(f.Y(1e5))}" width="${W - L - R}" height="${f1(f.Y(1) - f.Y(1e5))}" style="fill:#9ed6fa;fill-opacity:.13;stroke:none"/>`);
    f.curve(() => 1, REF, { dash: true, w: 1.4, n: 1 }); f.curve(hold, GAS, { from: 0, n: 200 });
    f.say(f.X(0.2), f.Y(1) - 14, w.firm); f.say(f.X(4.95), f.Y(1e-3), w.loose, 'end'); f.out.push(f.followed(0, hold(0), SOLID));
    return f;
  },
  ohm: (w) => regimes(w, 'ohm'), hall: (w) => regimes(w, 'hall'), ambi: (w) => regimes(w, 'ambi'),
  // which of the three is the strongest in the model, by the distance from the star, as far as the disk's gas goes on the cut (engine/face.js diskShare), and the height; whitened where the
  // field slips so little that it does not matter; and, as on the cut, where the far ultraviolet or the heat ionizes the gas
  zones(w) {
    const far = Math.min(100, 1.35 * M.ENV.RC), f = new Frame({ lo: 0.1, hi: far, at: [...decades(-1, 1), [30, '30'], [100, '100']].filter(([v]) => v <= far) }, { lo: 0, hi: 5, at: [0, 1, 2, 3, 4, 5].map((v) => [v, String(v)]), log: false }, w.orbit, w.height), NX = 122, NY = 50;
    const cells = once(`zones${M.parGen}`, () => { const out = {}; for (let j = 0; j < NY; j++) for (let i = 0, from = 0, was = null; i <= NX; i++) { const g = i < NX && gasAt(0.1 * Math.pow(10 * far, (i + 0.5) / NX), 5 * (j + 0.5) / NY), k = i < NX ? (g.by ? 'ideal0' : `${g.law}${g.L > 1 ? 1 : 0}`) : null; if (k !== was) { if (was) (out[was] ||= []).push([from, i, j]); from = i; was = k; } } return out; });
    const dx = (W - L - R) / NX, dy = (H - T - B) / NY;
    for (const [k, runs] of Object.entries(cells)) f.out.unshift(`<path d="${runs.map(([a, b, j]) => `M${f1(L + a * dx)} ${f1(H - B - j * dy)}H${f1(L + b * dx)}v${-(dy + 0.25).toFixed(2)}H${f1(L + a * dx)}Z`).join('')}" style="fill:${MHD[k.slice(0, -1)]};fill-opacity:${k.endsWith('1') ? 0.26 : 0.72};stroke:none"/>`);
    for (const id of ['ohm', 'hall', 'ambi']) f.out.push(f.dot(...AT[id], '#fff', 2.6));
    f.say(f.X(14), f.Y(3.1), w.ambi, 'middle'); f.say(f.X(9), f.Y(1.35), w.hall, 'middle'); f.say(f.X(0.92), f.Y(0.42), w.ohm); f.say(f.X(0.105) + 3, f.Y(4.3), w.fuv);
    // (the heat's word where its region is as wide as that at the word's height: with less accretion the hot gas ends closer in, or inside the graph's 0.1 au)
    { const x = f.X(0.105) + 3, j = Math.floor(0.42 / 5 * NY), hot = cells.ideal0?.find((run) => run[0] === 0 && run[2] === j)?.[1] || 0; if (L + hot * dx > x + wide(w.hot)) f.say(x, f.Y(0.42), w.hot); }
    f.out.push(`<circle cx="${f1(f.X(AT.zones[0]))}" cy="${f1(f.Y(AT.zones[1]))}" r="6" class="ring"/>`);
    return f;
  }
};
