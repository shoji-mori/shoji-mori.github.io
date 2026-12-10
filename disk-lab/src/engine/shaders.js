// The shaders: a march through the baked tables, and the display pass.

import { gridGLSL } from './grid.js';
import { M } from '../model/disk.js';
import { LAYERS, hexRGB, PEB_N, PEB_L } from './face.js';
import { CO_LOOK, INFERNO, CO_DIV } from './looks/co.js';

const G = (x) => { const s = String(+x); return /[.e]/.test(s) ? s : s + '.0'; };
const v3 = (c) => `vec3(${c.map(G).join(', ')})`;
const CO_TB = CO_LOOK.tb, CO_M0 = CO_LOOK.m0, CO_MASK = CO_LOOK.mask;   // (the gas line's tops and moment 1's mask: looks/co.js)
// a colour '#rrggbb' in linear values (the old engine's linHex)
const linHex = (h) => [1, 3, 5].map((i) => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2));
const V3 = (c) => 'vec3(' + c.map((x) => x.toFixed(5)).join(', ') + ')';

export const MARCH_STEPS = 240;

// The regions' face (face.js, the old engine's layersFace and magFace): their colours in display values and the opacities of the
// see-through ones (the old CUT.LAY and CUT.A), and what their rules take from the model: the dust's edge, the magnetosphere's, the
// jet's radius, the envelope's cavity (Ulrich's streamlines from within TH_CAV of the axis, envMu0 > cos TH_CAV: in closed form,
// mu > cos TH_CAV (1 - sin^2 TH_CAV r_c / r), the same on every point of a 400 x 400 test against the model's envMu0JS)
const layGLSL = () => {
  const L = LAYERS, J = M.JET, c = Math.cos(M.ENV.TH_CAV);
  return [
    ...['MRI', 'DEAD', 'ACC', 'BASE', 'WIND', 'WEAK', 'JET', 'ENV', 'MAG', 'STREAM'].map((k) => `const vec3 LAY_${k} = vec3(${hexRGB(L[k]).map((x) => x.toFixed(4)).join(', ')});`),
    `const float LA_WIND = ${G(L.A.WIND)}, LA_JET = ${G(L.A.JET)}, LA_ENV = ${G(L.A.ENV)}, LA_MAG = ${G(L.A.MAG)}, LA_STREAM = ${G(L.A.STREAM)};`,
    'const float PI = 3.14159265, LN10 = 2.30258509;',
    `const float R_IN = ${G(M.MODEL.R_IN)}, H0 = ${G(M.MODEL.H0)}, MAG_RT = ${G(M.MAG.RT)}, MAG_DL = ${G(M.MAG.DL)};`,
    `const float JET_RL = ${G(J.RL)}, JET_BASE = ${G(J.BASE)}, JET_RC = ${G(J.RC)}, JET_TAN = ${G(+Math.tan(J.CONE).toFixed(6))}, JET_Z0 = ${G(J.Z0)};`,
    `const float PEB_N = ${G(PEB_N)}, PEB_L0 = ${G(+PEB_L[0].toFixed(6))}, PEB_SPAN = ${G(+PEB_L[1].toFixed(6))};`,
    `const float EXCL_W = ${G(M.EXCL.W)};`,
    `const float FL_L0 = ${G(+Math.log(0.12).toFixed(6))}, FL_DL = ${G(+(Math.log(25 / 0.12) / 11).toFixed(6))};   // the field lines in the plane: 12 feet from 0.12 to 25 au`,
    `const vec2 ENV_CAV = vec2(${G(+c.toFixed(7))}, ${G(+(1 - c * c).toFixed(7))});`,
    'uniform float uEnvRc;   // (and its r_c, the disk\'s radius: the face\'s, renderer.js)'
  ].join('\n');
};

// The part a cut removes is convex (one or two half-spaces through the axis): along a ray it is one span [x, y) of t, or none.
const CUT_GLSL = `
vec2 cutSpan(vec3 ro, vec3 rd) {
  const vec2 NONE = vec2(1e30, 1e30);
  if (uCutA.w <= 0.0) return NONE;
  vec2 s = vec2(-1e30, 1e30);
  for (int k = 0; k < 2; k++) {
    vec4 P = k == 0 ? uCutA : uCutB;
    if (P.w <= 0.0) continue;
    float a = dot(ro, P.xyz), b = dot(rd, P.xyz);
    if (abs(b) < 1e-12) { if (a <= 0.0) return NONE; }
    else if (b > 0.0) s.x = max(s.x, -a / b);
    else s.y = min(s.y, -a / b);
  }
  return s.x < s.y ? s : NONE;
}`;

