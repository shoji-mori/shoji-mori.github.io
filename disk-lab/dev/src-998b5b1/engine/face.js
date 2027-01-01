// The cut's face: what it shows, as tables on the grid that the display pass reads where a ray meets the face. The old engine's
// faces (disk3d.js L3915-4065: sliceQuantities, sliceFace, layersFace, magFace), their quantities, fades and regions, from the
// model's own functions. The grid holds the upper half: the face below the midplane is its mirror, the model being symmetric,
// unless the wind is one-sided (the first Disk Lab's opt.asym; fields.js: F.low). Then lay, flux, ion and mhd hold both sides, the upper
// side's rows and then the lower side's (sides: 2), which the display pass's variant for it reads by the side (shaders.js ASYM):
// the lower side's wind, its share of the place, what they do to the ionization and to the field's slip, and its field lines are its own (the old sliceQuantities took the wind map's lower
// hemisphere and uWindLow, L3918-3935, and the plane's lines were drawn per side, L8344-8354), its accretion layer is the raised
// one (lay's b from zAccLow; low: the radius where it begins, the old uAcc.y). Under it the old layersFace (L4040-4056) painted a
// Hall layer, from the dead zone's top up to that layer. The owner, 2026-12-24: the place where the Hall effect acts lies inside the
// disk, a little too involved, better not drawn. It is laminar as the dead zone below it, and is painted as that (lay's g on the
// lower side: from the higher of the two tops, while the asymmetry's share is over a half). data is the same on both sides.
//
// data (RGBA):
//   r  log10 of the temperature over 160 K, the snow line's (half floats are finest near 0, where its contour is drawn: log10 T
//      itself, near 2.2, steps by 0.002, about its change from one node to the next there, and broke the contour into pieces)
//   g  log10 of the starlight's optical depth tau* by the local formula (lnTauLocJS: the old face's x, with the gaps' rims, not
//      the crest's shadow): the temperature's face is drawn up to tau* of about 0.01 (the old ln tau* from -6 to -4.5); the white
//      line where tau* = 1 takes the crest's shadow in the display pass (crest)
//   b  log10 of the envelope's gas relative to the midplane's density at 1 au, Ulrich's at the infall rate (not the model look's
//      picture), before its share of the place
//   a  the same for the disk's own gas. The density's face shows the old face's sum (sliceQuantities): the disk, the wind with the
//      disk's inner edge at its lines' bases and its share of the place, the envelope with its own; the display pass sums them per
//      pixel from these smooth parts (flux, lay's a), and draws the face above 10^-10
// lay (RGBA): the regions' boundaries as signed distances, so that the display pass draws them sharp between the nodes, by the old
// face's rules in its order (regionJS, L1264 of the model; layersFace). Above the disk's base (or where tau* < e^-4) the wind, or
// the envelope where its infall holds the place, its cavity left unpainted; below, the thermally ionized inner disk, the accretion
// layer, the dead zone, the weakly turbulent outer disk, the wind's base:
//   r  z/H - z_base/H (positive above the disk's base, the irradiation surface)
//   g  z/H - z_k/H (negative in the dead zone)
//   b  |z/H - z_acc/H| - 1.2 ACC_W (negative in the accretion layer, on the side(s) that accrete: radii[1])
//   a  ln of the wind's pressure over the envelope's ram pressure (negative where the envelope holds the place: the exclusion,
//      EXCL; its share passes one half where this passes 0), without the disk's inner edge at the line's base (fields.js: ex), which
//      the display pass adds back per pixel from flux's b: so smooth between the nodes, where the wind's inner lines give out
// flux (RGBA):
//   r  ln of the foot's radius (au) of the field line through the point (fields.js: foot), less footRef: the field lines in the plane
//      (the old face's, 12 feet from 0.12 to 25 au) are its contours. footRef, near it from the midplane to the axis, keeps the
//      value small and so a half float's steps fine: the foot alone, ln R_f near 2.7, steps by 0.002, 0.03 au at 15 au, and its
//      contours came out ragged in the outer disk's accretion layer. The display pass adds it back per pixel (footLine), which
//      changes nothing between the nodes: it is linear along the grid's rows and along its columns, as the table's own reading is
//   g  log10 of the wind's gas relative to the midplane's at 1 au, without the disk's inner edge at the line's base and without its
//      share of the place (fields.js: wind0), which the display pass puts back per pixel; the wind's tint on the regions' face
//      fades with it (the old face's q.w: the disk's gas and the wind's, with its share), its edge against the envelope drawn from
//      lay's a. Both smooth between the nodes, so that the wind's edges come out sharp where they turn over within a node
//   b  ln of the radius (au) where that line leaves the disk's base (fields.js: r0): the disk's inner edge there, ss(0.8 R_IN,
//      1.3 R_IN), goes with the line's gas and its pressure (the old wind map's; the march's grains, none inside 2.5 R_IN, are
//      not the face's)
// mid: on PEB_N points even in ln R from 0.05 to 100 au (farther for a disk of more than 30 au: pebSpan), the pebbles along the midplane relative to the smooth disk's, with their
// own outer edge (pebbleAll x pebEdge: the old face's pebble line, rock where the midplane is warmer than 160 K and ice where it is colder, by data's own r, thick where they pile up,
// where this is above 0.3 and inside 31 au). snow: the snow line's radius that the page tells (r: disk.js snowLine, where the pebbles pile up), and the line's branch that stands there (path: snowEdge)
// radii: where the regions that the radius alone decides begin (the old thresholds): the thermally ionized disk inside 0.95 R_HOT
// (mriAmp > 0.5: disk.js turbEdge; 0, and so none, where that is inside the dust's edge: zoneDrawn), the accretion layer where its weight on the upper side times accAmp passes 0.5, the weak turbulence beyond the
// middle of R_OT (outerAmp > 0.5). env: whether the disk has an envelope (the model's state.env): without one its region is not painted.

