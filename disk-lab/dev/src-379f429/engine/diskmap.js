// The disk map: the old engine's own shader (DISKMAP_FS, taken out of disk3d.js word for word with the model, see
// tools/extract-model.mjs), drawn on (ln R, phi) for the moment and the view: the turbulent factors of the gas's density, of the
// irradiated skin's brightness (the corrugated surface's slopes toward the star and the shadows its crests cast, the planets'
// wakes) and of the pebbles' surface density, and the planets' waves alone, for the speed at which they push the gas of the gas
// line (WAVE_GLSL). The march reads it once a step (diskMap in shaders.js), as the old march did.
//
// Where they are: in the first layer r has the gas's factor, b the pebbles', a the waves' part along the radius and g their part along
// the rotation; in the second, which every look reads for the gas and the skin, the factors of the two here and a golden angle on. (The
// first layer's a held the starlight on each gap, the old gapLight, which this march does not read; its g the skin's factor, until
// 2026-12-31, which nothing read there any more.)
//
// Compiled with TURB3D_OFF: the map of before the old round 18m, one pattern for the whole height of the disk. In the outer disk,
// which is what is seen from the side, such a pattern stands up in pillars, so there it changes with height (as the old round 18m made
// it for the density alone, in planes of their own): in cells a scale height high, each plane between them the map a golden angle
// further round (diskMapAt in shaders.js). Around the disk every plane has the same mean and the same spread as the map. The second
// layer holds, for the march to read two planes at once, the gas's and the skin's factors here and a golden angle on.

import { program, FULLSCREEN_VS, texture, target, freeTarget, bindTex, GLError } from './gl.js';
import { M, planets, wakeFor, hGas, hillOf, R_OUT_SPEC } from '../model/disk.js';

const { MODEL, PLANET, PLANETS, G } = M;
const MAXP = PLANETS.MAX, GT_N = 2048, NO_CLUMPS = new Float32Array(16);
export const GOLDEN = Math.PI * (3 - Math.sqrt(5));   // the angle from a plane's pattern to the next one's

