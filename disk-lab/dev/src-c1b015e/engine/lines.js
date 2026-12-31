// The magnetic field lines, as the old engine draws them (disk3d.js, its field lines over the volume: lines and shapeLines
// L6918-6995, drawField L7292-7344, sheetT and seen L7245-7266): 28 feet from a 2D Sobol sequence, quasi-uniform in ln R from
// 0.2 to 25 au and in azimuth, a line from each on both faces. A line keeps its shape in the frame turning with its foot, so its
// samples (radius, azimuth relative to the foot, height, and its brightness apart from the view) are made once, from the model's
// own functions (fieldRP, diskHeights, chiS: the wind solution's lines); each frame turns them with the foot's Keplerian rate
// (with the clock), projects them, weighs them by the angle at which they scatter the starlight toward the eye and by the
// pebbles' sheet when seen through the midplane, and draws them as Catmull-Rom splines (cubic Bezier pieces) in 48 levels of
// opacity, a faint halo under a thin core: the old SVG paths, here on a 2D canvas over the picture.
//
// With the one-sided wind (the old opt.asym; the model's state.asym) the two faces differ, as the old lines did (L6933-6943,
// L6979-6983, L7299-7319): each face's lines take the shape of its side (the asymmetry's signed share of the dead zone's field,
// + above and - below: r0Of, diskHeights, fieldRP), and below every other line is drawn, at LOW_LINES of the brightness, the
// weaker wind of a field aligned with the rotation.
//
// In the hot, thermally ionized inner disk (inside about R_HOT) the gas is well coupled to the field and turbulent by the magnetorotational
// instability, and the field there is a tangle, not the smooth threads of the laminar disk (the owner, 2026-12-24: "in the turbulent
// region the lines inside the disk are a jumble"). The lines whose feet lie there wander about their mean shape between the disk's two
// surfaces (wander): a sum of a few waves of the height, 1.2 to 5 H long, that turn the line back on itself, the strongest along
// the rotation, where the shear draws the field out, and change within a few orbits. An illustration of the state, not a simulation.
// (With the accretion rate by default that disk ends at 0.21 au. The feet begin at 0.2: only the innermost, at 0.23 au, stands where a part of the gas, a
// fifth, is turbulent, and its lines wander by as much. The tangle shows with a higher rate, and in the plane of a cut: shaders.js tangle.)
//
// The snow line's ring, when the names are on and no cut is open: a dashed circle at the midplane, which its name points to
// (names.js), so that seen from above the name has a ring to name.
//
// Close to the star, its own lines too (the old drawMag, L7033-7220): closed loops of its tilted dipole, and in the two curtains of
// falling gas the lines it falls along, from the disk's inner edge to the star. They turn with the star.

import { M, pebbleAll, planets, state, asymSm, asymS, tMidCut } from '../model/disk.js';
import { PEB_IN, pebInner, pebReach } from './fields.js';

const { MODEL, BP, ss, zBase, r0Of, diskHeights, chiS, bpOf, fieldRP, cutOut, xCrestJS, phaseWind, pebEdge, SigmaJS, sobol2, mriAmpJS, Hof } = M;

