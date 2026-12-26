// The small graphs of "how planets form" (story.js), one to a stage, in the key's place (ui.js storyKey): the graphs that lectures on
// planet formation draw, with this model's own curves (model/form.js). Lines of the model are in two colours, the gas's and the solids';
// what they are measured against (the lectures' disk, the Solar System, the disk's lifetime) is grey. An SVG and, apart, the part of it that
// moves with the stage's time (now).

import * as F from './model/form.js';
import { clockOf } from './engine/solids.js';

export const W = 232, H = 152;
const L = 36, R = 7, T = 17, B = 26, GAS = '#5b9bf0', SOLID = '#cf7f3c', REF = '#8d97a8';
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹', sup = (e) => '10' + String(e).replace('-', '⁻').replace(/\d/g, (d) => SUP[d]);
const f1 = (x) => x.toFixed(1);

// The frame: x and y, each { lo, hi, at: [[value, its words]...], log }, and the axes' names
class Frame {
  constructor(x, y, nx, ny) {
    this.x = x; this.y = y; this.out = [];
    const u = (a, v) => (a.log === false ? (v - a.lo) / (a.hi - a.lo) : Math.log(v / a.lo) / Math.log(a.hi / a.lo));
    this.X = (v) => L + (W - L - R) * u(x, v); this.Y = (v) => H - B - (H - T - B) * u(y, v);
    for (const [v, t] of y.at) this.out.push(`<path class="grid" d="M${L} ${f1(this.Y(v))}H${W - R}"/>`, this.word(L - 4, this.Y(v) + 3, t, 'end'));
    for (const [v, t] of x.at) this.out.push(`<path class="grid" d="M${f1(this.X(v))} ${H - B}v3"/>`, this.word(this.X(v), H - B + 13, t, this.X(v) > W - 16 ? 'end' : 'middle'));
    this.out.push(`<path class="axis" d="M${L} ${T}V${H - B}H${W - R}"/>`, this.word(2, 9, ny), this.word(W - R, H - 2, nx, 'end'));
  }
  word(x, y, t, anchor = 'start', cls = '') { return `<text x="${f1(x)}" y="${f1(y)}" text-anchor="${anchor}"${cls ? ` class="${cls}"` : ''}>${t}</text>`; }
  say(...a) { this.out.push(this.word(...a)); }
  // a curve of the places [x, y], within the frame
  path(pts) { let d = '', on = false; for (const [a, b] of pts) { const x = this.X(a), y = this.Y(b); if (!(x >= L - 0.5 && x <= W - R + 0.5 && y >= T - 1 && y <= H - B + 0.5)) { on = false; continue; } d += `${on ? 'L' : 'M'}${f1(x)} ${f1(y)}`; on = true; } return d; }
  curve(fn, col, { from = this.x.lo, to = this.x.hi, dash = false, n = 120, w = 2 } = {}) {
    const at = (i) => (this.x.log === false ? from + (to - from) * i / n : from * Math.pow(to / from, i / n));
    this.out.push(`<path d="${this.path(Array.from({ length: n + 1 }, (_, i) => [at(i), fn(at(i))]))}" stroke="${col}" stroke-width="${w}"${dash ? ' stroke-dasharray="4 3"' : ''}/>`);
  }
  dot(a, b, col = '#fff', r = 4) { return `<circle cx="${f1(this.X(a))}" cy="${f1(this.Y(b))}" r="${r}" fill="${col}" class="dot"/>`; }
  life(w, x = W - R - 1, anchor = 'end', y = F.T_DISK) { this.out.push(`<path d="M${L} ${f1(this.Y(y))}H${W - R}" stroke="${REF}" stroke-width="1" stroke-dasharray="2 3"/>`, this.word(x, this.Y(y) - 3, w, anchor, 'ref')); }
}
const decades = (a, b, step = 1) => Array.from({ length: Math.floor((b - a) / step) + 1 }, (_, i) => [Math.pow(10, a + i * step), a + i * step === 0 ? '1' : sup(a + i * step)]);
const AU = [[0.3, '0.3'], [1, '1'], [3, '3'], [10, '10'], [30, '30']], SIZES = [[1e-4, '1 µm'], [0.1, '1 mm'], [100, '1 m'], [1e5, '1 km']];

