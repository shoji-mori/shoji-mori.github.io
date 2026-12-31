// The opening's path (opening.js): where the eye is, which way it looks and how wide the picture is at each moment, from the Earth
// out to the Milky Way and back in to a newborn star in Taurus, where the live model takes over. Pure (no DOM, no GL), so that a
// still can be taken at any moment and the numbers checked alone.
//
// The scales span fourteen powers of ten, more than a float in a shader holds, so the world is a few frames, each with its own
// origin, axes and unit, and every layer of the picture is drawn in its own (render.js): the Earth's (Earth radii), the Solar
// System's (au, ecliptic axes), the Sun's neighbourhood (pc), the Galaxy's (kpc, Galactic axes, its centre at the origin), the cloud's
// (pc, about the core in Taurus) and the newborn star's (au, its own axes, which are the live model's). The point looked at is a
// blend of a few anchors (the Earth, the Sun, the Galactic centre, the core); a frame's numbers are taken relative to its origin in
// double precision here, so a layer gets only the small numbers it draws with.
//
// The eye as the engine's (camera.js): a point looked at, a distance and the vertical field of view of 32 degrees; the picture's
// half-height at the point looked at, S, is the scale (the readout's), and log10 S (metres) is the path's main coordinate.

import { cameraOf } from '../engine/camera.js';

export const M = { RE: 6.371e6, AU: 1.495978707e11, LY: 9.4607304725808e15, PC: 3.0856775814913673e16 };
M.KPC = 1e3 * M.PC;
const RAD = Math.PI / 180;
export const TAN = Math.tan(16 * RAD);   // (the engine's FOV of 32 degrees)

// ---- small vector and matrix helpers (3-vectors as arrays; a matrix as its three columns) ----
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const add = (a, b, k = 1) => [a[0] + k * b[0], a[1] + k * b[1], a[2] + k * b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => mul(a, 1 / Math.hypot(a[0], a[1], a[2]));
// a matrix's columns c times a vector; its transpose times a vector
const mv = (c, v) => add(add(mul(c[0], v[0]), c[1], v[1]), c[2], v[2]);
const mtv = (c, v) => [dot(c[0], v), dot(c[1], v), dot(c[2], v)];
const mm = (a, b) => b.map((col) => mv(a, col));
const tr = (c) => [0, 1, 2].map((i) => [c[0][i], c[1][i], c[2][i]]);
export const ss = (a, b, x) => { const u = Math.min(Math.max((x - a) / (b - a), 0), 1); return u * u * (3 - 2 * u); };
const ease = (u) => { u = Math.min(Math.max(u, 0), 1); return u * u * u * (u * (6 * u - 15) + 10); };

// The eye's axes [right, up, fwd] looking along fwd with `up` toward ref (the camera.js convention: right = fwd x up, up = right x fwd)
function basis(fwd, ref) {
  const f = norm(fwd), r = norm(cross(f, ref));
  return [r, cross(r, f), f];
}
// a direction from its azimuth and elevation (degrees) about the z axis
const dirAE = (az, el) => [Math.cos(el * RAD) * Math.cos(az * RAD), Math.cos(el * RAD) * Math.sin(az * RAD), Math.sin(el * RAD)];

// quaternions [x, y, z, w] for the turns between the keyed orientations
function quatOf(c) {
  const [r, u, f] = c, m00 = r[0], m11 = u[1], m22 = f[2], t = m00 + m11 + m22;
  let q;
  if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = [(u[2] - f[1]) / s, (f[0] - r[2]) / s, (r[1] - u[0]) / s, 0.25 * s]; }
  else if (m00 > m11 && m00 > m22) { const s = Math.sqrt(1 + m00 - m11 - m22) * 2; q = [0.25 * s, (u[0] + r[1]) / s, (f[0] + r[2]) / s, (u[2] - f[1]) / s]; }
  else if (m11 > m22) { const s = Math.sqrt(1 + m11 - m00 - m22) * 2; q = [(u[0] + r[1]) / s, 0.25 * s, (f[1] + u[2]) / s, (f[0] - r[2]) / s]; }
  else { const s = Math.sqrt(1 + m22 - m00 - m11) * 2; q = [(f[0] + r[2]) / s, (f[1] + u[2]) / s, 0.25 * s, (r[1] - u[0]) / s]; }
  return q;
}
function matOf([x, y, z, w]) {
  return [[1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w)],
    [2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w)],
    [2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)]];
}
function slerp(a, b, u) {
  let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
  if (d < 0) { b = b.map((x) => -x); d = -d; }
  if (d > 0.9995) { const q = a.map((x, i) => x + (b[i] - x) * u), n = Math.hypot(...q); return q.map((x) => x / n); }
  const th = Math.acos(d), s = Math.sin(th), ka = Math.sin((1 - u) * th) / s, kb = Math.sin(u * th) / s;
  return a.map((x, i) => ka * x + kb * b[i]);
}