const NL = 28, NB = 48;
const U_MAX = 1 + 0.36 * 1.4, uOf = (a) => (a <= 1 ? a : 1 + 0.36 * (a - 1)), aOf = (u) => (u <= 1 ? u : 1 + (u - 1) / 0.36);
const level = (b) => aOf((b + 0.5) * U_MAX / NB);
const bucket = (a) => Math.min(NB - 1, Math.floor(uOf(a) / U_MAX * NB));
const TINT = { core: '#bed7ff', halo: '#8cb8ff' };
const FALL = { core: '#ffc4d6', halo: '#ff6a9a' };   // the lines along the falling gas, in the curtains' colour (shaders.js MAT_CURT)
// The lines' colours for a core of the visitor's choice (the old fieldTint, disk3d.js L490-494, its round 18d, the owner: "for the
// field lines a colour palette"): the glow takes a colour made from the core in the relation the defaults have, on the line from
// white through the core, 255 - k (255 - c) a channel, further from white (k 1.77, which gives the default glow to the character;
// less where a channel would leave the colours, so that the hue stays). None chosen: the colours as they are written above.
const HALO_K = 1.77;
const tintOf = (hex) => {
  if (!hex || hex === TINT.core) return TINT;
  const d = [1, 3, 5].map((i) => 255 - parseInt(hex.slice(i, i + 2), 16)), k = Math.min(HALO_K, ...d.map((x) => (x > 0 ? 255 / x : Infinity)));
  return { core: hex, halo: '#' + d.map((x) => Math.round(255 - k * x).toString(16).padStart(2, '0')).join('') };
};
const Omega = (R) => 0.5236 * Math.pow(R, -1.5);   // (the old engine's L7583: radians per unit of the model's clock)
const FIELD_LOD = [0.004, 0.03], FIELD_WIN = [5, 24], FPH = 0.5;
const LOW_LINES = 0.3;   // (the old L6938: the lower lines' brightness with the one-sided wind)

// starlight reaching (R, h): the softened fall with the distance, shadowed inside the disk (L6965-6969)
const starlight = (R, h) => {
  const Hs = MODEL.H0 * Math.pow(R, 1.25);
  const tau = Math.exp(Math.min(Math.max(Math.max(MODEL.LNTAU1 - 1.25 * Math.log(R) - cutOut(R) - 0.5 * h * h / (Hs * Hs), xCrestJS(R, Math.abs(h))), -30), 30));
  return (0.2 + 0.8 * Math.exp(-tau)) / (1 + Math.pow((R * R + h * h) / 225, M.WIND_SOFT / 2));
};

// the feet (L6930-6943), each with its line on both faces. k(a): the line's brightness for the asymmetry's share a (0 to 1): with
// none both faces at full brightness; with the one-sided wind, below, every other line at LOW_LINES and the others gone
function makeLines() {
  const lines = [];
  for (let i = 0; i < NL; i++) {
    const [u1, u2] = sobol2(i + 1);
    const Rf = 0.2 * Math.pow(25 / 0.2, u1), phi0 = 2 * Math.PI * u2;
    lines.push({ foot: i, Rf, phi0, side: 1, k: () => 1 }, { foot: i, Rf, phi0, side: -1, k: i % 2 === 0 ? (a) => 1 - a + LOW_LINES * a : (a) => 1 - a });
  }
  return lines;
}

// The star's own lines, a dipole's: r = L sin^2 theta from the star's surface outward, theta the angle from its axis; each a list of
// points, the parts across the axis and along it. The closed loops to the other side of the star, the last one meeting the disk's
// inner edge (MAG.RT), 8 of each around; and the middle line of the curtains' bundle (L from MAG.RT to MAG.RT (1 + MAG.DL), shaders.js
// magColumn), from the star to the equator, where the gas comes in.
const { RS, RT, DL } = M.MAG;
const dipole = (L, half, n = 25) => {
  const t0 = Math.asin(Math.sqrt(RS / L)), t1 = half ? Math.PI / 2 : Math.PI - t0;
  return Array.from({ length: n }, (_, j) => { const th = t0 + (t1 - t0) * j / (n - 1), r = L * Math.sin(th) ** 2; return [r * Math.sin(th), r * Math.cos(th)]; });
};
const LOOPS = [0.6 * RT, RT].map((L) => dipole(L)), FALLING = dipole(RT * (1 + DL / 2), true), AROUND = 8;
const DPH = Math.PI / 9;   // (the falling gas's lines: 20 degrees apart, where the curtain is dense)

