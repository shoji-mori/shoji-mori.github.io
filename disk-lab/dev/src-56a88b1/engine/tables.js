// Cumulative tables: from per-node emission and extinction to what the march reads.
//
// A look gives, at every node of the grid, four numbers per table (an emission or an extinction, per au of path). The table
// holds their integrals along the arc of latitude from the pole down to the node,
//
//     C(r, lat) = integral from lat to pi/2 of f(r, lat') r dlat'
//
// so that the shader gets the mean of f over any span of latitude from two reads, however thin the layers inside it
// (the irradiated skin, the pebbles): mean = (C(lat_a) - C(lat_b)) / (r (lat_b - lat_a)).
// Half floats keep three digits, so each table is stored divided by power laws fitted to its own trend in radius, one for
// channels 0-2 and one for channel 3 (or one per channel group the look names); the shader multiplies them back: exp(a + b ln r).
//
// With the one-sided wind (fields.js: F.low) the two sides of the midplane differ, and a table holds both: the upper side's rows,
// then the lower side's, each summed from its own pole down to the midplane, under one pair of laws (h: 2 NV; sides: 2). The
// march's variant for it reads the half of the side a step is on (shaders.js ASYM): a step never straddles the midplane.

// (o: where the side's rows begin in out, in numbers: 0, or the upper side's length for the lower side's)
function cumulate(grid, f4, out, o = 0) {
  const { NR, NV, r, LAM } = grid;
  for (let i = 0; i < NR; i++) {
    let c0 = 0, c1 = 0, c2 = 0, c3 = 0;
    const top = (NV - 1) * NR + i;
    out[o + 4 * top] = out[o + 4 * top + 1] = out[o + 4 * top + 2] = out[o + 4 * top + 3] = 0;
    for (let j = NV - 2; j >= 0; j--) {
      const a = j * NR + i, b = a + NR, w = 0.5 * r[i] * (LAM[b] - LAM[a]);
      c0 += w * (f4[4 * a] + f4[4 * b]);
      c1 += w * (f4[4 * a + 1] + f4[4 * b + 1]);
      c2 += w * (f4[4 * a + 2] + f4[4 * b + 2]);
      c3 += w * (f4[4 * a + 3] + f4[4 * b + 3]);
      out[o + 4 * a] = c0; out[o + 4 * a + 1] = c1; out[o + 4 * a + 2] = c2; out[o + 4 * a + 3] = c3;
    }
  }
}

// Divide channels [ch0, ch1) by the power law fitted to the columns' totals; returns [a, b] with stored = C / exp(a + b ln r).
// (sides: 1, or 2 where out holds both sides' rows: the law fitted to the larger of a column's two totals, and both divided by it)
function detrend(grid, out, ch0, ch1, sides = 1) {
  const { NR, NV, lnr } = grid;
  const m = new Float64Array(NR);
  let top = 0;
  for (let i = 0; i < NR; i++) {
    let v = 0;
    for (let s = 0; s < sides; s++) for (let c = ch0; c < ch1; c++) v = Math.max(v, out[4 * (s * NV * NR + i) + c]);   // row 0 holds the whole column
    m[i] = v;
    top = Math.max(top, v);
  }
  if (!(top > 0)) return [0, 0];
  let n = 0, sx = 0, sy = 0, sxx = 0, sxy = 0;
  for (let i = 0; i < NR; i++) {
    if (m[i] < top * 1e-9) continue;
    const y = Math.log(m[i]);
    n++; sx += lnr[i]; sy += y; sxx += lnr[i] * lnr[i]; sxy += lnr[i] * y;
  }
  const b = n > 2 ? (n * sxy - sx * sy) / (n * sxx - sx * sx) : 0;
  let a = n ? (sy - b * sx) / n : 0;
  // lift the law so that nothing stored exceeds 2^13 (half floats end at 65504)
  let over = -Infinity;
  for (let i = 0; i < NR; i++) if (m[i] > 0) over = Math.max(over, Math.log(m[i]) - (a + b * lnr[i]));
  a += Math.max(over - Math.log(8192), 0);
  for (let i = 0; i < NR; i++) {
    const s = Math.exp(-(a + b * lnr[i]));
    for (let j = 0; j < NV * sides; j++) for (let c = ch0; c < ch1; c++) out[4 * (j * NR + i) + c] *= s;
  }
  return [a, b];
}

// f4: Float32Array(4 * NR * NV), per node. Returns { data, norm: [a0, b0, a3, b3], w, h }: channels 0-2 share the first law.
// (f4Low: the lower side's numbers, with the one-sided wind: the table then holds both sides, see the top)
export function makeTable(grid, f4, f4Low = null) {
  const sides = f4Low ? 2 : 1, data = new Float32Array(sides * f4.length);
  cumulate(grid, f4, data);
  if (f4Low) cumulate(grid, f4Low, data, f4.length);
  const [ea, eb] = detrend(grid, data, 0, 3, sides), [ka, kb] = detrend(grid, data, 3, 4, sides);
  return { data, norm: [ea, eb, ka, kb], w: grid.NR, h: sides * grid.NV };
}

export const lin = (hex) => [1, 3, 5].map((i) => Math.pow(parseInt(hex.slice(i, i + 2), 16) / 255, 2.2));