// ---- the frames ----
// The Galaxy's axes are the Galactic ones: x from the Sun toward the centre (l = 0), y toward l = 90 degrees (the way the Sun moves),
// z toward the north Galactic pole. The Sun 8.2 kpc from the centre (GRAVITY 2019: 8.18) and 21 pc above the plane.
export const SUN_G = [-8.2, 0, 0.021];
// The ecliptic's axes in the Galaxy's: equatorial (J2000) from ecliptic by the obliquity, then Galactic from equatorial (the IAU's
// rotation; its rows are the Galactic axes in equatorial coordinates). (The ecliptic's north pole comes out at l 96.4, b 29.8 degrees.)
const EPS = 23.4393 * RAD;
const EQ_GAL = [[-0.0548755604, -0.8734370902, -0.4838350155], [0.4941094279, -0.4448296300, 0.7469822445], [-0.8676661490, -0.1980763734, 0.4559837762]];
const eclToEq = (v) => [v[0], Math.cos(EPS) * v[1] - Math.sin(EPS) * v[2], Math.sin(EPS) * v[1] + Math.cos(EPS) * v[2]];
export const eqToGal = (v) => EQ_GAL.map((row) => dot(row, v));
export const R_SG = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((e) => eqToGal(eclToEq(e)));

// The Solar System on the opening's day (near the June solstice of 2026, the Earth's northern half toward the Sun): the planets' mean
// longitudes (degrees, J2000 ecliptic; mean elements, circular orbits in the ecliptic: a picture's precision) and orbits (au)
const DAYS = 9668.5;   // (2026-06-21 from J2000)
export const PLANETS = [
  ['mercury', 0.387, 252.25, 4.09233], ['venus', 0.723, 181.98, 1.60213], ['earth', 1.0, 100.46, 0.98561], ['mars', 1.524, 355.43, 0.52403],
  ['jupiter', 5.203, 34.35, 0.08309], ['saturn', 9.537, 50.08, 0.03346], ['uranus', 19.19, 314.05, 0.01173], ['neptune', 30.07, 304.35, 0.00598]
].map(([id, a, L0, n]) => { const L = (L0 + n * DAYS) * RAD; return { id, a, pos: [a * Math.cos(L), a * Math.sin(L), 0] }; });
const EARTH_S = PLANETS[2].pos;   // (about [0, -1, 0]: the Earth at ecliptic longitude 270, the Sun at 90 from it)
export const SUN_DIR_E = norm(mul(EARTH_S, -1));   // the Sun's direction from the Earth (ecliptic axes)
// The Earth's axis: toward the north celestial pole, ecliptic longitude 90 and latitude 90 - 23.44 degrees
export const NPOLE_E = dirAE(90, 90 - EPS / RAD);
// The Moon: 60.3 Earth radii away, gibbous (120 degrees from the Sun), at the foot of its orbit's 5 degrees from the ecliptic: just
// above the picture at first, it comes in at its upper left as the eye pulls back
export const MOON_E = mul(dirAE(210, -5), 60.3);

