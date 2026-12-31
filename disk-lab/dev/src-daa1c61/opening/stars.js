// The opening's stars (render.js draws them as points): the Sun's neighbourhood out to a kiloparsec or so, around the Sun, in pc
// and Galactic axes. The brightest of the night sky and the nearest at their own places (J2000 right ascension and declination,
// visual magnitude, B - V colour, distance: rounded values of the bright-star catalogues), the Pleiades among them, beside Taurus;
// the rest drawn at random in four kinds set so that the sky seen from the Sun has about as many stars to each magnitude as the
// real one down to the fourth (some 170 brighter than 3, 400 than 4: the real sky's 170 and 520), half as many to the sixth, where
// the Milky Way's own grain takes over (shaders.js PANO_FS). (The luminosities are a stand-in for the stars one sees, not a census:
// the kinds are brighter than their namesakes, so that 26 000 points make that sky.) Pure, seeded: the same sky every time.

import { eqToGal } from './path.js';

const RAD = Math.PI / 180;

// name, RA, Dec (degrees), V, B - V, distance (pc)
const NAMED = [
  ['Sirius', 101.287, -16.716, -1.46, 0.00, 2.64], ['Canopus', 95.988, -52.696, -0.74, 0.15, 95], ['alpha Cen', 219.902, -60.834, -0.27, 0.71, 1.34],
  ['Arcturus', 213.915, 19.182, -0.05, 1.23, 11.3], ['Vega', 279.235, 38.784, 0.03, 0.00, 7.68], ['Capella', 79.172, 45.998, 0.08, 0.80, 13.1],
  ['Rigel', 78.634, -8.202, 0.13, -0.03, 264], ['Procyon', 114.825, 5.225, 0.34, 0.42, 3.51], ['Achernar', 24.429, -57.237, 0.46, -0.16, 43],
  ['Betelgeuse', 88.793, 7.407, 0.50, 1.85, 168], ['Hadar', 210.956, -60.373, 0.61, -0.23, 120], ['Altair', 297.696, 8.868, 0.76, 0.22, 5.13],
  ['Acrux', 186.650, -63.099, 0.76, -0.24, 99], ['Aldebaran', 68.980, 16.509, 0.86, 1.54, 20.0], ['Antares', 247.352, -26.432, 0.96, 1.83, 170],
  ['Spica', 201.298, -11.161, 0.97, -0.23, 77], ['Pollux', 116.329, 28.026, 1.14, 1.00, 10.4], ['Fomalhaut', 344.413, -29.622, 1.16, 0.09, 7.70],
  ['Deneb', 310.358, 45.280, 1.25, 0.09, 800], ['Mimosa', 191.930, -59.689, 1.25, -0.24, 85], ['Regulus', 152.093, 11.967, 1.40, -0.11, 24.3],
  ['Adhara', 104.656, -28.972, 1.50, -0.21, 124], ['Castor', 113.650, 31.888, 1.58, 0.03, 15.6], ['Shaula', 263.402, -37.104, 1.62, -0.22, 175],
  ['Gacrux', 187.791, -57.113, 1.64, 1.59, 27], ['Bellatrix', 81.283, 6.350, 1.64, -0.22, 77], ['Elnath', 81.573, 28.608, 1.65, -0.13, 41],
  ['Miaplacidus', 138.300, -69.717, 1.67, 0.07, 35], ['Alnilam', 84.053, -1.202, 1.69, -0.18, 600], ['Alnair', 332.058, -46.961, 1.74, -0.13, 31],
  ['Alnitak', 85.190, -1.943, 1.77, -0.21, 225], ['Alioth', 193.507, 55.960, 1.77, -0.02, 25], ['Dubhe', 165.932, 61.751, 1.79, 1.07, 38],
  ['Mirfak', 51.081, 49.861, 1.79, 0.48, 155], ['Wezen', 107.098, -26.393, 1.83, 0.68, 490], ['Sargas', 264.330, -42.998, 1.86, 0.40, 90],
  ['Kaus Australis', 276.043, -34.385, 1.85, -0.03, 44], ['Avior', 125.628, -59.510, 1.86, 1.28, 180], ['Alkaid', 206.885, 49.313, 1.86, -0.19, 32],
  ['Menkalinan', 89.882, 44.948, 1.90, 0.08, 25], ['Atria', 252.166, -69.028, 1.91, 1.44, 120], ['Alhena', 99.428, 16.399, 1.92, 0.00, 33],
  ['Peacock', 306.412, -56.735, 1.94, -0.20, 54], ['Polaris', 37.955, 89.264, 1.98, 0.60, 133], ['Mirzam', 95.675, -17.956, 1.98, -0.23, 150],
  ['Alphard', 141.897, -8.659, 1.98, 1.44, 55], ['Hamal', 31.793, 23.462, 2.00, 1.15, 20], ['Nunki', 283.816, -26.297, 2.05, -0.13, 70],
  ['Saiph', 86.939, -9.670, 2.06, -0.17, 200], ['Mintaka', 83.002, -0.299, 2.23, -0.18, 380],
  // (the nearest, faint but there when the eye is among them)
  ['Proxima', 217.429, -62.680, 11.13, 1.82, 1.30], ["Barnard's star", 269.452, 4.693, 9.51, 1.57, 1.83], ['Wolf 359', 164.120, 7.010, 13.5, 2.0, 2.41],
  ['Lalande 21185', 165.830, 35.970, 7.52, 1.44, 2.55], ['epsilon Eri', 53.233, -9.458, 3.73, 0.88, 3.22], ['61 Cyg', 316.700, 38.750, 5.20, 1.18, 3.49],
  ['tau Cet', 26.017, -15.937, 3.50, 0.72, 3.65], ['epsilon Ind', 330.840, -56.790, 4.69, 1.06, 3.64],
  // (the Pleiades, 136 pc away, some 15 degrees from the Taurus clouds on the sky)
  ['Alcyone', 56.871, 24.105, 2.87, -0.09, 136], ['Atlas', 57.291, 24.054, 3.62, -0.08, 136], ['Electra', 56.219, 24.113, 3.70, -0.11, 136],
  ['Maia', 56.457, 24.368, 3.87, -0.07, 136], ['Merope', 56.582, 23.948, 4.18, -0.06, 136], ['Taygeta', 56.302, 24.467, 4.30, -0.11, 136],
  ['Pleione', 57.297, 24.137, 5.05, -0.08, 136]
];

