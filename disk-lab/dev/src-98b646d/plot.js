// The small graphs of "how planets form" (story.js), one to a stage, in the key's place (ui.js storyKey): the graphs that lectures on
// planet formation draw, with this model's own curves (model/form.js). Lines of the model are in two colours, the gas's and the solids';
// what they are measured against (observed disks, the Solar System, the disk's lifetime) is grey. An SVG and, apart, the part of it that
// moves with the stage's time (now).

import { M } from './model/disk.js';
import * as F from './model/form.js';
import { GRID, WORLDS } from './model/worlds.js';
import { clockOf, MOON } from './engine/solids.js';

export const W = 340, H = 150;
const L = 36, R = 7, T = 21, B = 30, GAS = '#5b9bf0', SOLID = '#cf7f3c', REF = '#8d97a8';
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
const years = (w, a, b) => decades(a, b).map(([v, t]) => [v, w.ticks ? w.ticks(v) : t]);
const decades = (a, b, step = 1) => Array.from({ length: Math.floor((b - a) / step) + 1 }, (_, i) => [Math.pow(10, a + i * step), { '-1': '0.1', 0: '1', 1: '10' }[a + i * step] || sup(a + i * step)]);
// (about how wide words are, px)
const wide = (t) => [...t].reduce((n, c) => n + (c > '\u2fff' ? 9.5 : 5), 0);
const AU = [[0.3, '0.3'], [1, '1'], [3, '3'], [10, '10'], [30, '30']], SIZES = [[1e-4, '1 µm'], [0.1, '1 mm'], [100, '1 m'], [1e5, '1 km']];

