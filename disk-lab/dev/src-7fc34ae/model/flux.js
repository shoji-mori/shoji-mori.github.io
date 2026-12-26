// The same d ln Mdot / d ln r as the original model. Both the wind and CO use this
// integral. In log radius the lever arm changes slope at the inner rim, the thermal
// boundary and the outer edge. Simpson quadrature and interpolation must respect all three.
export function fluxTable(slope, x0, x1, inner, thermal, outer) {
  const ti = Math.log(thermal);
  const edges = [...new Set([x0, Math.log(inner), ti, Math.log(outer), x1])].sort((a, b) => a - b);
  const cells = [];
  let sum = 0, ref;
  function cell(a, b, fa, fm, fb) {
    const h = b - a, m = (a + b) / 2, fl = slope((a + m) / 2), fr = slope((m + b) / 2);
    const left = h * (fa + 4 * fl + fm) / 12, right = h * (fm + 4 * fr + fb) / 12;
    const area = left + right, coarse = h * (fa + 4 * fm + fb) / 6;
    // Compare the Hermite midpoint to its integral as well as the two quadratures.
    // The second check resolves the short, steep inner ramp even at lambda = 1.05.
    if (h > 0.04 || Math.abs(area - coarse) > 1e-10 || Math.abs(left - (area / 2 + h * (fa - fb) / 8)) > 1e-9) {
      cell(a, m, fa, fl, fm);
      cell(m, b, fm, fr, fb);
      return;
    }
    cells.push({ a, b, fa, fb, start: sum, area });
    sum += area;
  }
  for (let i = 1; i < edges.length; i++) {
    const a = edges[i - 1], b = edges[i];
    if (a === ti) ref = sum;
    // One-sided slopes: when R_TI <= R_in, lambda jumps at R_TI. Stay just inside
    // this interval, even if exp(log(R_TI)) rounds to the other side.
    const eps = Math.min(1e-12, (b - a) / 4);
    cell(a, b, slope(a + eps), slope((a + b) / 2), slope(b - eps));
  }
  for (const c of cells) c.start -= ref;
  return cells;
}

export function fluxAt(cells, r) {
  const x = Math.log(r);
  let lo = 0, hi = cells.length - 1;
  while (lo < hi) {
    const i = (lo + hi) >> 1;
    if (x < cells[i].b) hi = i; else lo = i + 1;
  }
  const { a, b, fa, fb, start, area } = cells[lo], h = b - a;
  // Outside the sampled radial domain use the corresponding endpoint, as before.
  const t = Math.min(1, Math.max(0, (x - a) / h));
  return start + t * t * (3 - 2 * t) * area + h * t * (1 - t) * ((1 - t) * fa - t * fb);
}