import { M as MODEL_M, reachK } from '../model/disk.js';
import { MODEL_UNITS, envRhoDrawn } from './fields.js';
import { ionization, chargesOf, saha, perEnv, heatT, ION } from '../model/ionize.js';
import { against, diffusivities, fieldAt, holdOf } from '../model/coupling.js';

// what the face's rules take from the model (the display pass has the same, layGLSL in shaders.js); the cavity's r_c, the disk's
// radius (model/disk.js), is the face's own (rc: the model's it was made of)
const FACE_K = (() => { const M = MODEL_M, J = M.JET, c = Math.cos(M.ENV.TH_CAV); return { R_IN: M.MODEL.R_IN, MAG_RT: M.MAG.RT, WIND: [M.RB_JS, M.ZB_JS], JET: [J.RL, J.BASE, J.RC, Math.tan(J.CONE), J.Z0], CAV: [c, 1 - c * c], EXCL_W: M.EXCL.W }; })();

// what flux's red has taken off (the display pass's footRef, shaders.js, adds it back): lnr, a node's ln r, and v, its row from 0 at
// the midplane to 1 on the axis, where the feet of the lines that pass are near half an au
export const FOOT_AXIS = -0.7;
const footRef = (lnr, v) => lnr * (1 - v) + FOOT_AXIS * v;

// ion (RGBA), what ionizes the gas (model/ionize.js), in log10 so that it is smooth between the nodes:
//   r  the X-rays' rate over the cosmic rays'      g  the cosmic rays' over the radionuclides'
//   b  ln of the gas between here and the far ultraviolet over what stops it (negative where it reaches)
//   a  the electrons for each molecule of the gas (ionize.js electrons; where the far ultraviolet does not reach)

// flux's alpha: log10 of the Elsasser number of all three ways of slipping (coupling.js holdOf), without the far ultraviolet's ions, for the stage on how well the two are held together.
// mhd (RG): how the magnetic field slips through the gas there (model/coupling.js): log10 of Ohm's diffusivity over Hall's, and of the ambipolar one's. The
// model sets a field only where its disk has gas, by that gas's pressure and, in the hot, turbulent zone, by the turbulence's alpha. fieldR: the two radii (au) at which it has fallen to FIELD_MIN, 1/160,000 of the
// field at 1 au: 0.064, inside the dust's edge, and 68.7 au by default, 566 for a disk of 300 au. Between them the slip is painted by its colours;
// past the outer one, whatever the envelope and the wind have there, by a grey (GREYS.OUT; shaders.js mhdFace); within the inner one, about the axis, the colours stay,
// which there are those of gas that the far ultraviolet reaches, whatever the field. In its other two channels (BA) the snow line
// on the temperature's face (snowEdge), the same on both sides
const FIELD_MIN = 1e-6;   // (G)