// (two programs: the gas line's march, `co`, and the other looks'. One program with both drew every look 2.3 to 2.7 times slower than
// before the gas line came: the compiler gives the whole program the registers of its dearest path, and the gas line's carries 24
// channels a step)
// (and their variants, each a program of its own made when it is first needed, renderer.js marchNow: `see`, with the parts seen
// through or in the visitor's colours; `asym`, for the tables of both sides of the midplane that the one-sided wind makes)
export const marchFS = (grid, { co = false, see = false, asym = false } = {}) => `#version 300 es
precision highp float;
precision highp sampler2D;
${co ? '#define CO_LOOK' : ''}${see ? '\n#define SEE' : ''}${asym ? '\n#define ASYM' : ''}
in vec2 vUv;
layout(location = 0) out vec4 oCol;    // rgb: the light gathered along the ray; a: what is left, at the true opacity, of the light from behind
layout(location = 1) out vec4 oKept;   // rgb: the light that keeps its own brightness whatever the exposure (the old engine's uStarK):
                                       // the star and its magnetosphere; a: what the gas in front of the part cut away lets through
                                       // (Tcut in main: 1 without a cut)

uniform sampler2D uTA, uTB, uTC;       // the cumulative tables (looks/*.js): body, skin, flow
uniform sampler2D uDiskMap;            // the disk map (diskmap.js): the factors of the gas, of the skin, of the pebbles; the gaps' light
uniform float uDmK;                    // its strength (1; 0, the smooth model, to compare)
uniform vec4 uNA, uNB, uNC;            // their power laws (a, b for channels 0-2; a, b for channel 3)
uniform vec3 uCam;                     // the eye (au)
uniform mat3 uBasis;                   // right, up, forward
uniform vec2 uTan;                     // half-width and half-height of the view at unit distance
uniform vec2 uJit;                     // sub-pixel offset (NDC)
uniform vec2 uSeed;                    // this frame's rotations of the jitters (golden-ratio sequences: each pixel's are stratified in time)
uniform float uRmax, uTmax;            // the marched sphere, and how far along a ray anything is drawn
uniform float uStarR;
uniform vec3 uStarCol;                 // the star's surface, as drawn when it is resolved
uniform float uStep, uZeta;            // a step in units of r; the most a step may change latitude, in units of h
uniform vec4 uShow;                    // body, skin, wind, jet (0 hides, 1 shows; fractions fade)
uniform float uEnv;                    // the envelope's share (its fade with the eye's distance)
uniform vec3 uEnvCol, uLit;            // the envelope's colour; the scattered light's
uniform vec3 uWindCol;                 // the wind's colour
uniform float uWindK;                  // the wind's brightness for this eye (dimmed when it is near the disk: the old gWindNear)
uniform vec3 uExt;                     // the small grains' extinction by colour (the old EXT), on the soft opacity
uniform float uG;                      // the skin's Henyey-Greenstein asymmetry
uniform float uOcc;                    // the body's extinction factor (1, raised toward the true opacity when the eye is in the disk's shadow)
uniform vec3 uJetCol;
uniform vec4 uJet;                     // its strength (0: none), the lower lobe's speed relative to the upper's, the clock (s, modulo 3600)
uniform float uPx;                     // half a pixel's size at unit distance (tan of the half height over the height in pixels)
uniform float uFocus;                  // the eye's distance from the point looked at
uniform float uFx;                     // the finish's share (the depth's haze), 0 to 1
uniform vec4 uCpd[3];                  // the planet's own disk (the old engine's uCpd: its H/r at three radii and glow; R_out and
                                       // three temperatures; the millimetre's factor, the disk-or-envelope blend D, DISP, 0)
uniform vec4 uPlV;                     // the planet shown close up: where it is, and how much it shows (0: none)
uniform vec4 uPlG[4];                  // the planets as points of light from afar: where, and their weight
uniform vec2 uRes;                     // the march's size in pixels
uniform float uPxCss;                  // the march's pixels to a CSS pixel
uniform vec4 uCutA, uCutB;             // the cut: the part removed is where every plane in use (w > 0) has dot(p, n) > 0
uniform float uMag;                    // how much the star's magnetosphere shows (1 within 1 au of the star, none beyond 2 au)
uniform vec3 uMagAxis, uMagE1;         // the dipole's axis (tilted, turning with the star) and the origin of the azimuth about it
uniform float uMagT;                   // the model's clock for it (s, modulo 600)
uniform highp sampler2D uGapT;         // the gaps' table (diskmap.js, the old engine's gapT) and the radii between which a gap acts
uniform vec2 uGapR;
uniform int uLook;                     // the look (the old engine's uLook): 0 the model look; 1 visible light (looks/continuum.js: the
                                       // skin's scattered light, through the true opacity as the rest); 2 the mid-infrared (the body's
                                       // table alone: the skin's own light and the opacity); 3 the millimetre (looks/mm.js: the body's
                                       // table alone, the pebbles' own light and opacity)
#ifdef SEE
// The parts seen through (the first Disk Lab's round 20n, the owner: "the see-through bar should make the gas's light transparent in
// proportion to it; at 100 % the gas must be gone"; disk3d.js L2326-2347, its uOpac, seeB, seeW and seeT). The share seen of the gas
// and of the pebbles, f, is a transparency, as a layer's: the picture is f times the one with the part and 1 - f times the one
// without it. Along a ray the part's own transmission so far, e, is blended, f e + 1 - f in place of e: the others' light comes
// through it at that, its own at f e, and at f 0 it neither shines nor hides. The wind, thin, has its light and its extinction
// scaled by its share (the envelope's and the jet's are scaled outside, by uEnv and uJet: renderer.js). The planets' own disks and
// the magnetosphere's gas go with the gas's.
//   This is the march's variant for it, a program of its own (renderer.js): the old engine found that such a blend in the one
// program made the default picture 15 to 20 % dearer, its paths unused, and here the default program's text is left as it was. It
// reads the tables with the parts kept apart (looks/model.js, continuum.js: apart), so it also takes the gas's and the pebbles'
// colours as the visitor chooses them (the old uMat, round 13a); in the millimetre it reads the look's own tables, the pebbles'.
uniform vec4 uSee;                     // the share seen of the gas, of the pebbles and of the wind; the gas's soft opacity over its true one
uniform vec3 uGasCol, uRockCol, uIceCol;   // the model look's colours: the gas's; the pebbles' rock and ice (with their factors, fields.js, over the levels the table holds their lights at, looks/model.js pebK)
#endif
${gridGLSL(grid)}
const float HALF_PI = 1.5707963;
// the disk map at (ln R, phi), as the old engine reads it (its diskMap, L2469: R from 0.05 to 60 au; beyond the map's last fiftieth
// the neutral 1)
const float DM_LN0 = ${Math.log(0.05).toFixed(6)}, DM_SPAN = ${Math.log(60 / 0.05).toFixed(6)};
vec4 diskMap(float lnR, float phi) { float u = (lnR - DM_LN0) / DM_SPAN; return mix(texture(uDiskMap, vec2(u, phi / 6.2831853 + 0.5)), vec4(1.0), max(smoothstep(0.98, 1.0, u), 1.0 - uDmK)); }
${CUT_GLSL}

// interleaved gradient noise (Jimenez 2014): decorrelates neighbouring rays' first steps
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }

// The mean of a table's four quantities (per au) over the latitudes [la, lb] at radius r.
#ifdef ASYM
// (The one-sided wind, the first Disk Lab's opt.asym: the two sides of the midplane differ, as the old wind map's two hemispheres
// did (its windMap, disk3d.js L2495, and the lower side's uWindLow, L3057), and the tables hold both, the upper side's rows and then
// the lower side's (tables.js). A step reads the half of the side it is on: gLow, 1 below the midplane, set at each step, which
// never straddles it; the rows' centres are each half's ends, so that no read mixes the two. This is the march's variant for it, a
// program of its own (renderer.js marchNow), and the plain programs' text is left as it was.)
float gLow = 0.0;
vec4 meanOf(sampler2D T, vec4 n, float lnr, float r, float h, float la, float lb) {
  vec2 a = gridUV(lnr, gridV(h, la)), b = gridUV(lnr, gridV(h, lb));
  vec4 d = max(texture(T, vec2(a.x, 0.5 * (a.y + gLow))) - texture(T, vec2(b.x, 0.5 * (b.y + gLow))), 0.0);
  float inv = 1.0 / (r * (lb - la));
  return vec4(d.rgb * (exp(n.x + n.y * lnr) * inv), d.a * (exp(n.z + n.w * lnr) * inv));
}
#else
vec4 meanOf(sampler2D T, vec4 n, float lnr, float r, float h, float la, float lb) {
  vec4 d = max(texture(T, gridUV(lnr, gridV(h, la))) - texture(T, gridUV(lnr, gridV(h, lb))), 0.0);
  float inv = 1.0 / (r * (lb - la));
  return vec4(d.rgb * (exp(n.x + n.y * lnr) * inv), d.a * (exp(n.z + n.w * lnr) * inv));
}
#endif

// (1 - e^-tau) / tau: the share of a uniform slab's own light that leaves it
float leave(float t) { return t > 1e-3 ? (1.0 - exp(-t)) / t : 1.0 - 0.5 * t; }

float hg(float mu, float g) { float d = 1.0 + g * g - 2.0 * g * mu; return (1.0 - g * g) / (d * sqrt(d)); }
// the wind's and the envelope's small grains: forward scattering, its peak softened (the old phaseGas, g 0.6)
float phaseGas(float mu) { float p = hg(mu, 0.6) / 0.4096; return p / (1.0 + p / 3.0); }
vec3 leave3(vec3 t) { return vec3(leave(t.x), leave(t.y), leave(t.z)); }
#ifdef SEE
// the same of a slab whose transmission x = e^-t is at hand
float leaveX(float t, float x) { return t > 1e-3 ? (1.0 - x) / t : 1.0 - 0.5 * t; }
vec3 leaveX3(vec3 t, vec3 x) { return vec3(leaveX(t.x, x.x), leaveX(t.y, x.y), leaveX(t.z, x.z)); }
#endif

// The jet, as the old engine draws it (disk3d.js L3402-3636; JET and its drawing of round 19c): a narrow cone from its foot
// (half width at half maximum RL + BASE z until it meets RC + tan(2 deg) z), its light per volume as its density, 1 / r^2,
// softened at the foot; across it a spine within a sheath, along it the knots (internal working surfaces) launched with the
// model's clock; each Gaussian at least a pixel wide. For a ray its light from each lobe is summed over the stretch within
// JET_W half widths of the axis (16 samples, spaced as the heights) and laid in where the ray passes nearest the axis, so that
// the gas in front of a lobe dims it.
const float JET_V = 4.39479, JET_RL = 0.07, JET_RC = 0.25, JET_TAN = 0.034921, JET_BASE = 0.15;
const float JET_Z0 = 0.05, JET_ZMAX = 520.0, JET_P1 = 30.0, JET_P2 = 7.2, JET_K1 = 3.0, JET_K2 = 1.2;
const float JET_SOFT = 0.3, G_JET = 0.025;
const float JET_SH = 0.12, JET_SS = 4.0, JET_FS = 8.0, JET_FK = 4.0, JET_KL = 0.75, JET_KG = 2.4;
const float JET_W = 2.975, JET_ZS = 1.0;
float jetEm(vec3 p, float sp) {
  float az = abs(p.z);
  if (az < JET_Z0 || az > JET_ZMAX) return 0.0;
  float r = min(JET_RL + JET_BASE * az, JET_RC + JET_TAN * az), s2 = 0.7225 * r * r, q2 = sp * sp, d2 = dot(p.xy, p.xy);
  if (d2 > 16.0 * (s2 + q2)) return 0.0;
  float low = p.z < 0.0 ? uJet.y : 1.0, v = JET_V * low, tl = uJet.z - az / v;   // (the time this gas was launched)
  float u1 = fract(tl / JET_P1) - 0.5, u2 = fract(tl / JET_P2) - 0.5;
  float l1 = min(JET_KL * r / (v * JET_P1), 0.0566), l2 = min(JET_KL * r / (v * JET_P2), 0.0849);
  float kn = JET_KG * (JET_K1 * smoothstep(20.0, 80.0, az) * exp(-0.5 * u1 * u1 / (l1 * l1)) + JET_K2 * smoothstep(3.0, 25.0, az) * exp(-0.5 * u2 * u2 / (l2 * l2)));
  float wh = s2 + q2, ws = s2 / JET_FS + q2, wk = s2 / JET_FK + q2;
  float e = JET_SH * s2 / wh * exp(-0.5 * d2 / wh) + JET_SS * s2 / (JET_FS * ws) * exp(-0.5 * d2 / ws) + kn * s2 / (JET_FK * wk) * exp(-0.5 * d2 / wk);
  return e / (low * (r * r + JET_SOFT * JET_SOFT)) * smoothstep(JET_Z0, 3.0 * JET_Z0, az) * (1.0 - smoothstep(0.85 * JET_ZMAX, JET_ZMAX, az));
}
// the stretch t of the ray within the cone |xy(t)| <= P + Q t (t from the point nearest the axis)
vec2 jetClip(vec2 t, float a, float b, float c, float P, float Q) {
  float qa = a - Q * Q, qb = b - P * Q, qc = c - P * P;
  if (abs(qa) < 1e-9) {
    if (abs(qb) < 1e-12) return qc <= 0.0 ? t : vec2(1.0, 0.0);
    float tx = -0.5 * qc / qb;
    return qb > 0.0 ? vec2(t.x, min(t.y, tx)) : vec2(max(t.x, tx), t.y);
  }
  float D = qb * qb - qa * qc;
  if (D <= 0.0) return qa > 0.0 ? vec2(1.0, 0.0) : t;
  float sD = sqrt(D), q = -(qb + (qb >= 0.0 ? sD : -sD)), r1 = q / qa, r2 = qc / q, lo = min(r1, r2), hi = max(r1, r2);
  if (qa > 0.0) return vec2(max(t.x, lo), min(t.y, hi));
  return min(t.y, lo) > t.x ? vec2(t.x, min(t.y, lo)) : vec2(max(t.x, hi), t.y);
}
// a lobe (side +1 or -1): its light (x, times the jet's colour) and where along the ray it is laid in (y; 1e9: none)
vec2 jetLobe(vec3 ro, vec3 rd, float side, float jitter) {
  if (abs(rd.z) < 1e-6) return vec2(0.0, 1e9);
  float ta = (side * JET_Z0 - ro.z) / rd.z, tb = (side * JET_ZMAX - ro.z) / rd.z, t0 = max(min(ta, tb), 0.0), t1 = max(ta, tb);
  if (t1 <= t0) return vec2(0.0, 1e9);
  float a = dot(rd.xy, rd.xy), tc = a > 1e-8 ? clamp(-dot(ro.xy, rd.xy) / a, t0, t1) : t0;
  vec3 pc = ro + rd * tc;
  float b = dot(pc.xy, rd.xy), c0 = dot(pc.xy, pc.xy), A = side * pc.z, B = side * rd.z, px = uPx;
  vec2 tt = jetClip(vec2(t0 - tc, t1 - tc), a, b, c0, JET_W * (JET_RL + JET_BASE * A) + 3.5 * px * tc, JET_W * JET_BASE * B + 3.5 * px);
  tt = jetClip(tt, a, b, c0, JET_W * (JET_RC + JET_TAN * A) + 3.5 * px * tc, JET_W * JET_TAN * B + 3.5 * px);
  if (tt.y <= tt.x) return vec2(0.0, 1e9);
  float L = tt.y - tt.x, c = tc + clamp(0.0, tt.x, tt.y), ds = L / 16.0, e = 0.0;
  // (the samples at t = tt.x + L (g^w - 1) / (g - 1), w from 0 to 1, g the ratio of the heights above -JET_ZS at the ends;
  // weights dt/dw = L ln g g^w / (g - 1); faded within half the eye's distance from the point looked at)
  float lam = log((JET_ZS + A + B * tt.y) / (JET_ZS + A + B * tt.x)), gs = exp(lam / 16.0), gw = exp(lam * jitter / 16.0);
  bool even = abs(lam) < 1e-3;
  float g1 = even ? 1.0 : exp(lam) - 1.0;
  for (int i = 0; i < 16; i++) {
    float ti = tc + tt.x + L * (even ? (float(i) + jitter) / 16.0 : (gw - 1.0) / g1);
    e += jetEm(ro + rd * ti, px * ti) * (even ? 1.0 : lam * gw / g1) * smoothstep(0.15, 0.5, ti / uFocus);
    gw *= gs;
  }
  return vec2(G_JET * uJet.x * e * ds, c);
}

// The planet, as the old engine draws it in the model look (disk3d.js L3755-3875, cpdVolume, round 19d-22i): its own disk as a
// volume from the script's cpdPhys (Sigma ∝ r^-3/4 to the truncation at R_out, its edge e^-(r/R_out)^8; H/r and T through the three
// radii; vertical optical depth CPD_TE at R_out; light per optical depth (T / T_2)^CPD_PT, gathered toward the midplane, CPD_HZ),
// integrated where the ray passes within CPD_RB R_out of the planet, CPD_NS samples on each side of its closest approach spaced as
// the distance from the planet; and the planet, a point behind its disk's gas on its own line of sight, the picture's highlight.
const vec3 MAT_PLANET = vec3(1.0, 0.639, 0.0476);   // (#ffd040, the old MAT's planet)
const float CPD_TE = 0.6, CPD_RB = 1.3, CPD_RIN = 0.0009, CPD_PT = 1.5, CPD_HZ = 4.0, CPD_GV = 4.0, CPD_W = 0.15, CPD_PA = 10.0, CPD_PR = 10.0;
const int CPD_NS = 14, CPD_NP = 12;
const float PG_R = 26.0, PG_A = 2.2, PG_H = 0.16;   // the planets' points from afar: reach (CSS px), core, halo
vec3 gPlPt = vec3(0.0);
float asinhS(float x) { float a = abs(x); return sign(x) * log(a + sqrt(a * a + 1.0)); }
vec4 cpdVolume(vec3 q, vec3 rd, float jj) {
  float R = uCpd[1].x, t0 = -dot(q, rd), Rb = CPD_RB * R;
  vec3 B = q + rd * t0;
  float b2 = dot(B, B);
  // the planet on the screen: this pixel's distance from it (CSS px) and a march pixel's footprint at its depth (au)
  vec3 pv = vec3(dot(-q, uBasis[0]), dot(-q, uBasis[1]), dot(-q, uBasis[2]));
  float fp = max(pv.z, 1e-6) * 2.0 * uTan.y / uRes.y, dp = 1e9;
  if (pv.z > 0.0) dp = length(gl_FragCoord.xy - (vec2(pv.x / (pv.z * uTan.x), pv.y / (pv.z * uTan.y)) * 0.5 + 0.5) * uRes) / uPxCss;
  bool inD = b2 < Rb * Rb, inP = dp < CPD_PR;
  gPlPt = vec3(0.0);
  if (!inD && !inP) return vec4(0.0);
  float rin = min(CPD_RIN, 0.1 * R), eps = max(rin, 0.75 * fp), c = sqrt(b2 + eps * eps), sm = inD ? sqrt(Rb * Rb - b2) : 0.0;
  float ua = asinhS(max(-sm, -t0) / c), ub = asinhS(sm / c);
  const float LR2 = -0.798508, DA = 1.098612, DB = 0.606136;
  float hA = (uCpd[0].y - uCpd[0].x) / DA, hB = (uCpd[0].z - uCpd[0].y) / DB;
  float sA = log(uCpd[1].y / uCpd[1].z) / DA, sB = log(uCpd[1].z / uCpd[1].w) / DB, lTm = log(3000.0 / uCpd[1].z);
  float lc = log(c / R), iR2 = 1.0 / (R * R), kf2 = 0.25 * fp * fp, hz = 0.5 * CPD_HZ * uCpd[2].y;
  vec3 col = vec3(0.0);
  float tr = 1.0, tau = 0.0;
  for (int h = 0; h < 2; h++) {
    float u0 = h == 0 ? ua : max(ua, 0.0), u1 = h == 0 ? min(ub, 0.0) : ub;
    if (h == 1 && inP) {
      float st2 = q.z * q.z / dot(q, q), lx0 = log(rin / R), dl = max(log(CPD_RB) - lx0, 0.0) / float(CPD_NP), tp = 0.0;
      for (int k = 0; k < CPD_NP; k++) {
        float lx = lx0 + (float(k) + 0.5) * dl, dd = lx - LR2, hp = clamp(uCpd[0].y + dd * (dd < 0.0 ? hA : hB), 0.1, 0.8);
        tp += exp(-0.75 * lx - exp(8.0 * lx) - 0.5 * st2 / (hp * hp)) / hp;
      }
      float e = max(dp - 0.0007 / (fp * uPxCss), 0.0);
#ifdef SEE
      // (the planet behind its own disk's gas, which goes with the gas's share seen: the old L3855, its round 22i)
      gPlPt = mix(1.0, exp(-CPD_TE / 2.5066 * tp * dl), uSee.x) * mix(MAT_PLANET, vec3(1.0), 0.5) * (CPD_PA * exp(-e * e / 0.8) + 0.1 * exp(-dp / 2.5)) * uCpd[0].w;
#else
      gPlPt = exp(-CPD_TE / 2.5066 * tp * dl) * mix(MAT_PLANET, vec3(1.0), 0.5) * (CPD_PA * exp(-e * e / 0.8) + 0.1 * exp(-dp / 2.5)) * uCpd[0].w;
#endif
    }
    if (u1 <= u0) continue;
    float du = (u1 - u0) / float(CPD_NS), E = exp(u0 + jj * du), kE = exp(du);
    for (int i = 0; i < CPD_NS; i++) {
      float ch = 0.5 * (E + 1.0 / E), rr = c * ch, z = B.z + rd.z * 0.5 * c * (E - 1.0 / E);
      E *= kE;
      float lr = lc + log(ch), d = lr - LR2;
      float hr = clamp(uCpd[0].y + d * (d < 0.0 ? hA : hB), 0.1, 0.8);
      float H2 = hr * hr * rr * rr + kf2, w2 = z * z / H2, x2 = rr * rr * iR2, x8 = x2 * x2;
      x8 *= x8;
      float ar = -0.75 * lr - x8 - 0.5 * w2;
      if (ar < -14.0) continue;
      float dt = CPD_TE / 2.5066 * du * rr * inversesqrt(H2) * exp(ar), lT = min(-d * (d < 0.0 ? sA : sB), lTm), a = exp(-dt);
      col += tr * (1.0 - a) * exp(CPD_PT * lT - hz * w2) * mix(MAT_PLANET, vec3(1.0), clamp(CPD_W * lT, 0.0, 0.35));
      tr *= a; tau += dt;
    }
  }
  return vec4(col * (CPD_GV * uCpd[0].w), tau);
}

// The planet in an observed look, as the old engine draws it there (its planetLight, L3876-3902, and cloud, L3718-3722): its own disk
// as three nested Gaussian clouds (widths 0.1, 0.3 and 0.55 of R_out, each as thick as the disk's H/r at its half-light radius),
// whose columns along the ray are taken in closed form; their optical depths CPD_TAU (in the millimetre times the disk's own there,
// uCpd[2].x), their light at the clouds' temperatures by the law the disk's own light follows in the look (cpdSrc: in the millimetre
// the pebbles', G_MM T / 100 in MM_COL; in the mid-infrared the surface's, G_MIR mirPlanck mirColor; in visible light the near
// infrared's, 2.2 microns, G_OPT nirPlanck in the colour of T; in these two times the old observed looks' display factor CPD_DISP,
// uCpd[2].z), through their own depth; the planet a point in the colour of 1300 K, dimmed by a quarter of that depth (the old gPlPt).
// Set gPlPt as cpdVolume does.
const vec3 CPD_TAU = vec3(2.84, 1.93, 1.23);
const vec3 MM_COL = vec3(1.0, 0.42, 0.12);
const float G_MM = 0.3, G_MIR = 2.5, G_OPT = 1.0;
// B_nu at 10 microns relative to 300 K, and at 2.2 microns relative to 1500 K, softly capped; the mid-infrared's colour (the old
// mirPlanck, mirColor, nirPlanck)
float mirPlanck(float T) { float b = (exp(1439.0 / 300.0) - 1.0) / (exp(1439.0 / max(T, 20.0)) - 1.0); return b / (1.0 + b / 6.0); }
vec3 mirColor(float T) { return mix(vec3(0.85, 0.16, 0.06), vec3(1.0, 0.86, 0.55), smoothstep(150.0, 700.0, T)); }
float nirPlanck(float T) { float b = (exp(6540.0 / 1500.0) - 1.0) / (exp(6540.0 / max(T, 150.0)) - 1.0); return b / (1.0 + b / 6.0); }
// the old temperature palette (its tcolor, L2577): the planet's point and the planets' points from afar in the observed looks
vec3 tcolor(float T) {
  float l = log(T);
  vec3 c = vec3(0.023, 0.148, 0.893);
  c = mix(c, vec3(0.071, 0.325, 1.000), smoothstep(3.69, 4.50, l));
  c = mix(c, vec3(0.560, 0.800, 1.000), smoothstep(4.50, 4.98, l));
  c = mix(c, vec3(0.920, 0.900, 0.860), smoothstep(4.98, 5.16, l));
  c = mix(c, vec3(1.000, 0.325, 0.047), smoothstep(5.16, 5.86, l));
  c = mix(c, vec3(1.000, 0.560, 0.120), smoothstep(5.86, 6.68, l));
  c = mix(c, vec3(1.000, 0.860, 0.240), smoothstep(6.68, 7.38, l));
  return c;
}
// the column along the ray through exp(-(x^2 + y^2) / 2 s^2 - z^2 / 2 zeta^2) about the planet (q = ro - planet), in units of its
// vertical column through the centre
float cloud(vec3 q, vec3 rd, float s, float zeta) {
  vec3 k = vec3(1.0, 1.0, s / zeta), qs = q * k, ds = rd * k;
  float dd = dot(ds, ds), qd = dot(qs, ds), b2 = max(dot(qs, qs) - qd * qd / dd, 0.0);
  return s / (zeta * sqrt(dd)) * exp(-0.5 * b2 / (s * s));
}
vec3 cpdSrc(float T) {
  if (uLook == 2) return G_MIR * mirPlanck(T) * mirColor(T);
  if (uLook == 3) return G_MM * (T / 100.0) * MM_COL;
  return G_OPT * nirPlanck(T) * tcolor(T);
}
vec4 cpdClouds(vec3 q, vec3 rd) {
  float R = uCpd[1].x, k = uLook == 3 ? uCpd[2].x : 1.0;
  float t1 = k * CPD_TAU.x * cloud(q, rd, 0.1 * R, uCpd[0].x * 0.1 * R), t2 = k * CPD_TAU.y * cloud(q, rd, 0.3 * R, uCpd[0].y * 0.3 * R);
  float t3 = k * CPD_TAU.z * cloud(q, rd, 0.55 * R, uCpd[0].z * 0.55 * R), tt = t1 + t2 + t3;
  vec3 em = (t1 * cpdSrc(uCpd[1].y) + t2 * cpdSrc(uCpd[1].z) + t3 * cpdSrc(uCpd[1].w)) * (uLook == 3 ? 1.0 : uCpd[2].z) * (tt > 1e-3 ? (1.0 - exp(-tt)) / tt : 1.0 - 0.5 * tt);
  vec3 pv = vec3(dot(-q, uBasis[0]), dot(-q, uBasis[1]), dot(-q, uBasis[2]));
  gPlPt = vec3(0.0);
  if (pv.z > 0.0) {
    // (this pixel's distance from the planet on the screen and the planet's radius, 1.5 Jupiter radii, both in CSS pixels)
    float fp = pv.z * 2.0 * uTan.y / uRes.y, d = length(gl_FragCoord.xy - (vec2(pv.x / (pv.z * uTan.x), pv.y / (pv.z * uTan.y)) * 0.5 + 0.5) * uRes) / uPxCss;
    float e = max(d - 0.0007 / (fp * uPxCss), 0.0);
#ifdef SEE
    gPlPt = tcolor(1300.0) * (4.0 * exp(-e * e / 0.8) + 0.1 * exp(-d / 2.5)) * mix(1.0, exp(-0.25 * tt), uSee.x) * uCpd[0].w;   // (the old L3900)
#else
    gPlPt = tcolor(1300.0) * (4.0 * exp(-e * e / 0.8) + 0.1 * exp(-d / 2.5)) * exp(-0.25 * tt) * uCpd[0].w;
#endif
  }
  return vec4(em, tt);
}

// ---- The star's magnetosphere, close up: the old engine's (disk3d.js L4404-4525, MAG in its script; its debugging knobs dbg() at
// their defaults), in the model look. The accretion curtains (magColumn), the star's surface with the hot spots where they land
// (magSurface), the dust-free gas disk inside the dust's edge (magGasDisk), each in the old engine's units: the surface defined in
// display values and undone through the stretch (unstretch), all kept out of the exposure (oKept). ----
const float PI = 3.14159265, TAU = 6.2831853;
const float MAG_RS = ${G(M.MAG.RS)}, MAG_RT = ${G(M.MAG.RT)}, MAG_DL = ${G(M.MAG.DL)}, MAG_R = ${G(+(M.MAG.RT * (1 + M.MAG.DL) * 1.03).toFixed(6))};
const float GM_V = 0.274156;            // G M in au^3 s^-2 on the model's clock (an orbit at 1 au takes 12 s)
const int MAG_N = 64;                   // samples through the magnetosphere's sphere, spaced as the distance from the star
const vec2 MAG_CELLS = vec2(10.0, 2.0); // the columns' fluctuations: cells around the axis and across the bundle of lines
const float MAG_PULSE = 0.005, MAG_FL = 2.2;   // their time (s of the model's clock; the fall takes 0.024 s) and contrast
const vec3 MAT_CURT = ${V3(linHex('#ff6a9a'))};   // the curtains (the old MAT's 'curt', #ff6a9a)
const vec3 MAT_MAG = ${V3(linHex('#9070ff'))};    // the closed magnetosphere (its 'mag', #9070ff)
const vec3 MAT_DISK = vec3(0.6);                 // the gas disk (its 'disk', white at 0.6)
const vec3 MAG_COL = vec3(1.0, 0.145, 0.3297);   // in visible light the curtains (the old MAG_COL) and the closed region's edge (CAV_COL)
const vec3 CAV_COL = vec3(0.55, 0.45, 1.0);
const vec3 HOT_COL = vec3(0.76, 0.66, 1.0);      // the shocks where the curtains land
const vec3 STARCOL = vec3(1.0, 0.87, 0.72);
const vec3 LUMW = vec3(0.2126, 0.7152, 0.0722);
const float R_IN = ${G(M.MODEL.R_IN)};           // the dust's sublimation radius
${M.NOISE_GLSL}
float magAz(float dph) { float c = 0.5 + 0.5 * cos(dph); return c * c * c; }
// the light that the display's stretch (asinh(L / 0.012) / 7.2 of the luminance, its hue kept) shows as the linear colour c
vec3 unstretch(vec3 c) { float Ld = clamp(dot(c, LUMW), 1e-5, 2.0); return c * (0.012 * sinh(7.2 * pow(Ld, 0.4545)) / Ld); }
vec2 boundsSphere(vec3 ro, vec3 rd, float R) {
  float b = dot(ro, rd), c = dot(ro, ro) - R * R, d = b * b - c;
  if (d < 0.0) return vec2(1.0, 0.0);
  float s = sqrt(d);
  return vec2(max(-b - s, 0.0), -b + s);
}
// the gaps' factor on Sigma (the old gapT, gapFactor: two fetches of its table)
const float GT_LN0 = ${(+Math.log(0.02).toFixed(6)).toString()}, GT_DLN = ${(+(Math.log(2000) / 2047).toFixed(8)).toString()};
float gapFactor(float R) {
  if (R <= uGapR.x || R >= uGapR.y) return 1.0;
  float f = (log(R) - GT_LN0) / GT_DLN;
  if (f <= 0.0 || f >= 2047.0) return 1.0;
  int j = int(f);
  return exp(mix(texelFetch(uGapT, ivec2(j, 0), 0).r, texelFetch(uGapT, ivec2(j + 1, 0), 0).r, f - float(j)));
}
// The accretion curtains' light at p, per unit length (the funnel flow of Hartmann, Hewett & Calvet 1994): the gas leaving the ring at
// the disk's inner edge along the closed lines L = MAG_RT to MAG_RT (1 + MAG_DL) and falling freely onto the star, toward the north
// magnetic pole on the side the dipole tilts to and the south one on the other side; thin across the lines, broad in azimuth (magAz),
// lifting off the disk within about 15 degrees of the magnetic equator. Inside them the closed magnetosphere (the cavity), its edge
// faintly. The density along a flux tube rho ∝ B / v (B ∝ r^-3 (1 + 3 cos^2 theta)^1/2, v the free fall from L, floored at 0.1 of its
// value at the star); the light ∝ rho^1.5 (e sqrt(e)); the fluctuations carried at the free-fall speed (the noise taken at the moment
// the gas left the edge, uMagT - t_ff)
vec3 magColumn(vec3 p) {
  float r = length(p);
  if (r < MAG_RS || r > MAG_R) return vec3(0.0);
  float cz = dot(p, uMagAxis) / r, s2 = max(1.0 - cz * cz, 1e-5), L = r / s2, u = (L / MAG_RT - 1.0) / MAG_DL;
  if (u >= 1.0) return vec3(0.0);
  if (u <= 0.0) {
    float q = MAG_RS / r, edge = u < -0.8 ? 0.0 : 4.0 * exp(u * MAG_DL / 0.06) * smoothstep(0.0, 0.15, abs(cz));
    return (uLook == 0 ? MAT_MAG : CAV_COL) * ((edge + 60.0 * pow(q, 4.0) * (0.5 + 0.5 * cz * cz)) * smoothstep(MAG_RS, 1.5 * MAG_RS, r));   // (the closed region's edge)
  }
  float phm = atan(dot(p, cross(uMagAxis, uMagE1)), dot(p, uMagE1)), dph = cz > 0.0 ? phm : PI - abs(phm);   // (from the curtain's middle)
  float w = magAz(dph) * sin(PI * u) * smoothstep(0.08, 0.3, abs(cz));   // (lifting off the disk near the magnetic equator)
  if (w < 1e-3) return vec3(0.0);
  float x = min(s2, 0.9999), vt = sqrt(2.0 * GM_V / L), v = vt * sqrt(1.0 / x - 1.0), vs = vt * sqrt(L / MAG_RS - 1.0);   // (x = r / L)
  float rho = sqrt(1.0 + 3.0 * cz * cz) / (x * x * x) * vs / max(v, 0.1 * vs);
  float tff = sqrt(L * L * L / (2.0 * GM_V)) * (sqrt(x * (1.0 - x)) + acos(sqrt(x)));
  float n = vnoise3(vec3(phm / TAU * MAG_CELLS.x, u * MAG_CELLS.y, (uMagT - tff) / MAG_PULSE), MAG_CELLS.x);
  float fl2 = 1.4, n2 = vnoise3(vec3(phm / TAU * 48.0, u * 3.0, (uMagT - tff) / (2.5 * MAG_PULSE)), 48.0), e = w * rho / 500.0;
  return (uLook == 0 ? MAT_CURT : MAG_COL) * (7500.0 * e * sqrt(e) * exp(MAG_FL * n + fl2 * n2 - 0.0171 * (MAG_FL * MAG_FL + fl2 * fl2)));
}
// the star's surface at the unit normal nrm: the photosphere (limb darkened, the poles cooler) and the hot spots where the curtains
// land, arcs at the colatitudes where the lines L meet the surface (sin^2 theta = MAG_RS / L), as wide in azimuth as the curtains
vec3 magSurface(vec3 nrm, vec3 rd) {
  float mu = max(dot(nrm, -rd), 0.0), cz = dot(nrm, uMagAxis), s2 = max(1.0 - cz * cz, 1e-5), u = (MAG_RS / s2 / MAG_RT - 1.0) / MAG_DL;
  float phm = atan(dot(nrm, cross(uMagAxis, uMagE1)), dot(nrm, uMagE1)), dph = cz > 0.0 ? phm : PI - abs(phm);
  float spot = smoothstep(0.05, 0.4, magAz(dph)) * smoothstep(-0.25, 0.15, u) * (1.0 - smoothstep(0.85, 1.25, u));
  vec3 ns = vec3(dot(nrm, uMagE1), dot(nrm, cross(uMagAxis, uMagE1)), cz);
  float nz = vnoise3(ns * 1.7 + 16.5, 64.0);
  float cool = smoothstep(0.55, 1.0, abs(cz) + 0.2 * nz);
  vec3 phot = STARCOL * (0.95 * (1.0 - 1.2 * vec3(0.60, 0.68, 0.76) * (1.0 - mu))) * mix(vec3(1.0), vec3(0.50, 0.40, 0.33), cool * 0.5);
  vec3 hot = HOT_COL * (3.0 * (0.7 + 0.3 * mu) * (0.5 + 0.5 * magAz(dph)));
  return unstretch(mix(phot, hot, spot));
}
// the dust-free gas disk between the magnetosphere's edge MAG_RT and the dust's sublimation radius R_IN, where the ray crosses the
// midplane (cosi: |rd.z|): hot gas glowing faintly (its emission per unit area over the cosine of the crossing, at most 20 times), its
// inner edge at the truncation brighter; lowered by the planets' gaps; textured by the disk map (the old also by its eddies, not here)
vec3 magGasDisk(vec2 pm, float cosi) {
  float R = length(pm);
  float a = smoothstep(MAG_RT * 0.97, MAG_RT * 1.05, R) * (1.0 - smoothstep(R_IN * 0.85, R_IN * 1.25, R)) * gapFactor(R);
  if (a <= 0.0) return vec3(0.0);
  float xw = (R - MAG_RT * 1.04) / (0.05 * MAG_RT), wall = 1.0 + 0.7 * exp(-xw * xw);
  float x = MAG_RT / max(R, MAG_RT), lnR = log(R), tex = diskMap(lnR, atan(pm.y, pm.x)).r;
  float S = 2.6 * x * x * x * wall * tex * (1.0 - exp(-0.5 * a / max(cosi, 0.05)));
  return (uLook == 0 ? MAT_DISK : tcolor(1500.0)) * S;   // (in visible light the colour of its 1500 K, as the old)
}
// The curtains' light along the ray through the magnetosphere's sphere, to the star's surface where the ray meets it (64 samples spaced
// as the distance from the star, uniform in asinh((t - tc) / b) about the closest approach tc at the impact parameter b; none in the
// part cut away, cs), and the surface (hit) or, for a ray passing near the star, its faint halo; times uMag. Gas: shown with the gas.
vec3 magLight(vec3 ro, vec3 rd, float jitter, vec2 cs, bool hit, vec3 Tc, float Tsurf) {
  vec2 bs = boundsSphere(ro, rd, MAG_RS), bm = boundsSphere(ro, rd, MAG_R);
  vec3 em = vec3(0.0);
  if (bm.y > bm.x) {
    float t0 = bm.x, t1 = hit ? bs.x : bm.y;
    if (t1 > t0) {
      float tc = -dot(ro, rd), bi = max(length(ro + rd * tc), 0.5 * MAG_RS);
      float s0 = asinhS((t0 - tc) / bi), dsn = (asinhS((t1 - tc) / bi) - s0) / float(MAG_N);
      for (int i = 0; i < MAG_N; i++) {
        float sn = s0 + (float(i) + jitter) * dsn, t = tc + bi * sinh(sn);
        if (t >= cs.x && t < cs.y) continue;
        em += magColumn(ro + rd * t) * (bi * cosh(sn) * dsn);
      }
    }
  }
  vec3 surf = hit ? magSurface(normalize(ro + rd * bs.x), rd) * Tsurf : vec3(0.0);
  if (!hit) {
    float tcs = -dot(ro, rd), q = MAG_RS * MAG_RS / max(dot(ro, ro) - tcs * tcs, MAG_RS * MAG_RS);
    if (tcs > 0.0 && q > 0.04 && uLook <= 1) surf = unstretch(STARCOL * (0.25 * q * q * smoothstep(0.04, 0.08, q))) * Tsurf;
  }
  // (the curtains and the star's halo glow in the model look and in scattered light only, as the old engine's: in the mid-infrared and
  // the millimetre the star's surface alone. In visible light the curtains are drawn whatever the gas's switch, which there has no
  // light of its own to show)
#ifdef SEE
  // (the curtains go with the gas's share seen: the old engine's em *= gasL() * uOpac.x)
  return uMag * (em * Tc * (uSee.x * (uLook == 0 ? uShow.x : uLook == 1 ? 1.0 : 0.0)) + surf);
#else
  return uMag * (em * Tc * (uLook == 0 ? uShow.x : uLook == 1 ? 1.0 : 0.0) + surf);
#endif
}


// ---- The gas line (uLook 4; looks/co.js): the old engine's march for it (its CO_BODY with rec, the full tier; coWindowK; coGrid) ----
// The gas is sampled at points: the line's table (uTA: the log of the line-centre opacity per au, the source, the disk's share of
// the gas and the envelope's) and the velocities' (uTV), read between their nodes (the opacity's log linearly: exact for the
// Gaussian in height to 1e-3). Steps of a quarter of the old's geometric step (0.4 H, or 0.18 of the height above the midplane,
// easing to 0.25 above 4 to 5 H; 0.004 au at least, 0.4 au or 0.05 r at most), from at most twice the step last accepted, halved
// (four times at most, not below 1/64 of the geometric step) where across the step the opacity changes by more than 4 % among its
// three samples, or the source, or where the velocity's midpoint is off the straight line between its ends by more than 2 % of the
// line width, wherever a velocity sought lies within the step's sweep widened by 8 widths, and not where the envelope's thin gas is
// most. Between two samples the opacity is their log mean, the source, the velocity and the width linear: the Gaussian averaged over
// the sweep (erf) where it is wider than two widths, otherwise the Gaussian of the same area and variance, the source linear in the
// optical depth. From 2048 steps a ray's steps are no longer halved, and from 4096 they lengthen, doubling every 1024 (the old's
// CO_IT). The pebbles at the midplane absorb as a sheet, as the old's in this look (their vertical optical depth at 1.3 mm, uTB,
// times the disk map's pebble factor, over |cos| of the ray's angle to the axis, at least 0.15). The disk map acts on the disk's
// gas alone: its gas factor on the disk's share of the opacity, and the planet's wake's push, 0.5 c_s (dm.r - 1) outward beyond
// 0.6 au, on its velocity (the old coGas's). Nothing is marched outside the ellipsoid the line fades out at (R / 40, z / 30 au).
//   The channel map (uCoMode 0): four velocities across a channel 0.25 km/s wide around uCoV, their mean intensity. The moments (1):
// CO_N = 4 CO_Q velocities spread evenly over the ray's window, the velocities of its gas with line opacity in front of the opaque
// pebbles (a first pass, every quarter of the geometric step: coWindowK) widened by 6.5 line widths and a little more, the grid
// moved by a share of a part each frame (uCoDith), so that the frames averaged take the velocities between (the old round 10a's);
// moment 0 the sum of the intensities times the parts' width (K km/s), and that times moment 1. Kept as (moment 0 / 100, moment 0
// times moment 1 / 5000): half floats hold the brightest, some 70000 K km/s next to the star.
uniform sampler2D uTV;                 // the line's velocity (v_R, v_phi, v_z, km/s, v_z away from the midplane) and width at the nodes
uniform int uCoMode;                   // 0: the channel map; 1: the moments
uniform float uCoV;                    // the channel's velocity (km/s, positive away from the eye)
uniform float uCoDith;                 // the moments' grid moved this frame by this share of a part (-0.5 to 0.5)
uniform vec4 uCoMarch;                 // the march's tier (the old MARCH): the step's share of the geometric step, the halvings at most,
                                       // the test's threshold (the old full tier: 0.25, 4, 0.04); the moments' window search's step
const int CO_Q = 6;
const float CO_SKIP = 6.0;             // a group of velocities more than this many widths outside a step's sweep is not updated
const vec3 CO_IT = vec3(2048.0, 4096.0, 1024.0);
const float CO_H0 = ${G(M.MODEL.H0)}, CO_CS1 = ${G(+(29.78 * M.MODEL.H0).toPrecision(7))};   // H = H0 R^1.25; c_s = h v_K (km/s at 1 au)
float gCoEnv = 0.0;                    // the envelope's share of the line's gas at the last sample (see the steps' halving)
// erf, to 1.5e-7 (Abramowitz & Stegun 7.1.26)
vec4 erfA(vec4 x) {
  vec4 a = abs(x), t = 1.0 / (1.0 + 0.3275911 * a);
  return sign(x) * (1.0 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * exp(-a * a));
}
// the gas at p for the line along rd: (the line-centre opacity per au, the source, K, the velocity along rd, km/s, positive away from
// the eye, the line's width, km/s)
vec4 coGas(vec3 p, vec3 rd) {
  float r = max(length(p), 1e-6), lnr = log(r);
  vec2 uv = gridUV(lnr, gridV(gridH(lnr), asin(min(abs(p.z) / r, 1.0))));
#ifdef ASYM
  // (the one-sided wind: the tables' half of the point's side, as the old coGas took its point's height with its sign, L4202-4275)
  uv.y = 0.5 * uv.y + (p.z < 0.0 ? 0.5 : 0.0);
#endif
  vec4 L = texture(uTA, uv), V = texture(uTV, uv);
  gCoEnv = L.w;
  float R = max(length(p.xy), 1e-6), dmr = 1.0, k = 0.0, fD = L.z;
  if (L.x > -40.0) {
    dmr = diskMap(log(max(R, 1e-3)), atan(p.y, p.x)).r;
    float s = 1.0 + L.z * (dmr - 1.0);
    k = exp(L.x) * s; fD = L.z * dmr / max(s, 1e-9);
  }
  vec2 eR = p.xy / R;
  float wake = R > 0.6 ? fD * 0.5 * CO_CS1 * pow(R, -0.25) * (dmr - 1.0) : 0.0;
  float u = (V.x + wake) * dot(eR, rd.xy) + V.y * (eR.x * rd.y - eR.y * rd.x) + (p.z < 0.0 ? -V.z : V.z) * rd.z;
  return vec4(k, L.y, u, max(V.w, 0.03));
}
// the old's geometric step at p
float coGeo(vec3 p) {
  float R = max(length(p.xy), 0.05), Hs = CO_H0 * pow(R, 1.25), az = abs(p.z);
  return clamp(max(0.4 * Hs, mix(0.18, 0.25, smoothstep(4.0 * Hs, 5.0 * Hs, az)) * az), 0.004, max(0.4, 0.05 * length(p)));
}
// what the pebble sheet lets through where the ray crosses the midplane at p
float coSheet(vec3 p, vec3 rd) {
  float R = max(length(p.xy), 1e-6), lnR = log(R);
  float tau = texture(uTB, vec2(gridUV(lnR, 0.0).x, 0.5)).x * diskMap(log(max(R, 1e-3)), atan(p.y, p.x)).b;
#ifdef SEE
  // (the pebbles' share seen, a transparency: the old L3336, tr *= seeB(uOpac.y, K_MM sd / max(mu, 0.15)))
  return uSee.y * exp(-tau / max(abs(rd.z), 0.15)) + (1.0 - uSee.y);
#else
  return exp(-tau / max(abs(rd.z), 0.15));
#endif
}
// the ray's span within the ellipsoid of the line (0.98 of R / 40, z / 30 au), from t to t1
vec2 coSpan(vec3 ro, vec3 rd, float t, float t1) {
  vec3 o = ro * vec3(1.0, 1.0, 4.0 / 3.0), d = rd * vec3(1.0, 1.0, 4.0 / 3.0);
  float a = dot(d, d), b = dot(o, d), c = dot(o, o) - 39.2 * 39.2, disc = b * b - a * c;
  if (disc <= 0.0) return vec2(1.0, 0.0);
  float sq = sqrt(disc);
  return vec2(max(t, (-b - sq) / a), min(t1, (-b + sq) / a));
}
// the moments' window along the ray (the old coWindowK, coWindowOf): the velocities of its gas with line opacity (over three
// geometric steps, more than 1e-3), searched every quarter of the geometric step, in front of the pebble sheet once it hides
// what lies behind; widened by 6.5 widths and a little for what the search may miss
vec2 coWindow(vec3 ro, vec3 rd, float t, float t1, float tMid) {
  float lo = 1e9, hi = -1e9, w = 0.0;
  bool sheetDone = !(tMid > t && tMid < t1);
  for (int i = 0; i < 32768; i++) {
    if (t >= t1) break;
    float geo = coGeo(ro + rd * t), ds = min(uCoMarch.w * geo, t1 - t);
    vec4 g = coGas(ro + rd * (t + 0.5 * ds), rd);
    if (g.x * 3.0 * geo > 1e-3) { lo = min(lo, g.z); hi = max(hi, g.z); w = max(w, g.w); }
    if (!sheetDone && t + ds >= tMid) { sheetDone = true; if (coSheet(ro + rd * tMid, rd) < 0.01) break; }
    t += ds;
  }
  if (lo > hi) return vec2(0.0, -1.0);
  float m = 6.5 * w + 0.1 + 0.03 * max(abs(lo), abs(hi));
  return vec2(lo - m, hi + m);
}
// the line along the ray from t to t1: (the channel's intensity, K; or moment 0 / 100 and moment 0 times moment 1 / 5000)
vec2 coRay(vec3 ro, vec3 rd, float t, float t1, float tMid, float jit) {
  vec2 sp = coSpan(ro, rd, t, t1);
  if (sp.y <= sp.x) return vec2(0.0);
  t = sp.x; t1 = sp.y;
  bool chan = uCoMode == 0, sheetDone = !(tMid > t && tMid < t1);
  vec2 wv = chan ? vec2(0.0) : coWindow(ro, rd, t, t1, tMid);
  if (!chan && wv.y <= wv.x) return vec2(0.0);
  int nq = chan ? 1 : CO_Q;
  float part = (wv.y - wv.x) / float(4 * CO_Q);
  vec4 I[CO_Q], Tr[CO_Q], VV[CO_Q];
  for (int q = 0; q < CO_Q; q++) {
    I[q] = vec4(0.0); Tr[q] = vec4(1.0);
    VV[q] = chan ? uCoV + vec4(-0.09375, -0.03125, 0.03125, 0.09375) : wv.x + part * (4.0 * float(q) + vec4(0.5, 1.5, 2.5, 3.5) + uCoDith);
  }
  // the sample before: where, its opacity, source, velocity and width; the step last accepted
  vec4 g0 = coGas(ro + rd * t, rd);
  float tP = t, kP = g0.x, sP = g0.y, uP = g0.z, wP = g0.w, dsP = 1e9;
  for (int i = 0; i < 16384; i++) {
    if (t >= t1) break;
    vec4 m4 = Tr[0];
    for (int q = 1; q < CO_Q; q++) if (q < nq) m4 = max(m4, Tr[q]);
    if (max(max(m4.x, m4.y), max(m4.z, m4.w)) < 3e-4) break;   // (every velocity hidden)
    float geo = coGeo(ro + rd * t), ds = min(geo * uCoMarch.x, 2.0 * dsP);
    if (float(i) > CO_IT.y) ds *= exp2((float(i) - CO_IT.y) / CO_IT.z);
    if (i == 0) ds *= 0.25 + jit;
    float tm = min(t + ds, t1);
    vec4 g = coGas(ro + rd * tm, rd);
    for (int h = 0; h < 4; h++) {
      if (float(h) >= uCoMarch.y || float(i) >= CO_IT.x || tm - t <= geo * 0.0156251) break;
      vec4 gm = coGas(ro + rd * (0.5 * (t + tm)), rd);
      if (gCoEnv > 0.5) break;
      float kMax = max(kP, max(g.x, gm.x)), kMin = min(kP, min(g.x, gm.x));
      float mg = 8.0 * max(wP, max(g.w, gm.w)), lo = min(uP, min(g.z, gm.z)) - mg, hi = max(uP, max(g.z, gm.z)) + mg;
      bool rel = false;
      for (int q = 0; q < CO_Q; q++) if (q < nq) rel = rel || (VV[q].w >= lo && VV[q].x <= hi);
      float change = 0.0;
      if (kMax > 0.0 && rel) change = max(max((kMax - kMin) / kMax, abs(g.y - sP) / max(max(g.y, sP), 1e-6)),
                                          2.0 * abs(gm.z - 0.5 * (g.z + uP)) / min(wP, min(g.w, gm.w)));
      if (change <= uCoMarch.z) break;
      tm = 0.5 * (t + tm); g = gm;
    }
    dsP = tm - t;
    // the segment from the sample before to this one, in two parts where the pebble sheet lies between them
    float tc = tm;
    bool split = !sheetDone && tm >= tMid;
    if (split) { tc = max(tMid, tP); sheetDone = true; }
    float f = (tc - tP) / max(tm - tP, 1e-9);
    float kC = mix(kP, g.x, f), sC = mix(sP, g.y, f), uC = mix(uP, g.z, f), wC = mix(wP, g.w, f);
    for (int hh = 0; hh < 2; hh++) {
      float L = tc - tP, kA = kP, kB = kC, sA = sP, sB = sC, uA = uP, uB = uC, w = 0.5 * (wP + wC);
      if (hh == 1) {
        if (!split) break;
        float tr0 = coSheet(ro + rd * tMid, rd);
        for (int q = 0; q < CO_Q; q++) Tr[q] *= tr0;
        L = tm - tc; kA = kC; kB = g.x; sA = sC; sB = g.y; uA = uC; uB = g.z; w = 0.5 * (wC + g.w);
      }
      // (the log mean of the opacities: a small one at an end still counts)
      float kM = max(kA, kB);
      if (kM <= 0.0 || L <= 0.0) continue;
      float rr = max(min(kA, kB), 1e-4 * kM) / kM, d0 = L * kM * (rr > 0.999 ? 1.0 : (rr - 1.0) / log(rr));
      float du = uB - uA, uM = 0.5 * (uA + uB), dS = sB - sA;
      bool wide = abs(du) > 2.0 * w;
      float g2 = w * w + du * du / 12.0, gk = w * inversesqrt(g2), ek = 0.70710678 / w, ak = 1.2533141 * w / (wide ? du : 1.0);
      float sLo = min(uA, uB) - CO_SKIP * w, sHi = max(uA, uB) + CO_SKIP * w;
      for (int q = 0; q < CO_Q; q++) {
        if (q >= nq) break;
        vec4 vv = VV[q], x = vv - uM;
        if (vv.w < sLo || vv.x > sHi || !any(greaterThan(Tr[q], vec4(1e-4)))) continue;
        vec4 dt = d0 * (wide ? ak * (erfA((vv - uA) * ek) - erfA((vv - uB) * ek)) : gk * exp(-0.5 * x * x / g2));
        vec4 e = exp(-dt), a = mix(1.0 - e, dt * (1.0 - 0.5 * dt), step(dt, vec4(1e-3)));
        // (the source linear in the optical depth across the part: the far end's share)
        vec4 fl = mix(a / max(dt, vec4(1e-9)) - e, dt * (0.5 - dt / 3.0), step(dt, vec4(1e-3)));
        I[q] += Tr[q] * (sA * a + dS * fl);
        Tr[q] *= e;
      }
    }
    tP = tm; kP = g.x; sP = g.y; uP = g.z; wP = g.w;
    t = tm;
  }
  if (chan) return vec2(dot(I[0], vec4(0.25)), 0.0);
  float s0 = 0.0, s1 = 0.0;
  for (int q = 0; q < CO_Q; q++) { s0 += dot(I[q], vec4(1.0)); s1 += dot(I[q], VV[q]); }
  return vec2(s0 * part / 100.0, s1 * part / 5000.0);
}

void main() {
  vec2 ndc = vUv * 2.0 - 1.0 + uJit;
  vec3 rd = normalize(uBasis * vec3(ndc * uTan, 1.0));
  vec3 ro = uCam;
  vec3 L = vec3(0.0);
  vec3 K = vec3(0.0);                  // the light kept out of the exposure (oKept)
  vec3 Ts = vec3(1.0);                 // transmission at the soft (body) opacity, by colour
  float Tt = 1.0;                      // ... and at the true (skin, background) opacity
  // What the gas in front of the part cut away lets through, at both opacities as a lobe of the jet is dimmed: the cut's face, which
  // the display pass paints where the ray leaves that part, is seen through it (oKept's a). 1 where the ray starts in the part cut
  // away, as from the eye the cut was opened for, or does not pass through it: only an eye turned round into the part kept, which
  // looks into a quarter's opening across the gas on its own side, has gas in front of a face.
  float Tcut = 1.0;
#ifdef SEE
  // (the transmissions apart: the gas's own and the pebbles' own, at the soft opacity by colour and at the true one, and the rest's,
  // the wind's, the envelope's and the planet's disk's; with a part seen through, Ts and Tt are their blends, made again at each step)
  vec3 Gs = vec3(1.0), Ps = vec3(1.0), Rs = vec3(1.0);
  float Gt = 1.0, Pt = 1.0, Rt = 1.0;
  // (1 with the gas or the pebbles seen through, for the march's stop below: a number made here once and multiplied there. With the
  // shares tested in the stop's own condition, a frame of the whole disk at 2560 x 1600 took 44.7 ms in place of 38.6 for a colour
  // alone, and 50.7 in place of 45.3 with the gas at a half)
  float thru = (uSee.x < 1.0 || uSee.y < 1.0) ? 1.0 : 0.0;
#endif
  float b = dot(ro, rd), c = dot(ro, ro) - uRmax * uRmax, disc = b * b - c;
  if (disc > 0.0) {
    float sq = sqrt(disc);
    float t = max(-b - sq, 0.0), t1 = min(-b + sq, uTmax);
    // the star: an opaque sphere that ends the ray
    float tStar = -1.0, ds2 = b * b - (dot(ro, ro) - uStarR * uStarR);
    if (ds2 > 0.0) { float ts = -b - sqrt(ds2); if (ts > 0.0 && ts < t1) { tStar = ts; t1 = ts; } }
    float tMid = abs(rd.z) > 1e-9 ? -ro.z / rd.z : -1.0;                 // where the ray crosses the midplane
    // (the gas line: its own march, to the star's sphere; nothing else in this look)
#ifdef CO_LOOK
    oCol = vec4(coRay(ro, rd, t, t1, tMid, fract(ign(gl_FragCoord.xy) + uSeed.x)), 0.0, 1.0); oKept = vec4(0.0, 0.0, 0.0, 1.0); return;
#endif
    // the jet's two lobes, each laid in where the ray passes nearest the axis on its side
    float jit = fract(ign(gl_FragCoord.xy + 7.0) + uSeed.y);
    vec2 jU = vec2(0.0, 1e9), jD = vec2(0.0, 1e9);
    if (uJet.x * uShow.w > 0.0) { jU = jetLobe(ro, rd, 1.0, jit); jD = jetLobe(ro, rd, -1.0, jit); jU.x *= uShow.w; jD.x *= uShow.w; }
    bool first = true;
    vec2 cs = cutSpan(ro, rd);
    bool ahead = cs.x > t && cs.y < 1e29;   // (the ray comes to the part cut away through gas, and leaves it through a face)
    // the planet close up, laid in where the ray passes nearest it (not in the part cut away); the planets' points from afar
    float tPl = uPlV.w > 0.0 ? dot(uPlV.xyz - ro, rd) : 1e9;
    if (tPl <= 0.0 || (tPl >= cs.x && tPl < cs.y)) tPl = 1e9;
    float tPG = 1e9, dPG = PG_R;
    vec3 cPG = vec3(0.0);
    // the magnetosphere, laid in where the ray passes nearest the star (the old engine's tStar), when the ray passes through its sphere
    // and misses the star (a ray that meets the star takes it there, with the star)
    float tMg = 1e9;
    if (uMag > 0.0 && tStar < 0.0) { vec2 bm = boundsSphere(ro, rd, MAG_R); if (bm.y > bm.x && bm.y > 0.0) tMg = max(-dot(ro, rd), 0.0); }
    for (int k = 0; k < 4; k++) {
      if (uPlG[k].w <= 0.0) continue;
      vec3 v = uPlG[k].xyz - ro;
      float z = dot(v, uBasis[2]);
      if (z <= 0.0) continue;
      float d = length(gl_FragCoord.xy - (vec2(dot(v, uBasis[0]) / (z * uTan.x), dot(v, uBasis[1]) / (z * uTan.y)) * 0.5 + 0.5) * uRes) / uPxCss;
      if (d > dPG) continue;
      dPG = d; cPG = (PG_A * exp(-d * d / 1.4) + PG_H * exp(-d / 2.6)) * uPlG[k].w * (uLook == 0 ? MAT_PLANET : tcolor(1200.0)); tPG = max(dot(v, rd), 0.0);
    }
    for (int i = 0; i < ${MARCH_STEPS}; i++) {
      if (t >= cs.x && t < cs.y) {                                 // the part cut away is passed over
        if (ahead) { Tcut = Tt * max(Ts.r, max(Ts.g, Ts.b)); ahead = false; }
        t = cs.y; first = true;
      }
#ifdef SEE
      // (with the gas or the pebbles seen through, the march goes on until the stars behind are hidden too. Where the eye sits in the
      // disk's shadow the body is drawn at uOcc times its soft opacity, the pebbles' then 462 times their true one: a ray stopped in
      // the first hundredth of their sheet left the stars behind it at full strength, which the gas above hid while it was whole)
      if (t >= t1 || max(max(Ts.r, max(Ts.g, Ts.b)), thru * Tt) < 0.003) break;
#else
      if (t >= t1 || max(Ts.r, max(Ts.g, Ts.b)) < 0.003) break;
#endif
      vec3 p = ro + rd * t;
      float r = max(length(p), 1e-6), lnr = log(r), h = gridH(lnr);
      float lam = asin(min(abs(p.z) / r, 1.0));
      float dt = uStep * r;
      // (the first step a share of a whole one, new each frame, so that the frames' steps fall at every place along the ray. With the
      // envelope drawn it is 1 - f, from 0 to 1: 0.25 + 0.75 f, as elsewhere, never ended a step in the first quarter of a step from
      // the ray's start, and the envelope's lit wall of the cavity, whose light changes much within a step of 8 % of r, came out from
      // afar as level lines, where its place along the ray passed from one step to the next, that no number of frames smoothed. The
      // pictures without the envelope are left as they were.)
      if (first) { float f = fract(ign(gl_FragCoord.xy) + uSeed.x); dt *= uEnv > 0.0 ? 1.0 - f : 0.25 + 0.75 * f; first = false; }
      float te = min(t + dt, t1);
      if (tMid > t + 1e-5 * r && tMid < te) te = tMid;                   // a step never straddles the midplane
      if (cs.x > t && cs.x < te) te = cs.x;                              // nor the cut
      if (tPl > t && tPl < te) te = tPl;                                 // nor the planet
      if (tMg > t && tMg < te) te = tMg;                                 // nor the magnetosphere
      // (a step that ends at one of these points ends there in every frame: the next is jittered again, or the steps after it would sit
      // at the same places in every frame, and the disk map's pattern, sampled once a step, would beat with them into a fixed weave)
      bool snap = te == tMid || te == tPl || te == tMg;
      vec3 q = ro + rd * te;
      float r2 = max(length(q), 1e-6), lam2 = asin(min(abs(q.z) / r2, 1.0));
      // inside the disk's layers a step may not change latitude by more than a fraction of the local thickness
      float lim = uZeta * max(h, 0.3 * min(lam, lam2)), dl = abs(lam2 - lam);
      if (dl > lim) {
        te = t + max((te - t) * lim / dl, 1e-5 * r);
        q = ro + rd * te; r2 = max(length(q), 1e-6); lam2 = asin(min(abs(q.z) / r2, 1.0));
        snap = false;
      }
      if (snap) first = true;
      float ds = te - t, rm = sqrt(r * r2), lnrm = 0.5 * (lnr + log(r2)), hm = gridH(lnrm);
      float la = min(lam, lam2), lb = max(lam, lam2), mid = 0.5 * (la + lb);
      float dmin = 1.0 / (G_NV * gridDv(hm, mid));                       // one row of the table: the least span averaged over
      if (lb - la < dmin) { la = clamp(mid - 0.5 * dmin, 0.0, HALF_PI - dmin); lb = la + dmin; }
#ifdef ASYM
      gLow = p.z + q.z < 0.0 ? 1.0 : 0.0;                                // (the side this step is on: the tables' half that meanOf reads)
#endif
      vec4 A = meanOf(uTA, uNA, lnrm, rm, hm, la, lb), B = vec4(0.0), C = vec4(0.0);
#ifdef SEE
      // (the skin's table read in the mid-infrared too: there it holds the gas's opacity, apart from the pebbles')
      if (uLook < 3) B = meanOf(uTB, uNB, lnrm, rm, hm, la, lb);
      if (uLook < 2) C = meanOf(uTC, uNC, lnrm, rm, hm, la, lb);
#else
      if (uLook < 2) { B = meanOf(uTB, uNB, lnrm, rm, hm, la, lb); C = meanOf(uTC, uNC, lnrm, rm, hm, la, lb); }
#endif
      vec3 pm = ro + rd * (0.5 * (t + te));
      float mu = dot(pm, -rd) / max(length(pm), 1e-6);                   // cos of the scattering angle: star -> gas -> eye
      // the disk map's factors here (the old march's: the gas's density and so its light and extinction by dm.r, the skin's light by
      // dm.g; the pebbles, in the body here with the gas, take the gas's)
      vec4 dm = diskMap(log(max(length(pm.xy), 1e-3)), atan(pm.y, pm.x));
      // (in the millimetre look the body is the pebbles alone, with the map's pebble factor, the old pebLayer's dm.b; their opacity is
      // the true one too: they dim the star and what lies behind. In the mid-infrared the body's light is the skin's, with the skin's
      // factor, its extinction the gas's)
#ifdef SEE
      // The parts apart. The model look, body: the gas's own light (drawn in uGasCol), the pebbles' rock's and ice's (in theirs), a
      // the pebbles' opacity; skin a: the gas's true opacity (uSee.w of it the soft one); flow a: the wind's soft opacity. Visible
      // light and the mid-infrared, body a: the pebbles' opacity; skin a: the gas's; flow a: the wind's. The millimetre: the look's
      // own table, the pebbles alone. The disk map's factors as in the plain march below.
      if (uLook == 3) A *= dm.b;
      else if (uLook == 2) { A.rgb *= dm.g; A.a *= dm.r; B.a *= dm.r; }
      else { A *= dm.r; B.rg *= dm.g; B.a *= dm.r; C.a *= dm.r; }
      float fg = uSee.x, fp = uSee.y, fw = uSee.z, ph = phaseGas(mu);
      // the step's optical depths: the gas's and the pebbles' at the true opacity and, by colour, at the soft one; the rest's (the
      // wind's by its share, the envelope's), in the true transmission in visible light alone, as in the plain march
      float cg = B.a * ds, cp = A.a * ds, cr = uLook == 1 ? C.a * fw * ds : 0.0;
      vec3 xo = uExt * uOcc, dG = xo * (uSee.w * cg), dP = xo * cp, dR = uExt * ((C.a * fw * uOcc + C.b * uEnv) * ds);
      // the lights: the skin's scattered light, the gas's (in the model look through the true opacity, below); the gas's own (the
      // mid-infrared's is the skin's own light) and the pebbles'; the wind's and the envelope's
      vec3 Sk = uLit * ((B.r * hg(mu, uG) + B.g) * uShow.y);
      vec3 Eg = uLook == 0 ? uGasCol * (A.r * uShow.x) : uLook == 1 ? Sk : uLook == 2 ? A.rgb * uShow.y : vec3(0.0);
      vec3 Ep = uLook == 0 ? (uRockCol * A.g + uIceCol * A.b) * uShow.x : uLook == 3 ? A.rgb : vec3(0.0);
      vec3 Er = uWindCol * (C.r * ph * uWindK * uShow.z) + uEnvCol * ((C.g * ph + B.b) * uEnv);
      float ak = 1.0 - 0.3 * uFx * smoothstep(uFocus, 3.0 * uFocus, te);
      if (fg < 1.0 || fp < 1.0) {
        vec3 xG = exp(-dG), xP = exp(-dP), xR = exp(-dR);
        float yG = exp(-cg), yP = exp(-cp);
        // what of the gas and of the pebbles is there and seen through itself so far
        vec3 eg = fg * Gs, ep = fp * Ps;
        // the share of a step's light that leaves it, in each of the four pictures (the gas there or not, the pebbles there or not),
        // as the weights of the gas's light, the pebbles' and the rest's; a picture that has no share (a part wholly seen) is left out
        vec3 w = eg * ep * leaveX3(dG + dP + dR, xG * xP * xR), wg = w, wp = w, wr = w;
        if (fp < 1.0) { vec3 a = eg * ((1.0 - fp) * leaveX3(dG + dR, xG * xR)); wg += a; wr += a; }
        if (fg < 1.0) { vec3 a = ep * ((1.0 - fg) * leaveX3(dP + dR, xP * xR)); wp += a; wr += a; }
        if (fg < 1.0 && fp < 1.0) wr += (1.0 - fg) * (1.0 - fp) * leaveX3(dR, xR);
        L += Rs * (ds * ak) * (Eg * wg + Ep * wp + Er * wr);
        if (uLook == 0) L += Sk * (Rt * fg * Gt * ds * ak * (fp * Pt * leaveX(cg + cp, yG * yP) + (1.0 - fp) * leaveX(cg, yG)));
        Gs *= xG; Ps *= xP; Rs *= xR; Gt *= yG; Pt *= yP; Rt *= exp(-cr);
        Ts = (fg * Gs + (1.0 - fg)) * (fp * Ps + (1.0 - fp)) * Rs;
        Tt = (fg * Gt + (1.0 - fg)) * (fp * Pt + (1.0 - fp)) * Rt;
      } else {
        // (the gas and the pebbles wholly seen, the variant here for their colours or for the wind's share: one picture, the plain
        // march's step with the parts' lights and depths put together. Measured, a frame of the whole disk at 2560 x 1600: the plain
        // march 33.5 ms, this step 38.6, the four pictures' 45.3 with the gas at a half; a program of this step alone was no quicker,
        // 38.1, and one of the four pictures' alone slower, 49.8)
        vec3 tS = dG + dP + dR;
        float tT = cg + cp + cr;
        L += Ts * (Eg + Ep + Er) * (ds * ak) * leave3(tS);
        if (uLook == 0) L += Tt * Sk * (ds * ak * leave(tT));
        Ts *= exp(-tS);
        Tt *= exp(-tT);
      }
#else
      if (uLook == 3) { A *= dm.b; B.a = A.a; }
      else if (uLook == 2) { A.rgb *= dm.g; A.a *= dm.r; B.a = A.a; }
      else { A *= dm.r; B.rg *= dm.g; B.a *= dm.r; }
      vec3 tS = uExt * ((A.a * uOcc + C.b * uEnv) * ds);
      float tT = B.a * ds, ph = phaseGas(mu);
      vec3 E = A.rgb * (uLook == 0 ? uShow.x : uLook == 2 ? uShow.y : 1.0) + uWindCol * (C.r * ph * uWindK * uShow.z) + uEnvCol * ((C.g * ph + B.b) * uEnv);
      // (the depth's haze, the old engine's AIR: what lies beyond the point looked at, out to three times as far, a little fainter)
      float ak = 1.0 - 0.3 * uFx * smoothstep(uFocus, 3.0 * uFocus, te);
      L += Ts * E * (ds * ak) * leave3(tS);
      // (the skin's light: in the model look through the true opacity, the body being drawn at the soft one; in visible light both are
      // the true one, and the skin's goes as the rest, by colour)
      if (uLook == 0) L += Tt * uLit * ((B.r * hg(mu, uG) + B.g) * uShow.y) * (ds * ak * leave(tT));
      else if (uLook == 1) L += Ts * uLit * ((B.r * hg(mu, uG) + B.g) * uShow.y) * (ds * ak) * leave3(tS);
      Ts *= exp(-tS);
      Tt *= exp(-tT);
#endif
      // the dust-free gas disk inside the dust's edge, where the ray crosses the midplane (the old midplaneAt), dimmed by what lies in front
#ifdef SEE
      // (it goes with the gas's share seen and, in the model look, takes the gas's colour: the old L4539, its MAT_DISK)
      if (uMag > 0.0 && te == tMid && R_IN > 0.0 && uLook <= 1) K += Ts * (uMag * uSee.x * (uLook == 0 ? uShow.x : 1.0)) * (uLook == 0 ? uGasCol : vec3(1.0)) * magGasDisk((ro + rd * tMid).xy, abs(rd.z));
#else
      if (uMag > 0.0 && te == tMid && R_IN > 0.0 && uLook <= 1) K += Ts * (uMag * (uLook == 0 ? uShow.x : 1.0)) * magGasDisk((ro + rd * tMid).xy, abs(rd.z));
#endif
      if (tMg <= te) { K += magLight(ro, rd, jit, cs, false, Ts, Tt); tMg = 1e9; }
      // (the gas in front dims a lobe at both opacities, as the old engine's tr and jetOcc)
      if (tPl <= te) {
        vec4 pl = (uLook != 0 ? cpdClouds(ro - uPlV.xyz, rd) : cpdVolume(ro - uPlV.xyz, rd, jit)) * uPlV.w;
#ifdef SEE
        // (the planet's own disk goes with the gas's share seen, its light and what it hides: the old L5061; kept in the rest's
        // transmissions, which the steps after make Ts and Tt from)
        float pb = uSee.x * exp(-pl.a) + (1.0 - uSee.x);
        L += Ts * (pl.rgb * uSee.x + gPlPt * uPlV.w);
        Ts *= pb; Tt *= pb; Rs *= pb; Rt *= pb; tPl = 1e9;
#else
        L += Ts * (pl.rgb + gPlPt * uPlV.w);
        Ts *= exp(-pl.a); Tt *= exp(-pl.a); tPl = 1e9;
#endif
      }
      if (tPG <= te) { L += Ts * cPG; tPG = 1e9; }
      if (jU.y <= te) { L += Ts * Tt * uJetCol * jU.x; jU.y = 1e9; }
      if (jD.y <= te) { L += Ts * Tt * uJetCol * jD.x; jD.y = 1e9; }
      t = te;
    }
    // (a lobe or the planet beyond the last step, when the steps ran out first)
#ifdef SEE
    if (tPl < t1) { vec4 pl = (uLook != 0 ? cpdClouds(ro - uPlV.xyz, rd) : cpdVolume(ro - uPlV.xyz, rd, jit)) * uPlV.w; float pb = uSee.x * exp(-pl.a) + (1.0 - uSee.x); L += Ts * (pl.rgb * uSee.x + gPlPt * uPlV.w); Ts *= pb; Tt *= pb; }
#else
    if (tPl < t1) { vec4 pl = (uLook != 0 ? cpdClouds(ro - uPlV.xyz, rd) : cpdVolume(ro - uPlV.xyz, rd, jit)) * uPlV.w; L += Ts * (pl.rgb + gPlPt * uPlV.w); Ts *= exp(-pl.a); Tt *= exp(-pl.a); }
#endif
    if (tPG < t1) L += Ts * cPG;
    if (tMg < 1e8) K += magLight(ro, rd, jit, cs, false, Ts, Tt);
    if (jU.y < t1) L += Ts * Tt * uJetCol * jU.x;
    if (jD.y < t1) L += Ts * Tt * uJetCol * jD.x;
    if (ahead) Tcut = Tt * max(Ts.r, max(Ts.g, Ts.b));   // (the march ended in the gas in front of the part cut away)
    // the star, which keeps its own light (oKept): from afar a limb-darkened disk; close up (uMag) the old engine's surface, with the
    // curtains in front of it
    if (tStar > 0.0 && t >= tStar - 1e-5 * uStarR) {
      vec3 n = normalize(ro + rd * tStar);
      float mu = max(dot(n, -rd), 0.0);
      K += Tt * (1.0 - uMag) * uStarCol * (0.4 + 0.6 * mu);               // limb darkening
      if (uMag > 0.0) K += magLight(ro, rd, jit, cs, true, Ts, Tt);
      Tt = 0.0;
    }
  }
  oCol = vec4(L, Tt);
  oKept = vec4(K, Tcut);
}`;