// the old engine's header defines that touch this shader (L6341-6348): the crest of the irradiated surface (the tail's), the
// continuum looks' cylinder (its default, L6313-6317: the shared constants require it) and the flat map. The disk's radius, a constant
// of the old engine's 30 au there and a value of the model here (model/disk.js), comes as a uniform with what follows from it: uEdge,
// its R_OUT, the taper's R_c (SIG_RC, as the old page's ?rc= set it) and the end of the shadows below; uCrest, the crest (crestJS). (Put
// into the text as constants they had the program made again at every change of the radius: a quarter of a second.)
// And with a disk smaller than 30 au, the skin's turbulent shadows (exp(-dtau)) out to twice R_c alone, fading to the neutral 1 over
// the last 2 % of the map's span in ln R, as the march fades the map's edge (diskMap in shaders.js): what the map has at 30 au,
// whose edge is at 60 au. The shadows' law takes the starlit surface's angle from ln tau* at the midplane, a(R) (theta^2 = 2 h^2 a),
// a law for a > 0; past about 1.5 R_c, where a < 0 (the midplane itself thin to the starlight: no surface for it), its depth along
// the ray, tau*(t R) / tau*(R) = t^-1.25 e^(-a (t^-1/2 - 1)), grows as e^(|a| ...), and the shadow's factor with it: up to 199 at
// 60 au with R_c 30 au, past the half float's 65504 beyond some 3 R_c (at 10 au the map reaches 6 R_c, a down to -213), infinite in
// the map and not a number in the march, the whole picture black. (With R_c from 30 au up, 2 R_c is at the map's edge or past it:
// nothing changes.)
// Where a is small but positive the law fails in the same way, and in a gap too: the gap's ln is in its a. A depth along a ray can only grow outward, and the law's does for
// a > 2.5 alone (d ln tau* / d ln R = a / 2 - 1.25 at the place itself). Below, more gas in front let more light through: at 1 au in the
// gap of 3 Jupiter masses at 1.15 au, its viscosity 1e-5 (a = -6.5), e^41 times as much, white lumps where nothing is but 4e-7 of the
// gas. The light there has come over the disk inside the gap, or straight from the star, and what the gap itself holds on the last half
// of the way can take from it no more than its own depth. So where a is under 2.5 the ray looked along is not lower than the lowest one
// that the law is for, theta^2 = 2 h^2 2.5, with the depth that the gas leaves on it, e^(a - 2.5) in place of 1: the light at most e^0.16
// of the smooth gas's, and in a deep gap the same whatever the eddies, as it comes out integrated through the model's gas
// (tools/looks.test.mjs).
//   The disk's own thin outer part is such a place too, past some 1.1 R_c (33 au with R_c 30 au): there the eddies' shadows had the law's
// wrong sign, and its growth: at 45 au gas 1.5 times as dense in front doubled the light and half as dense halved it, where along the rays
// through the model's gas they change it by a tenth, the other way. Held as in a gap, the shadows are on the right side and fade out as
// the gas thins (at 45 au a hundredth of the light, less than the rays' tenth). The wind's place, seen from the side, changed by up to 22
// levels at the disk's rim; the first page and the planet's place by none.
// (Left out: the shadows that the gas at a gap's inner wall casts on it, 0.6 to 1.3 of the light just past that wall.)
const swapOnce = (src, a, b) => {
  const i = src.indexOf(a);
  if (i < 0 || src.indexOf(a, i + 1) >= 0) throw new GLError('disk map: the shader text to change is not there once: ' + a);
  return src.slice(0, i) + b + src.slice(i + a.length);
};
// A heavy disk's own spiral arms (the stage 'unstable' of how planets form; solids.js stirOf): two sets of trailing logarithmic arms,
// of uGi.y and of uGiB.y to the turn, each going round at a rate of its own, so that where they meet the arms are strong and where they
// miss each other they break, as the arms of a gravitationally unstable disk come and go; and the clumps that gather in them. The
// factor of the gas's column, its mean around the disk kept at 1. Not a simulation: how many arms and how steep they are is taken from
// those in the literature (solids.js ARMS); how strong they are, for the eye: the picture's contrast across them is 1.5 to 3, where the
// simulated images of such disks in starlight have about 3 (Dong et al. 2015).
const ARMS_GLSL = `uniform vec4 uGi;    // the strength; the first set: how many, its phase; how tightly wound (1 / tan of the pitch)
uniform vec2 uGiB;   // the second set: its phase, how many
uniform vec4 uGc[4]; // the clumps: R (au), azimuth, strength, radius (au)
uniform float uCalm; // the turbulence's pattern: 1 as everywhere, less where a stage's own structure is to be seen
// the hole that opens round the star as the gas goes (the stage 'life', form.js holeAt), its radius in au, 0 for none: how much of the
// disk is left at R, and the light on it, more on its edge, which the star now shines on straight
uniform float uHole;
vec2 holed(float lnR){
  if (uHole <= 0.0) return vec2(1.0);
  float x = (lnR - log(uHole)) / 0.16, k = exp(-9.0 / (1.0 + exp(clamp(4.0 * x, -30.0, 30.0))));
  return vec2(k, k * (1.0 + 1.2 * exp(-(x - 0.6) * (x - 0.6))));
}
float armsOf(float R, float phi){
  float l = log(R), on = uGi.x * smoothstep(6.0, 13.0, R) * (1.0 - smoothstep(30.0, 44.0, R)), s = 0.0;
  if (on > 0.0) {
    // (along an arm, x, once round it in 12 cells, and across them, y: they waver, thicken and thin, and split into finer ones)
    float x = 12.0 / TAU * (phi + uGi.w * l - uGi.z / uGi.y), y = 5.0 * l;
    float w1 = vnoiseP(vec2(x, y), 12.0), w2 = vnoiseP(vec2(2.0 * x, 1.7 * y + 31.0), 24.0), w3 = vnoiseP(vec2(4.0 * x, 3.1 * y + 57.0), 48.0);
    float a = uGi.y * (phi + uGi.w * l) - uGi.z + 2.6 * w1 + 1.3 * w2, b = uGiB.y * (phi + 1.12 * uGi.w * l) - uGiB.x - 2.2 * w1 + 1.6 * w3;
    float c = 2.6 * uGi.y * (phi + 0.86 * uGi.w * l) - 2.6 * uGi.z + 3.4 * w2;
    s = on * (1.7 * (1.0 + 1.5 * w2) * exp(3.0 * (cos(a) - 1.0)) + 1.5 * (1.0 - 1.6 * w1) * exp(3.0 * (cos(b) - 1.0)) + 0.55 * (1.0 + 2.0 * w3) * exp(2.0 * (cos(c) - 1.0)));
    s = (1.0 + s) / (1.0 + 0.948 * on);   // (the means of e^(3 (cos x - 1)) and e^(2 (cos x - 1)) are 0.243 and 0.309)
  } else s = 1.0;
  for (int i = 0; i < 4; i++) if (uGc[i].z > 0.0) {
    float d = mod(phi - uGc[i].y + PI, TAU) - PI; vec2 q = vec2(R - uGc[i].x, uGc[i].x * d) / uGc[i].w;
    s += uGc[i].z * exp(-dot(q, q));
  }
  return s;
}
float waves(float R, float phi, float fp){ return (1.0 + wake(R, phi, fp)) * armsOf(R, phi) - 1.0; }
`;
// The planets' waves alone, by which they push the gas of the gas line (shaders.js coGas). A sound wave moves its gas along its own way, and
// a planet's wave goes away from the planet on both sides of the orbit: on its crest the gas moves outward outside the orbit and inward
// inside it. With delta = delta Sigma / Sigma_0, the excess of a planet's crest at R (wake1), the wave alone in gas at one temperature that
// stood still before it (a simple wave: the Riemann invariant v - c_s ln Sigma, which comes from ahead of the crest, is the same on it) has
//   u = F sgn(R - a) c_s ln(1 + delta)                      along the radius, outward,
//   v = u (c_s / v_K(R)) / |1 - (R / a)^1.5|                along the rotation, faster where it is positive.
// For a small delta ln(1 + delta) is delta, and the two are the linear, tightly wound wave's (Goodman & Rafikov 2001; Rafikov 2002, appendix
// A; Bollati et al. 2021, arXiv:2103.00016, section 3.1): v = c_s^2 delta / (R |Omega - Omega_p|), with that wave's sign, faster outside
// the orbit, where the wave overtakes the gas, and slower inside it.
//   F = smoothstep(l, 2 l, |R - a|), l the greater of the gas's own thickness at the planet (hGas a, not the drawn one) and of the planet's
// Hill radius, is this page's choice: nearer than l the gas goes by the planet's pull and has no wave that has formed yet, so none is
// pushed there (and v's divisor, 0 at the orbit, is not reached); from 2 l on the law holds in full. Both speeds are a weak wave's:
// near a planet of a Jupiter's mass, whose crest adds as much gas again, they are rough.
//   The map keeps, summed over the planets, what does not depend on the gas's temperature: x: u / c_s and y: v / (c_s^2 / v_K(R)). Each by its
// own, for neither can be had from the summed delta, nor one from the other: ln and the divisor are each planet's.
// delta is the model's own: without the waves' emphasis (uWakeX), which is the picture's; without their weakening for an eye far off (uWave's
// x holds their strength, where uPl's w has that in it; its y has l) and the widening of the crests by a pixel's footprint (fp 0; the map's
// own texels widen them still, and lower them: the default planet's by up to 5 % where the map is 1024 of them wide, a planet's at 0.3 au by
// up to 11 %); and with none of the eddies, which the gas's factor holds too.
// (Until 2026-12-30 the march took that factor less 1 for the waves: the crest inside the orbit pushed the gas outward as well, the
// emphasis and the eye's distance changed the gas's speed, and eddies without a planet pushed it outward. Until 2026-12-31 it was half of c_s
// delta along the radius, the half this page's choice, right up to the orbit, and nothing along the rotation.)
const WAVE_GLSL = `uniform vec2 uWave[MAXP];
vec2 waveOf(float R, float phi){
  float u = 0.0, v = 0.0;
  for (int i = 0; i < MAXP; i++) {
    if (i >= uNP) break;
    float a = uPl[i].x, off = abs(R - a), l = uWave[i].y;
    if (off <= l) continue;
    float push = smoothstep(l, 2.0 * l, off) * sign(R - a) * log(1.0 + wake1(vec4(uPl[i].xyz, uWave[i].x), R, phi, 0.0, 0.0));
    u += push;
    v += push / abs(1.0 - pow(R / a, 1.5));
  }
  return vec2(u, v);
}
`;
// ln of the map's outer end over its inner one, 0.05 au: 60 au, as the old engine has it, or twice the disk's radius where that is more (a
// disk of 100 au had no spiral arms from 60 au out: a circle showed where they stopped)
export const mapSpan = () => Math.log(Math.max(60, 2 * MODEL.R_OUT) / 0.05);
function source() {
  const defs = ['TURB3D_OFF', 'OBS_CT vec2(' + (MODEL.TAIL ? M.OBS_CT_DEF.TAIL : M.OBS_CT_DEF.CUT).map(G).join(', ') + ')', 'SIG_RC uEdge.y', 'CREST uCrest'];
  let src = swapOnce(M.DISKMAP_FS, 'const float R_OUT = ' + G(R_OUT_SPEC.def) + ',', 'uniform vec3 uEdge;\nuniform vec4 uCrest;\n#define R_OUT uEdge.x\nconst float');
  src = swapOnce(src, 'const vec4 CREST_V = CREST;', '#define CREST_V uCrest');
  // (the map's outer end goes with the disk's: mapSpan)
  src = swapOnce(src, ', LNR_SPAN = ' + G(Math.log(60 / 0.05)) + ';', ';\nuniform float uSpan;\n#define LNR_SPAN uSpan\n');
  src = swapOnce(src, 'float aR = LNTAU1 - 1.25 * lnR - cutOut(R) + gapLn(R);',
    'float a0 = LNTAU1 - 1.25 * lnR - cutOut(R), aG = a0 + gapLn(R), aR = max(aG, 2.5);');
  src = swapOnce(src, 'float dtau = 0.0, rPrev = 1.0;\n  for (int k = 1; k <= 5; k++) {',
    'float dtau = 0.0, rPrev = 1.0, shade = (1.0 - smoothstep(uEdge.z - 0.02 * LNR_SPAN, uEdge.z, lnR)) * exp(aG - aR);\n  if (shade > 0.0) for (int k = 1; k <= 5; k++) {');
  src = swapOnce(src, '* exp(-dtau) *', '* exp(-dtau * shade) *');
  // (the second layer: in place of the accretion layers' streaks, which the old march drew only with ?acclayer=1 and this one does not)
  src = swapOnce(src, 'void main(){\n  float lnR = LNR_MIN + gl_FragCoord.x / uMapRes.x * LNR_SPAN;\n  float phi = (gl_FragCoord.y / uMapRes.y - 0.5) * TAU;',
    'uniform float uZFrom;\n' + ARMS_GLSL + WAVE_GLSL + 'void mapAt(float phi){\n  float lnR = LNR_MIN + gl_FragCoord.x / uMapRes.x * LNR_SPAN;');
  src = swapOnce(src, 'fragAcc = accAmp(R) > 0.0 ? vec4(accTurb(lnR, phi, Om, fp, uAccK.x * hR, uSeed + 61.0, uAccC.x), accTurb(lnR, phi, Om, fp, uAccK.y * hR, uSeed + 83.0, uAccC.y), 0.0, 0.0) : vec4(1.0);', '');
  src = swapOnce(src, 'Om = OMEGA0 * exp(-1.5 * lnR), A = turbAmp(R);', 'Om = OMEGA0 * exp(-1.5 * lnR), A = uCalm * turbAmp(R);');
  src = swapOnce(src, 'float At = turbAmp(R * tm);', 'float At = uCalm * turbAmp(R * tm);');
  src = swapOnce(src, 'float wk = wake(R, phi, fp);', 'float wk = waves(R, phi, fp);');
  // (a planet's crest shades the surface behind it as it did; the arms, broad, much less)
  src = swapOnce(src, 'float sh = exp(-2.0 * max(0.0, wake(R - H0 * pow(R, 1.25), phi, fp) - wk));',
    'float sh = exp(-2.0 * max(0.0, wake(R - H0 * pow(R, 1.25), phi, fp) - wake(R, phi, fp)) - 0.3 * max(0.0, armsOf(R - H0 * pow(R, 1.25), phi) - armsOf(R, phi)));');
  src = swapOnce(src, '* exp(-dtau * shade) * (1.0 + 2.0 * wk) * sh', '* exp(-dtau * shade) * (1.0 + 2.0 * wake(R, phi, fp)) * pow(armsOf(R, phi), 0.5) * sh');
  // (the waves' emphasis as wake1 is asked for it; the waves alone, WAVE_GLSL, have none)
  src = swapOnce(src, 'float wake1(vec4 pl, float R, float phi, float fp){', 'float wake1(vec4 pl, float R, float phi, float fp, float emph){');
  src = swapOnce(src, 'WAKE_A * exp(-ax / WAKE_L), uWakeX);', 'WAKE_A * exp(-ax / WAKE_L), emph);');
  src = swapOnce(src, 'wake1(uPl[i], R, phi, fp);', 'wake1(uPl[i], R, phi, fp, uWakeX);');
  src = swapOnce(src, '* (1.0 + 0.8 * wk), gapLight(R));', '* (1.0 + 0.8 * wk), 0.0);');
  src += `
void main(){
  float phi = (gl_FragCoord.y / uMapRes.y - 0.5) * TAU;
  vec2 on = vec2(1.0);
  if (LNR_MIN + (gl_FragCoord.x + 2.0) / uMapRes.x * LNR_SPAN > log(uZFrom)) { mapAt(phi + ${G(+GOLDEN.toFixed(6))}); on = fragColor.rg; }
  mapAt(phi);
  float lnR = LNR_MIN + gl_FragCoord.x / uMapRes.x * LNR_SPAN;
  vec2 h = holed(lnR), wave = waveOf(exp(lnR), phi);
  fragColor.rgb *= h.xyx;
  fragAcc = vec4(fragColor.rg, on * h);
  fragColor.a = wave.x; fragColor.g = wave.y;   // (the skin's factor is in the second layer; this one's place for it has the waves' part along the rotation)
}`;
  return defs.reduce((s, d) => s.replace('#version 300 es\n', '#version 300 es\n#define ' + d + '\n'), src);
}