// The optical depth across the pebbles' sheet (in the old sheetT, L7245-7257) at radii even in ln R, from its inner end (as the picture
// draws it: fields.js pebInner) to its outer one (pebReach): thousands of points a frame look through the sheet, and what it takes to find its depth is the model's functions
// of the radius alone (the planets' rings, the snow line's temperature). Kept for the model it was made for.
const SHEET = { t: new Float64Array(2048), x0: 0, k: 0, end: 0, gen: -1, planets: null, lum: NaN };
function sheetNow() {
  const S = SHEET, n = S.t.length;
  if (S.gen === M.parGen && S.planets === planets && S.lum === state.lum) return S;
  S.end = pebReach(); S.x0 = Math.log(PEB_IN[0] * MODEL.R_IN); S.k = (n - 1) / (Math.log(S.end) - S.x0);
  for (let i = 0; i < n; i++) {
    const R = Math.exp(S.x0 + i / S.k), ice = 1 - ss(MODEL.TICE - 6, MODEL.TICE + 6, tMidCut(R));
    const tau = MODEL.K_D * MODEL.SD0 * SigmaJS(R) * pebEdge(R) * pebbleAll(R) * (0.5 + 0.5 * ice);
    S.t[i] = tau * pebInner(R, tau);
  }
  S.gen = M.parGen; S.planets = planets; S.lum = state.lum;
  return S;
}

// A turbulent line's wander about its mean shape: its waves, drawn from the foot's number alone, so that a foot's two lines, up and
// down, are one line across the midplane and every visit sees the same
const TANGLE = { N: 72, WAVES: 6, R: 0.9, PHI: 4.5, Z: 0.6, B: 2 };   // samples a side; waves; the r.m.s.-like sizes in H; the least light
export const RING = { N: 144, COLOR: '#6fd0ff', RANGE: [1.2, 30] };              // the snow line's ring: chords; its colour (the cut's isotherm's); the eye's distances
function tangleOf(foot, Rf) {
  let a = (foot + 1) * 0x9e3779b1 >>> 0;
  const rnd = () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const waves = Array.from({ length: TANGLE.WAVES }, (_, i) => {
    const k = 1.2 * Math.pow(5 / 1.2, (i + rnd()) / TANGLE.WAVES);   // rad per H
    return { k, a: Math.pow(k, -0.6), w: (0.15 + 0.25 * rnd()) * Omega(Rf) * (rnd() < 0.5 ? -1 : 1), p: [rnd(), rnd(), rnd()].map((x) => 2 * Math.PI * x) };
  });
  const n = Math.sqrt(waves.reduce((s, v) => s + v.a * v.a, 0) / 2);
  waves.forEach((v) => { v.a /= n; });
  return { waves, H: Hof(Rf), top: zBase(Rf), amp: mriAmpJS(Rf) };
}
// how far the line is off its mean place at the signed height z (au) and the clock's time: in radius, along the rotation, in height
// (au); none at the disk's surfaces, where the wind takes the line over
export function wander(T, z, time) {
  const w = T.amp * T.H * (1 - ss(0.6, 1, Math.abs(z) / T.top)), y = z / T.H, d = [0, 0, 0];
  if (!(w > 0)) return d;
  for (const v of T.waves) for (let i = 0; i < 3; i++) d[i] += v.a * Math.sin(v.k * y + v.p[i] + v.w * time);
  return [d[0] * w * TANGLE.R, d[1] * w * TANGLE.PHI, d[2] * w * TANGLE.Z];
}