export function buildFace(F, D) {
  const M = D.M, { grid } = F, { NR, NV, r, LAM } = grid, N = NR * NV;
  const { ACC, NONIDEAL } = M;
  // (the gas of the calculations, disk.js: the disk's own is denser(R) times as dense as it is drawn, F.rho)
  const RHO1 = D.rhoMid(1);                 // the midplane's density at 1 au (g cm^-3), the density's unit
  const ENV1 = MODEL_UNITS.RHO_U / RHO1;    // the same for the model's units (Sigma(1 au) = 1 per au)
  // (the envelope's gas at a place, F.env, is as drawn, about 2,700 times the infall rate's: the calculations take it at the infall
  // rate's, as they take its column, ionize.js perEnv)
  const ENVK = Math.exp(D.envLnRho0) / envRhoDrawn();
  // (the lower side's fields, with the one-sided wind, and the asymmetry's share, the old asymF(): see the top)
  const low = F.low || null, S = low ? 2 : 1, fA = D.asymSm();
  const ion = new Float32Array(4 * N * S), mhd = new Float32Array(4 * N * S), env1 = perEnv(), fields = new Map();
  // (the field of a radius: as strong all the way up. By steps of 0.001 in ln R, which show in neither ratio: at the edge of the turbulent zone, where the field
  // falls from the turbulence's own, it changes by up to two thirds over 0.01. FIELD_MIN where the model's own is less, and at the least and the
  // largest radius, both outside fieldR, is for the arithmetic alone, which divides by the field: nothing painted depends on it)
  const rGas = 200 * reachK(M.ENV.RC), fieldOf = (R) => { const k = Math.round(1000 * Math.log(Math.min(Math.max(R, 0.02), rGas))); let B = fields.get(k); if (B === undefined) fields.set(k, B = Math.max(fieldAt(Math.exp(k / 1000)), FIELD_MIN)); return B; };
  const fieldEnd = (R0, R1) => { for (let i = 0; i < 48; i++) { const R = Math.sqrt(R0 * R1); if (fieldAt(R) > FIELD_MIN) R0 = R; else R1 = R; } return R0; }, fieldR = [fieldEnd(1, 0.02), fieldEnd(1, rGas)];
  const data = new Float32Array(4 * N), lay = new Float32Array(4 * N * S), flux = new Float32Array(4 * N * S);
  for (let j = 0; j < NV; j++) {
    for (let i = 0; i < NR; i++) {
      const k = j * NR + i, lam = LAM[k], R = Math.max(r[i] * Math.cos(lam), 1e-6), z = r[i] * Math.sin(lam);
      const H = M.Hof(R), gas = F.rho[k] && F.rho[k] * D.denser(R);
      // Only signed distances to layer edges are stored. Keep z/H linear through
      // the disk, then compress the polar tail where H tends to zero. A continuous
      // first derivative preserves the edge widths and avoids infinities in RGBA16F.
      const u = z / H, zh = u <= 32 ? u : 32 + Math.log1p(u - 32);
      // the wind with its grains and its share; the envelope's gas, Ulrich's at the infall rate, where it holds the place
      const rr = Math.hypot(R, z), env = Math.exp(D.envLnRho0 + M.envLnRhoJS(Math.max(rr, 0.5), z / Math.max(rr, 1e-9))) * ENV1;
      data[4 * k] = Math.log10(Math.max(F.temp[k], 1) / 160);
      data[4 * k + 1] = Math.max(R > 1e-4 ? D.lnTauLocJS(R, z) / Math.LN10 : -12, -12);
      data[4 * k + 2] = Math.log10(Math.max(env, 1e-40));
      data[4 * k + 3] = Math.log10(Math.max(gas / RHO1, 1e-40));
      // (a side's own: the wind's and the envelope's gas there, and the envelope's column; the disk's gas, its warmth and the field are both sides')
      const T = Math.max(F.temp[k], 10), held = (x) => Math.min(Math.max(x, -12), 12);
      for (const [n, X] of low ? [[k, F], [N + k, low]] : [[k, F]]) {
        const q = ionization(R, z, F.tauR[k], X.envN[k], env1), rho = Math.max(gas + X.wind[k] + X.env[k] * ENVK, 1e-26), c = chargesOf(q.sum, rho, T), hot = saha(rho, T);
        ion[4 * n] = held(Math.log10(Math.max(q.x, 1e-40) / Math.max(q.cr, 1e-40)));
        ion[4 * n + 1] = held(Math.log10(Math.max(q.cr, 1e-40) / q.slr));
        ion[4 * n + 2] = held(q.fuv);
        ion[4 * n + 3] = Math.max(Math.log10(c.ne / c.n + hot), -20);
        const B = fieldOf(R), eta = diffusivities(B, rho, T, c, hot);
        mhd.set(against(eta).map(held), 4 * n);
        flux[4 * n + 3] = held(Math.log10(Math.max(holdOf(B, rho, eta, R), 1e-30)));
      }
      flux[4 * k] = F.foot[k] - footRef(grid.lnr[i], j / (NV - 1));
      flux[4 * k + 1] = Math.log10(Math.max(F.wind0[k] / RHO1, 1e-40));
      flux[4 * k + 2] = F.r0[k];
      lay[4 * k] = zh - M.zBase(R) / H;
      lay[4 * k + 1] = zh - M.zKinkHJS(R);
      lay[4 * k + 2] = Math.abs(zh - M.zAccHJS(R)) - 1.2 * ACC.W;
      lay[4 * k + 3] = Math.min(Math.max(F.ex[k], -30), 30);
      if (low) {
        const o = 4 * (N + k), za = M.zAccLowJS(R, fA);
        flux[o] = low.foot[k] - footRef(grid.lnr[i], j / (NV - 1));
        flux[o + 1] = Math.log10(Math.max(low.wind0[k] / RHO1, 1e-40));
        flux[o + 2] = low.r0[k];
        lay[o] = lay[4 * k];
        lay[o + 1] = fA > 0.5 ? Math.min(lay[4 * k + 1], zh - za) : lay[4 * k + 1];
        lay[o + 2] = Math.abs(zh - za) - 1.2 * ACC.W;
        lay[o + 3] = Math.min(Math.max(low.ex[k], -30), 30);
      }
    }
  }
  const w = D.accW()[0], RH = NONIDEAL.R_HOT;
  let lo = 0.75 * RH, hi = 1.15 * RH;
  for (let it = 0; it < 50; it++) { const m = 0.5 * (lo + hi); if (w * M.accAmpJS(m) > 0.5) hi = m; else lo = m; }
  const radii = [D.zoneDrawn() ? D.turbEdge() : 0, w > 0.5 ? hi : 1e9, 0.5 * (NONIDEAL.R_OT[0] + NONIDEAL.R_OT[1])];
  // (the same for the lower side's layer, by its own weight)
  let lowR = 1e9;
  if (low) {
    const wl = D.accW()[1];
    let a = 0.75 * RH, b = 1.15 * RH;
    for (let it = 0; it < 50; it++) { const m = 0.5 * (a + b); if (wl * M.accAmpJS(m) > 0.5) b = m; else a = m; }
    if (wl > 0.5) lowR = b;
  }
  const c = M.crestJS(), crest = c ? [c.R, c.a, c.h] : [1e9, 0, 1];
  const mid = new Float32Array(PEB_N), span = pebSpan(M.ENV.RC), rSn = D.snowLine(), { edge, path } = snowEdge(grid, data, F.temp, rSn), snow = { r: rSn, path };
  for (let i = 0; i < PEB_N; i++) { const R = Math.exp(PEB_L[0] + span * i / (PEB_N - 1)); mid[i] = D.pebbleAll(R) * M.pebEdge(R); }
  for (let n = 0; n < N * S; n++) for (const c of [0, 1]) mhd[4 * n + 2 + c] = edge[2 * (n % N) + c];
  return { data, lay, flux, ion, mhd, heat: Math.log10(heatT() / 160), mid, snow, radii, crest, fieldR, rc: M.ENV.RC, env: D.state.env, w: NR, h: NV, ...(low ? { sides: 2, low: lowR } : {}) };
}
// The snow line on the temperature's face: where the temperature that the face is painted by (data's r, read between the nodes as the display reads it) passes 160 K, every branch of it, and nothing
// where it does not. A cell of the grid with corners on both sides of 160 K has a straight piece of it, between the places on its sides where the temperature passes (two pieces, with the corners by turns).
// edge, two numbers a node:
//   how far the nearest piece is, in ln r and latitude, so over r (the plane maps onto these two with its angles kept), and negative where it is colder than 160 K. The display draws the line where
// this is 0, for it changes as fast everywhere: the temperature is all but flat under the lit surface and rises across a few rows at it, so that a line drawn by how it changes from one pixel to the
// next came out in pieces, and with others where it only comes near 160 K
//   the cosine of the dashes' phase there, 1 in the middle of a dash: they are laid along the branch by its own length, nine to a factor e in r and 0.8 to a scale height (the grid's) up. A branch is
// counted from the midplane, or from where the starlight's depth is largest on it, and so has a dash there however short it is, and by a whole number of them if it closes or comes back to the
// midplane, which mirrors it. (They stand still on the disk as the view moves. Counted by the place alone, 9 ln r + 0.8 z/H, as those of the line before, they would leave out what runs along the
// contours of that: twice the usual gap at the corner over the midplane by default, and a whole small branch at some settings)
// path: the branch that stands on the midplane nearest to the radius at, as [R, z, R, z, ...] (au) from there to where the face is no longer painted; the line's name stands on it (names.js)
// (The nodes without a temperature, above 30 H and inside 0.01 au, fields.js, bound none of it. Until 2026-12-30 the line was a path: straight up from the midplane at at, along the highest place in each
// column where the temperature passes 160 K, and straight again over the radii that have none and to the end. Three Jupiters at 15 au, at the least viscosity, around a star of 0.2 L_sun, had
// a straight piece from 3.7 to 7.0 au through gas of up to 183 K)
export function snowEdge(grid, data, temp, at) {
  const { NR, NV, lnr, LAM } = grid, N = NR * NV, T = (k) => data[4 * k], hot = (k) => data[4 * k] > 0;
  // (a cell's side goes by a number: from the node s >> 1 along the row or, where s is odd, up the column. place: where the temperature passes on it, [ln r, latitude, ln tau*]; next: the sides that the
  // line goes on to from there)
  const nodes = (s) => [s >> 1, (s >> 1) + (s & 1 ? NR : 1)], place = new Map(), next = new Map();
  const join = (s, o) => {
    if (!next.has(s)) { const [m, n] = nodes(s), t = T(m) / (T(m) - T(n)), on = (a, b) => a + t * (b - a); next.set(s, []); place.set(s, [on(lnr[m % NR], lnr[n % NR]), on(LAM[m], LAM[n]), on(data[4 * m + 1], data[4 * n + 1]) * Math.LN10]); }
    next.get(s).push(o);
  };
  for (let j = 0; j + 1 < NV; j++) for (let i = 0; i + 1 < NR; i++) {
    const k = j * NR + i, u = k + NR, h = hot(k);
    if ((h === hot(k + 1) && h === hot(u) && h === hot(u + 1)) || !(temp[k] && temp[k + 1] && temp[u] && temp[u + 1])) continue;
    // (the sides in turn about the cell; of four, those about the corners that the middle does not go with)
    const c = [2 * k, 2 * k + 3, 2 * u, 2 * k + 1].filter((s) => { const [m, n] = nodes(s); return hot(m) !== hot(n); });
    const middle = c.length === 4 && ((T(k) * T(u + 1) - T(k + 1) * T(u)) / (T(k) + T(u + 1) - T(k + 1) - T(u)) > 0) !== h;
    for (const [p, q] of c.length === 2 ? [[0, 1]] : middle ? [[0, 3], [1, 2]] : [[0, 1], [2, 3]]) { join(c[p], c[q]); join(c[q], c[p]); }
  }
  // the branches, each from the midplane or its other end to the end, or once around
  const foot = (s) => s < 2 * NR && !(s & 1), all = [...next.keys()], left = new Set(all), lines = [];
  for (const s of [...all.filter(foot), ...all.filter((x) => next.get(x).length === 1), ...all]) {
    if (!left.has(s)) continue;
    const b = []; for (let o = s; o !== undefined; o = next.get(o).find((x) => left.has(x))) { left.delete(o); b.push(o); }
    lines.push(b.length > 2 && next.get(s).includes(b.at(-1)) ? [...b, s] : b);
  }
  // their pieces, from x, y and phase f, and each node's nearest: asked of its neighbours, over the grid up and down
  const P = [], near = new Int32Array(N).fill(-1), d2 = new Float64Array(N).fill(81), edge = new Float32Array(2 * N);
  const along = ({ x, y, dx, dy, l2 }, k) => Math.min(Math.max(((lnr[k % NR] - x) * dx + (LAM[k] - y) * dy) / l2, 0), 1);
  const ask = (k, n) => { if (n < 0 || n === near[k]) return; const p = P[n], t = along(p, k), x = lnr[k % NR] - p.x - t * p.dx, y = LAM[k] - p.y - t * p.dy, d = x * x + y * y; if (d < d2[k]) { d2[k] = d; near[k] = n; } };
  for (const b of lines) {
    const q = b.map((s) => place.get(s)), L = [0]; for (let i = 1; i < q.length; i++) L.push(L[i - 1] + Math.hypot(9 * (q[i][0] - q[i - 1][0]), 0.8 * (q[i][1] - q[i - 1][1]) / grid.h(q[i][0])));
    const len = L.at(-1), back = b[0] === b.at(-1) || (foot(b[0]) && foot(b.at(-1))), turns = 2 * Math.PI * (back && len ? Math.max(Math.round(len), 1) / len : 1), from = foot(b[0]) ? 0 : L[q.reduce((m, p, i) => (p[2] > q[m][2] ? i : m), 0)];
    for (let i = 1; i < q.length; i++) {
      const [x, y] = q[i - 1], dx = q[i][0] - x, dy = q[i][1] - y, n = P.push({ x, y, dx, dy, l2: Math.max(dx * dx + dy * dy, 1e-20), f: turns * (L[i - 1] - from), df: turns * (L[i] - L[i - 1]) }) - 1;
      for (const k of [...nodes(b[i - 1]), ...nodes(b[i])]) ask(k, n);
    }
  }
  for (const w of [1, -1]) for (let m = 0; m < NV; m++) {
    const o = (w > 0 ? m : NV - 1 - m) * NR, p = o - w * NR;
    for (let i = 0; i < NR; i++) { if (m) for (let c = Math.max(i - 1, 0); c <= Math.min(i + 1, NR - 1); c++) ask(o + i, near[p + c]); if (i) ask(o + i, near[o + i - 1]); }
    for (let i = NR - 2; i >= 0; i--) ask(o + i, near[o + i + 1]);
  }
  for (let k = 0; k < N; k++) { const p = P[near[k]]; edge[2 * k] = Math.sqrt(d2[k]) * (hot(k) ? 1 : -1); edge[2 * k + 1] = p ? Math.cos(p.f + along(p, k) * p.df) : 1; }
  const off = (b) => Math.abs(place.get(b[0])[0] - Math.log(at)), stand = lines.flatMap((b) => [b, [...b].reverse()]).filter((b) => foot(b[0])).sort((a, b) => off(a) - off(b))[0] || [], path = [];
  for (const s of stand) { const [x, y, lt] = place.get(s); if (!(lt > -4.6)) break; path.push(Math.exp(x) * Math.cos(y), Math.exp(x) * Math.sin(y)); }
  return { edge, path };
}

