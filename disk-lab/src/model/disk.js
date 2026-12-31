// The model, as the old engine has it: its own functions (disk3d-model.js, extracted by tools/extract-model.mjs)
// and the state its init builds around them (the planets and their gaps, the gaps' shadows, the starlight's depth), with the
// page's defaults: Jupiter at 10 au, the wind symmetric, the jet shown, the star at its own luminosity. The pieces of init are
// copied as they are, each with its line in disk-lab/engine/disk3d.js (engine 1ca58749c9); a change of the physics belongs
// in the old engine first and comes here by running the tool again.

import * as M from './disk3d-model.js';

const { MODEL, NONIDEAL, MAG, ENV, JET, EXCL, PLANETS, PLANET, MASS, ACC, ASYM_F_JS, WIND_LOW_JS, PROBE } = M;
const { ss, cutOut, Hof, SigmaJS, zBase, crestJS, xCrestJS, gapK, gapDepth, gapLnJS, trapOf, pebbleJS, qOfM } = M;

// ---- init, L6273-6290: the gas's taper, the parameters, the exclusion's envelope, the wind's extent (no data- attributes) ----
// envLnRho0: ln of Ulrich's rho0 at the infall rate, what every calculation takes the envelope's gas by: its share of the place against the
// wind, its column toward the star, the cut's density, the ionization, the slip, the gas line. For a disk without an envelope (state.env, below)
// it is ln 0, and all of them are then of a disk and its wind alone. (Until 2026-12-30 every disk had one, and a constant, exclOn, was left of
// the old page's ?excl=: the cut and the probe asked it, the fields and the looks did not)
MODEL.TAIL = true;
MODEL.RC = MODEL.R_OUT;
MODEL.PT = MODEL.PT_DEF;
M.parFold({});
M.parApply(M.parSw({}));
export let envLnRho0 = Math.log(M.envRho0(EXCL.MDOT));
M.setWindExtent(M.WIND_EXT.NEW);

// ---- the disk's radius (Disk Lab v2: a parameter of this page's, rOut, which the old engine had as a constant) ----
// R_OUT (au) is the gas disk's radius, and by the old engine's own definitions the radius of everything that is said to be the
// disk's edge: the Gaussian-like taper's R_c (MODEL.RC, cutOut: init's MODEL.RC = MODEL.R_OUT above), Ulrich's r_c of the
// envelope (ENV.RC = MODEL.R_OUT, round 6, the owner: "Ulrich の rc は円盤外縁にセットして"; with it the envelope's rho0 at the
// infall rate, envLnRho0, and its cavity), the pebbles' edge R_PEB = R_OUT / 1.5 (round 8, the owner: "the pebbles' disk 1/1.5 of
// the gas's radius") and the lever arm's outer point (lamRise: lambda from LAM_LO at R_TI to lamOut at R_OUT). What does not
// follow it: the wind's cylinder (WIND_EXT) and the envelope's outer radius ENV.R, which are not the disk's.
// On a log scale from 10 to 300 au (the owner, 2026-12-29, asked for the radius to be changed more freely; until then to 100 au). The
// wind's lines have their feet inside 136 au: a larger disk drives its wind from its inner part alone. The gas stays at 1700 g cm^-2 at
// 1 au, falling as 1/R, so that the disk's mass goes with its radius: massOf and toomreMin, form.js, which the page shows beside it.
export const R_OUT_SPEC = { def: MODEL.R_OUT, min: 10, max: 300, log: true };
// How many times farther out than for the default disk the looks and the cut's face go for a disk of the radius rOut (au): as far as the
// default's in units of the radius, for the taper's shape goes with it (cutOut). A smaller disk keeps the default's reach, for the wind and
// the envelope about it.
export const reachK = (rOut = MODEL.R_OUT) => Math.max(1, rOut / R_OUT_SPEC.def);
// (the planets' orbits go out with it: the page holds them within the pebbles' edge, two thirds of the radius (planets.js orbitMax), 200 au
// of 300. The gap's profile there is within the h_p of 1/30 to 2/15 of Kanagawa et al.'s tests: 0.098 at 200 au, by its temperature)
PLANETS.RANGE[1] = R_OUT_SPEC.max / 1.5;
const rOutClamp = (v) => { const x = v == null || v === '' || typeof v === 'boolean' ? NaN : Number(v); return Number.isFinite(x) ? Math.min(R_OUT_SPEC.max, Math.max(R_OUT_SPEC.min, x)) : R_OUT_SPEC.def; };
function setRadius(R) {
  // Both memoized profiles include cutOut(R), whose taper scale changes here.
  M.trapMemo.clear();
  M.gapLightMemo.clear();
  MODEL.R_OUT = R;
  MODEL.RC = R;
  MODEL.R_PEB = R / 1.5;
  ENV.RC = R;
  setEnvelope();
}
function setEnvelope() { envLnRho0 = state.env ? Math.log(M.envRho0(EXCL.MDOT)) : -Infinity; }

// ---- the gas of the calculations (the owner's choice of 2026-12-30: notes/direction.md, section 5) ----
// The disk is drawn thicker (Hof, MODEL.H0) than its temperature holds it up. Whatever is worked out takes the thickness that the
// temperature gives, h = c_s / v_K at the smooth disk's midplane (hGas, disk3d-model.js: its gaps and the pebbles' halt take it too), and a
// height in the picture is read in scale heights: the gas drawn at z over the midplane at R is the gas at z / Hof(R) of them. The columns
// over and under a place are then the same in both, as the surface density is, and the disk's own gas is denser(R) times as dense as it is
// drawn (engine/fields.js: rho): 1.7 times at 1 au, 1.8 at 5 and 2 at 20, but 0.87 in the hot gas at 0.2. The wind's gas and the envelope's
// have densities of their own. The picture's geometry stays as it is drawn: the heights of surfaces and layers, the angle of the
// starlight, and the temperature that follows from it.
export const { hGas } = M;
export const denser = (R) => Hof(R) / (hGas(R) * R);
// the smooth disk's density at the midplane (g cm^-3)
export const rhoMid = (R) => PROBE.SIG1 * SigmaJS(R) / (Math.sqrt(2 * Math.PI) * hGas(R) * R * PROBE.au);

// ---- the planets, L7591-7604 and planetUniforms L7955-7975 at rest (each planet's fade done: amp 1 when on) ----
const planetObj = (a, on, i, m = 1) => ({ a, on, m, q: qOfM(m), phi0: PLANETS.PHI0(i), amp: 0, fade: 1.5, d: 0, dSet: -1, wake: 0, trap: trapOf(0, a, [], qOfM(m)), light: new Float32Array(128) });
const planetsFrom = (list) => {
  const out = [];
  for (const it of list || []) {
    if (out.length >= PLANETS.MAX) break;
    const a = Array.isArray(it) ? Number(it[0]) : Number(it && it.a), on = Array.isArray(it) ? it[1] : it && it.on;
    const m0 = Number(Array.isArray(it) ? it[2] : it && it.m), m = isFinite(m0) && m0 > 0 ? Math.min(MASS.MAX, Math.max(MASS.MIN, +m0.toPrecision(3))) : 1;
    if (!isFinite(a)) continue;
    out.push([Math.min(PLANETS.RANGE[1], Math.max(PLANETS.RANGE[0], +a.toPrecision(3))), on == null ? true : !!Number(on), m]);
  }
  return out;
};