// a line's samples (shapeLines, L6976-6995) for s, the asymmetry's signed share on the line's face (0: the wind symmetric)
function shapeLine(L, s = 0) {
  const ZTOP = M.ZB_JS, zb = zBase(L.Rf), r0 = r0Of(L.Rf, s), CHI_S = chiS(bpOf(L.Rf));
  // (the turbulent ones take many more samples inside the disk, for their wander)
  const mri = mriAmpJS(L.Rf) > 0.02;
  L.tg = mri ? tangleOf(L.foot, L.Rf) : null;
  const inDisk = mri ? Array.from({ length: TANGLE.N }, (_, i) => zb * i / TANGLE.N) : diskHeights(L.Rf, s);
  L.nt = mri ? inDisk.length : 0;
  const chiEnd = Math.min(Math.max((ZTOP - zb) / r0, 0.5), BP.CHIMAX);
  L.r0 = r0; L.pts = [];
  for (let j = 0, k = 0; ; j++) {
    let h, chi = 0;
    if (j < inDisk.length) h = inDisk[j];
    else { if (k >= CHI_S.length) break; chi = Math.min(CHI_S[k++], chiEnd); h = zb + r0 * chi; }
    const [R, dphi] = fieldRP(L.Rf, h, s);
    const fade = Math.exp(-(h - Math.min(h, zb)) / (1.5 * r0 + 2)) * (1 - ss(0.85 * chiEnd, chiEnd, chi)) * (1 - ss(0.6, 1, chi / BP.CHIMAX)) * (1 - ss(0.75 * M.RB_JS, M.RB_JS, R));
    // (inside the disk the starlight that lights the lines is gone: the tangle keeps a light of its own, to be seen at all)
    const light = starlight(R, h), own = j < L.nt ? Math.max(light, TANGLE.B * L.tg.amp) : light;
    L.pts.push({ R, dphi, z: L.side * h, b: fade * own, c: Math.cos(dphi), s: Math.sin(dphi) });
    if (chi >= chiEnd) break;
  }
}
// every line's, for the asymmetry's share now (the old shapeLines(sNow), L7300: each face's lines for its side's, L.side * sNow). With
// the symmetric wind the lower line of a foot is the upper one's mirror image
function shapeLines(lines, sNow = 0) {
  lines.forEach((L, i) => {
    if (sNow || L.side > 0) { shapeLine(L, L.side * sNow); return; }
    const up = lines[i - 1];
    L.r0 = up.r0; L.tg = up.tg; L.nt = up.nt; L.pts = up.pts.map((p) => ({ ...p, z: -p.z }));
  });
}

export class FieldLines {
  constructor(canvas) {
    this.canvas = canvas;
    this.g = canvas.getContext('2d');
    this.lines = makeLines();
    shapeLines(this.lines);
    this.gen = M.parGen;   // (their shapes follow the model's parameters, the lever arms, R_TI and R_HOT: made again when they change, draw)
    this.sNow = 0;         // (and the asymmetry's share they are shaped for, the old linesS: made again when it changes, draw)
    this.amp = 1;          // the lines' share (their fade in and out)
    // the display settings (the page's palette.js; the old opt.opac[5], FIELD.now and opt.opac[1]): the lines' share seen, a factor
    // on the whole drawing's opacity; their colour, '#rrggbb' (null: the default); the pebbles' share seen, for their sheet
    this.see = 1; this.tint = null; this.pebSee = 1;
    this.key = '';
  }

  // the pebbles' sheet between the eye and P, when they are on opposite sides of the midplane (sheetT, L7245-7257; clear: where the
  // picture of an eye in their layer begins, au from it; veil: how far the gas in front hides the sheet itself, as in the dark lane of
  // the disk seen from the side, where lines cut off by a sheet not in the picture would only look broken: renderer.js sceneFor)
  sheet(cam, P, clear = 0, veil = 0) {
    if (clear) { const k = Math.min(1, clear / Math.hypot(P[0] - cam[0], P[1] - cam[1], P[2] - cam[2])); cam = cam.map((x, i) => x + (P[i] - x) * k); }
    if ((cam[2] > 0) === (P[2] > 0)) return 1;
    const t = cam[2] / (cam[2] - P[2]);
    const cx = cam[0] + (P[0] - cam[0]) * t, cy = cam[1] + (P[1] - cam[1]) * t, Rc = Math.sqrt(cx * cx + cy * cy);
    const S = sheetNow();
    if (Rc < PEB_IN[0] * MODEL.R_IN || Rc > S.end) return 1;
    const dx = P[0] - cam[0], dy = P[1] - cam[1], dz = P[2] - cam[2], mu = Math.abs(dz) / Math.sqrt(dx * dx + dy * dy + dz * dz);
    const x = (Math.log(Rc) - S.x0) * S.k, i = Math.min(Math.floor(x), S.t.length - 2), tau = S.t[i] + (x - i) * (S.t[i + 1] - S.t[i]);
    const tr = Math.exp(-tau / Math.max(mu, 0.03));
    // (the pebbles seen through: their sheet a transparency, as the picture's, the old L7256: f e^-tau + 1 - f)
    const f = this.pebSee * (1 - veil);
    return f < 1 ? f * tr + (1 - f) : tr;
  }

