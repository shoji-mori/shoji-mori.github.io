// What lies around the disk, drawn behind it, before it and beside it (surroundings.js has the plan of it): the cloud, its stars, the
// streamers and, near a massive star, the disk's own ionized front. In the model look alone.
//   bake: the cloud's density in four nested boxes of N^3 cells, half as wide 5.6 pc to 0.0875 pc, one above another in a 3D texture:
//     its red the density (an optical depth a parsec, on a log scale), green the share of the sky's light that reaches the place, blue
//     the light of the young stars about it (or, by a massive star, of the ionized gas), alpha what of the massive star's light does.
//   march: a ray through it for each pixel at a fraction of the picture's size, its steps finest about the point looked at and longer
//     and longer away from it, so that the same number serves a view of 1000 au and one of 5 pc. The light in two layers, what lies
//     beyond the point looked at and what lies before it: the display pass (shaders.js AROUND) sets the disk's picture between them.
//   layer: the stars, the streamers and the fronts, at the canvas's own size, over them.

import { program, target, freeTarget, bindTex, FULLSCREEN_VS } from './gl.js';
import { PC, LEVELS, FIL_R, FIL_U, MASSIVE_U, PATH_N, planOf, streamPaths, frontOf } from './surroundings.js';

const HALF = (gl) => ({ internal: gl.RGBA16F, format: gl.RGBA, type: gl.HALF_FLOAT, filter: gl.LINEAR });
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const f = (x) => { const s = String(+x.toPrecision(7)); return /[.e]/.test(s) ? s : s + '.0'; };
const SEGS = 220, NOISE = 64, CELLS = 8;
const RHO0 = 0.08, RHOL = Math.log2(1 + 1600 / RHO0);   // (the density's log scale: 0.08 to 1600 optical depths a parsec)
// from where (au) the cloud shows, in the model look: under it the page's picture is as it was
export const SHOWS = [620, 2600];

const COMMON = `
const float PC = ${f(PC)}, RHO0 = ${f(RHO0)}, RHOL = ${f(RHOL)};
const vec4 HALFW = vec4(${LEVELS.map(f).join(', ')});
uniform highp sampler3D uAtlas, uNoise;
uniform float uN;
float dec(float v) { return RHO0 * (exp2(v * RHOL) - 1.0); }
float enc(float r) { return log2(1.0 + r / RHO0) / RHOL; }
vec4 cell(int k, vec3 p) {
  vec3 q = p / HALFW[k] * 0.5 + 0.5;
  q = clamp(q, 0.5 / uN, 1.0 - 0.5 / uN);
  return textureLod(uAtlas, vec3(q.xy, (q.z + float(k)) * 0.25), 0.0);
}
// the cloud at p (pc), read from the finest box that holds it and whose cells are not finer than the step s: from one box to the next
// over a quarter of their ratio
vec4 cloudAt(vec3 p, float s) {
  float m = max(max(abs(p.x), abs(p.y)), abs(p.z));
  if (m > HALFW.x) return vec4(0.0, 1.0, 0.0, 1.0);
  float g = clamp(max(log(m / (0.96 * HALFW.w)), log(0.5 * s * uN / HALFW.w)) / log(4.0), 0.0, 3.0);
  int up = int(ceil(g - 1e-4));
  float w = smoothstep(0.72, 1.0, 1.0 - (float(up) - g));
  vec4 a = cell(3 - up, p);
  if (up < 3 && w > 0.0) a = mix(a, cell(2 - up, p), w);
  float e = m / HALFW.x;
  return a;
}
float nz(vec3 p) { return textureLod(uNoise, p * ${f(1 / CELLS)}, 0.0).r; }
`;