// How long a body of `a` cm in radius takes from 5 au into the star, all the way, as the words have it (yr); 100 km across: BIG, below
const fell = new Map(), fallsIn = (a) => { if (!fell.has(a)) fell.set(a, F.descent(a, 5, undefined, 12).years); return fell.get(a); };
const SHEET = {
  // the speed of gas that falls in and keeps its spin, and that of an orbit: as one meets the other at the disk's edge, 30 au
  birth(w) {
    const f = new Frame({ lo: 5, hi: 3000, at: [[10, '10'], [100, '100'], [1000, '1000']] }, { lo: 0.05, hi: 30, at: [[0.1, '0.1'], [1, '1'], [10, '10']] }, w.orbit, w.speed), v = (r) => 29.78 / Math.sqrt(r), j = 30 * v(30);
    f.curve(v, REF, { w: 1.4 }); f.curve((r) => j / r, GAS, { from: 30 }); f.curve((r) => j / r, GAS, { to: 30, dash: true, w: 1.2 });
    f.out.push(f.dot(30, v(30)), f.word(Math.max(f.X(30) - 2, L + 5 + wide(w.edge)), f.Y(v(30)) + 15, w.edge, 'end'), f.word(f.X(420), f.Y(v(420)) - 6, w.orbital, 'start', 'ref'), f.word(f.X(230), f.Y(j / 230) + 13, w.spin, 'end'));
    f.now = ({ s, r = Math.max(30, 640 * Math.pow(1 - (s % 9) / 9, 1.35)) }) => f.followed(Math.max(30, r), j / Math.max(30, r), GAS);
    return f;
  },
  matter(w) {
    const f = new Frame({ lo: 0.3, hi: 150, at: [[1, '1'], [10, '10'], [100, '100']] }, { lo: 0.1, hi: 1e4, at: decades(-1, 4) }, w.orbit, w.column);
    // (each observed disk from where its picture tells it apart)
    for (const d of F.DISKS) f.curve((r) => F.observed(d, r), REF, { from: 20, w: 0.9, n: 60 });
    f.curve(F.gas, GAS, { to: 60 }); f.curve(F.solid, SOLID, { to: 60, n: 300 });
    f.say(f.X(2.2), f.Y(F.gas(2.2)) - 8, w.gas); f.say(f.X(2.2), f.Y(F.solid(2.2)) - 8, w.solid); f.say(L + 4, H - B - 5, w.seen, 'start', 'ref');
    f.now = ({ r }) => (r ? f.dot(r, F.gas(r), GAS) + f.followed(r, F.solid(r), SOLID) : '');
    return f;
  },
  life(w) {
    const f = new Frame({ lo: 0, hi: 12, at: [[0, '0'], [2.5, '2.5'], [5, '5'], [10, '10']], log: false }, { lo: 0, hi: 100, at: [[0, '0'], [37, '37'], [50, '50'], [100, '100']], log: false }, w.age, w.share);
    f.curve((t) => 100 * F.withDisk(t * 1e6), GAS);
    f.out.push(`<path d="M${f1(f.X(5))} ${f1(f.Y(50))}H${f1(f.X(10))}" stroke="${REF}" stroke-width="3"/>`, f.word(f.X(7.5), f.Y(50) - 7, w.near, 'middle', 'ref'));
    f.now = ({ years }) => f.followed(years / 1e6, 100 * F.withDisk(years));
    return f;
  },
  settle(w) {
    const f = new Frame({ lo: 30, hi: 1e4, at: years(w, 2, 4) }, { lo: 1e-4, hi: 10, at: [[1e-4, '1 µm'], [0.1, '1 mm'], [1, '1 cm']] }, w.year, w.size), at = [1, 3, 10];
    for (const r of at) f.curve((t) => F.grown(t, r, 1e-4, 3), SOLID, { n: 200 });
    f.say(f.X(42), f.Y(3) - 4, w.limit, 'start', 'ref');
    for (const r of at) f.say(f.X(F.growTime(r) * Math.log(1.2e3)) - 5, f.Y(0.12), `${r} au`, 'end');
    f.over = true;
    f.now = ({ years }) => `<path class="when" d="M${f1(f.X(years))} ${T}V${H - B}"/>` + at.map((r) => f[r === 3 ? 'followed' : 'dot'](years, F.grown(years, r, 1e-4, 3))).join('');
    return f;
  },
  snow(w) {
    const f = new Frame({ lo: 1e5, hi: 1e7, at: years(w, 5, 7) }, { lo: 0.25, hi: 12, at: AU.slice(0, 4) }, w.age, w.orbitY);
    f.out.push(`<path d="M${L} ${f1(f.Y(1))}H${W - R}" stroke="${REF}" stroke-width="1" stroke-dasharray="2 3"/>`, f.word(L + 4, f.Y(1) + 11, w.earth, 'start', 'ref'));
    f.curve((t) => F.snowAt(t, true), SOLID); f.curve((t) => F.snowAt(t), GAS);
    f.say(f.X(5.5e5), f.Y(F.snowAt(5.5e5, true)) - 7, w.turbulent); f.say(f.X(7e5), f.Y(F.snowAt(7e5)) + 27, w.magnetic, 'middle');
    f.now = ({ years }) => f.followed(years, F.snowAt(years), GAS) + f.dot(years, F.snowAt(years, true), SOLID);
    return f;
  },
  drift(w, o) {
    const f = new Frame({ lo: 1e-4, hi: 3e7, at: SIZES }, { lo: 1e2, hi: 1e10, at: decades(2, 10, 2) }, w.size, w.fall);
    const time = fallsIn;
    f.life(w.life, f.X(o.at || 60), 'middle'); f.curve(time, SOLID, { n: 200 });
    for (const [a, name, dx, dy, anchor] of [[1e-3, w.dust, 7, -2, 'start'], [100, w.metre, 0, -15, 'middle'], [1e6, w.big, -7, -2, 'end']]) if (name) f.out.push(f[a === 100 ? 'followed' : 'dot'](a, time(a)), f.word(f.X(a) + dx, f.Y(time(a)) + dy, name, anchor));
    return f;
  },
  // the gas's pressure at the midplane, over that at 5 au, with a Jupiter's gap at 5.2 au, and which way the pebbles go
  trap(w) {
    const a = 5.2, q = M.qOfM(1), p = (r) => F.gas(r) * F.thick(r) / (r * r * r) * r, at5 = p(5), gap = M.gapDepth({ a, q, amp: 1 }), fn = (r) => p(r) / at5 * Math.exp(M.gapLnJS(r, gap, a, q));
    const f = new Frame({ lo: 2.6, hi: 12, at: [[3, '3'], [5, '5'], [7, '7'], [10, '10']] }, { lo: 0.004, hi: 6, at: [[0.01, '0.01'], [0.1, '0.1'], [1, '1']] }, w.orbit, w.press);
    let top = a; for (let r = a; r < 1.8 * a; r += 0.01) if (fn(r) > fn(top)) top = r;
    f.curve((r) => p(r) / at5, REF, { dash: true, w: 1.2 }); f.curve(fn, GAS, { n: 260 }); f.say(f.X(5.5), f.Y(p(5.5) / at5) - 7, w.smooth, 'start', 'ref');
    const y = f.Y(fn(top)), x = f.X(top), arrow = (x0, x1, yy) => `<path d="M${f1(x0)} ${f1(yy)}H${f1(x1)}m${x1 > x0 ? -4 : 4} -3l${x1 > x0 ? 4 : -4} 3l${x1 > x0 ? -4 : 4} 3" stroke="${SOLID}" stroke-width="1.6"/>`;
    f.out.push(arrow(f.X(11.3), x + 9, y + 18), f.followed(top, fn(top), SOLID), f.word(W - R + 1, y - 10, w.peak, 'end'), f.word(f.X(a), H - B - 5, w.planet, 'middle', 'ref'));
    return f;
  },
  clump(w, o) {
    const time = fallsIn, BIG = 5e6, f = SHEET.drift({ ...w, dust: '', metre: '', big: '' }, { ...o, at: 290 }), p = [f.X(1), f.Y(time(1)) - 6], q = [f.X(BIG) - 2, f.Y(time(BIG)) - 6], c = [q[0] - 26, T - 8];
    // (over the metre's fall at one leap, its point along the way it comes)
    const u = Math.atan2(q[1] - c[1], q[0] - c[0]), wing = (d) => `${f1(q[0] - 7 * Math.cos(u + d))} ${f1(q[1] - 7 * Math.sin(u + d))}`;
    // (its name beside the rising side of the curve, as high as there is room for it)
    let a = BIG; const from = W - R - 1 - wide(w.planetesimal); while (f.X(a) > from - 5) a /= 1.1;
    f.out.push(`<path d="M${f1(p[0])} ${f1(p[1])}C${f1(p[0] + 12)} ${T + 2} ${f1(c[0])} ${f1(c[1])} ${f1(q[0])} ${f1(q[1])}" stroke="#fff" stroke-width="1.6"/><path d="M${wing(0.45)}L${f1(q[0])} ${f1(q[1])}L${wing(-0.45)}" stroke="#fff" stroke-width="1.6"/>`,
      f.dot(1, time(1)), f.dot(BIG, time(BIG)), f.word(p[0] - 6, p[1] + 18, w.pebble, 'end'), f.word(W - R - 1, f.Y(time(a)) + 8, w.planetesimal, 'end'));
    // (the one in the magnifier: along that leap as its pebbles fall together)
    const P0 = [f.X(1), f.Y(time(1))], P3 = [f.X(BIG), f.Y(time(BIG))], way = (u, k) => (1 - u) ** 3 * P0[k] + 3 * u * (1 - u) ** 2 * (k ? T + 2 : P0[0] + 12) + 3 * u * u * (1 - u) * c[k] + u ** 3 * P3[k];
    f.now = ({ u = 1 }) => `<circle cx="${f1(way(u, 0))}" cy="${f1(way(u, 1))}" r="4" fill="#fff" class="dot"/><circle cx="${f1(way(u, 0))}" cy="${f1(way(u, 1))}" r="8" class="ring"/>`;
    return f;
  },
  oligarch(w, o) {
    const f = new Frame({ lo: 0.35, hi: 42, at: AU.slice(1) }, { lo: 1e-2, hi: 3e3, at: decades(-2, 3) }, w.orbit, w.mass);
    f.out.push(`<path d="M${L} ${f1(f.Y(F.CORE))}H${W - R}" stroke="${REF}" stroke-width="1" stroke-dasharray="2 3"/>`, f.word(L + 4, f.Y(F.CORE) - 3, w.core, 'start', 'ref'));
    f.curve((r) => F.isolation(r), SOLID, { to: 28, dash: true, w: 1.2, n: 300 });
    for (const [id, [a, m]] of Object.entries(F.SOLAR)) f.out.push(f.dot(a, m, REF, 2.6), f.word(f.X(a) + (id === 'neptune' ? 4 : id === 'mercury' ? 7 : 0), f.Y(m) + (id === 'mercury' || id === 'mars' || id === 'uranus' ? 11 : -5), o.short[id], 'middle', 'ref'));
    f.now = ({ years, r }) => `<path d="${f.path(Array.from({ length: 161 }, (_, i) => { const x = 0.4 * Math.pow(70, i / 160); return [x, F.embryo(years, x)]; }))}" stroke="${SOLID}" stroke-width="2.4"/>` + (r ? f.followed(r, F.embryo(years, r)) : '');
    return f;
  },
  pebble(w) {
    // (on the axis of the next stage's graph: its race begins where this one ends)
    const f = new Frame({ lo: 0, hi: 4, at: [[0, '0'], [1, '1'], [2, '2'], [3, '3'], [4, '4']], log: false }, { lo: 1e-3, hi: 100, at: [[0.001, '0.001'], [0.01, '0.01'], [0.1, '0.1'], [1, '1'], [10, '10'], [100, '100']] }, w.year, w.mass), life = F.T_DISK / 1e6, x = f.X(life), top = F.hold(5.2), from = F.seeded() / 1e6;
    f.out.push(`<rect x="${f1(x)}" y="${T}" width="${f1(W - R - x)}" height="${H - T - B}" class="late"/>`, f.word(W - R - 3, T + 10, w.life, 'end', 'ref'));
    f.curve((t) => F.embryo(t * 1e6, 5.2), REF, { dash: true, w: 1.4 }); f.curve((t) => F.onPebbles(t * 1e6), SOLID, { from, to: life, n: 200 });
    f.say(f.X(from + 0.12), f.Y(0.5), w.pebbles, 'end'); f.say(W - R - 3, f.Y(0.03), w.planetesimals, 'end', 'ref'); f.say(f.X(F.heldAt() / 1e6) - 4, f.Y(top) - 6, w.hold, 'end');
    f.now = ({ years }) => f.followed(years / 1e6, F.onPebbles(years));
    return f;
  },
  gas(w) {
    const f = new Frame({ lo: 0, hi: 4, at: [[0, '0'], [1, '1'], [2, '2'], [3, '3'], [4, '4']], log: false }, { lo: 2, hi: 600, at: [[10, '10'], [100, '100']] }, w.myr, w.mass), x = f.X((F.T_DISK - F.heldAt()) / 1e6);   // (the disk's gas counts from the disk's beginning, the core's from when it was there: the stage before)
    f.out.push(`<rect x="${f1(x)}" y="${T}" width="${f1(W - R - x)}" height="${H - T - B}" class="late"/>`, f.word(W - R - 3, H - B - 6, w.late, 'end', 'ref'), f.word(W - R - 3, f.Y(317.8) - 3, w.jupiter, 'end', 'ref'));
    f.out.push(`<path d="M${L} ${f1(f.Y(317.8))}H${W - R}" stroke="${REF}" stroke-width="1" stroke-dasharray="2 3"/>`);
    // (the core of the stage; one half as heavy; and one as heavy whose envelope has all the dust of interstellar gas)
    for (const [m, grains, col, dash] of [[10, F.GROWN, GAS, false], [5, F.GROWN, GAS, true], [10, 1, REF, true]]) {
      const end = F.runaway(m, grains) / 1e6, pts = Array.from({ length: 200 }, (_, i) => { const u = 1 - Math.pow(1 - i / 199, 3), t = end * u; return [t, F.giant(t * 1e6, m, 317.8, grains)]; });
      pts.push([end, 317.8]);
      f.out.push(`<path d="${f.path(pts)}" stroke="${col}" stroke-width="${dash ? 1.2 : 2.2}"${dash ? ' stroke-dasharray="4 3"' : ''}/>`);
    }
    f.say(f.X(0.42), f.Y(60), w.cores[0]); f.say(f.X(0.5), f.Y(5) + 11, w.cores[1]); f.say(f.X(1), f.Y(10.8) - 8, w.cores[2], 'start', 'ref');
    f.now = ({ m }) => f.followed(m >= 317 ? F.runaway() / 1e6 : F.runaway() / 1e6 * (1 - Math.pow(m / 10, -3)), Math.max(10, Math.min(m, 317.8)));
    return f;
  },
  unstable(w, o) {
    // (bands: where a disk's own pull makes arms, Q under 1.5; where it is strong enough for them to break, under 1; and where they cool fast
    // enough to: these two both where they cross)
    const { many, edge, cools } = F.HEAVY, f = new Frame({ lo: 3, hi: 120, at: [[3, '3'], [10, '10'], [30, '30'], [100, '100']] }, { lo: 0.3, hi: 30, at: [[0.3, '0.3'], [1, '1'], [3, '3'], [10, '10'], [30, '30']] }, w.orbit, w.q), y = f.Y(1), y1 = f.Y(1.5), x = f.X(cools);
    f.out.push(`<rect x="${L}" y="${f1(y1)}" width="${W - R - L}" height="${f1(y - y1)}" class="hot" opacity=".45"/>`, f.word(L + 5, y - 1.2, w.arms), `<rect x="${L}" y="${f1(y)}" width="${W - R - L}" height="${f1(H - B - y)}" class="hot"/>`, `<rect x="${f1(x)}" y="${T}" width="${f1(W - R - x)}" height="${H - T - B}" class="cold"/>`, f.word(L + 5, H - B - 6, w.breaks), f.word(W - R - 3, T + 10, w.cools, 'end'));
    f.curve((r) => F.toomre(r), GAS, { to: 30 }); f.curve(F.toomreHeavy, SOLID, { to: edge, w: 2.2 });
    f.say(f.X(9), f.Y(F.toomre(9)) - 9, w.model); f.say(L + 5, f.Y(2), w.heavy(many));
    f.now = ({ r }) => (r ? f.followed(r, F.toomreHeavy(r)) : '');
    return f;
  },
  migrate(w) {
    const f = new Frame({ lo: 1, hi: 1000, at: decades(0, 3) }, { lo: 1e3, hi: 1e7, at: decades(3, 7) }, w.mass, w.move);
    f.life(w.life); f.curve((m) => F.arrival(m, 5.2, false), REF, { dash: true, w: 1.2, n: 40 }); f.curve((m) => F.arrival(m, 5.2), GAS, { n: 80 });
    f.out.push(f.dot(10, F.arrival(10, 5.2)), f.followed(317.8, F.arrival(317.8, 5.2)));
    f.say(f.X(14), f.Y(1.9e5), w.coreAt, 'middle'); f.say(f.X(317.8), f.Y(F.arrival(317.8, 5.2)) + 18, w.jupiter, 'middle'); f.say(f.X(48), f.Y(1.4e3), w.nogap, 'end', 'ref');
    return f;
  },
  impact(w, o) {
    const f = new Frame({ lo: 1e6, hi: 2e8, at: years(w, 6, 8) }, { lo: 0.2, hi: 1.75, at: [[0.5, '0.5'], [1, '1'], [1.5, '1.5']], log: false }, w.year, w.orbitY), at = (u) => 1e6 * Math.pow(200, u), tree = [];
    const all = F.impacts();
    for (const b of all) { const P = all[b.into], x0 = f.X(at(b.t0)), x1 = f.X(at(b.t1)), y = f.Y(b.a); tree.push(`<path d="M${f1(x0)} ${f1(y)}H${f1(x1)}${P ? `V${f1(f.Y(P.a))}` : ''}" stroke="${SOLID}" stroke-width="${f1(0.8 + 2.4 * Math.cbrt(b.m))}"/>`); }
    f.out.push(`<g opacity=".28">${tree.join('')}</g>`);
    f.now = ({ years, a }) => `<svg x="0" y="0" width="${f1(f.X(years))}" height="${H}" viewBox="0 0 ${f1(f.X(years))} ${H}">${tree.join('')}</svg><path class="when" d="M${f1(f.X(years))} ${T}V${H - B}"/>${a ? f.followed(years, a, SOLID) : ''}`;
    return f;
  },
  moon(w) {
    const yr = [1 / 365.25, 1 / 12, 1, 100], f = new Frame({ lo: 3e-4, hi: 200, at: yr.map((v, i) => [v, w.at[i]]) }, { lo: 0, hi: 100, at: [[0, '0'], [40, '40'], [100, '100']], log: false }, w.time, w.mass);
    f.curve((t) => 100 * F.moonAt(t), SOLID, { n: 160 });
    f.now = ({ years }) => (years ? f.followed(years, 100 * F.moonAt(years)) : '');
    return f;
  },
  scatter(w, o) {
    const f = new Frame({ lo: 1e5, hi: 1e8, at: years(w, 5, 8) }, { lo: 4, hi: 40, at: [[5, '5'], [10, '10'], [20, '20'], [30, '30']] }, w.year, w.orbitY), ids = Object.keys(F.GIANTS);
    ids.forEach((id, i) => { f.curve((t) => F.giantAt(id, t), i < 2 ? SOLID : GAS); f.say(W - R - 1, f.Y(F.giantAt(id, 1e8)) - 6, o.names[id], 'end'); });
    f.now = ({ years }) => ids.map((id, i) => f[id === 'neptune' ? 'followed' : 'dot'](years, F.giantAt(id, years), i < 2 ? SOLID : GAS, 3.6)).join('');
    return f;
  },
  // what is dated, on one line of time: bars of the solids' ages and, broken, what is inferred from them
  ages(w) {
    const f = new Frame({ lo: 0.04, hi: 300, at: [[0.1, '0.1'], [1, '1'], [10, '10'], [100, '100']] }, { lo: 0, hi: 6, at: [], log: false }, w.myr, ''), bars = [];
    F.AGES.forEach(([id, a, b, sure, moot], i) => {
      const y = +f1(T + (H - T - B) * (i + 0.5) / F.AGES.length), x0 = a ? f.X(a) : L, x1 = f.X(b), name = w[id];
      bars.push(id === 'cai' ? `<path d="M${L} ${y - 5}l5 5l-5 5l-5 -5z" style="fill:#fff"/>` : `<path d="M${f1(x0)} ${f1(y)}H${f1(x1)}" stroke="${sure ? SOLID : GAS}" stroke-width="${sure ? 7 : 5}"${sure ? '' : ' stroke-dasharray="3 2"'}/>`);
      // (what is disputed is hatched: pale is what the time has not come to yet)
      if (moot) bars[bars.length - 1] = `<path d="M${f1(x0)} ${f1(y)}H${f1(f.X(moot))}" stroke="${SOLID}" stroke-width="7" stroke-dasharray="1.6 2.2"/><path d="M${f1(f.X(moot))} ${f1(y)}H${f1(x1)}" stroke="${SOLID}" stroke-width="7"/>`;
      f.say(...(x1 > 0.6 * W ? [x0 - 6, y + 3.4, name, 'end'] : [id === 'cai' ? L + 9 : x1 + 6, y + 3.4, name]));
    });
    f.out.push(`<g opacity=".34">${bars.join('')}</g>`);
    f.under = true; // the line of the time crosses the rows' names: it goes behind them
    f.over = true;
    f.now = ({ years }) => { if (!years) return bars.join(''); const x = f.X(years / 1e6); return `<svg x="0" y="0" width="${f1(x)}" height="${H}" viewBox="0 0 ${f1(x)} ${H}">${bars.join('')}</svg><path class="when" d="M${f1(x)} ${T}V${H - B}"/>`; };
    return f;
  },
  worlds(w, o) {
    const f = new Frame({ lo: GRID.A0, hi: GRID.A1, at: [[0.01, '0.01'], [0.1, '0.1'], [1, '1'], [10, '10'], [100, '100']] }, { lo: GRID.M0, hi: GRID.M1, at: [[0.1, '0.1'], [1, '1'], [10, '10'], [100, '100'], [1000, '1000']] }, w.orbit, w.mass);
    const x = (i) => f1(L + (W - L - R) * i / GRID.NX), y = (j) => f1(H - B - (H - T - B) * j / GRID.NY), INKS = { wobble: GAS, transit: SOLID, other: '#a9b4c6' };
    for (const [k, col] of Object.entries(INKS)) f.out.push(`<path class="many" d="${WORLDS[k].map(([i, j]) => `M${x(i)} ${y(j)}h0`).join('')}" stroke="${col}"/>`);
    for (const id of ['earth', 'jupiter', 'neptune', 'venus', 'saturn', 'mars', 'uranus']) { const [a, m] = F.SOLAR[id]; f.out.push(f.dot(a, m, '#fff', 2.8)); if (id === 'earth' || id === 'jupiter' || id === 'neptune') f.out.push(f.word(f.X(a) + 5, f.Y(m) + (id === 'jupiter' ? -4 : 10), o.short[id])); }
    for (const [a, , , m] of F.KEPLER11) if (m) f.out.push(`<circle cx="${f1(f.X(a))}" cy="${f1(f.Y(m))}" r="3.4" class="ring"/>`);
    [['transit', L + 3, H - B - 5, 'start'], ['wobble', L + 62, T + 6, 'start'], ['other', W - R - 2, T + 6, 'end']].forEach(([k, a, b, c]) => f.out.push(`<text x="${a}" y="${b}" text-anchor="${c}" style="fill:${INKS[k]}">${w[k]}</text>`));
    return f;
  }
};

// The graph of a stage: { svg, now(t, extra) }, `now` the moving part's own markup (null: nothing moves)
export function plotOf(id, w, o) {
  const f = SHEET[id]({ ...w, ticks: o.ticks }, o), NOW = '<g class="now"></g>', said = f.out.filter((s) => s.startsWith('<text')), drawn = f.out.filter((s) => !s.startsWith('<text'));   // (over: its words above the line that says when)
  return { svg: `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${o.title}">${f.under ? NOW : ''}${(f.over ? drawn : f.out).join('')}${f.under ? '' : NOW}${f.over ? said.join('') : ''}</svg>`, now: f.now ? (t, more = {}) => f.now({ ...clockOf(id, t), ...(id === 'moon' ? { years: MOON.years(t) } : {}), ...more }) : null };
}