// mid's points go to 100 au, farther than the pebbles are drawn (31 au): until 2026-12-30 they held the snow surface's height too, which reaches 70.2 au at 20 solar luminosities.
// Their span in ln R goes with the radius rc of a disk of more than 30 au (1000 au for 300: 1 % of the radius between two points, in place of 0.7).
export const PEB_N = 1024, PEB_L = [Math.log(0.05), Math.log(100 / 0.05)], pebSpan = (rc) => PEB_L[1] + Math.log(reachK(rc));
// The radius (au) that the face of a disk of the radius rc is painted to.
export const faceReach = (rc) => 80 * reachK(rc);

// How much of the disk is left at R (au) on the cut's face, for a disk of radius rc: its gas ends in a steep cutoff, exp -(R/rc)^3, and
// from about 1.3 rc on the envelope's falling gas is the denser. The temperature's face and the regions' had no such end: they went on
// at full strength as far as a trace of the disk still dims the starlight, 50 au and more for a disk of 30, a body with no gas in it
// (the owner, 2026-12-24: "the disk's outer part on the cut looks strange somehow"). Nearly in full to rc, half at 1.2 rc, gone by 1.35 rc.
export function diskShare(R, rc) { const t = Math.exp(-((R / rc) ** 3)), x = Math.min(Math.max((t / (t + 0.1) - 0.45) / 0.4, 0), 1); return x * x * (3 - 2 * x); }