// ---- the bake ----
const SHAPE = `
uniform sampler2D uSegs;
uniform int uCount;
uniform float uZ, uMassive;
uniform vec4 uCores[64];
uniform float uCoreK[64];
uniform int uCoresN;
in vec2 vUv;
out vec4 o;
float fbm(vec3 p) { return 0.5 * nz(p) + 0.27 * nz(p * 2.03 + 3.1) + 0.15 * nz(p * 4.1 + 7.7) + 0.08 * nz(p * 8.3 + 1.9); }
vec3 warp(vec3 p) { return vec3(fbm(p + 11.3), fbm(p + 37.1), fbm(p + 71.9)) - 0.5; }
`;
const DENS_FS = `#version 300 es
precision highp float; precision highp int; precision highp sampler3D;
${COMMON}${SHAPE}
uniform int uLevel;
uniform vec3 uO;
const vec3 ALONG = vec3(${FIL_U.map(f).join(', ')});
// Two fields of noise are both at their mean along lines, and each is on sheets: gas gathered there is a web of filaments where sheets meet.
// q: the place in the noise's cells; k: how fast the fields change there (a cell); R: the lines' radius, cells. x: the lines, y: the sheets
vec2 web(vec3 q, float k, float R) {
  float a = (fbm(q + 21.7) - 0.5) / k, b = (fbm(q + 57.3) - 0.5) / k;
  return vec2(pow(1.0 + (a * a + b * b) / (R * R), -1.5), exp(-a * a / 0.03) + 0.6 * exp(-b * b / 0.02));
}
void main() {
  float L = HALFW[uLevel], h = 2.0 * L / uN;
  vec3 p0 = (vec3(gl_FragCoord.xy, uZ + 0.5) / uN * 2.0 - 1.0) * L;
  float r = length(p0);
  vec3 p = p0 + smoothstep(0.02, 0.5, r) * (0.42 * warp(p0 * 1.3) + 0.13 * warp(p0 * 5.0 + 5.0) + 0.05 * warp(p0 * 13.0 + 1.0));
  float rho = 0.0, best = 1e9, m = 0.0, wd = 1.0, tp = 1.0;
  int id = -1;
  for (int i = 0; i <= uCount; i++) {
    vec4 A = i < uCount ? texelFetch(uSegs, ivec2(i, 0), 0) : vec4(0.0, 0.0, 0.0, 1e6), B = i < uCount ? texelFetch(uSegs, ivec2(i, 1), 0) : vec4(0.0);
    int k = int(floor(A.w));
    if (k != id && id >= 0) {
      // (a filament: a flat core about 0.03 pc in radius and wings as r^-2.4, closed at half a parsec, thinning out toward its ends (tp); a
      // wide, thin sheath about it)
      float R = ${f(FIL_R)} * wd * mix(0.55, 1.0, tp), Rh = max(R, 0.7 * h), w = max(0.0, 1.0 - best / 0.25);
      float along = 0.30 + 1.4 * fbm(p0 * 2.6 + float(id) * 3.7);
      rho += m * tp * along * w * w * (74.0 * (R / Rh) * pow(1.0 + best / (Rh * Rh), -1.2) + 2.2 * exp(-best / 0.02));
      best = 1e9;
    }
    if (i == uCount) break;
    float bw = floor(B.w), ta = fract(A.w) / 0.98, tb = mod(bw, 128.0) / 100.0;
    id = k; m = 2.0 * fract(B.w); wd = floor(bw / 128.0) * 0.05;
    vec3 pa = p - A.xyz, ba = B.xyz - A.xyz;
    float s = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-9), 0.0, 1.0);
    vec3 q = pa - ba * s;
    if (dot(q, q) < best) { best = dot(q, q); tp = mix(ta, tb, s); }
  }
  for (int i = 0; i < uCoresN; i++) {
    vec3 q = p0 - uCores[i].xyz; float R = max(uCores[i].w, 0.8 * h), d2 = dot(q, q);
    if (d2 < 0.09) rho += uCoreK[i] * 620.0 * pow(uCores[i].w / R, 2.0) * pow(1.0 + d2 / (R * R), -1.4) * (1.0 - smoothstep(0.03, 0.09, d2));
  }
  float n = fbm(p * 0.8 + 2.0), t = fbm(p0 * 2.7 + warp(p0 * 2.0) * 1.2);
  if (uMassive < 0.5) {
    // (the thin gas between, clumped, and the whole falling off to the cloud's edge)
    float far = length(p0) / 5.4, edge = 1.0 - smoothstep(0.55, 1.0, far + 0.5 * (n - 0.5));
    // (the web: a coarse one, 1 pc and more between its lines, drawn out along the main filament, and a finer one within its denser parts; how
    // much gas there is at all goes with the distance from that filament and with a broad noise)
    float s = dot(p0, ALONG), off = length(p0 - ALONG * s) , rich = smoothstep(0.34, 0.68, n + 0.34 * exp(-off * off / 1.3) - 0.14) * exp(-2.0 * far * far);
    vec3 qs = p0 - 0.45 * ALONG * s + 0.55 * warp(p0 * 0.8 + 9.0) + 0.12 * warp(p0 * 4.0 + 3.0);
    float Rw = max(0.045, 0.75 * h);
    vec2 A = web(qs * 0.9, 0.42, Rw * 0.9), B = web(qs * 2.7 + 5.0, 0.42, max(0.026, 0.75 * h) * 2.7);
    float knots = 0.30 + 1.5 * pow(smoothstep(0.42, 0.78, nz(p0 * 3.4 + 8.0)), 2.0);
    rho = rho * edge + rich * edge * (70.0 * pow(0.045 / Rw, 1.2) * A.x * knots + 12.0 * pow(0.026 / max(0.026, 0.75 * h), 1.0) * B.x * (0.05 + 1.2 * A.y) + 0.62 * A.y * (0.2 + 1.6 * t) + 0.22 * B.y * A.y + 0.07);
  } else {
    // (the cavity the hot stars have made in the cloud: its far wall under and behind the disk, open toward uO; the wall uneven, with
    // ridges that stand into the cavity)
    float open = dot(p0, uO), wall = 1.05 + 0.75 * smoothstep(-0.5, 1.4, open) + 1.15 * (fbm(p0 * 0.9 + 4.0) - 0.5) + 0.42 * (abs(fbm(p0 * 2.6) - 0.5) * 2.0 - 0.3) * smoothstep(0.3, 1.0, r);
    float sd = r - wall, body = smoothstep(-0.02, 0.10 + h, sd) * (1.0 - smoothstep(0.9, 2.3, open + 0.9 * (n - 0.5)));
    rho = rho * smoothstep(0.35, 0.8, r) + body * (9.0 + 70.0 * pow(smoothstep(0.3, 0.75, t), 2.0)) * (1.0 - smoothstep(3.6, 5.2, r));
    rho += 0.35 * smoothstep(0.45, 0.8, t) * (1.0 - smoothstep(2.5, 4.5, r));
  }
  o = vec4(enc(max(rho, 0.0)), 0.0, 0.0, 1.0);
}`;
const LIGHT_FS = `#version 300 es
precision highp float; precision highp int; precision highp sampler3D;
${COMMON}${SHAPE}
uniform int uLevel;
uniform vec4 uStars[96];
uniform int uStarsN;
uniform vec3 uHot;
const vec3 DIR[12] = vec3[12](vec3(0.0, 0.526, 0.851), vec3(0.0, -0.526, 0.851), vec3(0.0, 0.526, -0.851), vec3(0.0, -0.526, -0.851),
  vec3(0.526, 0.851, 0.0), vec3(-0.526, 0.851, 0.0), vec3(0.526, -0.851, 0.0), vec3(-0.526, -0.851, 0.0),
  vec3(0.851, 0.0, 0.526), vec3(-0.851, 0.0, 0.526), vec3(0.851, 0.0, -0.526), vec3(-0.851, 0.0, -0.526));
float depth(vec3 p, vec3 u, float h, float far, int n) {
  float t = 0.0, tau = 0.0, k = pow(far / h, 1.0 / float(n)), a = h;
  for (int i = 0; i < n; i++) { float b = a * k, ds = a - t; tau += dec(cloudAt(p + u * (t + 0.5 * ds), ds).r) * ds; t = a; a = b; }
  return tau;
}
void main() {
  float L = HALFW[uLevel], h = 2.0 * L / uN;
  vec3 p = (vec3(gl_FragCoord.xy, uZ + 0.5) / uN * 2.0 - 1.0) * L;
  vec4 c = cell(uLevel, p);
  float sky = 0.0;
  for (int i = 0; i < 12; i++) sky += exp(-0.55 * depth(p, DIR[i], h, 3.2, 9));
  float glow = 0.0, hot = 1.0;
  if (uMassive < 0.5) {
    for (int i = 0; i < uStarsN; i++) { vec3 q = uStars[i].xyz - p; float d2 = dot(q, q); glow += uStars[i].w * 0.0011 / (d2 + 0.0004) * exp(-d2 / 0.05); }
  } else {
    // (what reaches the place of the hot star's light, and the gas it ionizes: bright where the cloud's surface faces the star, as the
    // gas that streams off it is densest there, and a thin glow through the cavity)
    vec3 q = uHot - p; float d = length(q), a = min(d, 1.5 * h);
    hot = exp(-1.4 * depth(p + q / d * a, q / d, max(1.2 * h, 0.012), max(d, 2.5 * h), 14));
    float skin = 0.0, rho = dec(c.r);
    for (int i = 0; i < 12; i++) skin += dec(cloudAt(p + DIR[i] * (0.05 + 0.7 * h), h).r);
    skin = min(skin / 12.0, 34.0);
    float F = 1.0 / (0.05 + d * d), veil = 0.35 + 1.5 * pow(smoothstep(0.3, 0.75, fbm(p * 1.5 + warp(p * 1.1))), 1.5);
    glow = hot * exp(-0.13 * rho) * F * (0.055 * skin + 0.13 * veil * (1.0 - smoothstep(1.2, 4.2, length(p))));
  }
  o = vec4(c.r, sky / 12.0, glow / (1.0 + glow), hot);
}`;