// The star's glow at a canvas pixel, times its light uStarI (the display pass's; and the beam's, which draws it into the light it
// convolves: BEAM_FS): a point while the star is smaller than a pixel or two (the march draws its disk once it is resolved), a
// Gaussian of sigma sc pixels (0.8 in the display; wider in the beam's passes, as wide as their texels, with the same light), and a
// halo around it, wider with the disk.
const STAR_GLOW = `float starGlow(vec2 px, float sc) {
  float d = length(px - uStarScr.xy), dd = max(d - uStarPx, 0.0), w = 3.0 + 0.25 * uStarPx;
  float core = (1.0 - smoothstep(0.8, 2.5, uStarPx)) * 0.64 / (sc * sc) * exp(-0.5 * d * d / (sc * sc));
  float halo = 0.012 / pow(1.0 + dd * dd / (w * w), 1.15);
  return core + halo;
}`;

// The display pass: the march's average, the sky behind it, the star's glow, the tone curve, the finish (as the old engine's, its
// SHOW_FS: the glow of the bright parts and a tone curve), and the cut's face over it all. With bloomSrc, the pass that gathers the
// bright parts for the glow instead (a quarter of the canvas's size on each side).
// (and its variants, each a program of its own made when it is first needed, renderer.js showNow: `stars`, with the number of
// the stars behind set; `asym`, for the cut's face of both sides of the midplane that the one-sided wind makes)
export const showFS = (grid, { bloomSrc = false, stars = false, asym = false } = {}) => `#version 300 es
${bloomSrc ? '#define BLOOM_SRC' : ''}${stars ? '\n#define STARS_N' : ''}${asym ? '\n#define ASYM' : ''}
precision highp float;
precision highp sampler2D;
in vec2 vUv;
out vec4 o;
uniform sampler2D uBloom;              // the glow of the bright parts (display values, a quarter of the canvas on each side)
uniform vec2 uBloomSize;               // its size in texels
uniform float uBloomK, uTone;          // the glow's strength and the tone curve's (0: none)
uniform sampler2D uCol;
uniform sampler2D uKept;               // the light kept out of the exposure (the march's oKept: the star and its magnetosphere)
uniform sampler2D uFace, uMap, uLay;   // the face's quantities and regions (face.js) and the colour map of the one shown
uniform sampler2D uFlux;               // the field line through each point (ln of its foot's radius) and the wind's gas (face.js)
uniform float uLinesF;                 // 1 while the field lines are shown: those in the cut's plane drawn on the face
uniform sampler2D uMid;                // along the midplane: the pebbles relative to the smooth disk's, the snow surface's height (face.js: mid)
uniform vec4 uSnow;                    // the snow line's path (face.js: snow): its radius at the midplane, the snow surface's height
                                       // there, and the surface's last point (R, z); the path's end (R, z)
uniform vec2 uSnowE;
uniform float uDpr;                    // the canvas's pixels per CSS pixel (the face's lines are as wide as the old face's)
uniform float uAnnF;                   // 1 while the labels are shown: the face's annotations with them (the old ANN.CUT), its lines
                                       // of the starlight's depth, the snow line and the pebbles
uniform vec4 uCutA, uCutB;
uniform int uCutQ;                     // 0: no face (the cut alone: the model as it is cut); 1: temperature; 2: density; 3: the regions
uniform vec2 uCutK;                    // how much of each plane's face is painted for this eye (renderer.js cutPaint)
uniform float uFaceA;                  // the opacity of the quantity painted (1: opaque; less, what lies behind shows through it)
uniform vec2 uMapRange;                // the map's ends, log10
uniform vec3 uLayR;                    // where the regions that the radius alone decides begin (face.js: radii)
#ifdef ASYM
// (The one-sided wind, the first Disk Lab's opt.asym: the face's lay and flux hold both sides of the midplane, the upper side's rows
// and then the lower side's (face.js). This is the display pass's variant for them, a program of its own (renderer.js showNow),
// and the plain programs' text is left as it was.)
uniform vec2 uLayLow;                  // the lower side: the radius where its accretion layer begins, and 1 while the Hall layer is painted (face.js: low)
#endif
uniform vec3 uCrest;                   // the crest of the irradiated surface: its radius, ln tau* there, its h (none: radius 1e9)
uniform float uJetF;                   // 1 while the jet is shown: its region painted
uniform float uMagF;                   // the magnetosphere's share close to the star (the march's uMag)
uniform vec3 uMagAxisF, uMagE1F;       // its dipole's axis and the origin of its azimuth
uniform vec3 uCam;
uniform float uStarR, uFaceR;
uniform mat3 uBasis;
uniform vec2 uTan;
uniform vec2 uRes;                     // the canvas in pixels
uniform float uExposure, uPix, uSky;
uniform float uDip;                    // the whole picture's light but the sky's gradient, dipped through a change of look (the old lookDip)
uniform vec2 uSkyTurn;                 // the sky turned back about the disk's axis by the eye's turn with the clock (cos, sin; engine.js turnStep)
uniform int uCo;                       // the gas line's picture: 0 none (another look), 1 the channel map, 2 moment 1, 3 moment 0
uniform float uCoK, uCoRange;          // its colours' range: the automatic one (times the base, CO_TB or CO_M0), moment 1's (km/s)
uniform vec3 uStarScr;                 // the star on the screen: pixel x, y, and 1 when it is in front of the eye
uniform float uStarPx;                 // its radius in pixels
uniform vec3 uStarI;                   // its light as a point (colour x brightness x what reaches the eye)
uniform float uBeamOn;                 // 1: uCol and uKept are the telescope's beam's convolution of the average, the star's glow in it
                                       // (renderer.js beamPass)
uniform vec2 uBeamUv;                  // the picture's texture coordinates in uCol and uKept: (1, 1), or a level of the beam's, whose
                                       // texels cover 2^L of the average's each way and so run a little past its edges

${gridGLSL(grid)}
${CUT_GLSL}
${layGLSL()}
#ifdef ASYM
const vec3 LAY_HALL = vec3(${hexRGB(LAYERS.HALL).map((x) => x.toFixed(4)).join(', ')});   // (the Hall layer's colour, the old CUT.LAY's)
#endif

// a line where f crosses v, about w pixels wide (f's own change across a pixel sets the scale)
float iso(float f, float v, float w) { float d = abs(f - v) / max(fwidth(f), 1e-6); return 1.0 - smoothstep(0.5 * w * uDpr - 0.5, 0.5 * w * uDpr + 0.5, d); }
// log10 of the sum of two quantities given as their log10
float lsum(float a, float b) { return max(a, b) + log(1.0 + exp(-abs(a - b) * LN10)) / LN10; }
// the distance in pixels from the segment a-b at p, in (R, |z|) each in its own pixels (s: au per pixel along each)
float segPx(vec2 p, vec2 a, vec2 b, vec2 s) { vec2 pa = (p - a) / s, ba = (b - a) / s; return length(pa - ba * clamp(dot(pa, ba) / max(dot(ba, ba), 1e-12), 0.0, 1.0)); }
// how much of a pixel a line w CSS pixels wide covers, d pixels from its middle
float px(float d, float w) { return 1.0 - smoothstep(0.5 * w * uDpr - 0.5, 0.5 * w * uDpr + 0.5, d); }

// how much of a pixel lies where d > 0, d's own change across the pixel setting the scale: the regions' edges sharp, without steps
float side(float d) { return clamp(0.5 + d / max(fwidth(d), 1e-6), 0.0, 1.0); }

// The regions (the old layersFace and its rules, in its order: each drawn over those it takes precedence over), premultiplied, at R
// and |z| on the face, f and l the tables there. In the disk: the wind's base, the weakly turbulent outer disk, the dead zone, the
// accretion layer, the thermally ionized inner disk. Above the disk's base, or where the starlight's depth is below e^-4: the wind,
// or the envelope where its infall holds the place (ex > 0: the wind's), each faded with its own gas (ldw: the disk's and the wind's
// with its share, the old q.w; la, the whole), the envelope's cavity unpainted. Along the axis the jet, while it is shown.
#ifdef ASYM
// (A side of the one-sided wind's face, the old layersFace's rules for it, L4040-4056: accR, the radius where the side's accretion
// layer begins (its own weight: none above the midplane with the asymmetry); hall, how much of the pixel is the Hall layer, which
// lies below the midplane under the raised accretion layer and takes precedence over the weak turbulence and the wind's base alone)
vec4 layersFace(float R, float az, vec4 f, vec4 l, float ex, float ldw, float la, float accR, float hall) {
  vec3 c = mix(LAY_BASE, LAY_WEAK, side(R - uLayR.z));
  c = mix(c, LAY_HALL, hall);
  c = mix(c, LAY_DEAD, side(-l.g));
  c = mix(c, LAY_ACC, side(-l.b) * side(R - accR));
#else
vec4 layersFace(float R, float az, vec4 f, vec4 l, float ex, float ldw, float la) {
  vec3 c = mix(LAY_BASE, LAY_WEAK, side(R - uLayR.z));
  c = mix(c, LAY_DEAD, side(-l.g));
  c = mix(c, LAY_ACC, side(-l.b) * side(R - uLayR.y));
#endif
  c = mix(c, LAY_MRI, side(uLayR.x - R));
  float r = max(length(vec2(R, az)), 1e-6), cav = side(az / r - ENV_CAV.x * (1.0 - ENV_CAV.y * uEnvRc / r));
  vec4 wind = vec4(LAY_WIND, 1.0) * (LA_WIND * smoothstep(-11.5, -10.5, ldw));
  vec4 env = vec4(LAY_ENV, 1.0) * (LA_ENV * smoothstep(-11.5, -10.5, la) * (1.0 - cav));
  vec4 p = mix(vec4(c, 1.0), mix(env, wind, side(ex)), side(max(l.r, -4.0 - f.g * LN10)));
  return mix(p, vec4(LAY_JET, 1.0) * LA_JET, uJetF * side(az - JET_Z0) * side(min(JET_RL + JET_BASE * az, JET_RC + JET_TAN * az) - R));
}

// Close to the star, on every face (the old magFace): within the closed field lines the magnetosphere, the curtains where the gas
// falls along them to the star, and on the regions' face the dust-free gas disk inside the dust's edge (the thermally ionized disk's
// region). Premultiplied, with how much of the pixel they take (cover).
vec4 magFace(vec3 p, float R, float az, bool lay, out float cover) {
  float r = max(length(p), 1e-6), cz = dot(p, uMagAxisF) / r, L = r / max(1.0 - cz * cz, 1e-5), u = (L / MAG_RT - 1.0) / MAG_DL;
  float phm = atan(dot(p, cross(uMagAxisF, uMagE1F)), dot(p, uMagE1F)), dph = cz > 0.0 ? phm : PI - abs(phm), k = 0.5 + 0.5 * cos(dph);
  float wM = side(-u), wS = side(1.0 - u) * side(k * k * k * smoothstep(0.08, 0.3, abs(cz)) - 0.3);
  float wG = lay ? side(R - MAG_RT) * side(2.0 * H0 * pow(R, 1.25) - az) : 0.0;
  cover = max(wG, max(wS, wM));
  return mix(mix(vec4(LAY_MRI, 1.0) * wG, vec4(LAY_STREAM, 1.0) * LA_STREAM, wS), vec4(LAY_MAG, 1.0) * LA_MAG, wM);
}

#ifdef ASYM
// A side of the face with the one-sided wind, premultiplied, from the side's own rows of lay and flux, read at gs (low: 1 below
// the midplane): the quantity shown, as face below makes it for the symmetric wind (the density with the side's wind and its share
// of the place: the old sliceQuantities with the wind map's hemisphere and uWindLow, L3918-3935); kfl, how much of the pixel the
// side's field lines in the plane cover (drawn per side, L8344-8354). Both sides are made at every pixel and joined across the
// midplane over a pixel (face): each side's tables are smooth up to the midplane, so that the regions' edges, which take their
// width from the tables' change across a pixel, stay sharp where the two sides meet.
vec4 faceSide(float R, float az, vec4 f, vec2 gs, float low, float hole, float body, out float kfl) {
  vec4 l = texture(uLay, gs), fl = texture(uFlux, gs);
  float inner = smoothstep(0.8 * R_IN, 1.3 * R_IN, exp(fl.b)), ex = l.a + log(max(inner, 1e-30)), shW = smoothstep(-EXCL_W, EXCL_W, ex);
  float ldw = lsum(f.a, fl.g + log(max(inner * shW, 1e-30)) / LN10), la = lsum(ldw, f.b + log(max(1.0 - shW, 1e-30)) / LN10);
  float fx = (fl.r - FL_L0) / FL_DL, fd = (fract(fx + 0.5) - 0.5) * FL_DL;
  kfl = px(abs(fd) / max(fwidth(fl.r), 1e-6), 0.8) * step(-0.5, fx) * step(fx, 11.5);
  if (uCutQ == 3) return layersFace(R, az, f, l, ex, ldw, la, low > 0.5 ? uLayLow.x : uLayR.y, low * uLayLow.y * side(-fl.a)) * hole;
  float q = uCutQ == 2 ? la : f.r + 2.20412;
  vec3 col = texture(uMap, vec2(clamp((q - uMapRange.x) / (uMapRange.y - uMapRange.x), 0.0, 1.0) * (63.0 / 64.0) + 0.5 / 64.0, 0.5)).rgb;
  float isoT = uCutQ == 1 ? max(max(iso(f.r, -0.20412, 1.0), iso(f.r, 0.27300, 1.0)), iso(f.r, 0.79588, 1.0)) : 0.0;
  col = mix(col, vec3(0.0), 0.18 * isoT);
  return vec4(col, 1.0) * (uCutQ == 2 ? smoothstep(-10.5, -9.5, la) : body * max(hole, uMagF * smoothstep(MAG_RT * 0.95, MAG_RT * 1.08, R)));
}
#endif
// The face where the ray leaves the part cut away, premultiplied (the old sliceFace): the temperature's over the disk and its
// irradiated layer (up to tau* of about 0.01) and the density's over the disk, the wind and the envelope, in their maps; or the
// regions. The dust-free hole inside the dust's edge stays open (the gas's temperature reaches the magnetosphere's edge close to the
// star); the magnetosphere's regions close up; the lines over it. Of the plane the ray leaves through, the one the point lies in,
// as much as is painted for this eye (uCutK: none of a face seen at a grazing angle); the quantity at its opacity (uFaceA: the
// owner's "a little see-through may look better"), the lines over it as they are.
vec4 face(vec3 rd) {
  vec2 cs = cutSpan(uCam, rd);
  float t = cs.y;
  bool hit = uCutQ > 0 && t < 1e29 && t > 0.0;
  vec3 p = uCam + rd * (hit ? t : 1.0);
  float kp = uCutB.w > 0.0 && abs(dot(p, uCutB.xyz)) < abs(dot(p, uCutA.xyz)) ? uCutK.y : uCutK.x;
  float r = max(length(p), 1e-6), lnr = log(r), lam = asin(min(abs(p.z) / r, 1.0)), R = length(p.xy), az = abs(p.z);
  vec2 g = gridUV(lnr, gridV(gridH(lnr), lam));
#ifdef ASYM
  vec4 f = texture(uFace, g);
#else
  vec4 f = texture(uFace, g), l = texture(uLay, g), fl = texture(uFlux, g);
#endif
  float hole = smoothstep(R_IN * 0.8, R_IN * 1.3, R), body = smoothstep(-6.0, -4.5, f.g * LN10);
  // the gas's density, the old face's sum (sliceQuantities), per pixel from its smooth parts (log10, relative to the midplane's at
  // 1 au): the disk's own; the wind's, with the disk's inner edge where its line leaves the disk's base (its r0), which takes its
  // pressure down with its gas (ex), and its share of the place; the envelope's with its own
#ifdef ASYM
  // (the one-sided wind: each side from its own rows of lay and flux, faceSide, the two joined across the midplane over a pixel)
  float kfU, kfD, up = side(p.z);
  vec4 pcU = faceSide(R, az, f, vec2(g.x, 0.5 * g.y), 0.0, hole, body, kfU), pcD = faceSide(R, az, f, vec2(g.x, 0.5 * g.y + 0.5), 1.0, hole, body, kfD);
  vec4 pc = mix(pcD, pcU, up);
#else
  float inner = smoothstep(0.8 * R_IN, 1.3 * R_IN, exp(fl.b)), ex = l.a + log(max(inner, 1e-30)), shW = smoothstep(-EXCL_W, EXCL_W, ex);
  float ldw = lsum(f.a, fl.g + log(max(inner * shW, 1e-30)) / LN10), la = lsum(ldw, f.b + log(max(1.0 - shW, 1e-30)) / LN10);
  vec4 pc;
  if (uCutQ == 3) pc = layersFace(R, az, f, l, ex, ldw, la) * hole;
  else {
    float q = uCutQ == 2 ? la : f.r + 2.20412;   // (the temperature's table is in units of 160 K)
    vec3 col = texture(uMap, vec2(clamp((q - uMapRange.x) / (uMapRange.y - uMapRange.x), 0.0, 1.0) * (63.0 / 64.0) + 0.5 / 64.0, 0.5)).rgb;
    // faint isotherms on the temperature's face
    float isoT = uCutQ == 1 ? max(max(iso(f.r, -0.20412, 1.0), iso(f.r, 0.27300, 1.0)), iso(f.r, 0.79588, 1.0)) : 0.0;   // 100, 300, 1000 K
    col = mix(col, vec3(0.0), 0.18 * isoT);
    pc = vec4(col, 1.0) * (uCutQ == 2 ? smoothstep(-10.5, -9.5, la) : body * max(hole, uMagF * smoothstep(MAG_RT * 0.95, MAG_RT * 1.08, R)));
  }
#endif
  if (uMagF > 0.0) { float cover; vec4 m = magFace(p, R, az, uCutQ == 3, cover); float k = uMagF * side(R_IN * 1.05 - R); pc = pc * (1.0 - cover * k) + m * k; }
  pc *= uFaceA;
  // The lines over the face, the old face's (its SVG lines, in CSS pixels, uDpr), from the bottom up: the field lines in the plane
  // (#cfe3ff at half its opacity, 0.8 px: contours of the foot's radius, while the field lines are shown); where the starlight's
  // optical depth is 1 (#fff3df, 1.5 px; beyond the crest of the irradiated surface, the edge of its shadow, as the old zOfTau, while
// the gas's own depth there is above e^-4.5, as the old line on the painted face only);
  // the snow line's 160 K in the disk, its dashes outlined (its round 8, the owner's "outlined dashes, not dashes on a solid
  // line": #6fd0ff 2.6 px over a dark halo 4.6 px at 0.6, each dash of the halo a pixel longer at either end, the gaps empty); the
  // pebbles at the midplane (rock #b07a52 inside the snow line, ice #e3f1ff outside, 2.2 px, #f2f8ff 4 px where they pile up: just
  // outside the snow line and at a planet's pressure maximum; on a dark edge 0.8 px wider on either side at 0.45)
#ifdef ASYM
  pc = mix(pc, vec4(0.812, 0.890, 1.0, 1.0), 0.5 * uLinesF * mix(kfD, kfU, up) * hole);
#else
  float fx = (fl.r - FL_L0) / FL_DL, fd = (fract(fx + 0.5) - 0.5) * FL_DL;
  pc = mix(pc, vec4(0.812, 0.890, 1.0, 1.0), 0.5 * uLinesF * px(abs(fd) / max(fwidth(fl.r), 1e-6), 0.8) * step(-0.5, fx) * step(fx, 11.5) * hole);
#endif
  float xc = R > uCrest.x ? uCrest.y - 0.5 * (az / R) * (az / R) / (uCrest.z * uCrest.z) : -1e3, xt = max(f.g * LN10, xc);
  pc = mix(pc, vec4(1.0, 0.953, 0.875, 1.0), 0.95 * px(abs(xt) / max(fwidth(xt), 1e-6), 1.5) * hole * side(f.g * LN10 + 4.5) * uAnnF);
  // (the dashes along both ln r and the height in the grid's scale heights, so that the part across the midplane has them too;
  // sd: within a dash, its distance from the dash's ends in pixels)
  float sPar = lnr * 9.0 + asin(clamp(p.z / r, -1.0, 1.0)) / gridH(lnr) * 0.8;
  vec2 mid = texture(uMid, vec2(clamp((log(max(R, 1e-6)) - PEB_L0) / PEB_SPAN, 0.0, 1.0) * (PEB_N - 1.0) / PEB_N + 0.5 / PEB_N, 0.5)).rg;
  // (the path: straight up from the midplane at the snow line, the surface's height's contour, straight to its end)
  vec2 q2 = vec2(R, az), s2 = vec2(max(fwidth(R), 1e-9), max(fwidth(az), 1e-9));
  // (on the temperature's face alone, whose 160 K it is: the owner, "the snow line on the temperature's cut is enough")
  float zs = mid.g - az, dS = abs(zs) / max(fwidth(zs), 1e-6), sd = (0.275 - abs(fract(sPar - 0.225) - 0.5)) / max(fwidth(sPar), 1e-6), sOn = uCutQ == 1 ? hole * uAnnF : 0.0;
  float se = min(min(segPx(q2, vec2(uSnow.x, 0.0), uSnow.xy, s2), segPx(q2, uSnow.zw, uSnowE, s2)), R > uSnow.x && R < uSnow.z ? dS : 1e4);
  pc = mix(pc, vec4(0.039, 0.051, 0.094, 1.0), 0.6 * px(se, 4.6) * clamp(sd + uDpr + 0.5, 0.0, 1.0) * sOn);
  pc = mix(pc, vec4(0.435, 0.816, 1.0, 1.0), px(se, 2.6) * clamp(sd + 0.5, 0.0, 1.0) * sOn);
  float pk = mid.r, pOn = side(pk - 0.3) * side(R - R_IN) * side(31.0 - R) * uAnnF;
  float pile = max(side(R - 1.02 * uSnow.x) * side(1.3 * uSnow.x - R), side(pk - 1.8) * side(R - max(uSnow.x, 2.0))), ez = abs(p.z) / max(fwidth(p.z), 1e-6);
  pc = mix(pc, vec4(0.039, 0.051, 0.094, 1.0), 0.45 * px(ez, mix(3.8, 5.6, pile)) * pOn);
  pc = mix(pc, vec4(mix(mix(vec3(0.690, 0.478, 0.322), vec3(0.890, 0.945, 1.0), side(R - uSnow.x)), vec3(0.949, 0.973, 1.0), pile), 1.0), px(ez, mix(2.2, 4.0, pile)) * pOn);
  // the star stays in front of the face; the face ends at uFaceR
  float b = dot(uCam, rd), c = dot(uCam, uCam) - uStarR * uStarR, disc = b * b - c;
  bool star = disc > 0.0 && -b - sqrt(max(disc, 0.0)) < t;
  return hit && !star && r < uFaceR ? pc * ((1.0 - smoothstep(0.85 * uFaceR, uFaceR, r)) * kp) : vec4(0.0);
}

// The stars behind, the old engine's plain sky (disk3d.js starsIn and starOne with stars()'s values: its rounds 9, 18a, 22k and 22p,
// the owner's "a little brighter" and "more"): fixed on the sky at a density per CSS pixel, so that a small picture is not crowded,
// as many as a star in 2.2 % of cells 10 CSS px wide; their brightness u^3 x 0.13 + 0.005 (u uniform in 0 to 1: most of them faint),
// the brightest with a soft glow (2.5 CSS px, closed from 4 to 8 px); 0.55 CSS px wide and at least 0.6 of a pixel, their light
// kept, so that a star neither vanishes between the pixels' centres nor flickers as the view turns. Drawn in the display pass at the
// canvas's pixels (the old drew them in the march, at its pixels' centres).
// The old placed them in cells of direction space (the eye's direction over the cell's angle) 10 CSS px wide, a star in 2.2 % of
// them in the cell's middle 0.6, drawn where its direction lies in its cell, and looked at the pixel's cell and the 26 around it:
// 27 hashes a pixel, 4.3 ms more for a display of 2560 x 1600 here. These cells are STAR_C times as wide, with a star in STAR_C^2
// x 2.2 % of them (in a column of cells across the sphere, the one the sphere passes through where the star lies holds it), in the
// same middle 0.6; a pixel looks at its cell and at those whose faces are within a star's reach (8 CSS px): 3.6 cells on average,
// 1.6 ms. The stars on an area of the sky, reckoned for both placements in five directions: on average 0.97 of the old's (from
// 0.80 halfway between two axes to 1.03 toward a corner of the cube; the old's own vary by 18 % with the direction). Unlike the
// old's, no two stars are closer than about 12 CSS px (the old's 4).
#ifdef STARS_N
// (The number of the stars as the visitor sets it, times the default's: the old uStars, its round 18a, "more background stars": as
// many times the cells with a star, at most every cell; a star's brightness keeps its law. A variant of this pass, used while the
// number is not the default: renderer.js)
uniform float uStarsN;
const float STAR_C = 3.0;
#define STAR_P min(0.022 * STAR_C * STAR_C * uStarsN, 1.0)
#else
const float STAR_C = 3.0, STAR_P = 0.022 * STAR_C * STAR_C;
#endif
float hash13(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
vec3 starOne(vec3 c, vec3 rd, float cs) {
  float h = hash13(c);
  if (h < 1.0 - STAR_P) return vec3(0.0);
  vec3 o = vec3(hash13(c + 1.3), hash13(c + 2.9), hash13(c + 4.1));
  vec3 sdir = normalize((c + 0.2 + 0.6 * o) * cs);
  if (floor(sdir / cs) != c) return vec3(0.0);
  float sig0 = 0.55 * uDpr * uPix, sig = max(sig0, 0.6 * uPix), u = (h - 1.0 + STAR_P) / STAR_P, u3 = u * u * u;
  float d2 = dot(rd - sdir, rd - sdir) / (sig * sig);
  float dpx = sqrt(d2) * sig / (uDpr * uPix);   // (CSS px from its centre)
  if (dpx > 8.0) return vec3(0.0);
  float prof = sig0 * sig0 / (sig * sig) * exp(-0.5 * d2) + 0.22 * u3 * exp(-dpx / 2.5) * (1.0 - smoothstep(4.0, 8.0, dpx));
  return mix(vec3(0.76, 0.84, 1.0), vec3(1.0, 0.87, 0.72), o.x) * (0.13 * u3 + 0.005) * prof;
}
vec3 stars(vec3 rd) {
  float cs = STAR_C * 10.0 * uDpr * uPix, r = 0.8 / STAR_C;
  vec3 q = rd / cs, c0 = floor(q), f = q - c0, sum = vec3(0.0);
  ivec3 lo = ivec3(-step(f, vec3(r))), hi = ivec3(step(vec3(1.0 - r), f));
  for (int x = lo.x; x <= hi.x; x++) for (int y = lo.y; y <= hi.y; y++) for (int z = lo.z; z <= hi.z; z++)
    sum += starOne(c0 + vec3(x, y, z), rd, cs);
  return sum;
}

// The gas line's picture in display values (the old coPicture): the channel map's brightness temperature and moment 0 as the square
// root of their share of the range (the base, 220 K and 730 K km/s, times the automatic range uCoK) in inferno (matplotlib's, at 11
// points); moment 1 from blue (toward the eye) through a middle grey to red (away), over +-uCoRange, where moment 0 is above CO_MASK
// of its base (observers leave out what is under a few times the noise)
const vec3 INFERNO[11] = vec3[11](${INFERNO.map(v3).join(', ')});
vec3 inferno(float t) { t = clamp(t, 0.0, 1.0) * 10.0; int i = min(int(t), 9); return mix(INFERNO[i], INFERNO[i + 1], t - float(i)); }
vec3 coPicture(vec4 c) {
  if (uCo == 1) return inferno(sqrt(max(c.x, 0.0) / (${G(CO_TB)} * uCoK)));
  float m0 = 100.0 * max(c.x, 0.0);
  if (uCo == 3) return inferno(sqrt(m0 / (${G(CO_M0)} * uCoK)));
  float v = m0 > 0.0 ? clamp(5000.0 * c.y / m0 / uCoRange, -1.0, 1.0) : 0.0;
  return (v < 0.0 ? mix(${v3(CO_DIV.mid)}, ${v3(CO_DIV.near)}, -v) : mix(${v3(CO_DIV.mid)}, ${v3(CO_DIV.far)}, v)) * smoothstep(${G(CO_MASK)}, ${G(1.5 * CO_MASK)}, m0 / ${G(CO_M0)});
}

${STAR_GLOW}

// A pixel's display value before the finish: uv its centre in texture coordinates, px the same in the canvas's pixels.
vec3 shade(vec2 uv, vec2 px) {
  // (the gas line: its picture over the old look's own dark gradient, no stars behind (a map of the line), dipped through a change
  // of look)
  if (uCo > 0) return max(coPicture(texture(uCol, uv * uBeamUv)) * uDip, mix(vec3(0.035, 0.040, 0.062), vec3(0.047, 0.056, 0.096), smoothstep(-1.0, 1.0, uv.y * 2.0 - 1.0)));
  vec4 c = texture(uCol, uv * uBeamUv);
  vec3 rd = normalize(uBasis * vec3((uv * 2.0 - 1.0) * uTan, 1.0));
  // the star and its magnetosphere keep their own light whatever the exposure (as the old engine's uStarK), and the star's glow is
  // added unexposed
  vec3 col = c.rgb * uExposure + texture(uKept, uv * uBeamUv).rgb;
  // the star's glow (starGlow; with the beam, already in the light convolved)
  if (uStarScr.z > 0.0 && uBeamOn == 0.0) col += uStarI * starGlow(px, 0.8);
  // the sky: the stars behind, hidden as the gas in front hides the star (c.a, its true transmission), and the old engine's deep
  // gradient, darker toward the bottom of the picture, laid under everything past the exposure (disk3d.js L5150, its sky)
  // (the stars looked for only where they show: none in the millimetre look or with the stars off, none behind gas that hides them)
  // (turned back by the eye's turn with a planet followed, so that the stars hold still as the frame turns with it and move only as
  // the eye is moved: the old engine's bgTurn, its round 13b, the owner: "the background need not move")
  if (uSky * c.a > 1e-3) col += c.a * stars(vec3(uSkyTurn.x * rd.x + uSkyTurn.y * rd.y, uSkyTurn.x * rd.y - uSkyTurn.y * rd.x, rd.z)) * uSky;
  col = col * uDip + mix(vec3(0.0020, 0.0026, 0.0050), vec3(0.0040, 0.0056, 0.0130), smoothstep(-1.0, 1.0, uv.y * 2.0 - 1.0));
  // asinh stretch of the luminance (the first Disk Lab's), keeping the hue; channels past white roll off toward it
  float L = max(dot(col, vec3(0.2126, 0.7152, 0.0722)), 1e-7);
  col *= pow(asinh(L / 0.012) / 7.2, 2.2) / L;
  float m = max(col.r, max(col.g, col.b));
  if (m > 1.0) col = mix(col / m, vec3(1.0), 1.0 - 1.0 / m);
  return pow(max(col, 0.0), vec3(1.0 / 2.2));
}

void main() {
#ifdef BLOOM_SRC
  // the bright parts (the old engine's BLOOM_FS, its first pass): the mean of a 4 x 4 block of the canvas's pixels (four taps between
  // them), what lies above 0.85 of white kept, rescaled to [0, 1] above it
  vec2 px = gl_FragCoord.xy * 4.0;
  vec3 c = vec3(0.0);
  for (int j = 0; j < 2; j++) for (int i = 0; i < 2; i++) { vec2 q = px + (vec2(float(i), float(j)) - 0.5) * 2.0; c += shade(q / uRes, q); }
  c *= 0.25;
  float L = max(c.r, max(c.g, c.b));
  o = vec4(c * max(L - 0.85, 0.0) / max(L, 1e-4) / 0.15, 1.0);
#else
  vec3 col = shade(vUv, gl_FragCoord.xy);
  // the finish (the old engine's, round 8): the glow of the bright parts; a tone curve that deepens the dark and middle tones,
  // c - TONE c (1 - c)^2 (a third darker at 0.3, the bright parts kept), so that the volume's haze does not flatten the picture
  if (uBloomK > 0.0) col += uBloomK * texture(uBloom, gl_FragCoord.xy / (4.0 * uBloomSize)).rgb;
  if (uTone > 0.0) { vec3 k = clamp(col, 0.0, 1.0); col -= uTone * k * (1.0 - k) * (1.0 - k); }
  vec4 fc = face(normalize(uBasis * vec3((vUv * 2.0 - 1.0) * uTan, 1.0)));
  // (behind the gas in front of the part cut away, where there is some: the march's oKept.a)
  if (fc.a > 0.0) fc *= texture(uKept, vUv * uBeamUv).a;
  col = col * (1.0 - fc.a) + fc.rgb;
  col += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0;
  o = vec4(col, 1.0);
#endif
}`;