// The face's opacity at a point C on it, as the display pass draws it (face in shaders.js, without the smoothing of its edges and the
// magnetosphere's regions close up): what hides the field lines behind it (engine.js). q: 1 the temperature, 2 the density, 3 the
// regions, 4 what ionizes the gas, 5 how the field slips through it; o: the magnetosphere's share, the face's reach, whether the jet is painted.
// (With the one-sided wind lay and flux, which it reads, hold the lower side's rows after the upper side's: a point below the midplane reads them.)
export function faceAlpha(face, grid, q, C, o) {
  const R = Math.hypot(C[0], C[1]), az = Math.abs(C[2]), r = Math.max(Math.hypot(R, az), 1e-9), lnr = Math.log(r);
  const fu = Math.min(Math.max((lnr - grid.L0) / (grid.L1 - grid.L0), 0), 1) * (grid.NR - 1), fv = Math.min(Math.max(grid.v(lnr, Math.asin(Math.min(az / r, 1))), 0), 1) * (grid.NV - 1);
  const i = Math.min(Math.floor(fu), grid.NR - 2), j = Math.min(Math.floor(fv), grid.NV - 2), a = fu - i, b = fv - j;
  const N4 = 4 * grid.NR * grid.NV;
  const at = (arr, ch) => { const k = (C[2] < 0 && arr.length > N4 ? grid.NR * grid.NV : 0) + j * grid.NR + i, n = grid.NR; return (arr[4 * k + ch] * (1 - a) + arr[4 * (k + 1) + ch] * a) * (1 - b) + (arr[4 * (k + n) + ch] * (1 - a) + arr[4 * (k + n + 1) + ch] * a) * b; };
  const sm = (e0, e1, x) => { const t = Math.min(Math.max((x - e0) / (e1 - e0), 0), 1); return t * t * (3 - 2 * t); };
  const { R_IN } = FACE_K, hole = sm(R_IN * 0.8, R_IN * 1.3, R), reach = 1 - sm(0.85 * o.faceR, o.faceR, r);
  // (the density, the old face's sum, as the display pass makes it)
  const lsum = (x, y) => Math.max(x, y) + Math.log10(1 + Math.pow(10, -Math.abs(x - y)));
  const inner = sm(0.8 * R_IN, 1.3 * R_IN, Math.exp(at(face.flux, 2))), ex = at(face.lay, 3) + Math.log(Math.max(inner, 1e-30));
  const shW = sm(-FACE_K.EXCL_W, FACE_K.EXCL_W, ex), lw = at(face.flux, 1) + Math.log10(Math.max(inner * shW, 1e-30)), ldw = lsum(at(face.data, 3), lw);
  const le = at(face.data, 2) + Math.log10(Math.max(1 - shW * inner, 1e-30)), la = lsum(ldw, le);
  // (the wind's part toward the end of its cylinder: windEnd in shaders.js)
  const lo = q === 2 ? -10.5 : -11.5, k = (1 - sm(0.85, 1, az / FACE_K.WIND[1])) * (1 - sm(0.85, 1, R / FACE_K.WIND[0])), kw = k + (1 - k) * sm(lo, lo + 1, lsum(at(face.data, 3), le)) / Math.max(sm(lo, lo + 1, la), 1e-6);
  if (q === 2) return sm(-10.5, -9.5, la) * kw * reach;
  const xl = at(face.data, 1) * Math.LN10;
  const left = diskShare(R, face.rc ?? MODEL_M.ENV.RC);
  // (what ionizes the gas: the whole disk, and the wind and the envelope over it as thinly as on the regions' face. The slip the same, and as thinly in grey past the field's end)
  if (q === 4 || q === 5) { const thin = q === 4 ? LAYERS.A.ION : LAYERS.A.MHD, out = thin * sm(-11.5, -10.5, la) * kw; return (Math.max(at(face.lay, 0), -4 - xl) > 0 ? thin * kw + (out - thin * kw) * Math.min(hole, inner) : (out + (1 - out) * left) * hole) * reach; }
  if (q !== 3) return left * sm(-6, -4.5, xl) * Math.max(hole, o.magVis * sm(FACE_K.MAG_RT * 0.95, FACE_K.MAG_RT * 1.08, R)) * reach;
  // (a disk without an envelope: nothing of its region, and the wind's by its own gas alone. The envelope's by its own gas, what the wind leaves of it, and none in its cavity)
  const bare = face.env === 0, cav = az / r > FACE_K.CAV[0] * (1 - FACE_K.CAV[1] * (face.rc ?? MODEL_M.ENV.RC) / r), env = bare || cav ? 0 : LAYERS.A.ENV * sm(-11.5, -10.5, le);
  let al = env + (1 - env) * left;
  if (o.jet && az > FACE_K.JET[4] && R < Math.min(FACE_K.JET[0] + FACE_K.JET[1] * az, FACE_K.JET[2] + FACE_K.JET[3] * az)) al = LAYERS.A.JET;
  else if (Math.max(at(face.lay, 0), -4 - xl) > 0) al = env + (LAYERS.A.WIND * kw - env) * (ex > 0 ? sm(-11.5, -10.5, bare ? lw : ldw) : 0);
  return al * hole * reach;
}