// ---- the march ----
const MARCH_FS = `#version 300 es
precision highp float; precision highp int; precision highp sampler3D;
in vec2 vUv;
layout(location = 0) out vec4 oBack;
layout(location = 1) out vec4 oFront;
${COMMON}
uniform vec3 uCam, uHot;           // pc
uniform mat3 uBasis;
uniform vec2 uTan, uAt, uSeed;
uniform float uD, uShare, uMassive, uCore, uGain, uDeep;   // uGain: the cloud's own light, less within the dark core, where the star's is what lights it
uniform ivec2 uSteps;
// the finer structure, added as it is come nearer to: two octaves about the step's own scale and one above, none coarser than the boxes'
// (less in the dense cores, whose gas is quiet)
float detail(vec3 p, float s, float rho) {
  float oc = -log2(3.2 * s), b = floor(oc), fr = oc - b, on = smoothstep(1.2, 3.0, oc) * (1.0 - 0.65 * smoothstep(12.0, 120.0, rho));
  if (on <= 0.0) return 1.0;
  float n = (nz(p * exp2(b)) - 0.5) * fr * 0.55 + (nz(p * exp2(b - 1.0) + 2.7) - 0.5) * 0.8 + (nz(p * exp2(b - 2.0) + 5.1) - 0.5) + (nz(p * exp2(b - 3.0) + 8.3) - 0.5) * (1.0 - fr) * 0.8;
  return exp(2.6 * on * n);
}
// the quiet cloud's light by its density, as the far-infrared maps of such clouds show it (a drawing, not a measure): thin gas a faint
// blue, the filaments paler, their densest parts and the cores a warm orange, the colder dust there
vec3 hue(float rho) {
  float l = log2(max(rho, 1e-3));
  return mix(mix(vec3(0.26, 0.42, 0.80) * 0.065, vec3(0.78, 0.68, 0.76) * 0.080, smoothstep(0.0, 3.8, l)), vec3(1.15, 0.62, 0.30) * 0.21, smoothstep(3.2, 8.6, l));
}
void main() {
  vec3 rd = normalize(uBasis * vec3((vUv * 2.0 - 1.0 - uAt) * uTan, 1.0)), ro = uCam;
  // (within the ball that holds the cloud)
  float b0 = -dot(ro, rd), disc = b0 * b0 - dot(ro, ro) + 34.0;
  oBack = oFront = vec4(0.0, 0.0, 0.0, 1.0);
  if (disc <= 0.0) return;
  float q = sqrt(disc), t0 = max(b0 - q, 0.0), t1 = b0 + q;
  if (t1 <= 0.0) return;
  float tc = clamp(uD * dot(uBasis[2], rd), t0 + 1e-6, t1), b = 0.075 * uD * (1.0 + 0.35 * uD);
  float kl = log(1.0 + (tc - t0) / b), kr = log(1.0 + (t1 - tc) / b);
  float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))) + uSeed.x);
  vec3 col = vec3(0.0); float T = 1.0, was = 0.0;
  float mu = dot(rd, normalize(-ro));
  for (int i = 0; i < uSteps.x + uSteps.y; i++) {
    if (i == uSteps.x) { oFront = vec4(col, T); col = vec3(0.0); T = 1.0; }
    float t, dt;
    if (i < uSteps.x) { float k = kl / float(uSteps.x), v = kl - (float(i) + j) * k; t = tc - b * (exp(v) - 1.0); dt = b * exp(v) * k; }
    else { float k = kr / float(uSteps.y), v = (float(i - uSteps.x) + j) * k; t = tc + b * (exp(v) - 1.0); dt = b * exp(v) * k; }
    if (T < 0.004) continue;
    vec3 p = ro + rd * t;
    vec4 c = cloudAt(p, dt);
    float rho = dec(c.r), det = detail(p, max(0.4 * dt, uD * uTan.y * 0.005), rho + (uMassive < 0.5 ? 235.0 / (1.0 + dot(p, p) / 4.4e-4) : 0.0)), glow = c.b / max(1.0 - c.b, 0.02), r = length(p);
    rho *= det;
    vec3 J = vec3(0.0), add = vec3(0.0);
    if (uMassive < 0.5) {
      // (the sky's light on the cloud: bluish where it comes in freely, brownish where dust has taken the blue out of it; the young
      // stars' light about them, warm from within the dust)
      vec3 G = 0.10 * glow * vec3(1.35, 0.86, 0.52);
      J = uGain * hue(rho) * (0.55 + 0.45 * c.g) + G;
      if (uCore > 0.0 && r < 0.4) {
        // the star's own core: its density flat within some 4000 au and falling as r^-2, with the two cavities that the outflow has
        // cleared about the axis, R = 0.5 (|z| / 1e4 au)^0.8 x 1e4 au wide; the star's light comes out through them and lights their walls
        float A = 0.021, z = abs(p.z), R = length(p.xy), ct = max(z / max(r, 1e-6), 1e-4), tt = R / max(z, 1e-6);
        float wall = 0.0485 * 0.5 * pow(z / 0.0485, 0.8), in1 = smoothstep(0.82, 1.12, R / max(wall, 1e-6) + 0.35 * (det - 1.0));
        float body = 235.0 / (1.0 + r * r / (A * A)) * (1.0 - smoothstep(0.12, 0.4, r)), rx = min(0.0485 * pow(0.5 / max(tt, 1e-3), 5.0) / ct, 1e3);
        float d0 = body * (0.03 + 0.97 * in1) * clamp(det, 0.3, 3.0);
        float ts = r > rx ? 235.0 * A * (atan(r / A) - atan(rx / A)) : 0.0;
        // (as much of it as reaches the place, its blue first gone; more toward the way it was going: dust throws light forward)
        float g2 = 0.45, ph = (1.0 - g2 * g2) / pow(1.0 + g2 * g2 - 2.0 * g2 * dot(rd, -p / max(r, 1e-6)), 1.5);
        vec3 L = 6.0e-5 * mix(0.4, 1.0, smoothstep(0.008, 0.06, uD)) / (r * r + 0.7e-4) * (0.35 + 0.65 * ph) * vec3(0.80, 0.92, 1.05) * exp(-1.1 * ts * vec3(0.62, 1.0, 1.5));
        // (within some 700 au the page's own envelope is drawn: shaders.js)
        d0 *= uCore * smoothstep(0.0018, 0.0060, r);
        float off = smoothstep(0.015, 0.08, r), sum = rho * off + d0;
        J = (J * rho * off + d0 * (L + uGain * hue(sum) * mix(0.10, 0.75, smoothstep(0.002, 0.032, r)))) / max(sum, 1e-4);
        rho = sum;
      }
    } else {
      // (near the hot star: the cloud's dust in its light, and the light of the ionized gas, bluish-green from oxygen close to the
      // star and red from hydrogen and nitrogen farther out)
      float d = length(p - uHot);
      J = uGain * (c.a * vec3(1.0, 0.66, 0.50) * 0.030 / (0.12 + d * d) + 0.0038 * c.g * vec3(0.8, 0.85, 1.1));
      vec3 tint = mix(vec3(0.42, 0.74, 1.0), mix(vec3(1.12, 0.42, 0.34), vec3(0.95, 0.17, 0.13), smoothstep(0.4, 1.6, d)), smoothstep(0.02, 0.30, d + 0.22 * (nz(p * 3.0 + 4.0) - 0.5)));
      add = 0.10 * uGain * glow * mix(1.0, det * det, 0.8) * tint;
    }
    // (what lies between the eye and the point looked at is drawn thinner, so that it is seen from every side; and the quiet cloud is
    // seen into, a third of its depth in visible light, and from far off a tenth, so that a filament is the brightest along its middle)
    float on = i < uSteps.x ? (uMassive > 0.5 ? 0.014 : 0.3 * uDeep * uShare) : uMassive > 0.5 ? 1.0 : uDeep * uShare, a = 1.0 - exp(-rho * dt * on);
    col += T * (a * J + add * dt * on);
    T *= 1.0 - a;
  }
  oBack = vec4(col, T);
}`;