// The turbulence's phase clock (the old engine's uploadPhaseClock, L6461-6488): per band of lifetimes 4^(i-5), the count of
// lifetimes elapsed and the fraction of the current one, so that float32 keeps the phase exact however long the clock has run.
const phasePeriods = Float32Array.from({ length: 16 }, (_, i) => 4 ** (i - 5));
function phaseClock(time, gen, res) {
  for (let i = 0; i < 16; i++) {
    const band = i - 5, q = Math.floor(time / phasePeriods[i]);
    const r = time / phasePeriods[i] - q + Math.fround(Math.fround(0.37) * band), carry = Math.floor(r);
    const g = q + carry, m = 2 ** 30;
    gen[i] = ((g % m) + m) % m; res[i] = r - carry;
  }
}

export class DiskMap {
  constructor(gl) {
    this.gl = gl;
    this.p = program(gl, FULLSCREEN_VS, source(), 'diskmap');
    this.t = null;
    this.gen = new Int32Array(16); this.res = new Float32Array(16);
    this.gapTD = new Float32Array(2 * GT_N);
    this.gapT = texture(gl, { w: GT_N, h: 1, internal: gl.RG32F, format: gl.RG, type: gl.FLOAT, data: this.gapTD, filter: gl.NEAREST });
    this.rows = null;
    this.gapR = [1e9, 0];
    this.mp = M.mpValues(); this.mpGen = M.parGen;
  }