// The glow's blur, along one direction (the old engine's BLOOM_FS, its passes 1 and 2): nine taps of a Gaussian, spaced so that the
// four on either side reach 1.5 % of the picture's height.
export const BLUR_FS = `#version 300 es
precision highp float;
out vec4 o;
uniform sampler2D uSrc;
uniform vec2 uTexel, uDir;             // a texel of the source; the taps' spacing (texture coordinates)
void main() {
  vec2 uv = gl_FragCoord.xy * uTexel;
  vec3 c = texture(uSrc, uv).rgb * 0.2270;
  c += (texture(uSrc, uv + uDir).rgb + texture(uSrc, uv - uDir).rgb) * 0.1946;
  c += (texture(uSrc, uv + 2.0 * uDir).rgb + texture(uSrc, uv - 2.0 * uDir).rgb) * 0.1216;
  c += (texture(uSrc, uv + 3.0 * uDir).rgb + texture(uSrc, uv - 3.0 * uDir).rgb) * 0.0541;
  c += (texture(uSrc, uv + 4.0 * uDir).rgb + texture(uSrc, uv - 4.0 * uDir).rgb) * 0.0162;
  o = vec4(c, 1.0);
}`;

// The telescope's beam (renderer.js beamPass): the average's two layers, the light that takes the exposure and the light kept out of
// it, halved (uPass 0) or convolved along one direction with a Gaussian of sigma uSig texels, uTaps on either side (uPass 1). A texel
// of the next level covers 2 x 2 of the source's exactly (the levels run past the picture's edges where its size is odd: uBeamUv),
// and takes them with their neighbours in a tent, 1 3 3 1 over 8 each way (two taps each way, 0.75 of a texel from the block's
// middle), so that every texel of the source gives a quarter of its light and its light keeps its place: a point's light is not
// lost between the taps nor moved to the coarser texel's middle (a point would jump from texel to texel as the view moves). In the
// first pass from the average the star's glow is drawn into the kept light at the taps (uGlow: starGlow, its core uCore pixels
// wide, at least a texel), so that it is convolved with the rest.
export const BEAM_FS = `#version 300 es
precision highp float;
precision highp sampler2D;
layout(location = 0) out vec4 o0;
layout(location = 1) out vec4 o1;
uniform sampler2D uSrc0, uSrc1;
uniform vec2 uSrcTexel, uDstTexel;     // a texel of the source and of the target (texture coordinates)
uniform int uPass, uTaps;
uniform vec2 uDir;                     // the Gaussian's step: a texel of the source along x or y
uniform float uSig, uGlow, uCore;
uniform vec2 uRes;                     // the canvas in pixels (the star's place is in them)
uniform vec3 uStarScr;
uniform float uStarPx;
uniform vec3 uStarI;
${STAR_GLOW}
vec3 glowAt(vec2 uv) { return uStarI * starGlow(uv * uRes, uCore); }
const float TENT[4] = float[4](0.125, 0.375, 0.375, 0.125);
void main() {
  if (uPass == 0) {
    vec2 c = (2.0 * floor(gl_FragCoord.xy) + 1.0) * uSrcTexel;   // (the middle of the source's 2 x 2 block)
    o0 = vec4(0.0); o1 = vec4(0.0);
    for (int j = 0; j < 2; j++) for (int i = 0; i < 2; i++) {
      vec2 t = c + (vec2(float(i), float(j)) * 1.5 - 0.75) * uSrcTexel;
      o0 += texture(uSrc0, t);
      o1 += texture(uSrc1, t);
    }
    o0 *= 0.25; o1 *= 0.25;
    // (the star's glow at the 4 x 4 texels' centres the tent takes, with its weights, as if it had been in the average)
    if (uGlow > 0.0) for (int j = 0; j < 4; j++) for (int i = 0; i < 4; i++)
      o1.rgb += TENT[i] * TENT[j] * glowAt(c + (vec2(float(i), float(j)) - 1.5) * uSrcTexel);
    return;
  }
  vec2 uv = gl_FragCoord.xy * uDstTexel;
  o0 = texture(uSrc0, uv);
  o1 = texture(uSrc1, uv);
  if (uGlow > 0.0) o1.rgb += glowAt(uv);
  float s2 = 0.5 / (uSig * uSig), wsum = 1.0;
  for (int k = 1; k <= uTaps; k++) {
    float wk = exp(-float(k * k) * s2);
    vec2 d = float(k) * uDir;
    vec4 b = texture(uSrc1, uv + d) + texture(uSrc1, uv - d);
    if (uGlow > 0.0) b.rgb += glowAt(uv + d) + glowAt(uv - d);
    o0 += wk * (texture(uSrc0, uv + d) + texture(uSrc0, uv - d));
    o1 += wk * b;
    wsum += 2.0 * wk;
  }
  o0 /= wsum;
  o1 /= wsum;
}`;