// ---- the layer over them: stars, streamers, fronts ----
const EYE = `
uniform vec3 uCam; uniform mat3 uBasis; uniform vec2 uTan, uAt, uRes;
// a point's place on the canvas (clip), its distance along the line of sight in w's stead
vec3 onto(vec3 p) { vec3 v = p - uCam; float z = dot(v, uBasis[2]); return vec3(vec2(dot(v, uBasis[0]), dot(v, uBasis[1])) / max(z, 1e-9) / uTan + uAt, z); }
`;
const STARS_VS = `#version 300 es
precision highp float; precision highp int; precision highp sampler3D;
layout(location = 0) in vec4 aP;   // pc, light
layout(location = 1) in vec2 aC;   // colour 0 (red) to 2 (blue-white); 1: of the hot group
${COMMON}${EYE}
uniform float uD, uPx, uOn, uMassive;
out vec2 vQ; out vec3 vC; flat out float vS;
void main() {
  vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
  vec3 s = onto(aP.xyz), v = aP.xyz - uCam; float L = length(v), T = 0.0;
  // (the dust before it)
  for (int i = 0; i < 18; i++) { float a = 1.0 - pow(0.70, float(i)), b = 1.0 - pow(0.70, float(i + 1)), ds = (b - a) * L; T += dec(cloudAt(uCam + v * 0.5 * (a + b), ds).r) * ds; }
  float hot = aC.y, I = aP.w * uOn * (hot > 0.5 ? 1.0 : pow(clamp(uD / L, 0.0, 3.0), 1.4)), big = hot > 1.5 ? 1.0 : 0.0;
  vS = (hot > 1.5 ? 90.0 : 9.0 + 7.0 * min(I, 2.0)) * uPx;
  vec3 c = aC.x < 1.0 ? mix(vec3(1.0, 0.62, 0.36), vec3(1.0, 0.86, 0.66), aC.x) : mix(vec3(1.0, 0.86, 0.66), vec3(0.78, 0.88, 1.0), aC.x - 1.0);
  vC = c * I * exp(-(uMassive > 0.5 ? 0.02 : 0.25) * T * vec3(0.7, 1.0, 1.4)) * (hot > 1.5 ? 1.5 : 0.22);
  vQ = q * vS;
  gl_Position = s.z > 0.0 && max(max(vC.r, vC.g), vC.b) > 1e-4 ? vec4(s.xy + q * vS * 2.0 / uRes, 0.0, 1.0) : vec4(2.0, 2.0, 0.0, 1.0);
}`;
const STARS_FS = `#version 300 es
precision highp float;
in vec2 vQ; in vec3 vC; flat in float vS; uniform float uPx; out vec4 o;
void main() {
  float r = length(vQ), e = 1.0 - smoothstep(0.55 * vS, vS, r), s = vS > 40.0 * uPx ? 1.7 : 0.85, h = r / (uPx * s * 2.6);
  o = vec4(vC * (exp(-0.5 * r * r / (uPx * uPx * s * s)) + 0.030 / pow(1.0 + h * h, vS > 40.0 * uPx ? 0.95 : 1.35)) * e, 0.0);
}`;
const PATH_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec4 aA;   // au; the share of the way
layout(location = 1) in vec4 aB;
layout(location = 2) in vec4 aK;   // light, seed, ln of the start's radius, of the end's
${EYE}
uniform float uD, uT, uPx, uDisk, uFade;
out float vX; out float vI; out float vL; flat out float vSeed;
void main() {
  float e = float(gl_VertexID & 1), side = float(gl_VertexID >> 1) * 2.0 - 1.0;
  vec4 P = mix(aA, aB, e);
  vec3 a = onto(aA.xyz), b = onto(aB.xyz), p = onto(P.xyz);
  vec2 d = (b.xy - a.xy) * uRes, n = length(d) > 1e-6 ? normalize(vec2(-d.y, d.x)) : vec2(0.0, 1.0);
  float r = length(P.xyz), w0 = (0.0045 * r + 0.8) / max(p.z, 1e-6) / uTan.y * 0.5 * uRes.y, w = max(w0, 0.9 * uPx) ;
  // (hidden by the disk where the line of sight meets it first)
  vec3 v = P.xyz - uCam; float k = -uCam.z / (abs(v.z) > 1e-9 ? v.z : 1e-9), hid = 0.0;
  if (k > 0.0 && k < 0.999) hid = 1.0 - smoothstep(0.85, 1.35, length(uCam.xy + k * v.xy) / uDisk);
  vX = side * 2.2; vL = log(r); vSeed = aK.y;
  float at = smoothstep(0.0, 0.16, P.w);
  vI = aK.x * at * min(w0 / w, 1.0) * (1.0 - 0.9 * hid) * uFade * smoothstep(0.02, 0.10, length(v) / uD);
  gl_Position = a.z > 0.0 && b.z > 0.0 ? vec4(p.xy + n * side * w * 2.2 * 2.0 / uRes, 0.0, 1.0) : vec4(2.0, 2.0, 0.0, 1.0);
}`;
const PATH_FS = `#version 300 es
precision highp float;
in float vX; in float vI; in float vL; flat in float vSeed; uniform float uT; uniform vec3 uCol; out vec4 o;
float h1(float x) { return fract(sin(x * 127.1 + vSeed * 311.7) * 43758.5453); }
float n1(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h1(i), h1(i + 1.0), f); }
void main() {
  // (the clumps carried in with the gas: in ln r, so that they pass at the same pace on the screen whatever the scale)
  float x = vL * 4.0 + uT, k = 0.22 + 0.9 * pow(n1(x), 1.6) + 1.6 * pow(n1(1.7 * x + 9.0), 7.0);
  o = vec4(uCol * vI * k * exp(-0.5 * vX * vX), 0.0);
}`;
// A proplyd: the gas ionized at the front, a drop with its round end to the massive star and its tail away from it. In units of the
// front's radius, x toward the star.
const FRONT_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec4 aP;   // au, the front's radius (au)
layout(location = 1) in vec4 aX;   // toward the hot star; what lies in it: 0 this disk (drawn by the page), 1 a disk of its own
layout(location = 2) in vec4 aN;   // that disk's axis, its radius over the front's
${EYE}
out vec2 vP; flat out vec4 vA; flat out vec4 vU; flat out vec4 vN; flat out float vF;
uniform float uD;
void main() {
  vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
  vec3 c = aP.xyz - aX.xyz * 2.4 * aP.w; float R = 4.4 * aP.w;
  vec3 v = c - uCam; float z = dot(v, uBasis[2]), L = length(v);
  vA = aP; vU = aX; vN = aN;
  float px = aP.w / max(length(aP.xyz - uCam), 1e-6) / uTan.y * 0.5 * uRes.y;
  vF = smoothstep(0.35, 1.6, px);
  vec2 pos = q;
  if (z > 1.05 * R) { vec3 s = onto(c); pos = s.xy + q * 1.12 * R / sqrt(max(z * z - R * R, 1e-9)) / uTan; }
  else if (z < -R || L > 2e6) pos = vec2(3.0);
  if (vF <= 0.0) pos = vec2(3.0);
  vP = pos;
  gl_Position = vec4(pos, 0.0, 1.0);
}`;
const FRONT_FS = `#version 300 es
precision highp float;
in vec2 vP; flat in vec4 vA; flat in vec4 vU; flat in vec4 vN; flat in float vF;
uniform vec3 uCam; uniform mat3 uBasis; uniform vec2 uTan, uAt;
uniform float uSeedF;
out vec4 o;
// the front's radius about its axis at x: a half sphere toward the star; behind, a tail that narrows to its end at x = -6
float edge(float x) { return x > 0.0 ? sqrt(max(1.0 - x * x, 0.0)) : (1.0 - 0.10 * x * exp(0.9 * x)) * pow(max(1.0 + x / 6.0, 0.0), 0.72); }
float sdf(vec3 p) { float r = length(p.yz); return p.x > 0.0 ? length(p) - 1.0 : (r - edge(p.x)) * (p.x < -5.0 ? 0.6 : 0.95); }
void main() {
  vec3 rd = normalize(uBasis * vec3((vP - uAt) * uTan, 1.0)), X = vU.xyz, Y = normalize(cross(X, abs(X.z) < 0.9 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0))), Z = cross(X, Y);
  vec3 r0 = (uCam - vA.xyz) / vA.w, ro = vec3(dot(r0, X), dot(r0, Y), dot(r0, Z)), d = vec3(dot(rd, X), dot(rd, Y), dot(rd, Z));
  // (within the ball about the drop)
  vec3 q = ro + vec3(2.4, 0.0, 0.0); float b = dot(q, d), D = b * b - dot(q, q) + 4.4 * 4.4;
  if (D <= 0.0) { o = vec4(0.0); return; }
  float t0 = max(-b - sqrt(D), 0.0), t1 = -b + sqrt(D);
  vec3 col = vec3(0.0); float tau = 0.0;
  const int N = 56; float dt = (t1 - t0) / float(N), j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))) + uSeedF);
  float w = max(0.085, 0.5 * dt);
  for (int i = 0; i < N; i++) {
    vec3 p = ro + d * (t0 + (float(i) + j) * dt); float s = sdf(p);
    if (s > 0.9) continue;
    float cs = p.x > 0.0 ? p.x / max(length(p), 1e-4) : 0.0, tail = exp(0.62 * min(p.x, 0.0));
    float lit = p.x > 0.0 ? 0.20 + 1.25 * pow(cs, 1.3) : 0.20 * tail;
    float skin = s > 0.0 ? exp(-s / 0.20) : exp(-s * s / (w * w));
    col += dt * lit * skin * mix(vec3(1.0, 0.40, 0.27), vec3(1.0, 0.83, 0.62), clamp(lit, 0.0, 1.0));
    // (within: the gas on its way out from the disk, neutral and thinly dusty)
    if (s < 0.0) { float g = min(1.0 / (0.12 + dot(p, p)), 3.0) * tail; tau += dt * 0.055 * g; col += dt * 0.012 * g * vec3(1.0, 0.62, 0.45); }
  }
  float a = 1.0 - exp(-tau);
  col *= 0.20;
  if (vU.w > 0.5) {
    // (the others' own disks, dark before the light, and the star in each)
    vec3 n = vec3(dot(vN.xyz, X), dot(vN.xyz, Y), dot(vN.xyz, Z)); float k = -dot(ro, n) / (abs(dot(d, n)) > 1e-4 ? dot(d, n) : 1e-4);
    vec3 h = ro + d * k; float c = length(cross(ro, d));
    float disk = 1.0 - smoothstep(0.8, 1.15, length(h) / vN.w), slab = exp(-pow(abs(dot(ro - d * dot(ro, d), n)) / (0.13 * vN.w), 2.0)) * (1.0 - smoothstep(0.8, 1.1, c / vN.w));
    float dk = 0.86 * max(disk, slab);
    a = 1.0 - (1.0 - a) * (1.0 - dk); col *= 1.0 - 0.5 * dk;
    col += vec3(1.0, 0.72, 0.45) * 0.35 * exp(-c * c / 0.004) ;
  }
  o = vec4(col, a) * vF;
}`;