// Taurus: the dark clouds about TMC-1 (l 174, b -14 degrees), 140 pc from the Sun (Galli et al. 2018: 126-162 pc); the core looked into
// sits in them
export const U_T = dirAE(173.5, -14.5);
export const CORE_G = add(SUN_G, U_T, 0.140);
export const EARTH_G = add(SUN_G, mv(R_SG, EARTH_S), M.AU / M.KPC);

// The views keyed along the path (the eye's axes in the Galaxy's): the Earth's day side with its north up, the eye over 35 degrees
// north and the Sun to the right and a little behind it (Q0); the Solar System from 60 degrees above the ecliptic, the Milky Way
// behind it (Q1). First rise along the Galactic normal over the Sun (Q_UP), then tilt to see the disk from the Sun's side (Q2).
// On the way in, turn towards Taurus with Galactic north up (Q3), the live model's view from afar (FAR) in the star's own axes.
const ecl = (c) => c.map((v) => mv(R_SG, v));
export const CAM_E = dirAE(20, 30);   // (the eye's direction from the Earth, ecliptic: 73 degrees from the Sun's)
const Q0 = ecl(basis(mul(CAM_E, -1), NPOLE_E));
const Q1 = ecl(basis(mul(dirAE(320, 60), -1), [0, 0, 1]));
const Q_UP = basis([0, 0, -1], dirAE(284, 0));
const Q2 = basis(mul(dirAE(128, 24), -1), [0, 0, 1]);
const Q3 = basis(U_T, [0, 0, 1]);
export const Q_TAURUS = Q3;   // (the clouds' sheets face it: render.js)
// the live model's view the opening hands over to (places.js afar's elevation, the whole disk's azimuth, at the farthest the page
// goes, view.js D_MAX)
export const FAR = { az: 0.61, el: 14, d: 1600, tx: 0, ty: 0, tz: 0, roll: 0 };
const B_FAR = (() => { const c = cameraOf(FAR, 1); return [c.right, c.up, c.fwd]; })();
// the star's axes in the Galaxy's: so that Q3 is FAR's view
export const R_PG = mm(Q3, tr(B_FAR));

const FRAMES = {
  E: { o: EARTH_G, R: R_SG, unit: M.RE },
  S: { o: SUN_G, R: R_SG, unit: M.AU },
  L: { o: SUN_G, R: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], unit: M.PC },
  G: { o: [0, 0, 0], R: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], unit: M.KPC },
  C: { o: CORE_G, R: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], unit: M.PC },
  P: { o: CORE_G, R: R_PG, unit: M.AU }
};
// a point of the Galaxy's (kpc) in a frame's coordinates, and a direction
export const inFrame = (F, p) => mul(mtv(FRAMES[F].R, add(p, FRAMES[F].o, -1)), M.KPC / FRAMES[F].unit);
export const dirIn = (F, v) => mtv(FRAMES[F].R, v);
export const frameUnit = (F) => FRAMES[F].unit;