// The light of the march's average, block by block, as the log of each block's mean luminance (for the automatic exposure: the
// exposure is applied after the march, so this measures the scene itself and the exposure can follow it without hunting).
// The gas line's automatic range: the channel map's or moment 0's value at each of the meter's samples (log2 of its share of the
// base, from 2^-8 to 2^8; 0 below), read back whole, so that the range can be chosen at once from their distribution (engine.js)
export const CO_METER_FS = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
uniform sampler2D uCol;
uniform float uCoScale;                // the stored value to the shown one (1, or 100 for moment 0) over the base
uniform vec2 uBeamUv;                  // the picture in uCol (the display pass's)
void main() {
  float x = max(texture(uCol, vUv * uBeamUv).x, 0.0) * uCoScale;
  o = vec4(x > 0.0 ? clamp((log2(max(x, 1e-12)) + 8.0) / 16.0, 0.0, 1.0) : 0.0, 1.0, 0.0, 1.0);
}`;

export const METER_FS = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
uniform sampler2D uCol;
uniform vec2 uCell;                    // one block of the meter, in the texture's coordinates
uniform vec4 uStarUv;                  // the star's disk on the picture (centre, radii; texture coordinates): not measured
void main() {
  float s = 0.0, n = 0.0;
  for (int j = 0; j < 4; j++) for (int i = 0; i < 4; i++) {
    vec2 uv = vUv + (vec2(float(i), float(j)) - 1.5) * 0.25 * uCell;
    vec2 q = (uv - uStarUv.xy) / max(uStarUv.zw, vec2(1e-6));
    if (dot(q, q) < 1.0) continue;
    s += dot(texture(uCol, uv).rgb, vec3(0.2126, 0.7152, 0.0722));
    n += 1.0;
  }
  float l = log2(max(s / max(n, 1.0), 1e-7));
  o = vec4(n > 0.0 ? clamp((l + 22.0) / 28.0, 0.0, 1.0) : 0.0, n / 16.0, 0.0, 1.0);
}`;