export let planets = [];
// the neighbours whose gaps lie over each other and are joined to one, by how much and where (gapJoins, disk3d-model.js); each planet's own ln f, for gapLnAll
export let joins = [];
const own = new Float64Array(PLANETS.MAX);

// the inner rim of a gap, L7646-7657: where z_s/R, the surface's angle seen from the star, peaks inside the gap; its shadow
// ends where the outer wall climbs above that angle again (null when the gap is too shallow to cast one)
// (ln: that of the gas's factor; far: how far out the wall is looked for, au. By default the planet's gap alone, to half as far again as its end)
function gapRim(d, a = PLANET.A, q = PLANET.Q, ln = (R) => gapLnJS(R, d, a, q), far = a + 1.5 * (gapK(a, q).ends[1] - a)) {
  const from = gapK(a, q).ends[0], sA = (R) => Hof(R) * Math.sqrt(2 * Math.max(MODEL.LNTAU1 - 1.25 * Math.log(R) - cutOut(R) + ln(R), 1)) / R;
  const dR = 0.0005 * a / PLANET.A;
  let R = Math.max(from, 0.5 * MODEL.R_IN), prev = sA(R);
  for (; R < a; R += dR) { const v = sA(R + dR); if (v < prev) break; prev = v; }
  if (R >= a) return null;
  const out = { R, th: prev, h: Hof(R) / R };
  for (R += dR; R < far && sA(R) < out.th; R += dR);
  out.end = R;
  return out;
}
// The rims that shade: [{ k, rims: [{ R, th, h, end }] }], one case for planets by themselves, k = 1: the rim of each planet's gap alone. Two gaps that
// are joined (v2, 2026-12-31) have no wall between them: the outer planet has no rim, and the shadow of the inner one's ends where the gas of all the
// gaps climbs above it, beyond the outermost of the gaps that are joined on. With a share w of a join there are both cases, by the shares w and 1 - w
// (and with two joins four), and the light is their mean in ln tau*. The rims are then in the order of their radii, whatever that of the planets: two
// shadows that end near each other fade one after the other (lnTauLocJS)
let lit = [];
function rimCases() {
  const alone = planets.map((p) => (p.d > 0 ? gapRim(p.d, p.a, p.q) : null)), far = ({ a, gap }) => a + 1.5 * (gap.ends[1] - a);
  const from = (i, made) => {
    let j = made.find((j) => j.i === i), end = far(planets[i]);
    if (!j) return alone[i];
    for (; j; j = made.find((n) => n.i === j.o)) end = Math.max(end, far(planets[j.o]));
    return gapRim(planets[i].d, planets[i].a, planets[i].q, gapLnAll, end);
  };
  return joins.reduce((all, j) => all.flatMap((c) => [{ k: c.k * (1 - j.w), made: c.made }, { k: c.k * j.w, made: [...c.made, j] }]).filter((c) => c.k > 0), [{ k: 1, made: [] }])
    .map(({ k, made }) => ({ k, rims: planets.map((_, i) => (made.some((j) => j.o === i) ? null : from(i, made))).filter(Boolean).sort((x, y) => (joins.length ? x.R - y.R : 0)) }));
}

// The planets as given ([a (au), on, m (Jupiter masses)]), each at rest: its gap at the profile's depth, their joins and rims, its trap.
export function setPlanets(list = [[10, 1, 1]]) {
  planets = planetsFrom(list).map(([a, on, m], i) => planetObj(a, on, i, m));
  for (const p of planets) {
    p.amp = p.on ? 1 : 0;
    const d = gapDepth(p);
    p.dSet = p.d = d; p.aSet = p.a; p.qSet = p.q; p.rough = false; p.gap = gapK(p.a, p.q); M.gapLight(p.a, p.q)(d, p.light);
  }
  joins = M.gapJoins(planets);
  lit = rimCases();
  const traps = planets.map((p) => trapOf(p.d, p.a, planets.filter((o) => o !== p && o.d > 0).map((o) => ({ a: o.a, d: o.d, q: o.q })), p.q));
  // (v2, 2026-12-31) one maximum of the pressure holds one ring: where the outer walls of two planets end at the same one, as those of a joined gap can, or
  // that of a light planet in a heavy one's wall, the stronger trap keeps it, and of two alike the heavier planet's. Until then the ring was drawn twice
  // there, with 7 times the smooth disk's pebbles for 2.65
  const same = (t, o) => t.s > 0 && o.s > 0 && Math.abs(t.R / o.R - 1) < 1e-6, above = (t, o, p, n) => o.s - t.s || n.q - p.q || n.a - p.a;
  planets.forEach((p, i) => { const t = traps[i]; p.trap = planets.some((n, m) => m !== i && same(t, traps[m]) && above(t, traps[m], p, n) > 0) ? { ...t, s: 0 } : t; });
  return planets;
}
setPlanets();

// the planets as they are set, [a (au), on (1 or 0), m (M_J)] each: for the link and the worker
export const planetList = () => planets.map((p) => [p.a, p.on ? 1 : 0, p.m]);

// The model's parameters, as the old box.diskParams took them (L11718-11729, round 14a): { key: value } for PAR_SPEC's keys, each
// left out at its default and held within its range, so that each call says all of them. Set in the script (parApply: THERMO's
// laws, R_TI and R_HOT, the mass budget, the gaps' viscosity), the star's luminosity the state's (lumBase, the old uLum: no outburst here),
// and, as the old paramsTouched (L11702-11716), what is kept and follows them keys on M.parGen, which parApply moves on (the snow
// line, the planets' disks, the disk map's uMP and gaps' table, the field lines' shapes). Whether anything changed.
// (and the disk's radius, rOut, this page's own: set first, so that parApply's mass budget and lambda's profile are of it)
// Widen the extracted model's slider ranges for this page and its worker. parClamp and params.js read the same specs.
// The mass budget (mfluxSet) accepts these values. The wind geometry (lamOf) and isolation mass (isoQ) retain their own bounds.
M.PAR_SPEC.mdot.max = 1e-6;
M.PAR_SPEC.lamTI.max = 6;
M.PAR_SPEC.alphaGap.min = 1e-5;
export const PAR_SPEC = { ...M.PAR_SPEC, rOut: R_OUT_SPEC };
export const PAR_DEF = Object.fromEntries(Object.entries(PAR_SPEC).map(([k, s]) => [k, s.def]));
function setParams(par) {
  const next = Object.fromEntries(Object.keys(M.PAR_SPEC).map((k) => [k, M.parClamp(k, par[k])])), R = rOutClamp(par.rOut);
  if (R === MODEL.R_OUT && !Object.keys(next).some((k) => next[k] !== M.PAR[k])) return false;
  Object.assign(M.PAR, next);
  if (R !== MODEL.R_OUT) setRadius(R);
  M.parApply(M.parSw({}));
  state.lum = M.lumBase;
  return true;
}
// the parameters not at their defaults ({ key: value }): for the link and the worker
export const parChosen = () => {
  const out = Object.fromEntries(Object.keys(M.PAR_SPEC).filter((k) => M.PAR[k] !== M.PAR_DEF[k]).map((k) => [k, M.PAR[k]]));
  if (MODEL.R_OUT !== R_OUT_SPEC.def) out.rOut = MODEL.R_OUT;
  return out;
};
// The model as the page sets it, { planets, par, asym, env } (each left out as it is): the parameters first, then the planets, whose gaps
// follow the gaps' viscosity (the old dSet = -1), made again when either changes; asym, the one-sided wind (the old opt.asym,
// box.diskSet's asym, L11822: on or off. The old eased its share to it over about a second, asymAmp, L9840; here it is part of the
// model, which is made again with it, so the share is 1 or 0); env, whether the disk has an envelope (1 or 0: engine.js setAround)
export function setModel({ planets: list, par, asym, env } = {}) {
  if (asym != null) state.asym = Number(asym) ? 1 : 0;
  if (env != null) { state.env = Number(env) ? 1 : 0; setEnvelope(); }
  const changed = par ? setParams(par) : false;
  if (list) setPlanets(list); else if (changed) setPlanets(planetList());
}
// the least ratio of two neighbouring planets' orbits: MASS.K_HILL mutual Hill radii, ((m1 + m2) M_J / 3)^1/3 (a1 + a2) / 2, apart
// (L354; two planets on circular orbits closer than about 3.5 are not stable, Gladman 1993)
export const minRatio = (m1, m2) => { const x = 0.5 * MASS.K_HILL * Math.cbrt((qOfM(m1) + qOfM(m2)) / 3); return x < 0.9 ? (1 + x) / (1 - x) : 19; };
// is there room for a planet of mass m at a (au), within PLANETS.RANGE and apart from the others (but the one at `skip`)?
export const roomFor = (list, a, m = 1, skip = -1) => a >= PLANETS.RANGE[0] && a <= PLANETS.RANGE[1]
  && list.every((p, i) => i === skip || !p[1] || Math.max(a, p[0]) / Math.min(a, p[0]) >= minRatio(m, p[2] || 1));