// ---- the timeline (seconds from the start of the motion) ----
// The scale: log10 of the picture's half-height (m) at keyed moments, joined by a monotone cubic (Fritsch and Carlson), still at
// both ends and at the turn (the Galaxy). About a power of ten a second out to the Solar System, which gets two slow stretches, the
// inner planets and then all eight (the owner, 2026-12-24: "in the zoom out, the Solar System should be caught properly": it went by
// in a second); faster through the empty space between the stars, a hold on the Galaxy, then a gentler approach to the clouds and
// the newborn star.
const LOG_FAR = Math.log10(FAR.d * TAN * M.AU);
export const T_PEAK = 14.6;   // (the farthest: out before it, in after it)
const PEAK_LOG = 20.56;
const KEYS = [
  [0.0, 6.98],    // the Earth, two thirds of the picture's height
  [1.2, 7.12],
  [2.4, 8.25],    // the Earth and the Moon, more slowly
  [3.3, 8.85],
  [4.5, 11.20],   // the Earth and the Sun, 1 au apart
  [5.9, 11.48],   // the inner planets, out to Mars
  [7.0, 12.66],   // out to Neptune, 30 au
  [8.5, 12.76],   // (the whole Solar System, nearly held)
  [9.6, 15.0],    // the Sun a star among stars
  [10.8, 17.3],   // the Sun's neighbours, some ten light-years
  [11.8, 19.10],  // above the disk, still looking down on the Sun
  [13.6, 20.49],
  [T_PEAK, PEAK_LOG],  // the Milky Way
  [16.8, 19.85],  // turn toward the Sun's spiral arm
  [19.2, 18.2],
  [21.0, 17.1],   // the Taurus clouds, a few pc
  [22.8, 16.3],   // a filament and its core
  [24.4, 15.3],   // the core, 0.1 pc
  [26.2, 14.25],  // the newborn star in its envelope
  [27.6, LOG_FAR] // the live model's view from afar
];
export const T_END = KEYS[KEYS.length - 1][0];
const SLOPES = (() => {
  const n = KEYS.length, d = [], m = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) d.push((KEYS[i + 1][1] - KEYS[i][1]) / (KEYS[i + 1][0] - KEYS[i][0]));
  for (let i = 1; i < n - 1; i++) {
    if (d[i - 1] * d[i] <= 0) continue;   // (a turn or a hold: still)
    const w1 = 2 * (KEYS[i + 1][0] - KEYS[i][0]) + (KEYS[i][0] - KEYS[i - 1][0]), w2 = (KEYS[i + 1][0] - KEYS[i][0]) + 2 * (KEYS[i][0] - KEYS[i - 1][0]);
    m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]);   // (the weighted harmonic mean: monotone)
  }
  return m;
})();
export function logSAt(t) {
  if (t <= KEYS[0][0]) return KEYS[0][1];
  const n = KEYS.length;
  if (t >= KEYS[n - 1][0]) return KEYS[n - 1][1];
  let i = 0;
  while (t > KEYS[i + 1][0]) i++;
  const [t0, y0] = KEYS[i], [t1, y1] = KEYS[i + 1], h = t1 - t0, u = (t - t0) / h, u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * y0 + (u3 - 2 * u2 + u) * h * SLOPES[i] + (-2 * u3 + 3 * u2) * y1 + (u3 - u2) * h * SLOPES[i + 1];
}

// The orientation: the keyed views joined by turns at an eased pace, each over its own span of time. (The eye's axes [right, up,
// fwd] are a mirror's, determinant -1, as camera.js's: a rotation's quaternion is of [right, up, -fwd].)
const toQ = (B) => quatOf([B[0], B[1], mul(B[2], -1)]);
const fromQ = (q) => { const m = matOf(q); return [m[0], m[1], mul(m[2], -1)]; };
const TURNS = [
  [1.2, 4.8, Q0, Q1], [8.1, 10.9, Q1, Q_UP], [11.6, 13.85, Q_UP, Q2], [14.2, 19.3, Q2, Q3]
].map(([a, b, p, q]) => ({ a, b, p: toQ(p), q: toQ(q) }));
function orientAt(t) {
  let q = TURNS[0].p;
  for (const T of TURNS) { if (t >= T.a) q = t >= T.b ? T.q : slerp(T.p, T.q, ease((t - T.a) / (T.b - T.a))); }
  return fromQ(q);
}

// The point looked at: the Earth, then the Sun (as the picture grows from a sixth of an au to two: the Earth stays in it, and the
// inner planets' orbits have the Sun in their middle), then the Galaxy's centre (as it
// grows past a few kpc); on the way back in, the core in Taurus (as it shrinks below some kpc)
function anchorsAt(t, L) {
  if (t < T_PEAK) {
    const es = ss(10.4, 11.45, L), sg = ss(19.65, PEAK_LOG, L);
    return { earth: (1 - es), sun: es * (1 - sg), gc: es * sg, core: 0 };
  }
  const gc = ss(19.55, PEAK_LOG, L);
  return { earth: 0, sun: 0, gc, core: 1 - gc };
}
const ANCHOR_G = { earth: EARTH_G, sun: SUN_G, gc: [0, 0, 0], core: CORE_G };