// What ionizes the gas at R and |z| (au), above the midplane, from the face's tables: the rates (s^-1), the source that leads, and the electrons for each
// molecule there (xe)
export function ionAt(face, grid, R, az) {
  const r = Math.max(Math.hypot(R, az), 1e-9), lnr = Math.log(r), n = grid.NR;
  const fu = Math.min(Math.max((lnr - grid.L0) / (grid.L1 - grid.L0), 0), 1) * (n - 1), fv = Math.min(Math.max(grid.v(lnr, Math.asin(Math.min(az / r, 1))), 0), 1) * (grid.NV - 1);
  const i = Math.min(Math.floor(fu), n - 2), j = Math.min(Math.floor(fv), grid.NV - 2), a = fu - i, b = fv - j;
  const at = (arr, ch) => { const k = j * n + i; return (arr[4 * k + ch] * (1 - a) + arr[4 * (k + 1) + ch] * a) * (1 - b) + (arr[4 * (k + n) + ch] * (1 - a) + arr[4 * (k + n + 1) + ch] * a) * b; };
  const x = Math.pow(10, at(face.ion, 0)), s = Math.pow(10, -at(face.ion, 1)), cr = ION.SLR / s, sum = cr * (1 + x + s);
  const hot = at(face.data, 0) > face.heat, fuv = at(face.ion, 2) < 0;
  return { sum, cr, x: x * cr, slr: s * cr, fuv, xe: fuv ? ION.XE_FUV : Math.pow(10, at(face.ion, 3)), lead: fuv ? 'fuv' : hot ? 'heat' : x > 1 && x > s ? 'x' : s < 1 ? 'cr' : 'slr' };
}

