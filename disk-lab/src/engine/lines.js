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

import { M, pebbleAll, state, asymSm, asymS } from '../model/disk.js';

const { MODEL, BP, ss, zBase, r0Of, diskHeights, chiS, bpOf, fieldRP, cutOut, xCrestJS, phaseWind, tMidJS, pebEdge, SigmaJS, sobol2 } = M;

const NL = 28, NB = 48;
const U_MAX = 1 + 0.36 * 1.4, uOf = (a) => (a <= 1 ? a : 1 + 0.36 * (a - 1)), aOf = (u) => (u <= 1 ? u : 1 + (u - 1) / 0.36);
const level = (b) => aOf((b + 0.5) * U_MAX / NB);
const bucket = (a) => Math.min(NB - 1, Math.floor(uOf(a) / U_MAX * NB));
const TINT = { core: '#bed7ff', halo: '#8cb8ff' };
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
    lines.push({ Rf, phi0, side: 1, k: () => 1 }, { Rf, phi0, side: -1, k: i % 2 === 0 ? (a) => 1 - a + LOW_LINES * a : (a) => 1 - a });
  }
  return lines;
}

// a line's samples (shapeLines, L6976-6995) for s, the asymmetry's signed share on the line's face (0: the wind symmetric)
function shapeLine(L, s = 0) {
  const ZTOP = M.ZB_JS, zb = zBase(L.Rf), r0 = r0Of(L.Rf, s), inDisk = diskHeights(L.Rf, s), CHI_S = chiS(bpOf(L.Rf));
  const chiEnd = Math.min(Math.max((ZTOP - zb) / r0, 0.5), BP.CHIMAX);
  L.r0 = r0; L.pts = [];
  for (let j = 0, k = 0; ; j++) {
    let h, chi = 0;
    if (j < inDisk.length) h = inDisk[j];
    else { if (k >= CHI_S.length) break; chi = Math.min(CHI_S[k++], chiEnd); h = zb + r0 * chi; }
    const [R, dphi] = fieldRP(L.Rf, h, s);
    const fade = Math.exp(-(h - Math.min(h, zb)) / (1.5 * r0 + 2)) * (1 - ss(0.85 * chiEnd, chiEnd, chi)) * (1 - ss(0.6, 1, chi / BP.CHIMAX)) * (1 - ss(0.75 * M.RB_JS, M.RB_JS, R));
    L.pts.push({ R, dphi, z: L.side * h, b: fade * starlight(R, h), c: Math.cos(dphi), s: Math.sin(dphi) });
    if (chi >= chiEnd) break;
  }
}

export class FieldLines {
  constructor(canvas) {
    this.canvas = canvas;
    this.g = canvas.getContext('2d');
    this.lines = makeLines();
    for (const L of this.lines) shapeLine(L);
    this.gen = M.parGen;   // (their shapes follow the model's parameters, the lever arms and R_TI: made again when they change, draw)
    this.sNow = 0;         // (and the asymmetry's share they are shaped for, the old linesS: made again when it changes, draw)
    this.amp = 1;          // the lines' share (their fade in and out)
    // the display settings (the page's palette.js; the old opt.opac[5], FIELD.now and opt.opac[1]): the lines' share seen, a factor
    // on the whole drawing's opacity; their colour, '#rrggbb' (null: the default); the pebbles' share seen, for their sheet
    this.see = 1; this.tint = null; this.pebSee = 1;
    this.key = '';
  }

  // the pebbles' sheet between the eye and P, when they are on opposite sides of the midplane (sheetT, L7245-7257)
  sheet(cam, P) {
    if ((cam[2] > 0) === (P[2] > 0)) return 1;
    const t = cam[2] / (cam[2] - P[2]);
    const cx = cam[0] + (P[0] - cam[0]) * t, cy = cam[1] + (P[1] - cam[1]) * t, Rc = Math.sqrt(cx * cx + cy * cy);
    if (Rc < MODEL.R_IN || Rc > M.RB_JS) return 1;
    const dx = P[0] - cam[0], dy = P[1] - cam[1], dz = P[2] - cam[2], mu = Math.abs(dz) / Math.sqrt(dx * dx + dy * dy + dz * dz);
    const ice = 1 - ss(MODEL.TICE - 6, MODEL.TICE + 6, tMidJS(Rc, state.lum));
    const tr = Math.exp(-MODEL.K_D * MODEL.SD0 * SigmaJS(Rc) * pebEdge(Rc) * pebbleAll(Rc) * (0.5 + 0.5 * ice) / Math.max(mu, 0.03));
    // (the pebbles seen through: their sheet a transparency, as the picture's, the old L7256: f e^-tau + 1 - f)
    return this.pebSee < 1 ? this.pebSee * tr + (1 - this.pebSee) : tr;
  }

