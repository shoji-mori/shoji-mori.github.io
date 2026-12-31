// The meridional grid the model is sampled on: (ln r, v).
//
//   r  spherical radius from the star (au), logarithmic: the model spans five decades, from the star's surface to the envelope.
//   v  a stretched latitude in [0, 1] (0 the midplane, 1 the pole). The disk is a stack of thin layers in latitude (the irradiated
//      skin, the pebbles, the accretion layers) whose thickness follows the local aspect ratio h(r) = H/r, so most rows are spent
//      in units of zeta = latitude / h(r), and the rest evenly in latitude for the wind, the jet's surroundings and the envelope:
//
//        v = W * zeta / (zeta + C) * (zetaMax + C) / zetaMax + (1 - W) * latitude / (pi / 2)
//
//      Rows therefore follow the flaring surfaces of the disk, and a row near the skin is a fraction of a scale height thick at
//      every radius. h(r) here is only a coordinate choice (the default model's drawn aspect ratio); the model's own H may differ.
//
// The same mapping is written in GLSL (GRID_GLSL) for the shader, and inverted numerically here for the builders.

export const GRID_DEF = Object.freeze({
  R0: 0.006, R1: 800,        // au, the radial extent
  NR: 1024, NV: 256,         // nodes
  W: 0.75, C: 6,             // the stretch
  H0: 0.045, P: 0.25,        // h(r) = H0 r^P ...
  RA: 0.05, RB: 200          // ... held constant outside [RA, RB]
});
// The grid of a draft, the picture while the model is still being changed (engine.js draft): a seventh of the nodes, and the wind's
// lines and the rays from the star two fifths as many (fine: fields.js). Finished pictures of the two differ by 0.3 to 1.5 of 255 levels.
export const DRAFT_DEF = Object.freeze({ ...GRID_DEF, NR: 384, NV: 96, fine: 0.4 });

export function makeGrid(def = GRID_DEF) {
  const g = { ...def };
  g.L0 = Math.log(g.R0);
  g.L1 = Math.log(g.R1);
  g.LA = Math.log(g.RA);
  g.LB = Math.log(g.RB);
  const HALF_PI = Math.PI / 2;
  g.h = (lnr) => g.H0 * Math.exp(g.P * Math.min(Math.max(lnr, g.LA), g.LB));
  g.v = (lnr, lam) => {
    const h = g.h(lnr), z = lam / h, zm = HALF_PI / h;
    return g.W * (z / (z + g.C)) * ((zm + g.C) / zm) + (1 - g.W) * lam / HALF_PI;
  };
  g.dvdlam = (lnr, lam) => {
    const h = g.h(lnr), z = lam / h, zm = HALF_PI / h;
    return g.W * g.C / ((z + g.C) * (z + g.C)) * ((zm + g.C) / zm) / h + (1 - g.W) / HALF_PI;
  };
  // latitude of a row at a radius: Newton on a monotone, concave map, safeguarded by its bracket
  g.lam = (lnr, v) => {
    if (v <= 0) return 0;
    if (v >= 1) return HALF_PI;
    let lo = 0, hi = HALF_PI, x = v * HALF_PI * 0.2;
    for (let k = 0; k < 40; k++) {
      const f = g.v(lnr, x) - v;
      if (f > 0) hi = x; else lo = x;
      if (Math.abs(f) < 1e-12) break;
      const nx = x - f / g.dvdlam(lnr, x);
      x = nx > lo && nx < hi ? nx : 0.5 * (lo + hi);
    }
    return x;
  };
  g.lnr = new Float64Array(g.NR);
  g.r = new Float64Array(g.NR);
  for (let i = 0; i < g.NR; i++) { g.lnr[i] = g.L0 + (g.L1 - g.L0) * i / (g.NR - 1); g.r[i] = Math.exp(g.lnr[i]); }
  // latitudes of the nodes, row by row: LAM[j * NR + i]
  g.LAM = new Float64Array(g.NR * g.NV);
  for (let i = 0; i < g.NR; i++) for (let j = 0; j < g.NV; j++) g.LAM[j * g.NR + i] = g.lam(g.lnr[i], j / (g.NV - 1));
  return g;
}

// Numbers on the nodes of one grid (ch of them a node, a row for each v from the midplane up, and again for the other side where
// there are two) read at the nodes of another, linearly, as the shaders read their tables; or on the radii alone, one row.
export function refine(from, data, to, ch = 1) {
  const { NR, NV } = from, W = to.NR, H = to.NV, rows = data.length / (NR * ch), sides = rows === 1 ? 1 : rows / NV;
  const wide = new Float32Array(rows * W * ch);
  for (let j = 0, o = 0; j < rows; j++) {
    for (let i = 0; i < W; i++) {
      const x = i * (NR - 1) / (W - 1), a = Math.min(Math.floor(x), NR - 2), t = x - a;
      for (let c = 0, p = (j * NR + a) * ch; c < ch; c++, p++) wide[o++] = data[p] + (data[p + ch] - data[p]) * t;
    }
  }
  if (rows === 1) return wide;
  const n = W * ch, out = new Float32Array(sides * H * n);
  for (let s = 0, o = 0; s < sides; s++) {
    for (let j = 0; j < H; j++) {
      const y = j * (NV - 1) / (H - 1), b = Math.min(Math.floor(y), NV - 2), u = y - b;
      for (let i = 0, p = (s * NV + b) * n; i < n; i++, p++) out[o++] = wide[p] + (wide[p + n] - wide[p]) * u;
    }
  }
  return out;
}

const f = (x) => (Number.isInteger(x) ? x.toFixed(1) : String(x));

// The mapping for the shaders. gridUV gives the texture coordinate of a point (texel centres at the nodes).
export const gridGLSL = (g) => `
const float G_L0 = ${f(g.L0)}, G_IDL = ${f(1 / (g.L1 - g.L0))};
const float G_NR = ${f(g.NR)}, G_NV = ${f(g.NV)};
const float G_W = ${f(g.W)}, G_C = ${f(g.C)}, G_H0 = ${f(g.H0)}, G_P = ${f(g.P)}, G_LA = ${f(g.LA)}, G_LB = ${f(g.LB)};
float gridH(float lnr) { return G_H0 * exp(G_P * clamp(lnr, G_LA, G_LB)); }
float gridV(float h, float lam) {
  float z = lam / h, zm = 1.5707963 / h;
  return G_W * (z / (z + G_C)) * ((zm + G_C) / zm) + (1.0 - G_W) * lam * 0.63661977;
}
float gridDv(float h, float lam) {
  float z = lam / h, zm = 1.5707963 / h, q = z + G_C;
  return G_W * G_C / (q * q) * ((zm + G_C) / zm) / h + (1.0 - G_W) * 0.63661977;
}
vec2 gridUV(float lnr, float v) {
  return vec2((0.5 + clamp((lnr - G_L0) * G_IDL, 0.0, 1.0) * (G_NR - 1.0)) / G_NR, (0.5 + clamp(v, 0.0, 1.0) * (G_NV - 1.0)) / G_NV);
}
`;