function noiseTile() {
  // gradient noise that repeats after CELLS cells, with its next octave, on NOISE^3 texels
  const N = NOISE, out = new Uint8Array(N * N * N), H = (x, y, z, s) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647) ^ Math.imul(s, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const layer = (cells, seed, amp, acc) => {
    const G = new Float32Array(3 * cells ** 3);
    for (let i = 0; i < cells ** 3; i++) { const x = i % cells, y = Math.floor(i / cells) % cells, z = Math.floor(i / cells / cells), u = 2 * H(x, y, z, seed) - 1, a = 6.2832 * H(x, y, z, seed + 1), s = Math.sqrt(1 - u * u); G.set([s * Math.cos(a), s * Math.sin(a), u], 3 * i); }
    const S = N / cells, fd = (t) => t * t * t * (t * (6 * t - 15) + 10);
    for (let k = 0, o = 0; k < N; k++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++, o++) {
      const x = (i + 0.5) / S, y = (j + 0.5) / S, z = (k + 0.5) / S, X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), fx = x - X, fy = y - Y, fz = z - Z, u = fd(fx), v = fd(fy), w = fd(fz);
      let sum = 0;
      for (let c = 0; c < 8; c++) {
        const a = c & 1, b = (c >> 1) & 1, d = c >> 2, g = 3 * (((X + a) % cells) + cells * (((Y + b) % cells) + cells * ((Z + d) % cells)));
        sum += (a ? u : 1 - u) * (b ? v : 1 - v) * (d ? w : 1 - w) * (G[g] * (fx - a) + G[g + 1] * (fy - b) + G[g + 2] * (fz - d));
      }
      acc[o] += amp * sum;
    }
  };
  const acc = new Float32Array(N * N * N);
  layer(CELLS, 5, 1, acc); layer(2 * CELLS, 9, 0.42, acc);
  for (let i = 0; i < acc.length; i++) out[i] = Math.max(0, Math.min(255, Math.round(255 * (0.5 + 0.62 * acc[i]))));
  return out;
}