  // Draw for the camera cam (camera.js) on a canvas of w x h device pixels, dpr of them to a CSS pixel. o: time (the model's
  // clock), cut (P => false where P is cut away), face (P => the cut face's opacity in front of P), slice (a cut is shown).
  draw(cam, w, h, dpr, o = {}) {
    const c = this.canvas, g = this.g;
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, w, h);
    if (this.amp <= 0 || this.see <= 0) return;
    // (the old shapeLines(sNow), L7300: each face's lines for its side's share, L.side * sNow)
    const sNow = asymS(), aS = asymSm();
    if (this.gen !== M.parGen || this.sNow !== sNow) { for (const L of this.lines) shapeLine(L, sNow ? L.side * sNow : 0); this.gen = M.parGen; this.sNow = sNow; }
    const W = w / dpr, H = h / dpr, eye = cam.pos, [rx, ry, rz] = cam.right, [ux, uy, uz] = cam.up, [fx, fy, fz] = cam.fwd;
    const dStar = Math.hypot(eye[0], eye[1], eye[2]), zN = Math.min(0.05, 0.02 * cam.d);
    const project = (P) => {
      const vx = P[0] - eye[0], vy = P[1] - eye[1], vz = P[2] - eye[2];
      const z = vx * fx + vy * fy + vz * fz;
      return [((vx * rx + vy * ry + vz * rz) / (z * cam.tanX) + 1) / 2 * W, (1 - (vx * ux + vy * uy + vz * uz) / (z * cam.tanY)) / 2 * H, z];
    };
    const seen = (P) => {
      const vx = eye[0] - P[0], vy = eye[1] - P[1], vz = eye[2] - P[2];
      const mu = (P[0] * vx + P[1] * vy + P[2] * vz) / ((Math.sqrt(P[0] * P[0] + P[1] * P[1] + P[2] * P[2]) || 1e-3) * Math.sqrt(vx * vx + vy * vy + vz * vz));
      return Math.pow(phaseWind(mu), FPH) * this.sheet(eye, P);
    };
    // (round 19a-b: 0.4, lighter, quieter behind a cut and close to the star; lines whose lever arm is tiny for the distance fade
    // out, and so do their parts within a few pixels of the star on the screen)
    const gain = 0.4 * this.amp * (o.slice ? 0.6 : 1) * (0.4 + 0.6 * ss(0.15, 0.6, dStar));
    const thin = dStar < 0.5 ? 2 : 1, time = o.time || 0;
    const lodK = (r0) => ss(FIELD_LOD[0] * dStar, FIELD_LOD[1] * dStar, r0);
    const qS = project([0, 0, 0]), winK = qS[2] > zN ? (q) => ss(FIELD_WIN[0], FIELD_WIN[1], Math.hypot(q[0] - qS[0], q[1] - qS[1])) : () => 1;
    const kept = o.cut || (() => true), face = o.face || (() => 0);
    const paths = Array.from({ length: NB }, () => null);
    for (let li = 0; li < this.lines.length; li += thin) {
      const L = this.lines[li], kL = L.k(aS) * lodK(L.r0);
      if (kL <= 0.004) continue;
      const rot = L.phi0 + Omega(L.r0) * time, n0 = L.pts.length, cr = Math.cos(rot), sr = Math.sin(rot);
      const Q = [], A = [];
      let qk = null;
      for (let j = 0; j < n0; j++) {
        const s = L.pts[j], cc = cr * s.c - sr * s.s, sn = sr * s.c + cr * s.s;
        const P = [s.R * cc, s.R * sn, s.z], q = project(P);
        if (q[2] > zN && q[0] > -2 * W && q[0] < 3 * W && q[1] > -2 * H && q[1] < 3 * H && kept(P)) {
          if (qk && j < n0 - 1 && (q[0] - qk[0]) ** 2 + (q[1] - qk[1]) ** 2 < 2.25) continue;
          Q.push(q); A.push(s.b * kL * gain * seen(P) * (1 - face(P)) * winK(q)); qk = q;
        } else if (qk !== null || !Q.length || Q[Q.length - 1] !== null) { Q.push(null); A.push(0); qk = null; }
      }
      // the centripetal Catmull-Rom spline through the samples, as cubic Bezier pieces, each in the level of its mean opacity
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
    }
    // the halos first, then the cores (as the old paths were ordered), each level at its opacity; butt ends, so that the pieces of
    // a line in neighbouring levels meet without overlapping
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.lineCap = 'butt'; g.lineJoin = 'round';
    const tints = tintOf(this.tint);
    for (const [tint, width, op] of [[tints.halo, 3, (b) => Math.min(0.6, 0.18 * level(b))], [tints.core, 1, (b) => Math.min(1, level(b))]]) {
      g.strokeStyle = tint; g.lineWidth = width;
      for (let b = 0; b < NB; b++) {
        if (!paths[b]) continue;
        g.globalAlpha = op(b);
        g.stroke(paths[b]);
      }
    }
    g.globalAlpha = 1;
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
}