// The range in which the gaps' formulas (gapK) were tested against two-dimensional simulations (Kanagawa et al. 2015, 2016, 2017): q = M_p / M_* of
// 5e-5 to 2e-3, h = H / R of 1/30 to 2/15 and alpha of 1e-4 to 1e-2, in combinations that reach K = q^2 h^-5 / alpha = 24,300, by which the depth goes,
// and K' = K h^2 = 27, by which the width does. The least of them are K = 5.9 and K' = 0.020 (the 34 runs of 2017, as the survey of 2026-12-30 lists
// them). The 0 here is no test: a lighter planet, or a shallower gap than theirs, is not counted as outside for that alone, for the formulas take q in K and K'
// only, and as these go to 0 they give no gap, as they must. The page's lightest planet, 10 Earth masses, has K = 5.7 and K' = 0.011 at 10 au: it leaves 0.82 of the
// gas at its orbit, and no radius where half of it is left, the width that equation 5 of 2017 is of.
const GAP_TESTED = { q: [0, 2e-3], h: [1 / 30, 2 / 15], alpha: [1e-4, 1e-2], K: [0, 24300], Kp: [0, 27] };
// which of these the gap of a planet of mass m (M_J) at a (au) is outside of, in the disk as it is set: none, [], within the range
export function gapBeyond(a, m = 1) {
  const q = qOfM(m), { h, Kp } = gapK(a, q), is = { q, h, alpha: M.GAP_ALPHA, K: Kp / (h * h), Kp };
  return Object.keys(GAP_TESTED).filter((k) => is[k] < GAP_TESTED[k][0] || is[k] > GAP_TESTED[k][1]);
}
// Does the gas's angular momentum fall outward somewhere on the walls of this planet's gap, from the inner one's end, or the dust's inner edge, to the outer one's?
// (p: one of `planets`, in the model as it is set.) Where it falls, circular orbits are centrifugally unstable (Rayleigh's condition, for gas without friction, field
// or buoyancy), and the planets' panel says so (ui.js). It does not tell how long the shape would last; and where it rises the wall can still be unstable, by
// Rossby waves from about kappa^2 = 0.5 to 0.6 Omega^2 on (Chang & Youdin 2024, arXiv:2407.12722), which is not looked for here. A wall by itself meets the condition (GAP_BEND, disk3d-model.js), but not everywhere in this disk: where it lies
// on the edge of the hot inner disk the gas is thicker than at the planet, out in the taper of the disk's own edge the taper's slope adds to it, and two gaps that meet
// but are not joined to one (gapJoins, disk3d-model.js) can leave a ridge of gas with a wall on each side (two Jupiters at 10 and 17.5 au with a viscosity of 1e-4).
// Of 872 pairs (14 of masses from 0.1 to 10 Jupiters, the inner one at 3, 5.2, 10 and 14 au, the outer one from the least distance that the page lets it have to 1.9
// times that orbit) it falls by the two together for 48 with the usual viscosity, and for 338 with 1e-4, whose wider gaps meet from farther apart; until 2026-12-31,
// while all gaps were added, for 337 and 385. Of 62,592 single planets over the page's ranges (1 and 3 Jupiters at 48 orbits
// from 0.05 to 200 au, four sizes of the disk, luminosities, accretion rates and viscosities of the gap, three values of T_TI) it falls for 15,438: for 6,636 within
// four times the hot disk's edge, for 3,366 whose outer wall is in the taper, and for 5,436 others, all of them outside the tests above: gaps of a low viscosity so
// wide that the far wall stands in gas a sixth thicker than at the planet. Of the 8,151 within the tests it falls for 315 (204 on the edge, 111 in the taper).
// By J = R (v_phi / v_K)^2, the square of the angular momentum over G M_*, with the rotation below, all the planets' gaps in it. Looked at in steps of a tenth of the gas's
// scale height at the planet, and of an eightieth where J rises by less than half of the step: it can fall at a joint of a wall over as little as 0.04 of one.
// Kept with the planet, which every change of the model makes anew (setPlanets)
export function gapFalls(p) {
  if (!(p.d > 0) || p.falls != null) return !!p.falls;
  const lo = Math.max(p.gap.ends[0], MODEL.R_IN), far = Math.log(p.gap.ends[1] / lo), n = Math.ceil(10 * far / p.gap.h), at = (i) => lo * Math.exp(far * i / n), J = (R) => R * rotation(R) ** 2;
  let falls = false;
  for (let i = 1, was = J(lo); i <= n && !falls; i++) {
    const now = J(at(i));
    if (now - was < 0.5 * (at(i) - at(i - 1))) for (let j = 1, u = was; j <= 8 && !falls; j++) { const v = j < 8 ? J(at(i - 1 + j / 8)) : now; falls = v < u; u = v; }
    was = now;
  }
  return (p.falls = falls);
}