export class Around {
  constructor(gl, { small = false } = {}) {
    this.gl = gl;
    this.N = small || gl.getParameter(gl.MAX_3D_TEXTURE_SIZE) < 512 ? 64 : 128;
    this.steps = small ? 44 : 76;
    this.atlas = {};            // the baked clouds: kind -> { tex, at (the slices done), done }
    this.p = null;
    this.n = 0;                 // the frames averaged
    this.T = null; this.lay = null; this.layKey = '';
    this.paths = null;
  }
  programs() {
    if (this.p) return this.p;
    const gl = this.gl;
    return (this.p = {
      dens: program(gl, FULLSCREEN_VS, DENS_FS, 'cloud density'), light: program(gl, FULLSCREEN_VS, LIGHT_FS, 'cloud light'), march: program(gl, FULLSCREEN_VS, MARCH_FS, 'cloud march'),
      stars: program(gl, STARS_VS, STARS_FS, 'cloud stars'), path: program(gl, PATH_VS, PATH_FS, 'streamers'), front: program(gl, FRONT_VS, FRONT_FS, 'proplyds')
    });
  }

  // how much of the surroundings a view shows: { kind, share (of the cloud), core, stream, front }, or null where there is nothing to draw
  // (the streamers from farther out around a larger disk, rOut au: near it their strands would be seen one by one)
  shows(o, d, rOut = 30) {
    if (!o) return null;
    const wide = Math.max(1, rOut / 30) ** 0.7, massive = o.kind === 'massive', share = o.cloud === false ? 0 : massive ? 1 : ss(...SHOWS, d), stream = !massive && o.stream ? ss(420 * wide, 1700 * wide, d) * (1 - ss(6e4, 2.2e5, d)) : 0;
    return share > 0 || stream > 0 || massive ? { massive, kind: o.kind, share, stream, dist: o.dist, loss: o.loss } : null;
  }
  // whether a view will want the cloud soon: it is made beforehand
  wants(o, d) { return !!o && o.cloud !== false && (o.kind === 'massive' || d > 90); }

