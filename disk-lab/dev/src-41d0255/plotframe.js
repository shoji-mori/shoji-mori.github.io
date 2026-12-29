// What the small graphs of Learn have in common (plot.js, how planets form; plotphys.js, the physics of the disk): their size, their inks, the
// frame with its axes, and how numbers are written on them.

import * as F from './model/form.js';

export const W = 340, H = 150;
export const L = 36, R = 7, T = 21, B = 30, GAS = '#5b9bf0', SOLID = '#cf7f3c', REF = '#8d97a8';
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹', sup = (e) => '10' + String(e).replace('-', '⁻').replace(/\d/g, (d) => SUP[d]);
export const f1 = (x) => x.toFixed(1);

// The frame: x and y, each { lo, hi, at: [[value, its words]...], log }, and the axes' names
export class Frame {
  constructor(x, y, nx, ny) {
    this.x = x; this.y = y; this.out = [];
    const u = (a, v) => (a.log === false ? (v - a.lo) / (a.hi - a.lo) : Math.log(v / a.lo) / Math.log(a.hi / a.lo));
    this.X = (v) => L + (W - L - R) * u(x, v); this.Y = (v) => H - B - (H - T - B) * u(y, v);
    for (const [v, t] of y.at) this.out.push(`<path class="grid" d="M${L} ${f1(this.Y(v))}H${W - R}"/>`, this.word(L - 4, this.Y(v) + 3, t, 'end'));
    for (const [v, t] of x.at) this.out.push(`<path class="grid" d="M${f1(this.X(v))} ${H - B}v3"/>`, this.word(this.X(v), H - B + 13, t, this.X(v) > W - 16 ? 'end' : 'middle'));
    this.out.push(`<path class="axis" d="M${L} ${T}V${H - B}H${W - R}"/>`, this.word(2, 9, ny), this.word(W - R, H - 3.5, nx, 'end'));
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
  // what the stage follows, in the picture and in the magnifier: ringed here as there (none: beyond the frame)
  followed(a, b, col = '#fff', r = 4) { return a >= this.x.lo && a <= this.x.hi && b >= this.y.lo && b <= this.y.hi ? `${this.dot(a, b, col, r)}<circle cx="${f1(this.X(a))}" cy="${f1(this.Y(b))}" r="${r + 4}" class="ring"/>` : ''; }
  life(w, x = W - R - 1, anchor = 'end', y = F.T_DISK) { this.out.push(`<path d="M${L} ${f1(this.Y(y))}H${W - R}" stroke="${REF}" stroke-width="1" stroke-dasharray="2 3"/>`, this.word(x, this.Y(y) - 3, w, anchor, 'ref')); }
}
// (how a language writes years, words.js ticks; else powers of ten)
export const years = (w, a, b) => decades(a, b).map(([v, t]) => [v, w.ticks ? w.ticks(v) : t]);
export const decades = (a, b, step = 1) => Array.from({ length: Math.floor((b - a) / step) + 1 }, (_, i) => [Math.pow(10, a + i * step), { '-1': '0.1', 0: '1', 1: '10' }[a + i * step] || sup(a + i * step)]);
// (about how wide words are, px)
export const wide = (t) => [...t].reduce((n, c) => n + (c > '\u2fff' ? 9.5 : 5), 0);
export const AU = [[0.3, '0.3'], [1, '1'], [3, '3'], [10, '10'], [30, '30']], SIZES = [[1e-4, '1 µm'], [0.1, '1 mm'], [100, '1 m'], [1e5, '1 km']];