// ln of the gaps at R, and the pebbles there relative to the smooth disk, L7617 and L7639
// (gapsLn's to the bit, with each gap's numbers at hand, p.gap: it looks them up by the planet's orbit and mass written out as a
// text, at each of a million calls, a sixth of the time that the fields take)
export function gapLnAll(R) {
  let s = 0;
  for (let i = 0; i < planets.length; i++) { const p = planets[i]; own[i] = p.d > 0 && R > p.gap.ends[0] && R < p.gap.ends[1] ? Math.log(1 - p.d * M.gapShare(R, p.a, p.gap)) : 0; s += own[i]; }
  for (const j of joins) if (R > j.lo && R < j.hi) s += M.joinLn(j, R, own[j.i], own[j.o], j.s1, j.s2);
  return s;
}
// ---- the gas's rotation ----
// How fast the gas goes round the star at the midplane, over Kepler's speed: a circle in the star's pull less what the pressure takes off it, or
// with what it adds,
//   v_phi^2 = v_K^2 (1 + h^2 dlnP/dlnR)     (Teague, Bae, Bergin, Birnstiel & Foreman-Mackey 2018, arXiv:1805.10290, on HD 163296: equation 1, at the midplane)
// with the gas's own thickness, h = c_s / v_K (hGas), and its pressure with the gaps in it: P = rho c_s^2, rho ~ Sigma / (h R) and c_s^2 ~ h^2 / R, so
// P ~ Sigma h / R^2, Sigma ~ e^(gaps - cutOut) / R. (Until 2026-12-30: 1 + h^2 (-1 - cutSlope + the gaps' slope - 1.75) / 2 with h as the disk is
// drawn, 1.7 to 2.3 times the gas's from 1 to 40 au. The -1 is Sigma's 1/R; the -1.75 is the drawn disk's temperature, R^-1/2, with its h ~ R^1/4:
// -1.25 for 1 / (h R), -0.5 for T. By the gas's temperature it is -1.5 + (dlnT/dlnR) / 2: -1.81 at 10 au, -2.28 at 40.) Without a planet it is
// the headwind of how planets form, 1 - eta (form.js): 0.9972 at 10 au.
// The slope is pressSlopeJS's (disk3d-model.js), by which the ring of pebbles and the headwind go too: the smooth disk's over one scale height of the gas to
// each side, for the model's temperature has joints, and the gaps' own at the place itself, for their walls have none. The gas goes at 0.955 (at 8.7 au) to
// 1.045 (at 11.3 au) times Kepler's speed about the default planet, and at 0.942 to 1.056 about three Jupiters at 15 au. Gas a few per cent slower at a
// gap's inner wall and faster at its outer one is what is measured in such lines (the same paper, figures 1 and 2).
// And the root itself, not 1 + h^2 dlnP/dlnR / 2: only the square is the balance. Where that is negative, the pressure is more than the star's pull, there is
// no circular orbit and the gas would flow off: no rotation, 0. That is nowhere about a planet where the taper has left more than a tenth of the gas: the
// least found is 0.79 with one planet (62,592 cases: 1 and 3 Jupiters at 48 orbits, four sizes of the disk, luminosities, accretion rates and viscosities
// of the gap, three values of T_TI) and 0.66 with four (20,000 systems drawn at random, also nearer to each other than the page lets planets be put; none has a
// place without an orbit; that was with every gap added: in 1,600 drawn again on 2026-12-31 the least is 0.79 with neighbours' gaps joined, and 0.76
// without). Both are far outside the tests of the gaps' formulas (GAP_TESTED): 1e-6 solar masses a year keep the disk hot out to 0.7 au, and the
// gas at the inner wall, there, is twice as thick as at the planet, by whose thickness the wall is made; less than 1e-3 of it is left there with one planet, 2e-6
// with the four. Within those tests it is 0.90 with one planet (8,151 of the cases) and 0.85 with four (500 of the systems). (Until the hot disk ended at R_HOT,
// 2026-12-30, the least with one planet was 0.61: at that rate the hot gas reached to 1.9 au.) It is only far out in the disk's own taper, whose slope goes on steepening,
// with a planet or without: 0.68 at 570 au of a disk of 300 au, and none beyond 122 au with a disk of 30 au, where e^-67 of the gas is left, and
// 671 au with one of 300.
export function rotation(R) {
  const h = hGas(R);
  return Math.sqrt(Math.max(1 + h * h * M.pressSlopeJS(R, planets, h, joins), 0));
}
// The temperature with the planets' gaps. The model's law (tInt4JS, tempJS) is of the radius and the height alone, and left a gap as
// cold as the disk beside it. Two things change in one, each by the gas that is gone:
//   the starlight, scattered and given off again by the lit surface, comes through the thinner gas and warms the midplane's grains: a
//   share GAP_LIGHT of what a grain in plain sight of the star takes, less what the column above (tau, at the starlight's own opacity)
//   still stops, and less what came through there without the gap: T^5 = T0^5 + GAP_LIGHT KDS5 L / R^2 (e^-tau_gap - e^-tau_0), in the
//   terms tempJS puts the direct starlight in. The share is chosen to keep the default planet's gap as warm as it was: with 0.00125 the
//   midplane under a Jupiter at 10 au is 16 K warmer than at the same radius without the planet, as it was with 0.005 while the gaps
//   were shallower, by the disk as it is drawn (until 2026-12-30; in gaps as deep as the temperature makes them 0.005 would give 33 K). A
//   third of that mass gains 11 K there, three Jupiters at 4 au 17 K. It is not calibrated on the radiative transfer of others, whose
//   numbers are of the same size but are three different differences: Broome et al. (2023) compare with a disk without a gap, up to 16 K
//   where the starlight heats it; Chen et al. (2024) have some 40 K between the shadowed edges and the centre of a gap, for 1 and 3
//   Jupiter masses at 4 au; Chen, Pinilla & Kama (2025) some 10 K between two treatments of the dust, both with the planet;
//   the heat of the inner disk's turbulence, held in by the gas over it, gets out: its T^4 goes with the column (tInt4JS's tv4), so a
//   gap there is colder, as Broome et al. found it (up to 100 K) where accretion heats the disk.
// The accretion layer's own heat, set free high up, is left as it is, and so are the few kelvins by which the walls and the ring outside
// cool. Without a gap at R the law's own number, to the bit.
const GAP_LIGHT = 0.00125, K_STAR = Math.exp(MODEL.LNTAU1) * Math.sqrt(2 * Math.PI) * MODEL.H0;   // (369.6: the starlight's opacity per unit of Sigma)
const viscous4 = (R, zh) => {
  const u = 1 - M.erfJS(Math.abs(zh) * Math.SQRT1_2), tv = M.THERMO.KV * Math.pow(R, -0.9);
  return M.mriAmpJS(R) * Math.pow(tv, 4) * (2 * u - u * u + 0.003) / 1.003;
};
export function tempAt(R, zh, x, lum = state.lum) {
  const gl = gapLnAll(R);
  if (!(gl < 0)) return M.tempJS(R, zh, x, lum);
  const g = Math.exp(gl), tau = 0.5 * K_STAR * M.SigmaJS(R) * (1 - M.erfJS(Math.abs(zh) * Math.SQRT1_2));
  const t4 = M.tInt4JS(R, zh, lum) - (1 - g) * viscous4(R, zh);
  const light = Math.exp(-Math.exp(Math.min(x, 20))) + GAP_LIGHT * (Math.exp(-g * tau) - Math.exp(-tau));
  return M.subCapJS(Math.pow(t4 * Math.pow(t4, 0.25) + M.THERMO.KDS5 * lum / (R * R) * light, 0.2));
}
// the midplane's (as tMidJS, which leaves the direct starlight out)
export const tMidAt = (R, lum = state.lum) => (gapLnAll(R) < 0 ? tempAt(R, 0, 20, lum) : M.tMidJS(R, lum));
// and as the cut is painted, with the starlight that comes down to it where a gap is empty enough: by it there is ice at the midplane or none
export const tMidCut = (R, lum = state.lum) => tempAt(R, 0, lnTauJS(R, 0), lum);