  tex3(w, h, d, internal, format, data, wrap, filter) {
    const gl = this.gl, t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_3D, t);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    if (data) gl.texImage3D(gl.TEXTURE_3D, 0, internal, w, h, d, 0, format, gl.UNSIGNED_BYTE, data); else gl.texStorage3D(gl.TEXTURE_3D, 1, internal, w, h, d);
    for (const [k, v] of [['MIN_FILTER', filter], ['MAG_FILTER', filter], ['WRAP_S', wrap], ['WRAP_T', wrap], ['WRAP_R', wrap]]) gl.texParameteri(gl.TEXTURE_3D, gl['TEXTURE_' + k], v);
    gl.bindTexture(gl.TEXTURE_3D, null);
    return t;
  }
  bind3(unit, tex, loc) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_3D, tex); if (loc) gl.uniform1i(loc, unit); }

  // the cloud made, `most` of its slices at a time; true when it is done
  bake(kind, most, vao) {
    const gl = this.gl, N = this.N, A = this.atlas[kind] || (this.atlas[kind] = { at: 0, done: false });
    if (A.done) return true;
    const p = this.programs(), plan = planOf(kind);
    if (!this.noise) this.noise = this.tex3(NOISE, NOISE, NOISE, gl.R8, gl.RED, noiseTile(), gl.REPEAT, gl.LINEAR);
    if (!A.dens) {
      A.dens = this.tex3(N, N, 4 * N, gl.R8, gl.RED, null, gl.CLAMP_TO_EDGE, gl.LINEAR);
      A.tex = this.tex3(N, N, 4 * N, gl.RGBA8, gl.RGBA, null, gl.CLAMP_TO_EDGE, gl.LINEAR);
      A.fbo = gl.createFramebuffer();
      A.segs = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, A.segs);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, SEGS, 2);
      for (const k of ['MIN_FILTER', 'MAG_FILTER']) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], gl.NEAREST);
      // (each piece with how much of the filament is left at its two ends: none at the filament's own, all of it from a third of the way in)
      A.list = plan.fil.flatMap((F, i) => { const n = F.p.length - 1, tp = (k) => ss(0, 0.34, Math.min(k, n - k) / n); return F.p.slice(1).map((b, k) => ({ a: F.p[k], b, i: i + 0.98 * tp(k), m: F.m / 2 + 128 * Math.round(F.w * 20) + Math.round(100 * tp(k + 1)) })); });
    }
    gl.bindVertexArray(vao);
    gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, A.fbo);
    gl.viewport(0, 0, N, N);
    const total = 8 * N, o = MASSIVE_U;
    for (let n = 0; n < most && A.at < total; n++, A.at++) {
      const second = A.at >= 4 * N, i = A.at % (4 * N), k = Math.floor(i / N), z = i % N, L = LEVELS[k], P = second ? p.light : p.dens;
      gl.useProgram(P.prog);
      gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, second ? A.tex : A.dens, 0, i);
      gl.uniform1f(P.u.uN, N);
      this.bind3(0, this.noise, P.u.uNoise);
      gl.uniform1i(P.u.uLevel, k);
      gl.uniform1f(P.u.uZ, z);
      gl.uniform1f(P.u.uMassive, kind === 'massive' ? 1 : 0);
      if (!second) {
        // (the filaments' pieces near the slice)
        const zc = ((z + 0.5) / N * 2 - 1) * L, reach = 0.62 + 0.3, near = (a, b, c, w) => Math.min(a, b) < c + w && Math.max(a, b) > c - w;
        const list = A.list.filter((s) => near(s.a[2], s.b[2], zc, reach) && near(s.a[0], s.b[0], 0, L + reach) && near(s.a[1], s.b[1], 0, L + reach)).slice(0, SEGS), data = new Float32Array(8 * SEGS);
        list.forEach((s, j) => { data.set([...s.a, s.i], 4 * j); data.set([...s.b, s.m], 4 * (SEGS + j)); });
        bindTex(gl, 1, A.segs, P.u.uSegs);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, SEGS, 2, gl.RGBA, gl.FLOAT, data);
        gl.uniform1i(P.u.uCount, list.length);
        const C = plan.cores.slice(0, 64);
        gl.uniform4fv(P.u.uCores, C.flatMap((c) => [...c.p, c.r]));
        gl.uniform1fv(P.u.uCoreK, C.map((c) => c.k));
        gl.uniform1i(P.u.uCoresN, C.length);
        gl.uniform3fv(P.u.uO, o);
      } else {
        this.bind3(2, A.dens, P.u.uAtlas);
        const S = plan.stars.slice(0, 96);
        gl.uniform4fv(P.u.uStars, S.flatMap((s) => [...s.p, s.L]));
        gl.uniform1i(P.u.uStarsN, S.length);
        gl.uniform3fv(P.u.uHot, MASSIVE_U.map((x) => 0.1 * x));
      }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    this.bind3(2, null); this.bind3(0, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    if (A.at < total) return false;
    gl.deleteTexture(A.dens); gl.deleteTexture(A.segs); gl.deleteFramebuffer(A.fbo);
    A.dens = A.segs = A.fbo = A.list = null;
    this.n = 0; this.layKey = '';
    return (A.done = true);
  }
  ready(kind) { return !!this.atlas[kind]?.done; }

  eye(P, cam, scale) {
    const gl = this.gl;
    gl.uniform3fv(P.u.uCam, cam.pos.map((x) => x * scale));
    gl.uniformMatrix3fv(P.u.uBasis, false, cam.basis);
    gl.uniform2f(P.u.uTan, cam.tanX, cam.tanY);
    gl.uniform2fv(P.u.uAt, cam.at);
  }

  // a frame of the cloud into the average: k its number, 1 the first
  march(cam, s, w, h, k, seed, vao) {
    const gl = this.gl, P = this.programs().march, tw = Math.max(1, Math.round(w)), th = Math.max(1, Math.round(h));
    if (!this.T || this.T.w !== tw || this.T.h !== th) { freeTarget(gl, this.T); this.T = target(gl, tw, th, [HALF(gl), HALF(gl)]); k = 1; }
    if (k === 1) this.n = 0;
    k = ++this.n;
    gl.bindVertexArray(vao);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.T.fbo);
    gl.viewport(0, 0, tw, th);
    gl.useProgram(P.prog);
    this.bind3(0, this.atlas[s.kind].tex, P.u.uAtlas);
    this.bind3(1, this.noise, P.u.uNoise);
    gl.uniform1f(P.u.uN, this.N);
    this.eye(P, cam, 1 / PC);
    const d = cam.d / PC;
    gl.uniform1f(P.u.uD, d);
    gl.uniform2f(P.u.uSeed, seed, 0);
    gl.uniform1f(P.u.uShare, s.share);
    gl.uniform1f(P.u.uMassive, s.massive ? 1 : 0);
    gl.uniform1f(P.u.uCore, s.massive ? 0 : 1);
    gl.uniform1f(P.u.uGain, s.massive ? 0.4 + 2.6 * ss(6e3, 5e5, cam.d) + 5 * ss(4e5, 3e6, cam.d) : 0.14 + 0.14 * ss(3e3, 2.2e4, cam.d) + 0.72 * ss(4e3, 2e5, cam.d) + 2.1 * ss(6e4, 7e5, cam.d));
    gl.uniform1f(P.u.uDeep, 0.33 - 0.26 * ss(4e4, 4e5, cam.d));
    gl.uniform3fv(P.u.uHot, MASSIVE_U.map((x) => x * (s.dist || 0.1)));
    // (the steps shared out before and beyond the point looked at as the logarithms of the ways are)
    const b = 0.075 * d * (1 + 0.35 * d), R = Math.sqrt(34), c = Math.hypot(...cam.pos) / PC, kl = Math.log(1 + (d - Math.max(0, c - R)) / b), kr = Math.log(1 + R / b), nl = Math.max(6, Math.round(this.steps * kl / (kl + kr)));
    gl.uniform2i(P.u.uSteps, nl, this.steps - nl);
    if (k > 1) { gl.enable(gl.BLEND); gl.blendColor(0, 0, 0, 1 / k); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA); } else gl.disable(gl.BLEND);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disable(gl.BLEND);
    this.bind3(0, null); this.bind3(1, null);
  }

  buffer(key, data, attrs, stride) {
    const gl = this.gl, B = this[key] || (this[key] = { vao: gl.createVertexArray(), buf: gl.createBuffer() });
    gl.bindVertexArray(B.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, B.buf);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    attrs.forEach(([size, off], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, size, gl.FLOAT, false, 4 * stride, 4 * off); gl.vertexAttribDivisor(i, 1); });
    gl.bindVertexArray(null);
    B.n = data.length / stride;
    return B;
  }

  // the stars, the streamers and the fronts, for the canvas's size; drawn again when what it is drawn for changes
  layer(cam, s, w, h, { dpr = 1, clock = 0, rOut = 30, seed = 0, col = [0.52, 0.80, 0.86], key = '' }) {
    const gl = this.gl, k = [w, h, dpr, clock, rOut, s.kind, s.share, s.stream, s.dist, s.loss, ...cam.pos, ...cam.basis, ...cam.at, key, this.ready(s.kind), col].join();
    if (k === this.layKey && this.lay) return;
    this.layKey = k;
    const p = this.programs();
    if (!this.lay || this.lay.w !== w || this.lay.h !== h) { freeTarget(gl, this.lay); this.lay = target(gl, w, h, [HALF(gl)]); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.lay.fbo);
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const D = cam.d, begin = (P, scale) => { gl.useProgram(P.prog); this.eye(P, cam, scale); gl.uniform2f(P.u.uRes, w, h); if (P.u.uD) gl.uniform1f(P.u.uD, D * scale); if (P.u.uPx) gl.uniform1f(P.u.uPx, dpr); };
    const on = s.massive ? 1 : ss(7e3, 4.5e4, D);
    if (on > 0 && this.ready(s.kind)) {
      const kk = `${s.kind}${s.massive ? s.dist : ''}`;
      if (this.starKey !== kk) {
        this.starKey = kk;
        const at = MASSIVE_U.map((x) => x * (s.dist || 0.1)), hot = [[0, 0, 0, 7.0], [0.012, -0.022, 0.016, 0.8], [-0.024, 0.01, 0.02, 0.6], [0.018, 0.02, -0.022, 0.45]];
        const S = planOf(s.kind).stars.map((x) => [...(s.massive ? x.p.map((c, i) => c + at[i]) : x.p), x.L, x.c, 0]);
        if (s.massive) S.push(...hot.map(([x, y, z, L], i) => [at[0] + x, at[1] + y, at[2] + z, L, 2, i ? 1 : 2]));
        this.buffer('bStars', new Float32Array(S.flat()), [[4, 0], [2, 4]], 6);
      }
      const P = p.stars; begin(P, 1 / PC);
      this.bind3(0, this.atlas[s.kind].tex, P.u.uAtlas);
      gl.uniform1f(P.u.uN, this.N);
      gl.uniform1f(P.u.uOn, on);
      gl.uniform1f(P.u.uMassive, s.massive ? 1 : 0);
      gl.bindVertexArray(this.bStars.vao);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.bStars.n);
      this.bind3(0, null);
    }
    if (s.stream > 0) {
      if (this.pathKey !== rOut) {
        this.pathKey = rOut;
        const list = streamPaths(rOut), data = new Float32Array(12 * list.length * (PATH_N - 1));
        let q = 0;
        for (const L of list) for (let j = 0; j < PATH_N - 1; j++) { data.set(L.pts.subarray(4 * j, 4 * j + 8), q); data.set([L.k, L.seed, L.l0, L.l1], q + 8); q += 12; }
        this.buffer('bPath', data, [[4, 0], [4, 4], [4, 8]], 12);
      }
      const P = p.path; begin(P, 1);
      gl.uniform1f(P.u.uT, 0.55 * clock);
      gl.uniform1f(P.u.uDisk, rOut);
      gl.uniform1f(P.u.uFade, 0.03 * s.stream);
      gl.uniform3fv(P.u.uCol, col);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.bindVertexArray(this.bPath.vao);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.bPath.n);
    }
    if (s.massive) {
      const kk = `${s.dist}${s.loss}`;
      if (this.frontKey !== kk) { this.frontKey = kk; this.buffer('bFront', this.fronts(s), [[4, 0], [4, 4], [4, 8]], 12); }
      const P = p.front; begin(P, 1);
      gl.uniform1f(P.u.uSeedF, seed);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.bindVertexArray(this.bFront.vao);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.bFront.n);
    }
    gl.disable(gl.BLEND);
    gl.bindVertexArray(null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  // this disk's front, and those of others about the same star: each at its own distance and mass-loss rate, its radius by the same equation
  fronts(s) {
    const hot = MASSIVE_U.map((x) => x * s.dist * PC), out = [0, 0, 0, frontOf(s.dist, s.loss), ...MASSIVE_U, 0, 0, 0, 1, 0.5];
    let h = 13; const r = () => (h = (h * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 16; i++) {
      const u = 2 * r() - 1, a = 6.2832 * r(), q = Math.sqrt(1 - u * u), way = [q * Math.cos(a), q * Math.sin(a), u], d = 0.025 + 0.2 * r() ** 1.3, R = frontOf(d, 1e-7 * 10 ** (1.1 * r())) , P = way.map((x, k) => hot[k] + x * d * PC);
      if (Math.hypot(...P) < 4 * (R + out[3])) continue;
      const n = [r() - 0.5, r() - 0.5, r() - 0.5], l = Math.hypot(...n) || 1;
      out.push(...P, R, ...way.map((x) => -x), 1, ...n.map((x) => x / l), 0.34 + 0.2 * r());
    }
    return new Float32Array(out);
  }

  // what the display pass reads (shaders.js AROUND)
  uniforms(P, s, units) {
    const gl = this.gl, cloud = s.share > 0 && this.T && this.n > 0;
    bindTex(gl, units[0], cloud ? this.T.tex[0].tex : null, P.u.uBack);
    bindTex(gl, units[1], cloud ? this.T.tex[1].tex : null, P.u.uFront);
    bindTex(gl, units[2], this.lay ? this.lay.tex[0].tex : null, P.u.uOver);
    gl.uniform4f(P.u.uAro, cloud ? 1 : 0, cloud ? 1 / this.T.w : 0, cloud ? 1 / this.T.h : 0, s.share);
  }
}
export { FIL_U };