// The colour maps of the face's quantities: the old engine's CUT.T and CUT.RHO (disk3d.js L502-508, the owner's of its round 19e),
// straight lines between their stops in display values; the temperature's stops even in ln T from 30 to 2000 K, the density's even
// in log10 of its ratio to the midplane's at 1 au from 1e-10 to 10^2.5. lo, hi and the stops in the face's units (log10 T; log10 of
// the ratio); the ticks in the quantity's own.
const evenStops = (cols, a, b) => cols.map((c, i) => [a + (b - a) * i / (cols.length - 1), c]);
export const FACE_MAPS = {
  T: { lo: Math.log10(30), hi: Math.log10(2000), ticks: [30, 100, 160, 300, 1000],
    stops: evenStops(['#273871', '#2d4583', '#345295', '#3c62a4', '#4572b4', '#5685c1', '#6899ce', '#8ab6df', '#e8e6e0', '#dfca9c', '#d9b276', '#d29e61', '#ca8c54', '#c17a49', '#b76a40', '#ad5a39', '#9f4b34', '#913c31', '#802e2c', '#6e2328', '#5c1b25'], Math.log10(30), Math.log10(2000)) },
  rho: { lo: -10, hi: 2.5, ticks: [1e-9, 1e-6, 1e-3, 1],
    stops: evenStops(['#0f1321', '#1b243f', '#27355f', '#324b78', '#3c6293', '#417ca4', '#4c97b3', '#64b1bc', '#84c9c4', '#bbdebb', '#f3edc7'], -10, 2.5) }
};
// the regions' colours and the opacities of the see-through ones (the old CUT.LAY and CUT.A, display values)
export const LAYERS = {
  MRI: '#cd6f49', DEAD: '#232b4c', ACC: '#f5b75b', BASE: '#496b96', WIND: '#a8c6fe', WEAK: '#b28b81', JET: '#ffe4a8', ENV: '#ad89d6', MAG: '#6f61be', STREAM: '#ff6a9a',
  A: { WIND: 0.3, JET: 0.6, ENV: 0.34, MAG: 0.6, STREAM: 0.9, ION: 0.26, MHD: 0.1 }
};
// ... and where a cut shows a quantity: it is computed neither for the magnetosphere nor for the gas falling to the star, which have two greys there, no
// colour of any quantity's (at least 7.8 from every one in OKLab x 100, 19 from each other). As opaque as the quantity's own colours: through the
// regions' see-through ones the curtains' pink and the closed region's purple behind the face would give the greys a hue. (Until 2026-12-30
// they were in the regions' colours, whose purple is all but Ohm's below)
// OUT: where the model sets no field, on the cut of its slip (fieldR). It is painted as thinly as the wind and the envelope there (LAYERS.A.MHD), white that shows as a dark
// grey: 3.6 at the least from the four ways' colours as thinly painted. (A third grey as strong as the two has no room: between them it is within 10 of both, darker
// it goes under in the dark behind, and lighter it is the near-white of the temperature's scale, all but white itself)
export const GREYS = { MAG: '#686868', STREAM: '#a0a0a0', OUT: '#ffffff' };
// the ways the field slips through the gas (q 5), by which particles it holds: neither (Ohm's), the electrons (Hall's), the ions too (ambipolar); and where there
// are so many of them that it hardly slips (ideal). (Told apart by colour-blind eyes too: 10 at the least in OKLab)
export const MHD = { ohm: '#6b5bb5', hall: '#2fa3bf', ambi: '#d9a83c', ideal: '#d2563f' };
export const hexRGB = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
// The opacity of the quantity painted on the face where the visitor has set none (the page's faceop): a little see-through, so that
// the light of the gas behind the face shows through its colours (the owner: "a little see-through on the cut may look better")
export const FACE_OPACITY = 0.85;

// a map as 64 colours along its range, for the shader (RGBA8 texture, 64 x 1)
export function mapTexels(map) {
  const out = new Uint8Array(64 * 4), hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const lo = map.lo, hi = map.hi, st = map.stops.map(([v, c]) => [v, hex(c)]);
  for (let i = 0; i < 64; i++) {
    const x = lo + (hi - lo) * i / 63;
    let k = 0;
    while (k < st.length - 2 && x > st[k + 1][0]) k++;
    const t = Math.min(Math.max((x - st[k][0]) / (st[k + 1][0] - st[k][0]), 0), 1);
    for (let c = 0; c < 3; c++) out[4 * i + c] = Math.round(st[k][1][c] + (st[k + 1][1][c] - st[k][1][c]) * t);
    out[4 * i + 3] = 255;
  }
  return out;
}