// (the pebbles' gaps are joined where the gas's are, between the same two places, which lie on their floors too: those are a tenth wider)
export const pebbleAll = (R) => {
  const f = planets.reduce((f, p) => f * pebbleJS(R, p.d, p.a, p.trap, p.q), 1), left = (p, share) => Math.log(1 - p.trap.filt * share);
  if (!joins.length) return f;
  const at = (p) => left(p, M.gapShape(p.a + (R - p.a) / 1.1, p.a, p.q));
  return f * Math.exp(joins.reduce((s, j) => { const p = planets[j.i], o = planets[j.o]; return s + M.joinLn(j, R, at(p), at(o), left(p, 1), left(o, 1)); }, 0));
};

// ln tau* toward the star, L8213-8225: with the planets' gaps, behind each inner rim at least that of the rim; beyond the crest of
// the irradiated surface at least the crest's at the same angle
export const lnTauLocJS = (R, z) => {
  const x0 = MODEL.LNTAU1 - 1.25 * Math.log(R) - cutOut(R) + gapLnAll(R) - 0.5 * z * z / (Hof(R) * Hof(R)), th = Math.abs(z) / R;
  let mean = 0;
  for (const { k, rims } of lit) {
    let x = x0;
    for (const rim of rims) {
      if (R <= rim.R || R > rim.end + 0.5) continue;
      const xr = 0.5 * (rim.th * rim.th - th * th) / (rim.h * rim.h);
      x += (Math.max(x, xr) - x) * (1 - ss(rim.end, rim.end + 0.5, R));
    }
    mean += k * x;
  }
  return mean;
};
export const lnTauJS = (R, z) => Math.max(lnTauLocJS(R, z), xCrestJS(R, Math.abs(z)));

// the height where ln tau* = lt, L8229-8241
export const zOfTau = (R, lt) => {
  if (lit.some(({ rims }) => rims.some((rim) => R > rim.R && R < rim.end + 0.5))) {
    if (lnTauJS(R, 0) < lt) return NaN;
    let lo = 0, hi = 0.5 * R;
    for (let i = 0; i < 40; i++) { const m = 0.5 * (lo + hi); if (lnTauJS(R, m) > lt) lo = m; else hi = m; }
    return 0.5 * (lo + hi);
  }
  const a = MODEL.LNTAU1 - 1.25 * Math.log(R) - cutOut(R) + gapLnAll(R) - lt, z = a > 0 ? Hof(R) * Math.sqrt(2 * a) : NaN;
  const c = crestJS();
  if (c && R > c.R && c.a > lt) { const zc = R * c.h * Math.sqrt(2 * (c.a - lt)); return isNaN(z) ? zc : Math.max(z, zc); }
  return z;
};

// The page's state that the model's readings depend on: the asymmetry (off: the owner's symmetric wind), the jet (shown in the
// model look), the star's luminosity (its own; an outburst would raise it), and the envelope: there where the disk stands in a quiet
// cloud, whose gas falls in about it (1), and not near a massive star (0), where the gas about the disk is what that star's light drives off it.
export const state = { asym: 0, jet: 1, lum: 1, env: 1 };
const asymSm = () => state.asym * state.asym * (3 - 2 * state.asym);   // L8831
const accW = () => [1 - asymSm(), 1];                                    // L8832
const accK = () => [ACC.K_SYM, ACC.K_SYM + (ACC.K_ASYM - ACC.K_SYM) * asymSm()];   // L8833: the layers' inflow (upper, lower), c_s
// the asymmetry's share of the dead zone's field that the wind's lines are drawn for, as the old wind map, field lines and face
// took it (L9961, L7300, L8896: ASYM_F times the share, to a hundredth), and the lower side's wind relative to the upper's (the old
// uWindLow, L10055)
const asymS = () => Math.round(ASYM_F_JS * asymSm() * 100) / 100;
const windLow = () => 1 - (1 - WIND_LOW_JS) * asymSm();

// the wind at (R, z) as the wind map has it, L12170-12181 (windProbe)
export function windProbe(R, z) {
  const f = asymSm(), lower = z < 0, h = Math.abs(z), s = (lower ? -1 : 1) * ASYM_F_JS * f, R5 = Math.max(R, 0.05);
  let lo = 0.05, hi = R5 + 2 * 2.1 * ASYM_F_JS * MODEL.H0 * Math.pow(R5, 1.25) * 4;
  for (let i = 0; i < 28; i++) { const m = 0.5 * (lo + hi); if (M.fieldRP(m, h, s)[0] > R) hi = m; else lo = m; }
  const Rf = 0.5 * (lo + hi), zb = zBase(Rf), L = M.windLine(Rf, s, f), r0 = L.r0;
  if (!(h > zb)) return null;
  const chi = (h - zb) / r0, fi = M.tabS(chi), vK0 = PROBE.vK1 / Math.sqrt(r0), lam = M.lamOf(Rf);
  const lnRho = M.windLnRho(L, chi) + gapLnAll(r0) + (lower ? Math.log(1 - (1 - WIND_LOW_JS) * f) : 0);
  return { foot: Rf, r0, lam, lamBud: M.lamBud(L.rb), rho: Math.exp(lnRho) * PROBE.SIG1 / PROBE.au, vp: M.tabF(L.T.F, fi) * Math.hypot(1, M.tabF(L.T.XIP, fi)) * vK0,
    vphi: M.tabF(L.T.G, fi) * vK0, vInf: Math.sqrt(Math.max(0, 2 * lam - 3)) * vK0 };
}