const SHEET = {
  matter(w) {
    const f = new Frame({ lo: 0.3, hi: 40, at: AU }, { lo: 0.1, hi: 1e4, at: decades(-1, 4) }, w.orbit, w.column);
    f.curve(F.MMSN.gas, REF, { dash: true, w: 1.2 }); f.curve((r) => F.MMSN.solid(r), REF, { dash: true, w: 1.2, n: 400 });
    f.curve(F.gas, GAS); f.curve(F.solid, SOLID, { n: 300 });
    f.say(f.X(4.2), f.Y(F.gas(4.2)) - 7, w.gas); f.say(f.X(4.2), f.Y(F.solid(4.2)) - 7, w.solid); f.say(f.X(0.36), f.Y(0.17), w.mmsn, 'start', 'ref');
    return f;
  },
  settle(w) {
    const f = new Frame({ lo: 30, hi: 1e4, at: decades(2, 4) }, { lo: 1e-4, hi: 10, at: [[1e-4, '1 µm'], [0.1, '1 mm'], [1, '1 cm']] }, w.year, w.size), at = [1, 3, 10];
    for (const r of at) f.curve((t) => F.grown(t, r, 1e-4, 3), SOLID, { n: 200 });
    for (const r of at) f.say(f.X(F.growTime(r) * Math.log(3e4)) + 2, T - 3 + (H - T - B) * 0.1, `${r} au`, 'middle');
    f.now = ({ years }) => `<path class="when" d="M${f1(f.X(years))} ${T}V${H - B}"/>` + at.map((r) => f.dot(years, F.grown(years, r, 1e-4, 3))).join('');
    return f;
  },
  snow(w, o) {
    const f = new Frame({ lo: 0.3, hi: 10, at: AU }, { lo: 1, hi: 100, at: decades(0, 2) }, w.orbit, w.solids);
    const x = f.X(o.snow);
    f.out.push(`<rect x="${f1(x)}" y="${T}" width="${f1(W - R - x)}" height="${H - T - B}" class="cold"/>`);
    f.curve((r) => F.MMSN.solid(r), REF, { dash: true, w: 1.2, n: 400 }); f.curve(F.solid, SOLID, { n: 400 });
    f.say((L + x) / 2, T + 11, w.rock, 'middle'); f.say(x + 5, T + 11, w.ice); f.say(f.X(0.36), f.Y(1.35), w.mmsn, 'start', 'ref');
    return f;
  },
  drift(w, o) {
    const f = new Frame({ lo: 1e-4, hi: 3e7, at: SIZES }, { lo: 1e2, hi: 1e10, at: decades(2, 10, 2) }, w.size, w.fall);
    const time = (a) => F.fallTime(F.stokes(a, 5), 5);
    f.life(w.life, f.X(o.at || 60), 'middle'); f.curve(time, SOLID, { n: 200 });
    for (const [a, name, dx, dy, anchor] of [[1e-3, w.dust, 7, -2, 'start'], [100, w.metre, 0, -21, 'middle'], [1e6, w.big, -7, -2, 'end']]) f.out.push(f.dot(a, time(a)), f.word(f.X(a) + dx, f.Y(time(a)) + dy, name, anchor));
    return f;
  },
  clump(w, o) {
    const f = SHEET.drift({ ...w, dust: '', metre: '', big: '' }, { ...o, at: 900 }), time = (a) => F.fallTime(F.stokes(a, 5), 5), p = [f.X(1), f.Y(time(1))], q = [f.X(1e7), f.Y(2.5e9)];
    // (over the metre's fall at one leap; its line stops short of the arrow's point)
    f.out.push(`<path d="M${f1(p[0])} ${f1(p[1] - 6)}C${f1(p[0] + 14)} ${T - 2} ${f1(q[0] - 34)} ${T - 4} ${f1(q[0] - 3)} ${f1(q[1] - 5)}" stroke="#fff" stroke-width="1.6"/><path d="M${f1(q[0] - 9.5)} ${f1(q[1] - 6)}L${f1(q[0] - 2)} ${f1(q[1] - 4)}L${f1(q[0] - 5)} ${f1(q[1] - 11)}" stroke="#fff" stroke-width="1.6"/>`,
      f.dot(1, time(1)), f.word(p[0] - 6, p[1] + 12, w.pebble, 'end'), f.word(W - R - 1, f.Y(5e4), w.planetesimal, 'end'));
    return f;
  },
  oligarch(w, o) {
    const f = new Frame({ lo: 0.35, hi: 42, at: AU.slice(1) }, { lo: 1e-2, hi: 1e3, at: decades(-2, 3) }, w.orbit, w.mass);
    f.out.push(`<path d="M${L} ${f1(f.Y(F.CORE))}H${W - R}" stroke="${REF}" stroke-width="1" stroke-dasharray="2 3"/>`, f.word(L + 4, f.Y(F.CORE) - 3, w.core, 'start', 'ref'));
    f.curve((r) => F.isolation(r), SOLID, { to: 28, dash: true, w: 1.2, n: 300 });
    for (const [id, [a, m]] of Object.entries(F.SOLAR)) f.out.push(f.dot(a, m, REF, 2.6), f.word(f.X(a) + (id === 'neptune' ? 4 : id === 'mercury' ? 7 : 0), f.Y(m) + (id === 'mercury' || id === 'mars' || id === 'uranus' ? 11 : -5), o.short[id], 'middle', 'ref'));
    f.now = ({ years }) => `<path d="${f.path(Array.from({ length: 161 }, (_, i) => { const r = 0.4 * Math.pow(70, i / 160); return [r, F.embryo(years, r)]; }))}" stroke="${SOLID}" stroke-width="2.4"/>`;
    return f;
  },
  gas(w) {
    const f = new Frame({ lo: 0, hi: 6, at: [[0, '0'], [2, '2'], [4, '4'], [6, '6']], log: false }, { lo: 3, hi: 600, at: [[10, '10'], [100, '100']] }, w.myr, w.mass), x = f.X(F.T_DISK / 1e6);
    f.out.push(`<rect x="${f1(x)}" y="${T}" width="${f1(W - R - x)}" height="${H - T - B}" class="late"/>`, f.word(W - R - 3, T + 24, w.late, 'end', 'ref'), f.word(L + 3, f.Y(317.8) - 3, w.jupiter, 'start', 'ref'));
    f.out.push(`<path d="M${L} ${f1(f.Y(317.8))}H${W - R}" stroke="${REF}" stroke-width="1" stroke-dasharray="2 3"/>`);
    for (const [m, dash] of [[20, true], [10, false], [5, true]]) {
      const end = Math.min(6, F.runaway(m) / 1e6), pts = Array.from({ length: 200 }, (_, i) => { const u = 1 - Math.pow(1 - i / 199, 3), t = end * u; return [t, F.giant(t * 1e6, m, 317.8)]; });
      if (end < 6) pts.push([end, 317.8]);
      f.out.push(`<path d="${f.path(pts)}" stroke="${GAS}" stroke-width="${dash ? 1.2 : 2}"${dash ? ' stroke-dasharray="4 3"' : ''}/>`);
    }
    f.say(f.X(0.62), f.Y(38), w.cores[0]); f.say(f.X(1.7), f.Y(18), w.cores[1]); f.say(f.X(1.7), f.Y(3.5), w.cores[2]);
    f.now = ({ m }) => f.dot(m >= 317 ? F.runaway() / 1e6 : F.runaway() / 1e6 * (1 - Math.pow(m / 10, -3)), Math.max(10, Math.min(m, 317.8)));
    return f;
  },
  migrate(w) {
    const f = new Frame({ lo: 1, hi: 1000, at: decades(0, 3) }, { lo: 1e3, hi: 1e7, at: decades(3, 7) }, w.mass, w.move);
    f.life(w.life); f.curve((m) => F.migration(m, 5.2, false), REF, { dash: true, w: 1.2 }); f.curve((m) => F.migration(m, 5.2), GAS);
    f.out.push(f.dot(10, F.migration(10, 5.2)), f.dot(317.8, F.migration(317.8, 5.2)));
    f.say(f.X(12), f.Y(F.migration(10, 5.2)) - 7, w.coreAt); f.say(f.X(317.8), f.Y(F.migration(317.8, 5.2)) - 8, w.jupiter, 'middle'); f.say(f.X(70), f.Y(1.7e3), w.nogap, 'end', 'ref');
    return f;
  },
  impact(w, o) {
    const f = new Frame({ lo: 1e6, hi: 2e8, at: decades(6, 8) }, { lo: 0.2, hi: 1.75, at: [[0.5, '0.5'], [1, '1'], [1.5, '1.5']], log: false }, w.year, w.orbitY), at = (u) => 1e6 * Math.pow(200, u), tree = [];
    const all = F.impacts();
    for (const b of all) { const P = all[b.into], x0 = f.X(at(b.t0)), x1 = f.X(at(b.t1)), y = f.Y(b.a); tree.push(`<path d="M${f1(x0)} ${f1(y)}H${f1(x1)}${P ? `V${f1(f.Y(P.a))}` : ''}" stroke="${SOLID}" stroke-width="${f1(0.8 + 2.4 * Math.cbrt(b.m))}"/>`); }
    f.out.push(`<g opacity=".28">${tree.join('')}</g>`);
    f.now = ({ years }) => `<svg x="0" y="0" width="${f1(f.X(years))}" height="${H}" viewBox="0 0 ${f1(f.X(years))} ${H}">${tree.join('')}</svg><path class="when" d="M${f1(f.X(years))} ${T}V${H - B}"/>`;
    return f;
  }
};

// The graph of a stage: { svg, now(t, extra) }, `now` the moving part's own markup (null: nothing moves)
export function plotOf(id, w, o) {
  const f = SHEET[id](w, o);
  return { svg: `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${o.title}">${f.out.join('')}<g class="now"></g></svg>`, now: f.now ? (t, more = {}) => f.now({ ...clockOf(id, t), ...more }) : null };
}