  // The star's own lines (the head of this file) into the levels of draw: k, draw's tools; px, the pixels an au at the star's distance.
  // Lighter behind the star than before it and where they crowd on its surface, as the old ones; gone where they would be a few
  // pixels across. Each run of points in sight ends where the line goes behind the star or into the cut: found between two points by
  // halving their chord, so that it reaches the star's limb.
  starLines({ vis, axis: m, e1, fall }, k) {
    const { eye, fwd, project, zN, kept, face, spline, paths, falls } = k;
    const all = k.gain * vis * ss(25, 90, RT * k.px);
    if (all <= 0.01) return;
    const e2 = [m[1] * e1[2] - m[2] * e1[1], m[2] * e1[0] - m[0] * e1[2], m[0] * e1[1] - m[1] * e1[0]];
    const ee = eye[0] * eye[0] + eye[1] * eye[1] + eye[2] * eye[2];
    const seen = (P) => {
      const dx = P[0] - eye[0], dy = P[1] - eye[1], dz = P[2] - eye[2], dd = dx * dx + dy * dy + dz * dz, ed = eye[0] * dx + eye[1] * dy + eye[2] * dz, t = -ed / dd;
      return !(t > 0 && t < 1 && ee - ed * ed / dd < RS * RS) && kept(P);
    };
    const line = (pts, ph, north, light, paths) => {
      const c = Math.cos(ph), s = Math.sin(ph), u = [0, 1, 2].map((i) => c * e1[i] + s * e2[i]), Q = [], A = [];
      const put = (P, l) => {
        const q = project(P), r = Math.hypot(P[0], P[1], P[2]);
        if (!(q[2] > zN)) return;
        const deep = (P[0] * fwd[0] + P[1] * fwd[1] + P[2] * fwd[2]) / RT, t = eye[2] / (eye[2] - P[2]);
        const ring = t > 0 && t < 1 ? ss(0.97, 1.05, Math.hypot(eye[0] + t * (P[0] - eye[0]), eye[1] + t * (P[1] - eye[1])) / RT) : 0;   // (seen through the disk's bright inner edge)
        Q.push(q); A.push(all * l * (1 - 0.6 * ss(-0.2, 0.6, deep)) * (1 - 0.55 * ring) * (0.3 + 0.7 * ss(1.1 * RS, 2.4 * RS, r)) * this.sheet(eye, P) * (1 - face(P)));
      };
      let P0 = null, was = false;
      for (const [across, along] of pts) {
        const P = [0, 1, 2].map((i) => across * u[i] + north * along * m[i]), now = seen(P), l = light(Math.abs(along) / Math.hypot(across, along));
        if (P0 && now !== was) {
          let a = P0, b = P;   // (a: on the side of the point before, b: of this one)
          for (let i = 0; i < 8; i++) { const mid = a.map((x, j) => (x + b[j]) / 2); if (seen(mid) === was) a = mid; else b = mid; }
          put(was ? a : b, l);
          if (was) { Q.push(null); A.push(0); }
        }
        if (now) put(P, l);
        P0 = P; was = now;
      }
      spline(Q, A, paths);
    };
    LOOPS.forEach((pts, i) => { for (let j = 0; j < AROUND; j++) line(pts, j * 2 * Math.PI / AROUND, 1, () => (i === LOOPS.length - 1 ? 0.7 : 0.45), paths); });
    // (the curtains: toward the north pole on the side the dipole is tilted to and toward the south one on the other, dense about these
    // azimuths and thin near the equator, where the gas lifts off the disk: shaders.js magAz, magColumn)
    if (fall) for (const north of [1, -1]) for (let j = -3; j <= 3; j++) {
      const w = (0.5 + 0.5 * Math.cos(j * DPH)) ** 3;
      line(FALLING, (north > 0 ? 0 : Math.PI) + j * DPH, north, (cz) => 0.85 * Math.sqrt(w) * ss(0.02, 0.3, cz), falls);
    }
  }