// The probe, as box.diskProbe (L12194-12205) has it: what the model has at R (au from the axis) and z (au above the midplane):
// probeJS's numbers (see it in disk3d-model.js for each and its unit), and zS (au), the irradiation surface's height; rTI and rHot (au),
// the wind's reference and that of the hot, turbulent inner disk (NONIDEAL); snow, the snow line's radius (au) and whether R is inside it; planets, each shown planet's orbit
// (au) and mass (M_J), its gap's factor on Sigma at R, its pressure maximum (au, null where there is none: trapOf) and whether R
// is within one ring width (2 w) of it, and its gap as Kanagawa et al. (2016) give it: depth (1 - Sigma_min / Sigma_0 at the
// orbit), width (au, where half of the depth's fall is left on the walls' line: (0.41 + Sigma_min / 4 Sigma_0) K'^1/4 a.
// At 10 au, with the usual viscosity, the gap that is drawn is as wide there to a hundredth from a tenth of Jupiter's mass up; those of lighter planets, whose
// walls are held less steep (gapK), are wider: 2.8 au for this 2.6 at 0.08 of that mass, and 2.8 for 2.0 at 10 Earth masses), K (q^2 / h^5 alpha) and alpha (GAP_ALPHA); cpd, a planet's own disk where the point lies in one (cpdProbe, below: with phi, the point's azimuth in radians, at
// the model's time t), else null; mag, the magnetosphere's numbers (au: r_T, the star's radius rS; the curtains' lines from r_T to
// (1 + dl) r_T; the star's period in days); wind (windProbe) where the point is in the wind, else null; jetV, the jet's speed on
// that side (km/s); env, the envelope's outer radius (au), its cavity's half angle (rad) and r_c (au), null for a disk without one.
// The gas's density there (rho, n, and rhoRel, over the midplane's at 1 au) is that of the calculations, denser(R) times the drawn one.
// jet: the jet's presence in the picture (the old engine's jetAmp and JET.LOOK, L12196: 0 where it is not shown, and its place is
// then the cavity's, the wind's or the outflow's; the model's own, state.jet, where the caller does not say).
const KMS = 1.496e8 / (365.25 * 86400 / 12);   // L7275: km/s per au per unit of the model's time (a month: one orbit a year at 1 au)
export function probe(R, z = 0, { phi = NaN, t = 0, jet = state.jet } = {}) {
  R = Math.max(Number(R) || 0, 1e-3); z = Number(z) || 0;
  const P0 = M.probeJS(R, z, lnTauJS(R, z), gapLnAll(R), state.lum, asymSm(), accW(), jet, M.windShareJS(R, z, asymSm(), envLnRho0) < 0.5);
  const k = denser(R);
  Object.assign(P0, { rho: k * P0.rho, n: k * P0.n, rhoRel: k / denser(1) * P0.rhoRel });
  // (in a gap the temperature is tempAt's, and what follows from it: the sound speed, the height the gas would have)
  if (gapLnAll(R) < 0) {
    const T = tempAt(R, P0.zH, P0.x), Tmid = tMidAt(R);
    Object.assign(P0, { warmer: Tmid - P0.Tmid, cs: P0.cs * Math.sqrt(T / P0.T), Hgas: P0.Hgas * Math.sqrt(Tmid / P0.Tmid), vapour: T > MODEL.TICE, T, Tmid });
  }
  // (the model's rule for a Hall layer, on the lower side with the one-sided wind: the owner, "a little too involved, better not drawn".
  // What lies there under the raised accretion layer is laminar as the dead zone below it is, and is read and painted as that)
  if (P0.region === 'hall') Object.assign(P0, { region: 'dead', rule: P0.rule.replace(' on the lower side, with the asymmetry', ' (under the raised accretion layer)') });
  // (what the rules give the envelope outside the wind's cylinder is no region's for a disk without one)
  if (P0.region === 'envelope' && !state.env) P0.region = 'none';
  return { ...P0, zS: zOfTau(R, 0), rTI: NONIDEAL.R_TI, rHot: NONIDEAL.R_HOT, lum: state.lum, snow: { R: snowLine(), inside: R < snowLine() },
    planets: planets.filter((p) => p.amp > 0.5 && p.d > 0).map((p) => { const k = gapK(p.a, p.q); return { a: p.a, m: p.m, gap: Math.exp(gapLnJS(R, p.d, p.a, p.q)), trap: p.trap.s > 0 ? p.trap.R : null, atTrap: p.trap.s > 0 && Math.abs(R - p.trap.R) < 2 * p.trap.w,
      depth: k.depth, width: (0.41 + k.smin / 4) * k.k4 * p.a, K: k.Kp / (k.h * k.h), alpha: M.GAP_ALPHA }; }),
    cpd: cpdProbe(R, z, Number(phi), t),
    mag: { rT: MAG.RT, rS: MAG.RS, dl: MAG.DL, pDays: MAG.P_DAYS }, wind: P0.region === 'wind' ? windProbe(R, z) : null,
    jetV: JET.V * KMS * (z < 0 ? 1 - (1 - 1 / JET.LOW) * asymSm() : 1), env: state.env ? { R: ENV.R, thCav: ENV.TH_CAV, rc: ENV.RC } : null };
}

// The snow line (au), one: where the midplane passes 160 K on the cut (tMidCut), colder outside, with the planets' gaps. A gap over the smooth disk's line
// is warmer there and moves it out (a Jupiter at 1.15 au: from 1.149 to 1.352); where none reaches it, it is that line to the bit. Where the midplane passes 160 K
// more than once, the line is the passage that divides the disk best: the one with the least of the radii (in ln R) colder inside it or warmer outside it. A narrow
// colder stretch inside a warm gap (a Jupiter at 1.5 au: from 1.149 to 1.197, the line at 1.377) is then not drawn, and neither is a warm strip in a gap beyond
// a wider cold stretch (a Jupiter at 1.6 au: from 1.303 to 1.376, about the foot of its inner wall; the line stays at 1.149. Until 2026-12-30 the outermost passage, which followed such strips).
// (looked for by thousandths of the radius from inside the innermost gap, or the dust's inner rim, to outside the outermost: beyond them the midplane is the smooth disk's, warm inside its
// line and cold outside. Kept for the luminosity, the model's parameters, which M.parGen moves on with, as the old snowNow's snowG, L7676, and the planets, whose
// list setPlanets makes anew)
let snowMemo = null;
export const snowLine = () => {
  if (snowMemo && snowMemo.lum === state.lum && snowMemo.gen === M.parGen && snowMemo.planets === planets) return snowMemo.R;
  const own = M.snowR(state.lum), gaps = planets.filter((p) => p.d > 0), warm = (R) => tMidCut(R) > MODEL.TICE;
  let R = own;
  if (gaps.length) {
    const lo = Math.max(Math.min(own, ...gaps.map((p) => p.gap.ends[0])) / 1.002, MODEL.R_IN), hi = Math.max(own, ...gaps.map((p) => p.gap.ends[1])) * 1.002, n = Math.ceil(Math.log(hi / lo) / 0.001);
    const at = (i) => lo * Math.exp(i * Math.log(hi / lo) / n), w = Array.from({ length: n + 1 }, (_, i) => warm(at(i)));
    // (wrong: the nodes colder than 160 K up to i and warmer beyond it; among equals the passage nearest the smooth disk's line)
    let cold = 0, hot = w.reduce((s, x) => s + x, 0), best = -1, least = Infinity;
    for (let i = 0; i < n; i++) {
      if (w[i]) hot--; else cold++;
      if (!w[i] || w[i + 1]) continue;
      const wrong = cold + hot;
      if (wrong < least || (wrong === least && Math.abs(Math.log(at(i) / own)) < Math.abs(Math.log(at(best) / own)))) { least = wrong; best = i; }
    }
    if (best >= 0 && !(at(best) <= own && own < at(best + 1) && !(gapLnAll(own) < 0))) { let r = at(best), out = at(best + 1); for (let i = 0; i < 40; i++) { const m = 0.5 * (r + out); if (warm(m)) r = m; else out = m; } R = r; }
  }
  snowMemo = { lum: state.lum, gen: M.parGen, planets, R };
  return R;
};

// ---- the planets' own disks, L7867-7898 (CPD, CK, radiusOf, cpdPhys: pure) and L7591, L7833, L7914-7931 (hillOf, glowOf, cpdState
// with its memo keyed on the orbit and the mass alone: the page has no accretion-rate control yet; cpdFlare at its default, 1;
// cpdOf: uCpd as the old engine sends it) ----
const { mdotAccJS, tMidJS } = M;
const CPD = { TAU: [2.84, 1.93, 1.23], X: [0.1, 0.3, 0.55], HALF: 1.5, D: [1, 8], R_DISK: 0.4, K_DISK: 0.1, R_ENV: 1 / 3, K_ENV: 0.2, HR: [0.1, 0.8],
  MDOT_K: 0.1, MDOT: [1e-10, 1e-4], PHI: 0.05, T_MAX: 3000, R_IN: 1.5, ALPHA: 3.1e-3, D2G: 0.1 * 0.01, KAPPA_MM: 3.5, DISP: 0.7,
  C: { G: 6.674e-8, MSUN: 1.989e33, YR: 3.156e7, AU: 1.496e13, SIG: 5.6704e-5, K: 1.3807e-16, MH: 1.6726e-24, MU: 2.34, RJ: 7.1492e9, LSUN: 3.828e33, ME: 317.83, RJE: 11.209 } };