  // the map's size: as the old engine's (diskTarget, L6867-6874), from the canvas at a nominal render scale of one half, so that a
  // change of the render scale does not make it again
  size(canvasW) {
    const gl = this.gl, nx = Math.min(2048, Math.max(512, 2 ** Math.ceil(Math.log2(canvasW * 0.5 * 1.6))));
    if (this.t && this.t.w === nx) return;
    freeTarget(gl, this.t);
    // (two: the map, and the pattern's change with height)
    const spec = { internal: gl.RGBA16F, format: gl.RGBA, type: gl.HALF_FLOAT, wrapS: gl.CLAMP_TO_EDGE, wrapT: gl.REPEAT };
    this.t = target(gl, nx, 256, [spec, spec]);
  }

  get tex() { return this.t ? this.t.tex[0].tex : null; }
  get texZ() { return this.t ? this.t.tex[1].tex : null; }

  // Draw the map for the eye at cam.pos, a render pixel subtending pixA radians, at the model's clock time (the old frame's disk
  // map pass, L9966-9976, and planetUniforms, L7956-8000: the planets acting now first, their gap's depth, phase and wake)
  // (stir: what a stage of how planets form asks of it, solids.js stirOf)
  draw(cam, { pixA, time = 0, seed = 2.0, vao, wakeX = 0, stir = null }) {
    const gl = this.gl, u = this.p.u, crest = M.crestJS();
    // (round 8: the wake's amplitude as the planet's mass in thermal masses, q / h_p^3, up to 1; in the model look weaker from afar)
    const thermal = (p) => { const hp = MODEL.H0 * Math.pow(p.a, 0.25); return p.q / (hp * hp * hp); };
    const wakes = planets.map((p) => p.amp * (stir?.full ? 1 : wakeFor(cam.pos, p.a)) * Math.min(1, thermal(p)));
    const act = planets.filter((p, i) => p.d > 0 || wakes[i] > 0);
    const pl = new Float32Array(4 * MAXP), wave = new Float32Array(2 * MAXP);
    for (let i = 0; i < MAXP; i++) {
      const p = act[i];
      // (the planet's azimuth now, planetPhiOf, L7608: phi0 + Omega(a) t)
      pl.set(p ? [p.a, p.d, (p.phi0 + 0.5236 * Math.pow(p.a, -1.5) * time) % (2 * Math.PI), wakes[planets.indexOf(p)]] : [PLANET.A, 0, 0, 0], 4 * i);
      // (the wave's strength, the same whatever the eye's distance, and how near the planet's orbit it pushes nothing, au: WAVE_GLSL)
      if (p) wave.set([p.amp * Math.min(1, thermal(p)), Math.max(hGas(p.a) * p.a, hillOf(p))], 2 * i);
    }
    // (the model's parameters: R_TI, the eddies' span, R_HOT and the alphas, the old mpUpload's uMP)
    if (this.mpGen !== M.parGen) { this.mp = M.mpValues(); this.mpGen = M.parGen; }
    // the gaps' table, again when a gap changes (or the parameters: the gaps' shape follows their viscosity)
    const key = act.map((p) => p.a + '/' + p.q + '/' + p.d).join(',') + ':' + M.parGen;
    if (key !== this.rows) {
      this.rows = key;
      M.fillGapTable(act, this.gapTD);
      gl.bindTexture(gl.TEXTURE_2D, this.gapT.tex);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, GT_N, 1, gl.RG, gl.FLOAT, this.gapTD);
    }
    const on = act.filter((p) => p.d > 0);
    // (the innermost and the outermost end of the gaps' walls, and a node of the table more, 0.37 %, for its own last step)
    const gapR = on.length ? [Math.min(...on.map((p) => p.gap.ends[0])) / 1.004, Math.max(...on.map((p) => p.gap.ends[1])) * 1.004] : [1e9, 0];
    this.gapR = gapR;   // (the march reads the gaps' table too: the gas disk inside the dust's edge)
    // from this radius out the pattern changes with height: the disk's outer third and beyond, but outside the wakes of the planets, which
    // are waves of its whole height (they end at 2.5 times the orbit, wake1; a small planet's, too weak to see, does not count)
    this.zFrom = Math.max(0.7 * Math.min(MODEL.R_OUT, R_OUT_SPEC.def), ...planets.map((p) => 2.5 * p.a * p.amp * Math.min(1, 2 * thermal(p))));
    if (stir?.arms) this.zFrom = 1e3;   // (the arms too are of the disk's whole height)
    phaseClock(time, this.gen, this.res);
    gl.bindVertexArray(vao);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.t.fbo);
    gl.viewport(0, 0, this.t.w, this.t.h);
    gl.disable(gl.BLEND);
    gl.useProgram(this.p.prog);
    gl.uniform2f(u.uMapRes, this.t.w, this.t.h);
    gl.uniform1f(u.uTime, time);
    gl.uniform1f(u.uSeed, seed);
    gl.uniform3fv(u.uCam, cam.pos);
    gl.uniform1f(u.uPixA, pixA);
    gl.uniform1i(u.uNP, Math.min(act.length, MAXP));
    gl.uniform4fv(u.uPl, pl);
    gl.uniform2fv(u.uWave, wave);
    gl.uniform2fv(u.uGapR, gapR);
    gl.uniform1f(u.uWakeX, wakeX);   // (the waves' emphasis, the old page's button: engine.js setWaves)
    gl.uniform1f(u.uZFrom, this.zFrom);
    gl.uniform1f(u.uSpan, mapSpan());
    gl.uniform1f(u.uCalm, stir?.calm ?? 1);
    gl.uniform1f(u.uHole, stir?.hole || 0);
    gl.uniform4fv(u.uGi, stir?.arms?.a || [0, 1, 0, 1]);
    gl.uniform2fv(u.uGiB, stir?.arms?.b || [0, 1]);
    gl.uniform4fv(u.uGc, stir?.arms?.clumps || NO_CLUMPS);
    // (the shadows to the map's edge and past it with a disk of 30 au or more)
    gl.uniform3f(u.uEdge, MODEL.R_OUT, MODEL.RC, MODEL.RC < R_OUT_SPEC.def ? Math.log(2 * MODEL.RC) : 1e3);
    gl.uniform4f(u.uCrest, crest.R, crest.a, crest.h, crest.th);
    if (u.uMP) gl.uniform4fv(u.uMP, this.mp);
    gl.uniform1iv(u.uFpGeneration, this.gen);
    gl.uniform1fv(u.uFpResidual, this.res);
    gl.uniform1fv(u.uFpPeriod, phasePeriods);
    bindTex(gl, 7, this.gapT.tex, u.uGapT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
}