  // Draw for the camera cam (camera.js) on a canvas of w x h device pixels, dpr of them to a CSS pixel: the lines as they are seen
  // now or, while one cut gives way to another, as each shows them, one over the other (lay)
  draw(cam, w, h, dpr, o = {}, ...before) {
    const c = this.canvas, g = this.g;
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, w, h);
    this.drawn = this.amp > 0 && this.see > 0;   // (whether the canvas holds anything: the saved pictures lay it over theirs then)
    if (this.drawn) this.layAll(cam, w, h, dpr, [...before, o]);
    if (o.ring) this.ring(cam, w / dpr, h / dpr, dpr, o.ring);
  }
  layAll(cam, w, h, dpr, views) {
    const g = this.g;
    for (const v of views) this.lay(cam, w / dpr, h / dpr, dpr, v);
    // (their see-through: the whole drawing's opacity, as the old engine set it on the lines' group, so that a core over its glow and
    // lines that cross look as they do, only fainter; on the canvas itself, so that a saved picture and a video's frames have it)
    if (this.see < 1) {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalCompositeOperation = 'destination-in';
      g.fillStyle = `rgba(0,0,0,${this.see})`;
      g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = 'source-over';
    }
  }
  // The snow line's ring: R (au), a (its share) and seen (P => how much of a place's light reaches the eye): dashes of 6 CSS px and
  // gaps of 5 along a circle of RING.N chords, each at the share of its middle that the eye sees, over a dark edge. Gone where it
  // would be a few pixels wide. (color: another ring's, the disk's edge while its radius is set)
  ring(cam, W, H, dpr, { R, a, seen, lit, color: hue = RING.COLOR }) {
    const g = this.g, eye = cam.pos, zN = Math.min(0.05, 0.02 * cam.d);
    const size = R / Math.hypot(...eye) / cam.tanY * 0.5 * H, all = a * ss(9, 26, size);
    if (!(all > 0.01)) return;
    const at = (i) => { const p = 2 * Math.PI * i / RING.N; return [R * Math.cos(p), R * Math.sin(p), 0]; };
    const project = (P) => {
      const v = P.map((x, i) => x - eye[i]), dot = (u) => v[0] * u[0] + v[1] * u[1] + v[2] * u[2], z = dot(cam.fwd);
      return [(dot(cam.right) / (z * cam.tanX) + cam.at[0] + 1) / 2 * W, (1 - cam.at[1] - dot(cam.up) / (z * cam.tanY)) / 2 * H, z];
    };
    const Q = Array.from({ length: RING.N + 1 }, (_, i) => project(at(i))), light = [];
    for (let i = 0; i <= RING.N; i += 6) light.push(seen(at(i)));   // (every sixth place: the gas over it changes slowly along the ring)
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.lineCap = 'butt';
    if (!lit) g.setLineDash([6, 5]);   // (lit: over the dust layer, a line of light in a soft band)
    for (const [color, width, k] of lit ? [[hue, 9, 0.05], [hue, 4, 0.1], [hue, 1.1, 0.7]] : [['#0a0d18', 4.6, 0.13], ['#0a0d18', 2.8, 0.24], [hue, 1.5, 0.95]]) {
      g.strokeStyle = color; g.lineWidth = width;
      for (let i = 0, run = 0; i < RING.N; i++) {
        const p = Q[i], q = Q[i + 1], u = (i + 0.5) / 6, j = Math.floor(u), s = light[j] + (light[Math.min(j + 1, light.length - 1)] - light[j]) * (u - j);
        if (!(p[2] > zN && q[2] > zN)) continue;
        g.globalAlpha = all * k * s; g.lineDashOffset = run;
        g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke();
        run += Math.hypot(q[0] - p[0], q[1] - p[1]);
      }
    }
    g.setLineDash([]); g.lineDashOffset = 0; g.globalAlpha = 1;
    this.drawn = true;
  }
  // o: share, how much of them shows (1); time (the model's clock), cut (P => false where P is cut away), face (P => the cut face's opacity
  // in front of P), slice (a cut is shown), star (its magnetosphere, null away from it: { vis, how much of it shows; axis, e1: the
  // dipole's axis and the azimuth it is tilted to; fall: the falling gas is drawn }), clear, veil (sheet).
  lay(cam, W, H, dpr, o) {
    const g = this.g, share = o.share ?? 1;
    const sNow = asymS(), aS = asymSm();
    if (this.gen !== M.parGen || this.sNow !== sNow) { shapeLines(this.lines, sNow); this.gen = M.parGen; this.sNow = sNow; }
    const eye = cam.pos, [rx, ry, rz] = cam.right, [ux, uy, uz] = cam.up, [fx, fy, fz] = cam.fwd;
    const dStar = Math.hypot(eye[0], eye[1], eye[2]), zN = Math.min(0.05, 0.02 * cam.d);
    const project = (P) => {
      const vx = P[0] - eye[0], vy = P[1] - eye[1], vz = P[2] - eye[2];
      const z = vx * fx + vy * fy + vz * fz;
      return [((vx * rx + vy * ry + vz * rz) / (z * cam.tanX) + cam.at[0] + 1) / 2 * W, (1 - cam.at[1] - (vx * ux + vy * uy + vz * uz) / (z * cam.tanY)) / 2 * H, z];
    };
    const seen = (P) => {
      const vx = eye[0] - P[0], vy = eye[1] - P[1], vz = eye[2] - P[2];
      const mu = (P[0] * vx + P[1] * vy + P[2] * vz) / ((Math.sqrt(P[0] * P[0] + P[1] * P[1] + P[2] * P[2]) || 1e-3) * Math.sqrt(vx * vx + vy * vy + vz * vz));
      return Math.pow(phaseWind(mu), FPH) * this.sheet(eye, P, o.clear, o.veil);
    };
    // (round 19a-b: 0.4, lighter, quieter behind a cut and close to the star; lines whose lever arm is tiny for the distance fade
    // out, and so do their parts within a few pixels of the star on the screen)
    // At high elevation the projected windings crowd the star. Fade the
    // later Sobol pairs together, keeping the first twelve distributed in
    // radius and azimuth. A stride of two would select mostly large radii.
    const crowd = ss(0.10, 0.68, Math.abs(fz));
    const gain = 0.4 * (1 - 0.21 * crowd) * this.amp * (o.slice ? 0.6 : 1) * (0.4 + 0.6 * ss(0.15, 0.6, dStar));
    const thin = dStar < 0.5 ? 2 : 1, time = o.time || 0;
    const lodK = (r0) => ss(FIELD_LOD[0] * dStar, FIELD_LOD[1] * dStar, r0);
    const qS = project([0, 0, 0]), winK = qS[2] > zN ? (q) => ss(FIELD_WIN[0] + 14 * crowd, FIELD_WIN[1] + 38 * crowd, Math.hypot(q[0] - qS[0], q[1] - qS[1])) : () => 1;
    const kept = o.cut || (() => true), face = o.face || (() => 0);
    const paths = Array.from({ length: NB }, () => null), falls = Array.from({ length: NB }, () => null);
    // the centripetal Catmull-Rom spline through the points Q on the screen (null: a break) with the opacities A, as cubic Bezier
    // pieces, each in the level of its mean opacity
    const spline = (Q, A, paths) => {
      const n = Q.length, T = new Array(n).fill(0);
      for (let i = 1; i < n; i++) T[i] = T[i - 1] + (Q[i] && Q[i - 1] ? Math.sqrt(Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1])) + 1e-6 : 1);
      const tangent = (i) => { const ia = Q[i - 1] ? i - 1 : i, ib = Q[i + 1] ? i + 1 : i, dt = T[ib] - T[ia] || 1; return [(Q[ib][0] - Q[ia][0]) / dt, (Q[ib][1] - Q[ia][1]) / dt]; };
      let lastB = -1;
      for (let i = 0; i + 1 < n; i++) {
        if (!Q[i] || !Q[i + 1]) { lastB = -1; continue; }
        const am = 0.5 * (A[i] + A[i + 1]);
        if (am <= 0.02) { lastB = -1; continue; }
        const b = bucket(am), m0 = tangent(i), m1 = tangent(i + 1), dt = (T[i + 1] - T[i]) / 3;
        const p = paths[b] || (paths[b] = new Path2D());
        if (b !== lastB) p.moveTo(Q[i][0], Q[i][1]);
        p.bezierCurveTo(Q[i][0] + m0[0] * dt, Q[i][1] + m0[1] * dt, Q[i + 1][0] - m1[0] * dt, Q[i + 1][1] - m1[1] * dt, Q[i + 1][0], Q[i + 1][1]);
        lastB = b;
      }
    };
    for (let li = 0; li < this.lines.length; li++) {
      // Each foot contributes a pair (+z, -z). Thin feet, keeping both sides.
      if (Math.floor(li / 2) % thin) continue;
      const L = this.lines[li], kL = L.k(aS) * lodK(L.r0) * (li < 2 * 12 ? 1 : 1 - 0.96 * crowd);
      if (kL <= 0.004) continue;
      const rot = L.phi0 + Omega(L.r0) * time, n0 = L.pts.length, cr = Math.cos(rot), sr = Math.sin(rot);
      const Q = [], A = [];
      let qk = null;
      for (let j = 0; j < n0; j++) {
        const s = L.pts[j];
        let R = s.R, z = s.z, cc = cr * s.c - sr * s.s, sn = sr * s.c + cr * s.s;
        if (j < L.nt) {
          const d = wander(L.tg, s.z, time), ph = rot + s.dphi + d[1] / R;
          R += d[0]; z += d[2]; cc = Math.cos(ph); sn = Math.sin(ph);
        }
        const P = [R * cc, R * sn, z], q = project(P);
        if (q[2] > zN && q[0] > -2 * W && q[0] < 3 * W && q[1] > -2 * H && q[1] < 3 * H && kept(P)) {
          if (qk && j < n0 - 1 && (q[0] - qk[0]) ** 2 + (q[1] - qk[1]) ** 2 < 2.25) continue;
          Q.push(q); A.push(s.b * kL * gain * seen(P) * (1 - face(P)) * winK(q)); qk = q;
        } else if (qk !== null || !Q.length || Q[Q.length - 1] !== null) { Q.push(null); A.push(0); qk = null; }
      }
      spline(Q, A, paths);
    }
    if (o.star && o.star.vis > 0) this.starLines(o.star, { eye, fwd: cam.fwd, project, zN, kept, face, spline, paths, falls, gain: this.amp * (o.slice ? 0.6 : 1), px: H / 2 / cam.tanY / dStar });
    // the halos first, then the cores (as the old paths were ordered), each level at its opacity; butt ends, so that the pieces of
    // a line in neighbouring levels meet without overlapping
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.lineCap = 'butt'; g.lineJoin = 'round';
    const tints = tintOf(this.tint);
    for (const [paint, width, op] of [['halo', 3, (b) => Math.min(0.6, 0.18 * level(b))], ['core', 1, (b) => Math.min(1, level(b))]]) {
      g.lineWidth = width;
      for (const [set, colours] of [[paths, tints], [falls, FALL]]) {
        g.strokeStyle = colours[paint];
        for (let b = 0; b < NB; b++) {
          if (!set[b]) continue;
          g.globalAlpha = op(b) * share;
          g.stroke(set[b]);
        }
      }
    }
    g.globalAlpha = 1;
  }
}