// a planet's radius (R_J) from its mass (M_J): Chen & Kipping (2017), Table 1, R ∝ M^0.279 up to 2.04 Earth masses (1.008
// Earth radii at one), M^0.589 up to 0.414 M_J, M^-0.044 beyond, continuous
const CK = { S: [0.279, 0.589, -0.044], T: [2.04, 0.414 * 317.83], R1: 1.008 };
const radiusOf = (m) => {
  const me = m * CPD.C.ME, r2 = CK.R1 * Math.pow(CK.T[0], CK.S[0]), r3 = r2 * Math.pow(CK.T[1] / CK.T[0], CK.S[1]);
  return (me < CK.T[0] ? CK.R1 * Math.pow(me, CK.S[0]) : me < CK.T[1] ? r2 * Math.pow(me / CK.T[0], CK.S[1]) : r3 * Math.pow(me / CK.T[1], CK.S[2])) / CPD.C.RJE;
};
const cpdPhys = (a, m, mdotSet = 0, drawn = false) => {
  // The parent disk's midplane at the orbit, with the selected stellar luminosity: T0 as it is there, in the gap; the thermal mass goes,
  // as its definition does, by the height of the disk the planet does not disturb (Td).
  const C = CPD.C, q = m * MASS.MJ, Mp = q * C.MSUN, rH = a * Math.cbrt(q / 3), T0 = tMidAt(a, M.lumBase), Td = tMidJS(a, M.lumBase);
  const hGas = Math.sqrt(C.K * Td / (C.MU * C.MH) * a * C.AU / (C.G * C.MSUN)), h = drawn ? MODEL.H0 * Math.pow(a, 0.25) : hGas;
  const qth = q / (h * h * h), D = ss(CPD.D[0], CPD.D[1], qth), rB = Math.cbrt(3) * Math.pow(qth, 2 / 3);   // (r_B in R_H)
  const rDisk = Math.min(CPD.R_DISK, CPD.K_DISK * rB), rEnv = Math.min(CPD.R_ENV, CPD.K_ENV * rB), rOut = rH * (rEnv + (rDisk - rEnv) * D);
  const mdot = mdotSet > 0 ? Math.min(CPD.MDOT[1], Math.max(CPD.MDOT[0], mdotSet)) : CPD.MDOT_K * mdotAccJS(a) / MASS.MJ;   // M_J/yr
  const Md = mdot * MASS.MJ * C.MSUN / C.YR, Rp = radiusOf(m) * C.RJ, L = C.G * Mp * Md / Rp;   // g/s, cm, erg/s
  // at r (au) from the planet: T (K), H/r, Sigma (g cm^-2) and the millimetre's vertical optical depth; no closer than R_IN
  // planetary radii (a steady disk is hottest at 1.36 times its inner edge: inside, the planet; at 0.05-0.1 au a disk of 0.4
  // R_H is only a few planetary radii across)
  const at = (r) => {
    const rc = Math.max(r * C.AU, CPD.R_IN * Rp), acc = 3 * C.G * Mp * Md * Math.max(0, 1 - Math.sqrt(Rp / rc)) / (8 * Math.PI * C.SIG * rc * rc * rc);
    const T = Math.min(CPD.T_MAX, Math.pow(acc + CPD.PHI * L / (4 * Math.PI * C.SIG * rc * rc) + T0 * T0 * T0 * T0, 0.25));
    const cs2 = C.K * T / (C.MU * C.MH), vK = Math.sqrt(C.G * Mp / rc), x = rc / C.AU / rH;
    const hr = Math.min(CPD.HR[1], Math.max(CPD.HR[0], Math.sqrt(cs2) / vK, 0.83 * Math.pow(qth, -1 / 3) * Math.sqrt(x) / Math.sqrt(1 + x * x * x / 3)));
    const sigma = Md * vK / rc / (3 * Math.PI * CPD.ALPHA * cs2);
    return { T, Hr: CPD.HR[1] + (hr - CPD.HR[1]) * D, sigma, tauMm: CPD.KAPPA_MM * CPD.D2G * sigma };
  };
  const xs = CPD.X.map((w) => CPD.HALF * w * rOut), c = xs.map(at);
  const s2 = CPD.X.reduce((s, w, i) => s + CPD.TAU[i] * Math.exp(-0.5 * Math.pow(xs[1] / (w * rOut), 2)), 0);
  return { a, m, q, h, hGas, drawn, qth, D, rH, rB: rB * rH, rDisk: rDisk * rH, rEnv: rEnv * rH, rOut, mdot, auto: !(mdotSet > 0), Rp, L: L / C.LSUN, T0, xs,
    T: c.map((v) => v.T), Hr: c.map((v) => v.Hr), sigma: c.map((v) => v.sigma), tauMm: c.map((v) => v.tauMm), mmK: c[1].tauMm / s2, at };
};
export const hillOf = (p) => p.a * Math.cbrt(p.q / 3);
export const glowOf = (p) => Math.min(1.8, Math.max(0.25, Math.sqrt(p.m)));
const cpdMemo = new Map();
export const cpdState = (p) => {
  const key = p.a + ':' + p.m + ':' + M.parGen + ':' + gapLnAll(p.a).toFixed(3);   // (its accretion follows the disk's, a parameter; the gap sets the warmth about it)
  let c = cpdMemo.get(key);
  if (!c) { if (cpdMemo.size > 64) cpdMemo.clear(); c = cpdPhys(p.a, p.m, 0, false); cpdMemo.set(key, c); }
  return c;
};
export const cpdOf = (p) => {
  const u = new Float32Array(12);
  if (!p) u.set([0.1, 0.1, 0.1, 1, 0.4 * PLANET.RH, 1200, 530, 330, 1, 1, CPD.DISP, 1]);
  else { const c = cpdState(p); u.set([...c.Hr, glowOf(p), c.rOut, ...c.T, c.mmK, c.D, CPD.DISP, 0]); }
  return u;
};
// how near the eye is to a planet's orbit, and the wake's strength for it in the model look (L7641-7642: the distances were chosen
// for the planet at 3 au, in units of a / 3 au)
const nearOf = (c, a = PLANET.A) => { const k = a / PLANET.A; return 1 - ss(M.DEPTH.D0 * k, M.DEPTH.D1 * k, Math.hypot(Math.hypot(c[0], c[1]) - a, c[2])); };
export const wakeFor = (c, a) => M.DEPTH.WAKE_FAR + (1 - M.DEPTH.WAKE_FAR) * nearOf(c, a);
// a planet's place at the model's time t (L7583, L7608-7609: it turns at the Keplerian rate)
export const Omega = (R) => 0.5236 * Math.pow(R, -1.5);
export const planetPosOf = (p, t = 0) => { const a = p.phi0 + Omega(p.a) * t; return [p.a * Math.cos(a), p.a * Math.sin(a), 0]; };
// The probe inside a planet's own disk or envelope, L12161-12172 (cpdProbe): for the point at (R, z) and the azimuth phi (rad),
// with the planets where they are at the model's time t, the first shown planet whose disk as drawn (its outer radius: the old
// cpdROut, cpdState's rOut) holds the point, else null: the planet's orbit (au) and mass (M_J), the point's distance from it r (au,
// and rH in its Hill radii), the disk's outer radius rOut (au, rOutH), the planet's thermal mass qth and the blend D (kind: 'disk'
// from D 0.5, else 'envelope'), its accretion rate mdot (M_J/yr; auto, a tenth of the disk's) and at r: T (K), Hr (H/r), sigma
// (g cm^-2) and the millimetre's vertical optical depth tauMm (cpdPhys)
function cpdProbe(R, z, phi, t = 0) {
  if (!isFinite(phi)) return null;
  const X = [R * Math.cos(phi), R * Math.sin(phi), z];
  for (const p of planets) {
    if (p.amp <= 0.5) continue;
    const P = planetPosOf(p, t), r = Math.hypot(X[0] - P[0], X[1] - P[1], X[2] - P[2]), c = cpdState(p);
    if (r >= c.rOut) continue;
    const v = c.at(Math.max(r, 1.01 * c.Rp / CPD.C.AU));
    return { a: p.a, m: p.m, r, rH: r / c.rH, rOut: c.rOut, rOutH: c.rOut / c.rH, qth: c.qth, D: c.D, kind: c.D >= 0.5 ? 'disk' : 'envelope', mdot: c.mdot, auto: c.auto, T: v.T, Hr: v.Hr, sigma: v.sigma, tauMm: v.tauMm };
  }
  return null;
}