// What each layer of the picture shows at a moment (0 to 1; render.js draws a layer only where it is above 0): the Earth and the
// Moon; the Sun and the planets; their orbits; the stars around the Sun (points); the Milky Way as seen from the Sun (a panorama,
// while the eye is within some tens of pc of it) or from where the eye is (the march); the Taurus clouds; the newborn star. (L: the
// picture's scale; s: the path's own, without a narrow picture's margin (fitK), for what belongs to the Solar System's own size)
function layersAt(t, L, s) {
  const out = t < T_PEAK, pano = out ? 1 - ss(17.4, 18.6, L) : 1 - ss(17.6, 18.8, L);
  return {
    earth: out ? 1 - ss(10.4, 11.2, L) : 0,
    solar: out ? ss(7.9, 8.8, L) * (1 - ss(14.0, 15.2, L)) : 0,
    orbits: out ? ss(9.6, 10.6, s) * (1 - ss(13.0, 13.9, s)) : 0,
    stars: out ? 1 - ss(19.0, 19.9, L) : 1 - ss(19.2, 20.1, L),
    pano, galaxy: 1 - pano,
    // The sheets face Taurus. Bring them in after the turn, when every ray crosses them from the Sun's side.
    cloud: out ? 0 : (1 - ss(18.6, 19.2, L)) * ss(14.9, 15.6, L),
    star: out ? 0 : 1 - ss(15.8, 16.6, L)
  };
}

// The words shown, keyed to the moments they belong to (player.js fades them in and out; the first rises while the Earth is held,
// the last stays to the end): the stage and its span
export const CAPTIONS = [
  ['earth', 0.0, 2.7], ['solar', 4.2, 9.0], ['near', 9.4, 11.6], ['galaxy', 12.7, 16.8], ['cloud', 19.5, 23.2], ['star', 24.0, T_END]
];

// A narrow picture (a phone held upright) is framed by its width rather than its height until the eye nears the star: the scale is
// raised by as much as the width falls short of 1.3 times the height (the views were composed for 16:10 and 16:9), and comes back to
// the live model's own framing (its field of view is vertical, whatever the shape) before the end
const fitK = (t, aspect) => Math.log10(Math.max(1, 1.3 / aspect)) * (1 - ss(T_PEAK + 5.8, T_END - 0.8, t));

// Everything about the moment t for a picture of the given width over height: the scale, the eye in each frame, the layers' weights
export function frameAt(t, aspect = 1.6) {
  // Keep the target on the same path in portrait. Changing anchors at the padded scale swings the Sun out of the frame.
  const scale = logSAt(t), L = scale + fitK(t, aspect), S = Math.pow(10, L), D = S / TAN, B = orientAt(t), w = anchorsAt(t, scale);
  let target = [0, 0, 0];
  for (const k of Object.keys(w)) if (w[k]) target = add(target, ANCHOR_G[k], w[k]);
  const fwd = B[2], eye = {};
  for (const F of Object.keys(FRAMES)) {
    const k = M.KPC / FRAMES[F].unit, tg = mul(mtv(FRAMES[F].R, add(target, FRAMES[F].o, -1)), k);
    const f = mtv(FRAMES[F].R, fwd), r = mtv(FRAMES[F].R, B[0]), u = mtv(FRAMES[F].R, B[1]);
    eye[F] = { pos: add(tg, f, -D / FRAMES[F].unit), right: r, up: u, fwd: f, target: tg, d: D / FRAMES[F].unit };
  }
  return { t, logS: L, scale, S, D, basis: B, target, eye, layers: layersAt(t, L, scale), anchors: w };
}

// A point of a frame on the stage: x, y from -1 to 1 (y up), z its distance along the view (in the frame's unit), front
export function project(eye, p, aspect) {
  const v = add(p, eye.pos, -1), z = dot(v, eye.fwd);
  return { x: dot(v, eye.right) / (z * TAN * aspect), y: dot(v, eye.up) / (z * TAN), z, front: z > 0 };
}