// The kinds drawn at random: how many, their spread about the Sun in the plane (a Gaussian's sigma, pc; or a ball's radius), their
// scale height (pc), their visual luminance (Suns: from lo to hi, dN/dL as L to the power -p), their B - V
const KINDS = [
  { n: 2500, ball: 40, lo: 0.002, hi: 4, p: 1.35, bv: [0.6, 1.7] },              // dwarfs near the Sun (the neighbourhood's)
  { n: 9000, sigma: 300, h: 110, lo: 20, hi: 500, p: 1.7, bv: [0.0, 0.55] },     // A and F stars
  { n: 8000, sigma: 900, h: 70, lo: 300, hi: 6000, p: 2.0, bv: [-0.26, 0.0] },   // B stars, young: near the plane
  { n: 7000, sigma: 600, h: 260, lo: 160, hi: 4000, p: 1.9, bv: [0.95, 1.65] }   // red giants, old
];

// a seeded generator (mulberry32) and draws from it
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const gauss = (r) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
// a draw of L from lo to hi with dN/dL as L^-p (p not 1)
const powerDraw = (r, lo, hi, p) => { const a = Math.pow(lo, 1 - p), b = Math.pow(hi, 1 - p); return Math.pow(a + (b - a) * r(), 1 / (1 - p)); };

// A star's colour from its B - V: its temperature (Ballesteros 2012), then that of a black body in linear sRGB (a fit to the
// Planckian locus, Kang et al. 2002, through CIE xy), scaled to unit luminance
export function colourOf(bv) {
  const T = 4600 * (1 / (0.92 * bv + 1.7) + 1 / (0.92 * bv + 0.62));
  const t = Math.min(Math.max(T, 1667), 25000), k = 1e3 / t, k2 = k * k, k3 = k2 * k;
  const x = t <= 4000 ? -0.2661239 * k3 - 0.2343589 * k2 + 0.8776956 * k + 0.179910 : -3.0258469 * k3 + 2.1070379 * k2 + 0.2226347 * k + 0.240390;
  const y = t <= 2222 ? -1.1063814 * x ** 3 - 1.34811020 * x * x + 2.18555832 * x - 0.20219683
    : t <= 4000 ? -0.9549476 * x ** 3 - 1.37418593 * x * x + 2.09137015 * x - 0.16748867
      : 3.0817580 * x ** 3 - 5.87338670 * x * x + 3.75112997 * x - 0.37001483;
  const X = x / y, Z = (1 - x - y) / y;
  const rgb = [3.2406 * X - 1.5372 - 0.4986 * Z, -0.9689 * X + 1.8758 + 0.0415 * Z, 0.0557 * X - 0.2040 + 1.0570 * Z].map((c) => Math.max(c, 0));
  const L = 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  return rgb.map((c) => c / L);
}

// a direction from right ascension and declination (degrees), in Galactic axes
const fromRaDec = (ra, dec) => eqToGal([Math.cos(dec * RAD) * Math.cos(ra * RAD), Math.cos(dec * RAD) * Math.sin(ra * RAD), Math.sin(dec * RAD)]);
// a visual luminance (Suns) from a magnitude seen at a distance (pc)
const lumOf = (V, d) => Math.pow(10, (4.83 - (V - 5 * Math.log10(d / 10))) / 2.5);

// The stars: a Float32Array of x, y, z (pc from the Sun, Galactic axes), r, g, b (linear, unit luminance), L (Suns), a star after a
// star; the Sun first (its share is set apart: render.js), at the origin
export function makeStars(seed = 20261209) {
  const r = rng(seed), out = [];
  const push = (p, bv, L) => { out.push(p[0], p[1], p[2], ...colourOf(bv), L); };
  push([0, 0, 0], 0.65, 1);
  for (const [, ra, dec, V, bv, d] of NAMED) push(fromRaDec(ra, dec).map((c) => c * d), bv, lumOf(V, d));
  for (const K of KINDS) {
    for (let i = 0; i < K.n; i++) {
      let p;
      if (K.ball) {
        // (uniform in a ball, but not within 1.4 pc of the Sun: the named stars are the nearest)
        do { p = [2 * r() - 1, 2 * r() - 1, 2 * r() - 1]; } while (p[0] * p[0] + p[1] * p[1] + p[2] * p[2] > 1);
        p = p.map((c) => c * K.ball);
        if (Math.hypot(...p) < 1.4) { i--; continue; }
      } else {
        const z = -K.h * Math.log(1 - r()) * (r() < 0.5 ? -1 : 1);
        p = [K.sigma * gauss(r), K.sigma * gauss(r), z - 21];   // (about the plane, the Sun 21 pc above it)
        if (Math.hypot(...p) < 12) { i--; continue; }
      }
      push(p, K.bv[0] + (K.bv[1] - K.bv[0]) * r(), powerDraw(r, K.lo, K.hi, K.p));
    }
  }
  return new Float32Array(out);
}

// the numbers a star (for the draw)
export const STRIDE = 7;