export { M, MODEL, NONIDEAL, MAG, ENV, JET, EXCL, PLANET, asymSm, accW, accK, asymS, windLow };

// ---- what the picture has, for its names (names.js) and for the words of its places (main.js numbers) alike ----
// A planet's gap is one that clears more than half of the gas at its orbit, where the disk has gas to clear: within the taper of the disk's edge
// down to a tenth of the power law's (a planet may stand outside a small disk: about one of 10 au a planet at 20 au has 3e-4 of it around it).
// gapOwn: and the planet's own depth does it, not a neighbour's gap that lies over its orbit (a twentieth of a Jupiter at 14 au beside a Jupiter
// at 10 au: 0.39 of the gas is left there, 0.69 by the planet alone).
export const gapOpen = (p) => gapLnAll(p.a) < Math.log(0.5) && M.cutOut(p.a) < Math.LN10;
export const gapOwn = (p) => gapOpen(p) && p.d > 0.5;
// In the millimetre the gap is the dark lane between the pebbles: only where the pebbles reach the orbit, down to a tenth of them as for the ring
// below (about a disk of 10 au, whose pebbles end at 6.7 au, a Jupiter at 10 au has a gap in the gas and 3e-5 of the pebbles: nothing dark to see).
export const laneOpen = (p) => gapOpen(p) && M.pebEdge(p.a) > 0.1;
// The ring of pebbles outside it lies at the pressure maximum there, the trap, which only a planet above the pebble isolation mass makes
// (trapOf), if the pressure rises enough to it (since 2026-12-31: by 0.07 in its logarithm for half a ring, at a planet's full depth and
// mass), and only where the pebbles reach it, by their own outer edge as the fields have it (fields.js, pebEdge): down to a tenth of them
// the crest of their millimetre light stands at the trap (in the page's disk of 30 au that of a Jupiter as far out as 15.5 au), at 0.04 no
// more. In a disk of 10 au, whose pebbles end at 6.7 au, a Jupiter at 10 au has its trap at 13 au, with nothing in it.
export const ringLies = (p) => p.trap.s > 0.5 && M.pebEdge(p.trap.R) > 0.1;
// The planet's own disk: what is drawn around a planet goes from a round envelope (D 0) to a flat disk (D 1) with its thermal mass (cpdPhys), and
// is a disk from the middle on, as the probe calls it.
export const diskFlat = (p) => cpdState(p).D >= 0.5;

// The outermost radius (au) at which the midplane is the hottest of its column, by the heat of accretion that the gas over it holds in: no height
// up to six scale heights, well above the surface that the starlight heats, is hotter there (tempAt, with the planets' gaps, as the cut's face
// shows it). Null where there is no such radius outside the dust's inner rim: with little accretion the surface is the hottest at every radius.
// (R_TI is another radius, the one at which that heat alone would make T_TI if the turbulence were there, and R_HOT a third, out to which the
// accretion rate keeps the disk hot: 0.688 and 0.224 au by default, where this one is 0.249. With 1e-8 solar masses a year they are 0.247 and
// 0.071, and there is no such radius: 677 K under 1407 K at 0.085 au.) Sought from the disk's edge inward in steps of 1 %, each column from
// its top down (nearly everywhere the first reading is hotter than the midplane), then by halves. Only where the midplane lies under the surface
// that the starlight heats (tau* > 1 there): the column of a gap that the light crosses is at nearly one temperature, and which of its heights
// is the hottest by a hundredth of a kelvin says nothing of the accretion's heat (three Jupiters at 15 au, the gap's viscosity 1e-5, 0.2 L_sun,
// 1e-9 solar masses a year: 19.4 au without this).
// The radius is the outermost such column's: inside it a planet's gap may have a colder midplane (a Jupiter at 0.15 au: 666 K under 1222 K).
let hotMemo = null;
export function hotMidR() {
  if (hotMemo && hotMemo.lum === state.lum && hotMemo.gen === M.parGen && hotMemo.planets === planets) return hotMemo.R;
  const T = (R, zh) => tempAt(R, zh, lnTauJS(R, zh * Hof(R)));
  const hottest = (R) => { if (!(lnTauJS(R, 0) > 0)) return false; const mid = T(R, 0); for (let i = 120; i > 0; i--) if (T(R, 0.05 * i) > mid) return false; return true; };
  let R = MODEL.R_OUT;
  while (R > MODEL.R_IN && !hottest(R)) R /= 1.01;
  if (!(R > MODEL.R_IN)) R = null;
  else for (let i = 0, hi = 1.01 * R; i < 12; i++) { const m = 0.5 * (R + hi); if (hottest(m)) R = m; else hi = m; }
  return (hotMemo = { lum: state.lum, gen: M.parGen, planets, R }).R;
}

// The edge of the turbulent zone (au) as the picture has it: where the share of the turbulence that the MRI drives passes a half (mriAmpJS), at 0.95 of
// R_HOT, the radius out to which the accretion rate keeps the disk hot (disk3d-model.js, THERMO); the thermally ionized region on a cut's face ends there
// (engine/face.js radii). zoneDrawn: whether that is outside the dust's inner rim, where the disk that is drawn begins. At 1.4e-8 solar masses a year and less it
// is not, and the picture has no such zone: no mark on the scale, no region on the cut, none in its key.
export const { turbEdgeJS: turbEdge } = M;
export const zoneDrawn = () => turbEdge() > MODEL.R_IN;
// This radius and the snow line's as the model has them to begin with, at the values that the scale's marks for them were framed at (main.js marksK)
export const MARKS_DEF = { snow: snowLine(), mri: turbEdge() };
