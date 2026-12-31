// The grains that the stages of "how planets form" draw over the picture (solids.js): each a small ball in the star's light, some pixels
// across. As flat discs with a dark ring they looked like pins on a map; a grain has a day side toward the star and a night side, and how
// much of either the eye sees follows from where it is: beyond the star nearly all of the day side, on the eye's side of it little.
//
// They are worked out once, for WAYS places round the star at the camera's height over the disk, as a strip of small pictures, and copied.

const TAU = 2 * Math.PI, DARK = [11, 16, 32], LOW = -0.18;
export const WAYS = 16;

// The way to the star from a thing in the disk's plane, for the eye (x to the right, y up, z toward the eye): rho, how far round the star it
// is from the side the eye is on; tilt, the eye's height over the plane (rad). (Never much from behind, LOW: what is some
// pixels across would be a black dot there and not a crescent)
// (low: how far behind it the star may be; where a thing is painted large enough to be a crescent, all the way)
export function lightAt(rho, tilt, low = LOW) {
  const x = -Math.sin(rho), y = Math.sin(tilt) * Math.cos(rho), z = Math.max(low, -Math.cos(tilt) * Math.cos(rho)), l = Math.hypot(x, y), k = Math.sqrt(1 - z * z) / (l || 1);
  return l > 1e-6 ? [x * k, y * k, z] : [0, Math.sqrt(1 - z * z), z];
}

// The strip's pixels (RGBA): a grain of R pixels and of the colour rgb, WAYS of them side by side, each in a cell of n pixels; soft: how
// far its shadow reaches (pixels), that keeps it apart from a bright disk; night: how bright its night side is (1: as its day side)
export function strip(rgb, R, tilt, soft, night = 0.2) {
  const half = Math.ceil(R + 2 * soft) + 1, n = 2 * half, w = n * WAYS, px = new Uint8ClampedArray(4 * w * n);
  const plain = Math.min(1, Math.max(0, (3.6 - R) / 2.2));   // (too small for its two sides to be told apart: one tone)
  for (let i = 0; i < WAYS; i++) {
    const L = lightAt(TAU * i / WAYS, tilt);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const X = (x + 0.5 - half) / R, Y = (half - y - 0.5) / R, q = Math.hypot(X, Y), on = Math.min(1, Math.max(0, (1 - q) * R + 0.5)), far = Math.max(0, (q - 1) * R) / soft, sh = far < 2 ? 0.34 * Math.exp(-1.3 * far * far) : 0, a = on + (1 - on) * sh;
      if (a < 0.004) continue;
      const z = Math.sqrt(Math.max(0, 1 - q * q)), d = Math.max(0, 0.86 * (X * L[0] + Y * L[1] + z * L[2]) + 0.14), tone = (night + (1.18 - night) * Math.pow(d, 0.75)) * (1 - plain) + 0.84 * plain, k = 4 * (y * w + i * n + x);
      for (let c = 0; c < 3; c++) px[k + c] = (on * rgb[c] * tone + (1 - on) * sh * DARK[c]) / a;
      px[k + 3] = 255 * a;
    }
  }
  return { px, w, n };
}

export class Motes {
  constructor() { this.kept = new Map(); }
  // the strip for a grain of about R pixels (its own, R, is one of a few): { canvas, n, R }, or null where there is no canvas to be had
  get(rgb, R, tilt, dpr, night) {
    if (typeof document === 'undefined') return null;
    const lv = Math.round(2 * Math.log2(R)), at = Math.round(tilt * 10), key = `${rgb},${lv},${at},${dpr},${night}`;
    let v = this.kept.get(key);
    if (!v) {
      if (this.kept.size > 160) this.kept.clear();   // (the eye has gone up and down)
      const r = Math.pow(2, lv / 2), { px, w, n } = strip(rgb.split(','), r, at / 10, 0.9 * dpr, night), canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = n; canvas.getContext('2d').putImageData(new ImageData(px, w, n), 0, 0);
      this.kept.set(key, v = { canvas, n, R: r });
    }
    return v;
  }
}
